// Builds site/data/bands.json: "typical for this time of year" flow bands per USGS gauge and month,
// from USGS daily mean discharge (Water Data OGC API, collection "daily", parameter 00060, statistic 00003).
// For each month: p25, p60, p85 of every daily mean in that calendar month over the period below.
// Shown only for gauged waters with no entry in waters.json "ranges" (Bill's own numbers always win).
// Gauges of waters with a cfs range are built too, so the admin page can compare the range with history.
// Run by hand:  USGS_API_KEY=... node scripts/build_bands.mjs   (key optional, raises USGS limits)
// Gauges already in bands.json are kept and not fetched again; REBUILD=1 fetches every gauge.
import { readFile, writeFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const D = JSON.parse(await readFile(new URL('site/data/waters.json', ROOT), 'utf8'));
const START = '2011-10-01', END = '2026-09-30'; // water years 2012-2026
const h = { 'User-Agent': 'FishermansFriend band builder (personal fishing conditions site)', Accept: 'application/geo+json' };
if (process.env.USGS_API_KEY) h['X-Api-Key'] = process.env.USGS_API_KEY;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const want = new Map();
for (const w of D.waters) { const R = (D.ranges || {})[w.id]; if (w.usgs && (!R || R.unit !== 'ft')) want.set(w.usgs, (want.get(w.usgs) || []).concat(w.id)); }
let prev = { gauges: {} };
if (!process.env.REBUILD) try { prev = JSON.parse(await readFile(new URL('site/data/bands.json', ROOT), 'utf8')); } catch {}

function pct(a, p) { const i = (a.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return a[lo] + (a[hi] - a[lo]) * (i - lo); }
const round = x => x >= 100 ? Math.round(x) : Math.round(x * 10) / 10;

const out = { built: (!process.env.REBUILD && prev.built) || new Date().toISOString().slice(0, 10), updated: new Date().toISOString().slice(0, 10), period: `${START} to ${END}`, source: 'USGS daily mean discharge (api.waterdata.usgs.gov, collection daily, 00060 / 00003)', pcts: [25, 60, 85], gauges: {} };
for (const [site, ids] of want) {
  if (prev.gauges[site] && prev.period === out.period) { out.gauges[site] = prev.gauges[site]; continue; }
  const vals = [];
  let url = `https://api.waterdata.usgs.gov/ogcapi/v1/collections/daily/items?f=json&monitoring_location_id=USGS-${site}&parameter_code=00060&statistic_id=00003&time=${START}/${END}&properties=time,value&skipGeometry=true&limit=10000`;
  try {
    while (url) {
      let r;
      for (let t = 0; t < 4; t++) { r = await fetch(url, { headers: h, signal: AbortSignal.timeout(120000) }); if (r.status !== 429 && r.status < 500) break; await sleep(5000 * (t + 1)); }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      for (const f of j.features || []) { const v = Number(f.properties.value); if (f.properties.time && Number.isFinite(v) && v >= 0) vals.push([+f.properties.time.slice(5, 7), v]); }
      url = (j.links || []).find(l => l.rel === 'next')?.href || null;
      await sleep(400);
    }
  } catch (e) { console.warn(`${site}: ${e.message}`); continue; }
  const months = {};
  for (let m = 1; m <= 12; m++) {
    const a = vals.filter(x => x[0] === m).map(x => x[1]).sort((x, y) => x - y);
    if (a.length < 150) continue; // need about 5 years of that month
    months[m] = [pct(a, .25), pct(a, .60), pct(a, .85)].map(round);
  }
  console.log(`${site} (${ids.join(', ')}): ${vals.length} days, ${Object.keys(months).length} months`);
  if (Object.keys(months).length === 12) out.gauges[site] = { unit: 'cfs', days: vals.length, months };
}
await writeFile(new URL('site/data/bands.json', ROOT), JSON.stringify(out, null, 1) + '\n');
console.log(`Wrote bands for ${Object.keys(out.gauges).length} of ${want.size} gauges.`);
