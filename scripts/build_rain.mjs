// Builds site/data/rain.json: which USGS rain gauges sit in the watershed above each big-river gauge, and how
// long past storms took to peak at that gauge. Run by hand: node scripts/build_rain.mjs
// Sources: USGS NLDI basin boundaries (api.water.usgs.gov/nldi), USGS Water Data rain (00045) and flow (00060).
// Travel time: for past rises (daily mean flow at least doubled) with half an inch or more of rain at those
// gauges in the 72 hours before the peak, hours from the rain-weighted middle of that rain to the flow peak. It is an estimate from history.
import { writeFile } from 'node:fs/promises';
import { WATERS } from '../site/waters.js';

const UA = { 'User-Agent': 'FishermansFriend rain mapping (personal fishing conditions site)' };
const API = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/';
const START = process.env.START || '2024-01-01', END = process.env.END || new Date().toISOString().slice(0, 10);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function J(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(120000) }); if (r.ok) return r.json(); if (r.status !== 429 && r.status < 500) return null; } catch {}
    await sleep(3000 * (i + 1));
  }
  return null;
}
async function all(url) {
  const out = [];
  while (url) { const j = await J(url); if (!j) break; out.push(...(j.features || [])); url = (j.links || []).find(l => l.rel === 'next')?.href || null; await sleep(250); }
  return out;
}

// Big rivers from the tester feedback (New River at Radford is left out: Claytor Lake sits above it). Rain above a large dam is held by the reservoir, so for gauges below
// W. Kerr Scott Dam and Philpott Dam the watershed above the dam's own gauge is left out.
const RIVERS = /^(watauga|new|newwilson|newfoster|yadkinpat|yadkinelkin|yadkinsiloam|yadkinenon|yadkincollege|lowdan|pinehall|smitheden)$/;
const BELOW = { '02112250': '0211139110', '02115360': '0211139110', '02116500': '0211139110', '02074000': '02072000' };
const gauges = [...new Set(WATERS.filter(w => RIVERS.test(w.id) && w.usgs).map(w => w.usgs))];

function inRing(r, x, y) { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if ((b > y) != (d > y) && x < (c - a) * (y - b) / (d - b) + a) k = !k; } return k; }
function inBasin(fc, x, y) { for (const f of fc.features || []) { const g = f.geometry; const P = g.type == 'Polygon' ? [g.coordinates] : g.type == 'MultiPolygon' ? g.coordinates : []; for (const p of P) if (inRing(p[0], x, y) && !p.slice(1).some(h => inRing(h, x, y))) return true; } return false; }
const basin = async id => J(`https://api.water.usgs.gov/nldi/linked-data/nwissite/USGS-${id}/basin?f=json`);

// Active rain gauges (a reading in the last 2 days) in a box around the area.
const rainNow = (await all(API + 'latest-continuous/items?f=json&bbox=-83.2,34.8,-78.5,37.9&parameter_code=00045&limit=1000'))
  .filter(f => Date.now() - Date.parse(f.properties.time) < 2 * 864e5)
  .map(f => ({ id: f.properties.monitoring_location_id.replace(/^USGS-/, ''), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
console.error(`${rainNow.length} active rain gauges`);

const out = { built: new Date().toISOString().slice(0, 10), period: `${START} to ${END}`, method: 'Rain gauges inside the USGS NLDI basin of each river gauge (below large dams only). Travel time: median hours from the rain-weighted middle of the rain (72 hours before the peak, 0.5 in or more on average) to the flow peak, over past rises where daily mean flow at least doubled.', gauges: {} };
for (const g of gauges) {
  const B = await basin(g); if (!B) { console.error(g, 'no basin'); continue; }
  const X = BELOW[g] ? await basin(BELOW[g]) : null;
  const rg = rainNow.filter(r => r.id !== BELOW[g] && inBasin(B, r.lon, r.lat) && !(X && inBasin(X, r.lon, r.lat))).map(r => r.id);
  if (!rg.length) { out.gauges[g] = { rain: [], note: 'No active USGS rain gauge in the watershed' + (X ? ' below the dam' : '') }; console.error(g, 'none'); continue; }
  // Past storms: days when the river's daily mean flow at least doubled from the lowest of the 3 days before.
  const dq = (await all(API + 'daily/items?' + new URLSearchParams({ f: 'json', monitoring_location_id: 'USGS-' + g, parameter_code: '00060', statistic_id: '00003', time: `${START}/${END}`, properties: 'time,value', skipGeometry: 'true', limit: '10000' })))
    .map(f => [f.properties.time, Number(f.properties.value)]).filter(x => Number.isFinite(x[1])).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  let events = [], last = -1e9;
  for (let i = 3; i < dq.length; i++) { const t = Date.parse(dq[i][0]), lo = Math.min(dq[i - 1][1], dq[i - 2][1], dq[i - 3][1]); if (dq[i][1] >= 2 * lo && t - last > 5 * 864e5) { events.push(dq[i][0]); last = t; } }
  events = events.slice(-14);
  const lags = [];
  for (const d of events) {
    const t0 = new Date(Date.parse(d) - 3 * 864e5).toISOString().slice(0, 19) + 'Z', t1 = new Date(Date.parse(d) + 2 * 864e5).toISOString().slice(0, 19) + 'Z';
    const q = (ids, p) => all(API + 'continuous/items?' + new URLSearchParams({ f: 'json', monitoring_location_id: ids.map(x => 'USGS-' + x).join(','), parameter_code: p, time: `${t0}/${t1}`, properties: 'monitoring_location_id,time,value', skipGeometry: 'true', limit: '10000' }));
    const Q = (await q([g], '00060')).map(f => [Date.parse(f.properties.time), Number(f.properties.value)]).filter(x => Number.isFinite(x[1]));
    if (Q.length < 50) continue;
    const pk = Q.reduce((a, b) => (b[1] > a[1] ? b : a));
    const RR = await q(rg.slice(0, 20), '00045'), n = new Set(RR.map(f => f.properties.monitoring_location_id)).size;
    // Rain in the 72 hours before the peak, averaged over the gauges that reported.
    const R = RR.map(f => [Date.parse(f.properties.time), Number(f.properties.value)]).filter(x => Number.isFinite(x[1]) && x[1] > 0 && x[0] <= pk[0] && x[0] > pk[0] - 72 * 36e5);
    const tot = R.reduce((s, x) => s + x[1], 0);
    if (!n || tot / n < 0.5) continue; // not a rain-driven rise at these gauges
    const mid = R.reduce((s, x) => s + x[0] * x[1], 0) / tot;
    lags.push(+((pk[0] - mid) / 36e5).toFixed(1));
  }
  lags.sort((a, b) => a - b);
  const q = p => lags[Math.min(lags.length - 1, Math.floor(p * (lags.length - 1) + 0.5))];
  out.gauges[g] = { rain: rg, below_dam: BELOW[g] || undefined, storms: lags.length, lag_h: lags.length >= 3 ? { med: q(0.5), lo: q(0.25), hi: q(0.75) } : null, lags };
  console.error(g, rg.length, 'rain gauges;', events.length, 'storms;', 'lags', lags.join(' '));
}
// Main-stem gauge order on this site (from the USGS gauge locations): water id -> the site water whose gauge is
// next upstream on the same river. Used for "upstream gauge rising". Not across a large dam.
out.up = { new: 'sfnew', newwilson: 'sfnew', newfoster: 'new', yadkinelkin: 'yadkinkerr', yadkinenon: 'yadkinelkin', yadkincollege: 'yadkinenon', pinehall: 'lowdan', smitheden: 'smith' };
await writeFile(new URL('../site/data/rain.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
