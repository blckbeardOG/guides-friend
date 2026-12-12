// Fetches live river and weather data and writes site/data/conditions.json.
// Runs on a schedule in GitHub Actions. Optional env: USGS_API_KEY.
import { writeFile, readFile } from 'node:fs/promises';
import { WATERS } from '../site/waters.js';

const OUT = new URL('../site/data/conditions.json', import.meta.url);
const UA = { 'User-Agent': 'GuidesFriend fishing conditions site', Accept: 'application/geo+json, application/json' };
const KEY = process.env.USGS_API_KEY;
const USGS = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items';

async function getJSON(url, headers = UA, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
      console.warn(url, r.status);
    } catch (e) { console.warn(url, e.message); }
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  return null;
}

// Latest value for one gauge and parameter (00060 flow cfs, 00065 gauge height ft, 00010 water temp C).
async function usgs(site, param) {
  const q = new URLSearchParams({ f: 'json', monitoring_location_id: 'USGS-' + site, parameter_code: param });
  const h = { ...UA };
  if (KEY) h['X-Api-Key'] = KEY;
  const j = await getJSON(USGS + '?' + q, h);
  const feats = (j && j.features) || [];
  // Prefer the most recent reading if several time series come back.
  const best = feats.map(f => f.properties).filter(p => p && p.value != null)
    .sort((a, b) => String(b.time).localeCompare(String(a.time)))[0];
  return best ? { value: Number(best.value), unit: best.unit_of_measure, time: best.time } : null;
}

async function weather(w, cache) {
  let url = cache[w.id];
  if (!url) {
    const p = await getJSON(`https://api.weather.gov/points/${w.lat},${w.lon}`);
    url = p && p.properties && p.properties.forecast;
    if (!url) return null;
  }
  const f = await getJSON(url);
  const per = (f && f.properties && f.properties.periods) || [];
  if (!per.length) return { url };
  return {
    url,
    periods: per.slice(0, 4).map(p => ({ name: p.name, temp: p.temperature, unit: p.temperatureUnit, wind: p.windSpeed + ' ' + p.windDirection, short: p.shortForecast, rain: p.probabilityOfPrecipitation && p.probabilityOfPrecipitation.value })),
  };
}

let prev = {};
try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
// Each Actions run starts from a fresh checkout, so read the last published data
// from the live site to keep stale fallbacks and cached forecast URLs between runs.
if (!prev.updated && process.env.PREV_URL) prev = (await getJSON(process.env.PREV_URL, UA, 1)) || {};
const cache = Object.fromEntries(Object.entries(prev.waters || {}).map(([k, v]) => [k, v.weather && v.weather.url]).filter(e => e[1]));

const out = { updated: new Date().toISOString(), waters: {} };
for (const w of WATERS) {
  const o = {};
  if (w.usgs) {
    o.flow = await usgs(w.usgs, '00060');
    o.height = await usgs(w.usgs, '00065');
    o.temp = await usgs(w.usgs, '00010');
  }
  if (w.usgs2) o.flow2 = await usgs(w.usgs2, '00060');
  o.weather = await weather(w, cache);
  // Keep the last good reading if a fetch failed this run.
  const old = (prev.waters || {})[w.id] || {};
  for (const k of ['flow', 'height', 'temp', 'flow2', 'weather']) if (!o[k] && old[k]) o[k] = { ...old[k], stale: true };
  out.waters[w.id] = o;
}
await writeFile(OUT, JSON.stringify(out, null, 1));
const n = Object.values(out.waters).filter(x => x.flow && !x.flow.stale).length;
console.log(`Wrote conditions for ${WATERS.length} waters; ${n} live flow readings.`);
