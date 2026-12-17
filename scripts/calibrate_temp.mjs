// Calibrates a water temperature estimate from air temperature, before anything ships.
// Run by hand: node scripts/calibrate_temp.mjs  (writes scripts/temp-calibration.md and .json)
// Data: USGS daily mean water temperature (00010) at every stream gauge in the region with 2024-2025 data,
// site elevation from USGS, and daily mean 2 m air temperature at each gauge from Open-Meteo's ERA5 archive.
// Model, one regional fit so it can be used on waters with no temperature gauge:
//   Tw = b0 + b1*A1 + b2*A3 + b3*A7 + b4*elev_kft + b5*sin(doy) + b6*cos(doy)   (deg C, floored at 0)
// Ak = k-day trailing mean air temperature. Scored by leave-one-site-out cross-validation, the honest test
// for a water with no temperature gauge. Sites below dams or lakes are left out (they do not follow the air).
import { writeFile } from 'node:fs/promises';
const UA = { 'User-Agent': 'FishermansFriend temperature calibration (personal fishing conditions site)' };
const START = '2024-01-01', END = '2025-12-31';
// Wider than the site's area on purpose, to take in more mountain trout streams (BBOX env overrides).
const BBOX = process.env.BBOX || '-84.6,34.3,-77.9,38.6';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function J(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(120000) }); if (r.ok) return r.json(); if (r.status !== 429 && r.status < 500) throw new Error('HTTP ' + r.status); } catch (e) { if (i === tries - 1) throw e; }
    await sleep(4000 * (i + 1));
  }
  throw new Error('gave up: ' + url);
}
const sites = new Map();
let url = `https://api.waterdata.usgs.gov/ogcapi/v1/collections/daily/items?f=json&bbox=${BBOX}&parameter_code=00010&statistic_id=00003&time=${START}/${END}&properties=monitoring_location_id,time,value&skipGeometry=true&limit=10000`;
while (url) {
  const j = await J(url);
  for (const f of j.features || []) { const p = f.properties, v = Number(p.value); if (!Number.isFinite(v)) continue; if (!sites.has(p.monitoring_location_id)) sites.set(p.monitoring_location_id, new Map()); sites.get(p.monitoring_location_id).set(p.time.slice(0, 10), v); }
  url = (j.links || []).find(l => l.rel === 'next')?.href || null;
  await sleep(300);
}
console.error(`USGS: ${sites.size} sites with daily water temperature.`);
const rows = [], used = [], skipped = [];
for (const [id, tw] of sites) {
  if (tw.size < 300) { skipped.push(`${id}: only ${tw.size} days`); continue; }
  const m = await J(`https://api.waterdata.usgs.gov/ogcapi/v1/collections/monitoring-locations/items/${id}?f=json`);
  const p = m.properties || {}, [lon, lat] = (m.geometry || {}).coordinates || [];
  if (p.site_type_code !== 'ST') { skipped.push(`${id}: not a stream (${p.site_type_code})`); continue; }
  if (/\bDAM\b|RESERVOIR|\bLAKE\b|\bBL\b|BELOW|\bRES\b|PWRHSE|POWERHOUSE|TAILRACE/i.test(p.monitoring_location_name)) { skipped.push(`${id}: ${p.monitoring_location_name} (dam or lake influenced)`); continue; }
  const a = await J(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=2023-12-25&end_date=${END}&daily=temperature_2m_mean&timezone=America%2FNew_York`);
  const days = a.daily.time, air = a.daily.temperature_2m_mean;
  const mean = (i, k) => { let s = 0; for (let j = i - k + 1; j <= i; j++) { if (air[j] == null) return null; s += air[j]; } return s / k; };
  const elev = (p.altitude || 0) / 1000;
  let n = 0;
  days.forEach((t, i) => {
    if (!tw.has(t) || i < 7) return;
    const A1 = mean(i, 1), A3 = mean(i, 3), A7 = mean(i, 7); if (A1 == null || A3 == null || A7 == null) return;
    const doy = (Date.parse(t) - Date.parse(t.slice(0, 4) + '-01-01')) / 864e5, w = 2 * Math.PI * doy / 365.25;
    rows.push({ id, x: [1, A1, A3, A7, elev, Math.sin(w), Math.cos(w)], y: tw.get(t), m: +t.slice(5, 7) }); n++;
  });
  used.push({ id, name: p.monitoring_location_name, elev_ft: p.altitude, n });
  console.error(`${id} ${p.monitoring_location_name}: ${n} days`);
  await sleep(500);
}
function fit(R) {
  const k = R[0].x.length, A = Array.from({ length: k }, () => Array(k + 1).fill(0));
  for (const r of R) for (let i = 0; i < k; i++) { for (let j = 0; j < k; j++) A[i][j] += r.x[i] * r.x[j]; A[i][k] += r.x[i] * r.y; }
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j]; } }
  return A.map((row, i) => row[k] / row[i]);
}
const pred = (b, x) => Math.max(0, b.reduce((s, v, i) => s + v * x[i], 0));
const F = c => c * 9 / 5;
const ids = [...new Set(rows.map(r => r.id))];
const err = [], perSite = {};
for (const id of ids) {
  const b = fit(rows.filter(r => r.id !== id));
  for (const r of rows.filter(r => r.id === id)) { const p = pred(b, r.x), e = F(p - r.y); err.push({ e, m: r.m, id, obsF: r.y * 9 / 5 + 32, predF: p * 9 / 5 + 32 }); (perSite[id] = perSite[id] || []).push(e); }
}
const mae = L => L.reduce((s, x) => s + Math.abs(x), 0) / L.length, bias = L => L.reduce((s, x) => s + x, 0) / L.length;
const pct = (L, p) => { const a = L.map(Math.abs).sort((x, y) => x - y); return a[Math.floor((a.length - 1) * p)]; };
const all = err.map(x => x.e), b = fit(rows);
// How well it calls the 68 F trout stress line.
const hot = err.filter(x => x.obsF >= 68), calledHot = err.filter(x => x.predF >= 68);
const hit = hot.filter(x => x.predF >= 68).length, falseHot = calledHot.filter(x => x.obsF < 68).length;
const seasons = [['Winter (Dec-Feb)', [12, 1, 2]], ['Spring (Mar-May)', [3, 4, 5]], ['Summer (Jun-Aug)', [6, 7, 8]], ['Fall (Sep-Nov)', [9, 10, 11]]];
const res = { built: new Date().toISOString().slice(0, 10), period: `${START} to ${END}`, sites: ids.length, days: rows.length, mae_f: +mae(all).toFixed(2), bias_f: +bias(all).toFixed(2), p90_f: +pct(all, 0.9).toFixed(2), terms: ['1', 'A1', 'A3', 'A7', 'elev_kft', 'sin_doy', 'cos_doy'], b: b.map(v => +v.toFixed(5)) };
const md = [
  `## Water temperature estimate: calibration (${res.built})`, '',
  `Leave-one-site-out cross-validation over ${ids.length} USGS stream gauges, ${rows.length} gauge-days, ${START} to ${END}. Air temperature: Open-Meteo ERA5 archive at each gauge.`, '',
  `- **Mean absolute error ${res.mae_f} °F**, bias ${res.bias_f} °F, 90% of days within ${res.p90_f} °F.`,
  ...seasons.map(([n, ms]) => { const L = err.filter(x => ms.includes(x.m)).map(x => x.e); return `- ${n}: MAE ${mae(L).toFixed(2)} °F, bias ${bias(L).toFixed(2)} °F (${L.length} days)`; }),
  ...[['Below 1,500 ft', u => u.elev_ft < 1500], ['1,500 ft and up (mountain trout water)', u => u.elev_ft >= 1500]].map(([n, f]) => { const S = new Set(used.filter(f).map(u => u.id)), L = err.filter(x => S.has(x.id)).map(x => x.e); return `- ${n}: ${S.size} sites, MAE ${L.length ? mae(L).toFixed(2) : '-'} °F, bias ${L.length ? bias(L).toFixed(2) : '-'} °F`; }),
  `- 68 °F trout line: ${hot.length} days at or above it; the estimate caught ${hit} (${(100 * hit / Math.max(1, hot.length)).toFixed(0)}%), and ${falseHot} of its ${calledHot.length} "68 °F or warmer" calls were wrong.`,
  '', '### Per site (cross-validated)', '', '| Site | Name | Elev ft | Days | MAE °F | Bias °F |', '|---|---|---|---|---|---|',
  ...used.filter(u => perSite[u.id]).sort((x, y) => mae(perSite[x.id]) - mae(perSite[y.id])).map(u => `| ${u.id} | ${u.name} | ${u.elev_ft ?? ''} | ${u.n} | ${mae(perSite[u.id]).toFixed(2)} | ${bias(perSite[u.id]).toFixed(2)} |`),
  '', '### Coefficients (all sites, °C)', '', '`' + JSON.stringify({ terms: res.terms, b: res.b }) + '`', '', '### Left out', '', ...skipped.map(s => '- ' + s),
].join('\n');
await writeFile(new URL('./temp-calibration.md', import.meta.url), md + '\n');
await writeFile(new URL('./temp-calibration.json', import.meta.url), JSON.stringify(res, null, 1) + '\n');
console.log(md.split('### Per site')[0]);
