// Fetches live river and weather data and writes site/data/conditions.json.
// Runs on a schedule in GitHub Actions. Optional env: USGS_API_KEY, NPS_API_KEY, DRIVENC_API_KEY.
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { WATERS, STOCKMATCH, VASTOCKMATCH, DATA } from '../site/waters.js';
import { VAPLAN_URL, parseVaPlan, plannedFor } from './va_plan.mjs';
import { warningsAt, zonesOf } from './nws_alerts.mjs';

const OUT = new URL('../site/data/conditions.json', import.meta.url);
// State from the county part of the area line (before the first " · "), as the page reads it: "Surry Co., NC · Virginia
// line to NC 89 bridge" is an NC water.
const stateOf = w => /\b(VA|Virginia)\b/.test(w.a.split(' · ')[0]) ? 'VA' : 'NC';
const UA = { 'User-Agent': 'GuidesFriend fishing conditions site', Accept: 'application/geo+json, application/json' };
// Gauge ids: plain numbers are USGS; an agency prefix such as VA087- (Virginia DEQ) is another agency's gauge in USGS Water Data, kept as is.
const mlid = x => (/-/.test(x) ? x : 'USGS-' + x);
const KEY = process.env.USGS_API_KEY;
const USGS = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items';

// Per-source health for the admin page (site/data/status.json). Never store URLs here: some carry API keys.
const SRC = {};
const HOSTS = [['api.waterdata.usgs.gov/nims', 'USGS cameras'], ['usgs-nims-images', 'USGS cameras'], ['api.waterdata.usgs.gov', 'USGS'], ['api.weather.gov/stations', 'NWS observations'], ['api.weather.gov/alerts', 'NWS alerts'], ['api.weather.gov', 'NWS'], ['spartagis.ncem.org', 'FIMAN'], ['developer.nps.gov', 'NPS'], ['drivenc.gov', 'DriveNC'], ['ncpaws.org', 'NC stocking'], ['ncwildlife.gov', 'NC DH schedule'], ['dwr.virginia.gov', 'VA stocking']];
const srcOf = url => (HOSTS.find(([h]) => url.includes(h)) || [, 'Other'])[1];
function track(name, ok, ms, err) {
  const s = SRC[name] ||= { calls: 0, failed: 0, ms_total: 0, ms_max: 0, last_ok: null, error: null };
  s.calls++; s.ms_total += ms; s.ms_max = Math.max(s.ms_max, ms);
  if (ok) s.last_ok = new Date().toISOString(); else { s.failed++; s.error = String(err).slice(0, 120); }
}
async function getJSON(url, headers = UA, tries = 3) {
  const name = srcOf(url);
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now();
    try {
      const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
      if (r.ok) { const j = await r.json(); track(name, true, Date.now() - t0); return j; }
      track(name, false, Date.now() - t0, 'HTTP ' + r.status);
      console.warn(url, r.status);
    } catch (e) { track(name, false, Date.now() - t0, e.message); console.warn(url, e.message); }
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  return null;
}
// A JPEG, as bytes, for the river camera photos. Anything else (or over 2 MB) counts as a failure.
async function getJPEG(url, tries = 2) {
  const name = srcOf(url);
  for (let i = 0; i < tries; i++) {
    const t0 = Date.now();
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA['User-Agent'] }, signal: AbortSignal.timeout(20000) });
      const b = r.ok && /^image\/jpeg/.test(r.headers.get('content-type') || '') ? Buffer.from(await r.arrayBuffer()) : null;
      if (b && b.length < 2e6) { track(name, true, Date.now() - t0); return b; }
      track(name, false, Date.now() - t0, r.ok ? 'not a JPEG under 2 MB' : 'HTTP ' + r.status);
      console.warn(url, r.ok ? 'not a JPEG under 2 MB' : r.status);
    } catch (e) { track(name, false, Date.now() - t0, e.message); console.warn(url, e.message); }
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  return null;
}
// Width and height from a JPEG's frame header (SOF markers C0 to CF, except C4 DHT, C8 JPG and CC DAC).
function jpegSize(b) {
  if (b[0] !== 0xFF || b[1] !== 0xD8) return null;
  for (let i = 2; i + 9 < b.length;) {
    if (b[i] !== 0xFF) return null;
    const m = b[i + 1];
    if (m === 0xFF) { i++; continue; }
    if (m === 0x01 || (m >= 0xD0 && m <= 0xD8)) { i += 2; continue; }
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

// Reads the latest value per gauge and parameter from the USGS OGC API.
// Parameters: 00060 flow (cfs), 00065 gauge height (ft), 00010 water temperature (C).
const PARAMS = ['00060', '00065', '00010'];
const MAXAGE = 24 * 3600e3;
function parseLatest(features) {
  const best = {};
  for (const f of features || []) {
    const p = f.properties || {};
    if (p.value == null || !p.monitoring_location_id) continue;
    const k = p.monitoring_location_id.replace(/^USGS-/, '') + '|' + p.parameter_code;
    if (!best[k] || String(p.time) > String(best[k].time)) best[k] = { value: Number(p.value), unit: p.unit_of_measure, time: p.time, site: k.split('|')[0] };
  }
  return best;
}
async function usgsBatch(ids) {
  const h = { ...UA };
  if (KEY) h['X-Api-Key'] = KEY;
  const out = {};
  // One request per chunk of gauges, all three parameters at once.
  for (let i = 0; i < ids.length; i += 12) {
    const chunk = ids.slice(i, i + 12);
    const q = new URLSearchParams({ f: 'json', limit: '1000', monitoring_location_id: chunk.map(mlid).join(','), parameter_code: PARAMS.join(',') });
    const j = await getJSON(USGS + '?' + q, h);
    Object.assign(out, parseLatest(j && j.features));
  }
  return out;
}
// Fallback: one gauge and parameter at a time.
async function usgsOne(site, param) {
  const q = new URLSearchParams({ f: 'json', monitoring_location_id: mlid(site), parameter_code: param });
  const h = { ...UA };
  if (KEY) h['X-Api-Key'] = KEY;
  const j = await getJSON(USGS + '?' + q, h);
  return parseLatest(j && j.features)[site + '|' + param] || null;
}

async function weather(w, cache) {
  const c = cache[w.id] || {};
  let { url, stations, zone, county } = c;
  // The points answer also gives the NWS forecast zone and county, which zone-based warnings (winter storms) list.
  if (!url || !stations || !zone) {
    const p = await getJSON(`https://api.weather.gov/points/${w.lat},${w.lon}`);
    url = (p && p.properties && p.properties.forecast) || url;
    stations = (p && p.properties && p.properties.observationStations) || stations;
    const z = zonesOf(p);
    zone = z.zone || zone; county = z.county || county;
    if (!url) return null;
  }
  const f = await getJSON(url);
  const per = (f && f.properties && f.properties.periods) || [];
  const elev = f && f.properties && f.properties.elevation && f.properties.elevation.value;
  let stn = c.stn;
  if (!stn && stations) {
    const sl = await getJSON(stations);
    const f0 = sl && sl.features && sl.features[0] && sl.features[0].properties;
    if (f0) stn = { id: f0.stationIdentifier, name: f0.name };
  }
  const base = { url, stations, zone: zone || null, county: county || null, stn, elev_m: elev != null ? Math.round(elev) : c.elev_m, wind: (await windHours(url)) || c.wind || null };
  if (!per.length) return base;
  return {
    ...base,
    periods: per.slice(0, 6).map(p => ({ name: p.name, temp: p.temperature, unit: p.temperatureUnit, wind: p.windSpeed + ' ' + p.windDirection, short: p.shortForecast, rain: p.probabilityOfPrecipitation && p.probabilityOfPrecipitation.value })),
  };
}

// Hourly wind forecast (speed, gust, direction) from the NWS gridpoint data behind the point forecast, for the next
// 12 hours, in mph. The page shows only the hour that covers the current time, so an old file never shows old wind.
// Gust is null when NWS gives none for that hour. One fetch per forecast grid cell per run.
const WIND = {};
const isoHours = d => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?)?$/.exec(d || ''); return m ? (+(m[1] || 0)) * 24 + (+(m[2] || 0)) : 0; };
function windHours(forecastUrl) {
  const grid = forecastUrl && forecastUrl.replace(/\/forecast$/, '');
  if (!grid || grid === forecastUrl) return null;
  WIND[grid] ??= (async () => {
    const g = await getJSON(grid);
    const P = g && g.properties;
    if (!P || !P.windSpeed) return null;
    const now = Math.floor(Date.now() / 3600e3) * 3600e3, end = now + 12 * 3600e3;
    const at = key => {
      const m = new Map(), S = P[key], kmh = S && /km_h/.test(S.uom || '');
      for (const v of (S && S.values) || []) {
        const [t, d] = v.validTime.split('/'), t0 = Date.parse(t), n = isoHours(d);
        for (let i = 0; i < n; i++) { const h = t0 + i * 3600e3; if (h >= now && h < end && v.value != null) m.set(h, kmh ? v.value / 1.609344 : v.value); }
      }
      return S && (kmh || key === 'windDirection') ? m : new Map();
    };
    const sp = at('windSpeed'), gu = at('windGust'), di = at('windDirection'), hours = [];
    for (let h = now; h < end; h += 3600e3) if (sp.has(h)) hours.push({ t: new Date(h).toISOString(), mph: Math.round(sp.get(h)), gust: gu.has(h) ? Math.round(gu.get(h)) : null, dir: di.has(h) ? Math.round(di.get(h)) : null });
    return hours.length ? { updated: P.updateTime || null, hours } : null;
  })();
  return WIND[grid];
}

// Estimated water temperature from air temperature, for streams with no water temperature gauge.
// Model and error: scripts/temp-calibration.md (fit by scripts/calibrate_temp.mjs on USGS daily water
// temperature and ERA5 air temperature, 41 free-flowing stream gauges, 2024-2025). Not for tailwaters or
// lakes, whose temperature the dam or the lake sets. Air temperature: the nearest NWS observation station.
// Air pressure at the nearest NWS observation station: the latest reading (barometricPressure, Pa, shown in inHg)
// and its change over about 3 hours. Only a reading from the last 3 hours is kept, so a stale value is never shown.
// Display only: it is not used in any ranking.
const PRES = {};
async function pressure(stn) {
  if (!stn || !stn.id) return null;
  PRES[stn.id] ??= (async () => {
    const start = new Date(Date.now() - 4.5 * 3600e3).toISOString().slice(0, 19) + 'Z';
    const j = await getJSON(`https://api.weather.gov/stations/${stn.id}/observations?start=${start}`, UA, 2);
    const P = ((j && j.features) || []).map(f => [Date.parse(f.properties.timestamp), f.properties.barometricPressure && f.properties.barometricPressure.value]).filter(x => x[1] != null).sort((a, b) => b[0] - a[0]);
    if (!P.length || Date.now() - P[0][0] > 3 * 3600e3) return null;
    const inHg = pa => pa / 3386.389, now = P[0];
    const then = P.filter(x => now[0] - x[0] >= 2.5 * 3600e3 && now[0] - x[0] <= 3.5 * 3600e3).sort((a, b) => Math.abs(now[0] - a[0] - 3 * 3600e3) - Math.abs(now[0] - b[0] - 3 * 3600e3))[0];
    return { value: +inHg(now[1]).toFixed(2), unit: 'inHg', time: new Date(now[0]).toISOString(), station: stn.id, name: stn.name, d3: then ? +(inHg(now[1]) - inHg(then[1])).toFixed(2) : null };
  })();
  return PRES[stn.id];
}
let CAL = null;
try { CAL = JSON.parse(await readFile(new URL('./temp-calibration.json', import.meta.url), 'utf8')); } catch {}
const noEstimate = w => (w.f || []).includes('tail') || /tailwater|below .*\bdam\b|\b(lake|reservoir|pond)\b/i.test(w.n + ' ' + (w.gproxy || ''));
const OBS = {};
async function airMeans(stationsUrl, stnCache) {
  let ids = stnCache;
  if (!ids) {
    const s = await getJSON(stationsUrl);
    ids = ((s && s.features) || []).slice(0, 3).map(f => f.properties && f.properties.stationIdentifier).filter(Boolean);
  }
  const start = new Date(Date.now() - 7.2 * 864e5).toISOString().slice(0, 19) + 'Z';
  for (const sid of ids.slice(0, 2)) {
    OBS[sid] ??= getJSON(`https://api.weather.gov/stations/${sid}/observations?start=${start}`, UA, 2).then(j =>
      ((j && j.features) || []).map(o => [Date.parse(o.properties.timestamp), o.properties.temperature && o.properties.temperature.value]).filter(x => x[1] != null));
    const T = await OBS[sid], now = Date.now();
    // Each mean needs at least one reading per 3 hours of its window, or the station is skipped.
    const avg = h => { const L = T.filter(x => now - x[0] <= h * 36e5).map(x => x[1]); return L.length >= h / 3 ? L.reduce((a, b) => a + b, 0) / L.length : null; };
    const A1 = avg(24), A3 = avg(72), A7 = avg(168);
    if (A1 != null && A3 != null && A7 != null) return { sid, ids, A1, A3, A7 };
  }
  return { ids };
}
async function tempEstimate(w, wx, old) {
  if (!CAL || !wx || !wx.stations || wx.elev_m == null || noEstimate(w)) return null;
  // Air means move slowly: recompute at most every 3 hours.
  if (old && old.time && Date.now() - Date.parse(old.time) < 3 * 36e5) return old;
  const m = await airMeans(wx.stations, old && old.stations_near);
  if (!m.sid) return null;
  const t = new Date(), doy = (t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5, a = 2 * Math.PI * doy / 365.25;
  const x = [1, m.A1, m.A3, m.A7, wx.elev_m * 3.28084 / 1000, Math.sin(a), Math.cos(a)];
  const c = Math.max(0, CAL.b.reduce((s, v, i) => s + v * x[i], 0));
  return { value: +c.toFixed(1), unit: 'degC', time: t.toISOString(), est: true, station: m.sid, stations_near: m.ids, elev_m: wx.elev_m, mae_f: CAL.mae_f };
}

let prev = {};
try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch {}
// Each Actions run starts from a fresh checkout, so read the last published data
// from the live site to keep stale fallbacks and cached forecast URLs between runs.
if (!prev.updated && process.env.PREV_URL) prev = (await getJSON(process.env.PREV_URL, UA, 1)) || {};
const cache = Object.fromEntries(Object.entries(prev.waters || {}).map(([k, v]) => [k, v.weather && v.weather.url && { url: v.weather.url, stations: v.weather.stations, zone: v.weather.zone, county: v.weather.county, stn: v.weather.stn, elev_m: v.weather.elev_m, wind: v.weather.wind }]).filter(e => e[1]));

const out = { updated: new Date().toISOString(), waters: {} };
const ids = [...new Set(WATERS.flatMap(w => [w.usgs, w.usgs2, ...((w.xg || []).map(x => x.id))]).filter(Boolean))];
const got = await usgsBatch(ids);
console.log(`Batch returned ${Object.keys(got).length} readings for ${ids.length} gauges.`);
async function reading(id, param) {
  if (got[id + '|' + param]) return got[id + '|' + param];
  // A gauge that does not report this parameter is normal; only retry flow one by one.
  if (param === '00060' && !Object.keys(got).some(k => k.startsWith(id + '|'))) return usgsOne(id, param);
  return null;
}
// NC Emergency Management FIMAN gauges (spartagis.ncem.org map service), for gauge height where no USGS gauge reports.
// FIMAN stores HYDRO_ALL_DATE as Eastern wall-clock time labeled as UTC (checked Dec 12, 2026: a 2:40 PM EST
// reading came back as 14:40Z). Convert it to a real UTC time.
function easternAsUtc(ms) {
  const d = new Date(ms);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(d).map(x => [x.type, x.value]));
  const off = Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ms;
  return new Date(ms - off).toISOString();
}
const fimanIds = [...new Set(WATERS.map(w => w.fiman).filter(Boolean))];
const fiman = {};
if (fimanIds.length) {
  const q = new URLSearchParams({ where: `SITE_ID IN (${fimanIds.map(i => `'${i}'`).join(',')})`, outFields: 'SITE_ID,HYDRO_ALL_STAGE,HYDRO_ALL_DATE,IN_SERVICE', returnGeometry: 'false', f: 'json' });
  const r = await getJSON('https://spartagis.ncem.org/arcgis/rest/services/FIMAN/GAGES_ALL/MapServer/0/query?' + q);
  for (const f of (r && r.features) || []) {
    const a = f.attributes || {};
    if (a.HYDRO_ALL_STAGE == null || !a.HYDRO_ALL_DATE) continue;
    fiman[a.SITE_ID] = { value: Number(a.HYDRO_ALL_STAGE), unit: 'ft', time: easternAsUtc(a.HYDRO_ALL_DATE), site: 'FIMAN-' + a.SITE_ID, src: 'fiman' };
  }
  console.log(`FIMAN returned ${Object.keys(fiman).length} of ${fimanIds.length} gauges.`);
}
for (const w of WATERS) {
  const o = {};
  if (w.fiman && !w.usgs) o.height = fiman[w.fiman] || null;
  if (w.usgs) {
    o.flow = await reading(w.usgs, '00060');
    o.height = await reading(w.usgs, '00065');
    o.temp = await reading(w.usgs, '00010');
  }
  if (w.usgs2) o.flow2 = await reading(w.usgs2, '00060');
  if (w.xg) o.xg = await Promise.all(w.xg.map(async x => ({ id: x.id, label: x.label, flow: await reading(x.id, '00060') })));
  o.weather = await weather(w, cache);
  // Keep the last good reading if a fetch failed this run, but only from the gauge the water uses now.
  const old = (prev.waters || {})[w.id] || {};
  const site = { flow: w.usgs, height: w.usgs || (w.fiman && 'FIMAN-' + w.fiman), temp: w.usgs, flow2: w.usgs2 };
  for (const k of ['flow', 'height', 'temp', 'flow2', 'weather']) {
    if (o[k] || !old[k]) continue;
    if (k !== 'weather' && (!site[k] || (old[k].site && old[k].site !== site[k]))) continue;
    o[k] = { ...old[k], stale: true };
  }
  o.pressure = await pressure(o.weather && o.weather.stn);
  if (!(o.temp && !o.temp.stale && Date.now() - Date.parse(o.temp.time) <= MAXAGE)) {
    const oe = old.temp_est && old.temp_est.station ? old.temp_est : null;
    o.temp_est = await tempEstimate(w, o.weather, oe);
  }
  // A reading more than 24 hours old is never current (USGS keeps serving the last value of a retired gauge).
  for (const r of [o.flow, o.height, o.temp, o.flow2, ...(o.xg || []).map(x => x.flow)]) if (r && r.time && Date.now() - Date.parse(r.time) > MAXAGE) r.stale = true;
  out.waters[w.id] = o;
}
// Rain in each big river's watershed, last 24 hours: USGS rain gauges (00045) that site/data/rain.json lists
// inside the watershed above the river gauge (built by scripts/build_rain.mjs).
{
  let RAIN = null;
  try { RAIN = JSON.parse(await readFile(new URL('../site/data/rain.json', import.meta.url), 'utf8')); } catch {}
  const ids = RAIN ? [...new Set(Object.values(RAIN.gauges).flatMap(g => g.rain || []))] : [];
  const tot = {}, seen = {};
  const since = new Date(Date.now() - 24 * 3600e3).toISOString().slice(0, 19) + 'Z';
  const h = { ...UA }; if (KEY) h['X-Api-Key'] = KEY;
  for (let i = 0; i < ids.length; i += 10) {
    const q = new URLSearchParams({ f: 'json', monitoring_location_id: ids.slice(i, i + 10).map(mlid).join(','), parameter_code: '00045', time: since + '/..', properties: 'monitoring_location_id,time,value', skipGeometry: 'true', limit: '10000' });
    const j = await getJSON('https://api.waterdata.usgs.gov/ogcapi/v1/collections/continuous/items?' + q, h, 2);
    for (const f of (j && j.features) || []) {
      const p = f.properties, k = p.monitoring_location_id.replace(/^USGS-/, ''), v = Number(p.value);
      if (!Number.isFinite(v)) continue;
      tot[k] = (tot[k] || 0) + v; seen[k] = Math.max(seen[k] || 0, Date.parse(p.time));
    }
  }
  const now = new Date().toISOString();
  for (const w of WATERS) {
    const g = RAIN && w.usgs && RAIN.gauges[w.usgs];
    // A gauge counts only if it reported in the last 3 hours, so a silent gauge is never read as "no rain".
    const got = g ? (g.rain || []).filter(id => seen[id] && Date.now() - seen[id] < 3 * 3600e3) : [];
    if (!got.length || !out.waters[w.id]) continue;
    const v = got.map(id => tot[id]);
    out.waters[w.id].rain24 = { mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2), max: +Math.max(...v).toFixed(2), n: got.length, of: g.rain.length, time: now };
  }
}
// River camera photos from the USGS National Imagery Management System (api.waterdata.usgs.gov/nims/v0; U.S. public
// domain, credit U.S. Geological Survey). For each camera named in waters.json `cams`, the newest photo is copied to
// site/data/cams/<cam>.jpg, so the card (and the picture its Share button makes) shows exactly the photo whose time
// it states. The cameras post every 15 minutes in daylight only. Like air pressure, a photo over 3 hours old is left
// out, and nothing is carried forward. A camera USGS marks hidden (hideCam) is never shown.
const CAMRES = { cams: 0, photos: 0 };
{
  const CAMS = DATA.cams || {}, NIMS = 'https://api.waterdata.usgs.gov/nims/v0/';
  const h = { ...UA }; if (KEY) h['X-Api-Key'] = KEY;
  const fresh3 = t => t && Date.now() - Date.parse(t) <= 3 * 3600e3;
  const ids = [...new Set(Object.values(CAMS).map(c => c.cam))], photo = {};
  CAMRES.cams = ids.length;
  if (ids.length) await mkdir(new URL('../site/data/cams/', import.meta.url), { recursive: true });
  for (const cam of ids) {
    const q = encodeURIComponent(cam);
    const m = ((await getJSON(NIMS + 'cameras?camId=' + q + '&returnFields=newestImageDT,smallDir,hideCam,camName,nwisId', h, 2)) || [])[0];
    if (!m || m.hideCam || !m.smallDir || !fresh3(m.newestImageDT)) continue;
    // The newest file name carries the photo's time (UTC): <cam>___2026-12-27T17-00-32Z.jpg
    const f = ((await getJSON(NIMS + 'listFiles?camId=' + q + '&limit=1', h, 2)) || [])[0];
    const t = typeof f === 'string' && /___(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)Z\.jpg$/.exec(f);
    const time = t && `${t[1]}T${t[2]}:${t[3]}:${t[4]}Z`;
    if (!fresh3(time)) continue;
    const img = await getJPEG(m.smallDir + f), size = img && jpegSize(img);
    if (!size) continue;
    await writeFile(new URL('../site/data/cams/' + cam + '.jpg', import.meta.url), img);
    photo[cam] = { time, file: 'data/cams/' + cam + '.jpg', url: m.smallDir + f, w: size.w, h: size.h, cam, name: m.camName || cam, site: m.nwisId || null };
  }
  for (const [id, c] of Object.entries(CAMS)) if (photo[c.cam] && out.waters[id]) out.waters[id].cam = photo[c.cam];
  CAMRES.photos = Object.keys(photo).length;
  if (ids.length) console.log(`USGS cameras: ${CAMRES.photos} of ${ids.length} cameras have a photo from the last 3 hours.`);
}
// NWS storm and flood warnings (api.weather.gov/alerts/active; no key): one request for NC and VA each run. A water gets
// a warning when the warning's polygon covers its pin, or, for warnings issued by zone, when its NWS forecast zone or
// county is listed (scripts/nws_alerts.mjs; tests in scripts/test_alerts.mjs). Only this run's answer is used: nothing
// is carried forward, and the page drops a warning at its end time even before the next run.
const ALERTRES = { checked: false, active: 0, waters: 0 };
{
  const j = await getJSON('https://api.weather.gov/alerts/active?area=NC,VA', UA, 2);
  if (j && Array.isArray(j.features)) {
    ALERTRES.checked = true; ALERTRES.active = j.features.length;
    for (const w of WATERS) {
      const o = out.waters[w.id], wx = (o && o.weather) || {};
      const a = o ? warningsAt(j.features, w, [wx.zone, wx.county].filter(Boolean)) : [];
      if (a.length) { o.alerts = a; ALERTRES.waters++; }
    }
    out.nws_alerts = { checked: new Date().toISOString(), source: 'https://api.weather.gov/alerts/active?area=NC,VA' };
    console.log(`NWS warnings: ${ALERTRES.waters} waters under a storm or flood warning (${ALERTRES.active} NWS alerts in effect in NC and VA).`);
  }
}
// NC trout stockings from the NCWRC Daily Trout Stockings page (public, reference use; robots.txt says ai-train=no,
// so this data is only displayed, never used for training). Fetched at most every 6 hours; history carried forward.
const NCSTOCK_URL = 'https://ncpaws.org/PAWS/Fish/Stocking/Schedule/OnlineSchedule.aspx';
const clean = h => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
function parseStockings(html) {
  const recs = [];
  let date = null;
  const DATE = /(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*-\s*[A-Za-z]+\s+\d{1,2},\s*\d{4}/;
  // Walk rows in page order; a date heading can sit inside a row or just before the table.
  for (const tok of html.match(new RegExp('<tr[\\s\\S]*?<\\/tr>|' + DATE.source, 'gi')) || []) {
    const tr = tok;
    const cells = (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/gi) || []).map(clean);
    const txt = cells.length ? cells.join(' ') : clean(tr);
    const m = txt.match(/(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s*-\s*([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);
    if (m && MONTHS.includes(m[1].toLowerCase())) {
      date = `${m[3]}-${String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
      continue;
    }
    if (date && cells.length >= 3 && cells[0] && !/^county/i.test(cells[0])) recs.push({ date, county: cells[0], stream: cells[1], cls: cells[2] });
  }
  return recs;
}
const oldStock = prev.stocking || {};
out.stocking = { fetched: oldStock.fetched || null, since: oldStock.since || new Date().toISOString().slice(0, 10), source: NCSTOCK_URL, hits: oldStock.hits || {} };
if (!oldStock.fetched || Date.now() - Date.parse(oldStock.fetched) > 6 * 3600e3) {
  try {
    const t0 = Date.now();
    const r = await fetch(NCSTOCK_URL, { headers: { 'User-Agent': 'FishermansFriend (personal fishing conditions site; reference use)' }, signal: AbortSignal.timeout(30000) });
    track('NC stocking', r.ok, Date.now() - t0, 'HTTP ' + r.status);
    if (r.ok) {
      const recs = parseStockings(await r.text());
      out.stocking.fetched = new Date().toISOString();
      console.log(`NC stocking page: ${recs.length} rows.`);
      for (const [id, m] of Object.entries(STOCKMATCH)) {
        const hits = recs.filter(x => [].concat(m.county).some(c => c.toLowerCase() === x.county.toLowerCase()) && m.stream.test(x.stream));
        const all = [...(out.stocking.hits[id] || []), ...hits];
        const seen = new Set();
        out.stocking.hits[id] = all.filter(x => { const k = x.date + x.stream; if (seen.has(k)) return false; seen.add(k); return true; })
          .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
      }
    } else console.warn('NC stocking page', r.status);
  } catch (e) { track('NC stocking', false, 30000, e.message); console.warn('NC stocking page', e.message); }
}

// Virginia trout stockings from the Virginia DWR stocking report, fetched at most every 6 hours. Matched by county and
// waterbody; history carried forward like NC. The page shows recent weeks by default and takes a date range. The first
// read of a season covers it from the October 1 that starts it (Virginia stocks from October; the season start is
// worked out, not fixed) to today, Virginia time; once stocking history holds that, reads cover the last 30 days, which
// also catches a stocking DWR posts late. stocking.va.season records the season read.
const VASTOCK_URL = 'https://dwr.virginia.gov/fishing/trout-stocking-schedule/';
const vaToday = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const VA_SEASON = `${+vaToday.slice(5, 7) >= 10 ? vaToday.slice(0, 4) : +vaToday.slice(0, 4) - 1}-10-01`;
const vaBackfill = (oldStock.va || {}).season !== VA_SEASON;
const vaFrom = vaBackfill ? VA_SEASON : [VA_SEASON, new Date(Date.parse(vaToday) - 30 * 864e5).toISOString().slice(0, 10)].sort()[1];
let vaBackfilled = false;
const longDay = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const VASTOCK_RANGE = VASTOCK_URL + '?' + new URLSearchParams({ start_date: longDay(vaFrom), end_date: longDay(vaToday) });
// The report's waterbody, without DWR's bracketed tags ("[National Forest Water]", "[ Delayed Harvest Water ]"), so a
// section such as "Cripple Creek (Collins Cove)" can be shown with the date.
const sectionName = s => String(s || '').replace(/\s*\[[^\]]*\]\s*/g, ' ').replace(/\s+/g, ' ').trim();
const vaNorm = c => c.replace(/\s+County$/i, '').replace(/^City of\s+/i, '').replace(/\s+City$/i, '').trim().toLowerCase();
out.stocking.va = { fetched: (oldStock.va || {}).fetched || null, since: (oldStock.va || {}).since || new Date().toISOString().slice(0, 10), source: VASTOCK_URL, ...((oldStock.va || {}).season ? { season: oldStock.va.season } : {}) };
if (!out.stocking.va.fetched || Date.now() - Date.parse(out.stocking.va.fetched) > 6 * 3600e3) {
  try {
    const t0 = Date.now();
    const r = await fetch(VASTOCK_RANGE, { headers: { 'User-Agent': 'FishermansFriend (personal fishing conditions site; reference use)' }, signal: AbortSignal.timeout(30000) });
    track('VA stocking', r.ok, Date.now() - t0, 'HTTP ' + r.status);
    if (r.ok) {
      const html = await r.text();
      const recs = [];
      for (const tr of html.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
        const cells = (tr.match(/<td[^>]*>[\s\S]*?<\/td>/gi) || []).map(clean);
        const m = cells[0] && cells[0].match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);
        if (!m || cells.length < 4 || !MONTHS.includes(m[1].toLowerCase()) || /^no stockings/i.test(cells[2])) continue;
        const date = `${m[3]}-${String(MONTHS.indexOf(m[1].toLowerCase()) + 1).padStart(2, '0')}-${m[2].padStart(2, '0')}`;
        recs.push({ date, county: cells[1], stream: cells[2], cls: 'Category ' + cells[3], st: 'VA' });
      }
      out.stocking.va.fetched = new Date().toISOString();
      out.stocking.va.season = VA_SEASON;
      vaBackfilled = vaBackfill;
      console.log(`VA stocking report since ${vaFrom}: ${recs.length} rows.`);
      for (const [id, m] of Object.entries(VASTOCKMATCH)) {
        const hits = recs.filter(x => [].concat(m.county).some(c => c.toLowerCase() === vaNorm(x.county)) && m.stream.test(x.stream));
        const seen = new Set();
        out.stocking.hits[id] = [...(out.stocking.hits[id] || []), ...hits]
          .filter(x => { const k = x.date + x.stream; if (seen.has(k)) return false; seen.add(k); return true; })
          .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
      }
    } else console.warn('VA stocking report', r.status);
  } catch (e) { track('VA stocking', false, 30000, e.message); console.warn('VA stocking report', e.message); }
}
// Virginia planned stockings from the DWR monthly trout stocking schedule (scripts/va_plan.mjs), fetched at most every
// 6 hours: up to 3 dates still ahead per water, matched like the daily report. Planned only: a planned date is never
// recorded as stocked (stocking history takes only the daily report above), and the page shows a date only while it is
// ahead and the schedule was read in the last 2 days.
{
  const old = (oldStock.va || {}).plan || {};
  out.stocking.va.plan = { fetched: old.fetched || null, source: VAPLAN_URL, next: old.next || {}, rows: old.rows || 0, skipped: old.skipped || 0 };
  if (!old.fetched || Date.now() - Date.parse(old.fetched) > 6 * 3600e3) {
    const t0 = Date.now();
    try {
      const r = await fetch(VAPLAN_URL, { headers: { 'User-Agent': 'FishermansFriend (personal fishing conditions site; reference use)' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const { rows, skipped } = parseVaPlan(await r.text());
      // No rows means the page changed its layout: count it as a failed fetch, so the admin page and alerts show it.
      track('VA stocking plan', rows.length > 0, Date.now() - t0, 'no schedule rows found (page layout changed?)');
      if (rows.length) {
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
        const next = {};
        for (const [id, m] of Object.entries(VASTOCKMATCH)) { const P = plannedFor(rows, m, today); if (P.length) next[id] = P; }
        out.stocking.va.plan = { fetched: new Date().toISOString(), source: VAPLAN_URL, next, rows: rows.length, skipped: skipped.length };
        console.log(`VA stocking schedule: ${rows.length} rows (${skipped.length} skipped: dated outside their month, moved with no new date, or no date); planned dates ahead for ${Object.keys(next).length} waters.`);
      } else console.warn('VA stocking schedule: no schedule rows found');
    } catch (e) { track('VA stocking plan', false, Date.now() - t0, e.message); console.warn('VA stocking schedule', e.message); }
  }
}
// --- Stocking history (site/data/stocking-history.json) -----------------------------------------
// Every stocking record seen, per water, so "last stocked" survives after the daily tables roll off.
// Carried forward from the live site run to run (like history.json). Sources: the stockings matched
// above, plus the NCWRC Delayed Harvest schedule table (CSV export; day numbers are days of the month
// named in the column header, confirmed by Bill 2026-12-14). Display only, never used for training.
const DH_PAGE = 'https://www.ncwildlife.gov/delayed-harvest-schedule';
// since: first day the site kept records (Bill: start from November 2026). Older stockings are not known here.
const stockHist = { updated: new Date().toISOString(), since: '2026-11-01', sources: {}, w: {}, unmatched: [] };
{
  let old = null;
  if (process.env.PREV_URL) old = await getJSON(process.env.PREV_URL.replace(/conditions\.json$/, 'stocking-history.json'), UA, 1);
  if (!old) try { old = JSON.parse(await readFile(new URL('../site/data/stocking-history.json', import.meta.url), 'utf8')); } catch {}
  old ||= {};
  Object.assign(stockHist.sources, old.sources || {});
  stockHist.unmatched = old.unmatched || [];
  const today = new Date().toISOString().slice(0, 10);
  // One record per date, source and section (n, the stream as the source names it). A record kept from before
  // sections were stored (no n) is the same stocking, and takes the name.
  const add = (id, r) => {
    if (!r.date || r.date > today) return; // never record a future date as stocked
    const L = stockHist.w[id] ||= [];
    const same = L.find(x => x.date === r.date && x.src === r.src && (!x.n || !r.n || x.n === r.n));
    if (!same) L.push(r); else if (r.n && !same.n) same.n = r.n;
  };
  for (const [id, L] of Object.entries(old.w || {})) for (const r of L) add(id, r);
  stockHist.sources.nc = { t: 'NCWRC daily trout stockings', u: NCSTOCK_URL };
  // Virginia records reach back to the start of the season read from DWR's report (since), earlier than the site's own
  // start for North Carolina. If the history carried forward does not reach back that far (it was lost), the next
  // run reads the whole season again.
  const vaSince = [(old.sources && old.sources.va && old.sources.va.since) || null, vaBackfilled ? VA_SEASON : null].filter(Boolean).sort()[0];
  stockHist.sources.va = { t: 'Virginia DWR trout stocking report', u: VASTOCK_URL, ...(vaSince ? { since: vaSince } : {}) };
  if (!vaSince || vaSince > VA_SEASON) delete out.stocking.va.season;
  for (const [id, L] of Object.entries(out.stocking.hits || {})) for (const h of L) add(id, { date: h.date, cls: h.cls, src: VASTOCKMATCH[id] ? 'va' : 'nc', ...(h.stream ? { n: sectionName(h.stream) } : {}) });
  const dh = stockHist.sources.dh;
  if (!dh || !dh.fetched || Date.now() - Date.parse(dh.fetched) > 24 * 3600e3) {
    const hdr = { 'User-Agent': 'FishermansFriend (personal fishing conditions site; reference use)' };
    const t0 = Date.now();
    try {
      const r = await fetch(DH_PAGE, { headers: hdr, signal: AbortSignal.timeout(30000) });
      track('NC DH schedule', r.ok, Date.now() - t0, 'HTTP ' + r.status);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const html = await r.text();
      const title = (html.match(/([A-Z][a-z]+)\s+(\d{4})\s+Delayed Harvest Schedule/) || []);
      const href = (html.match(/href="([^"]+\.csv[^"]*)"/i) || [])[1];
      if (!href || !MONTHS.includes((title[1] || '').toLowerCase())) throw new Error('schedule table or month not found');
      const t1 = Date.now();
      const c = await fetch(new URL(href.replace(/&amp;/g, '&'), DH_PAGE), { headers: hdr, signal: AbortSignal.timeout(30000) });
      track('NC DH schedule', c.ok, Date.now() - t1, 'CSV HTTP ' + c.status);
      if (!c.ok) throw new Error('CSV HTTP ' + c.status);
      const rows = (await c.text()).replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim()).map(l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"').trim()));
      const head = rows.shift().map(x => x.toLowerCase());
      const ci = head.indexOf('county'), si = head.indexOf('stream'), di = head.indexOf(title[1].toLowerCase());
      if (ci < 0 || si < 0 || di < 0) throw new Error('unexpected CSV columns: ' + head.join(','));
      const mm = String(MONTHS.indexOf(title[1].toLowerCase()) + 1).padStart(2, '0');
      const unmatched = [];
      let n = 0;
      for (const row of rows) {
        const county = row[ci], stream = row[si], day = parseInt(row[di], 10);
        if (!county || !stream || !(day >= 1 && day <= 31)) continue;
        const date = `${title[2]}-${mm}-${String(day).padStart(2, '0')}`;
        const ids = Object.entries(STOCKMATCH).filter(([, m]) => [].concat(m.county).some(x => x.toLowerCase() === county.toLowerCase()) && m.stream.test(stream)).map(([id]) => id);
        if (!ids.length) { unmatched.push(`${county}: ${stream}`); continue; }
        for (const id of ids) { add(id, { date, cls: 'Delayed Harvest', src: 'dh', n: sectionName(stream) }); n++; }
      }
      stockHist.sources.dh = { t: `NCWRC ${title[1]} ${title[2]} Delayed Harvest schedule`, u: DH_PAGE, fetched: new Date().toISOString() };
      stockHist.unmatched = unmatched;
      console.log(`DH schedule ${title[1]} ${title[2]}: ${rows.length} rows, ${n} matched, not on this site: ${unmatched.join('; ') || 'none'}.`);
    } catch (e) { track('NC DH schedule', false, Date.now() - t0, e.message); console.warn('DH schedule', e.message); }
  }
  for (const L of Object.values(stockHist.w)) L.sort((a, b) => b.date.localeCompare(a.date));
  await writeFile(new URL('../site/data/stocking-history.json', import.meta.url), JSON.stringify(stockHist));
  console.log(`Stocking history: ${Object.keys(stockHist.w).length} waters with records.`);
}

// Blue Ridge Parkway (NPS) alerts and park boundary. Only runs when the NPS_API_KEY secret is set
// (free key from https://www.nps.gov/subjects/developer/get-started.htm).
const NPS = process.env.NPS_API_KEY;
if (NPS) {
  const h = { 'X-Api-Key': NPS, 'User-Agent': UA['User-Agent'] };
  const a = await getJSON('https://developer.nps.gov/api/v1/alerts?parkCode=blri&limit=50', h, 2);
  if (a && Array.isArray(a.data)) {
    out.parkway = { alerts: a.data.map(x => ({ title: x.title, category: x.category, description: x.description, url: x.url, updated: x.lastIndexedDate })) };
    console.log(`NPS: ${out.parkway.alerts.length} Parkway alerts (API total ${a.total}).`);
  } else {
    console.warn('NPS alerts: no data', JSON.stringify(a).slice(0, 200));
    if (prev.parkway) out.parkway = { ...prev.parkway, stale: true };
  }
  // Park boundary: reuse the copy on the live site if there is one, else fetch it from NPS.
  const PW = new URL('../site/data/parkway.geojson', import.meta.url);
  const base = process.env.PREV_URL ? process.env.PREV_URL.replace(/conditions\.json$/, 'parkway.geojson') : null;
  let pw = base ? await getJSON(base, UA, 1) : null;
  if (!pw) pw = await getJSON('https://developer.nps.gov/api/v1/mapdata/parkboundaries/BLRI', h, 2);
  if (pw && (pw.type === 'Feature' || pw.type === 'FeatureCollection' || pw.geometry)) {
    const txt = JSON.stringify(pw);
    await writeFile(PW, txt);
    console.log(`NPS: Parkway boundary written (${pw.type}, ${Math.round(txt.length / 1024)} KB).`);
  } else console.warn('NPS boundary: none', JSON.stringify(pw).slice(0, 200));
}

// NCDOT DriveNC road closures near NC waters. Only runs when the DRIVENC_API_KEY secret is set.
// API: https://www.drivenc.gov/help/endpoint/event (developer key, 10 calls a minute; one call per run here).
// Keeps closures (full closures, or EventType "closures") within 8 km of a water's pin.
const DNC = process.env.DRIVENC_API_KEY;
if (DNC) {
  const ev = await getJSON('https://www.drivenc.gov/api/v2/get/event?format=json&key=' + encodeURIComponent(DNC), UA, 2);
  if (Array.isArray(ev)) {
    const kmTo = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371; };
    const closures = ev.filter(e => e && e.Latitude != null && e.Longitude != null && (e.IsFullClosure || e.EventType === 'closures'));
    const near = {};
    for (const w of WATERS) {
      if (stateOf(w) === 'VA') continue;
      const hits = closures.map(e => {
        const d = Math.min(kmTo(w.lat, w.lon, e.Latitude, e.Longitude), e.LatitudeSecondary != null ? kmTo(w.lat, w.lon, e.LatitudeSecondary, e.LongitudeSecondary) : Infinity);
        return { e, d };
      }).filter(x => x.d <= 8).sort((a, b) => a.d - b.d).slice(0, 5);
      if (hits.length) near[w.id] = hits.map(({ e, d }) => ({ road: e.RoadwayName || '', desc: e.Description || '', county: e.County || '', full: !!e.IsFullClosure, km: Math.round(d * 10) / 10, start: e.StartDate ? new Date(e.StartDate * 1000).toISOString() : null, end: e.PlannedEndDate ? new Date(e.PlannedEndDate * 1000).toISOString() : null, updated: e.LastUpdated ? new Date(e.LastUpdated * 1000).toISOString() : null }));
    }
    out.roads = { fetched: new Date().toISOString(), source: 'https://www.drivenc.gov/', near };
    console.log(`DriveNC: ${ev.length} events, ${closures.length} closures, ${Object.keys(near).length} waters with a closure within 8 km.`);
  } else console.warn('DriveNC: no event list returned.');
}

await writeFile(OUT, JSON.stringify(out, null, 1));
const n = Object.values(out.waters).filter(x => x.flow && !x.flow.stale).length;
const old = WATERS.filter(w => { const f = out.waters[w.id].flow; return f && f.time && Date.now() - Date.parse(f.time) > MAXAGE; }).map(w => `${w.id} (${w.usgs}, last ${out.waters[w.id].flow.time.slice(0, 10)})`);
if (old.length) console.warn('Flow older than 24 h: ' + old.join(', '));
const g = WATERS.filter(w => w.usgs).length;
const miss = WATERS.filter(w => w.usgs && !(out.waters[w.id].flow && !out.waters[w.id].flow.stale)).map(w => `${w.id} (${w.usgs})`);
if (miss.length) console.log('No live flow for: ' + miss.join(', '));
console.log(`Wrote conditions for ${WATERS.length} waters; ${n} of ${g} gauged waters have live flow.`);

// --- 48-hour history (site/data/history.json) for trend arrows and sparklines ------------------
// Hourly values for the last 48 hours: USGS flow (or gauge height where a water's range is in feet)
// from the USGS "continuous" collection; FIMAN gauge height accumulates run to run from the last
// published file. Format: { t0, step: 3600, w: { <id>: { u: 'cfs'|'ft', v: [48 values or null] } } }.
{
  const HOURS = 48, now = Math.floor(Date.now() / 3600e3) * 3600e3, t0 = now - (HOURS - 1) * 3600e3;
  const slot = t => Math.round((Date.parse(t) - t0) / 3600e3);
  const series = {}; // site|param -> array
  const want = WATERS.filter(w => w.usgs);
  const sites = [...new Set(want.map(w => w.usgs))];
  const h = { ...UA }; if (KEY) h['X-Api-Key'] = KEY;
  for (let i = 0; i < sites.length; i += 10) {
    for (const param of ['00060', '00065']) {
      const q = new URLSearchParams({ f: 'json', monitoring_location_id: sites.slice(i, i + 10).map(mlid).join(','), parameter_code: param, time: new Date(t0 - 1800e3).toISOString().slice(0, 19) + 'Z/..', properties: 'monitoring_location_id,time,value', skipGeometry: 'true', limit: '10000' });
      const j = await getJSON('https://api.waterdata.usgs.gov/ogcapi/v1/collections/continuous/items?' + q, h, 2);
      for (const f of (j && j.features) || []) {
        const p = f.properties, k = p.monitoring_location_id.replace(/^USGS-/, '') + '|' + param, n = slot(p.time), v = Number(p.value);
        if (n < 0 || n >= HOURS || !Number.isFinite(v)) continue;
        (series[k] ||= Array(HOURS).fill(null))[n] = v; // the last value in each hour wins (results are in time order)
      }
    }
  }
  let prevH = null;
  if (process.env.PREV_URL) prevH = await getJSON(process.env.PREV_URL.replace(/conditions\.json$/, 'history.json'), UA, 1);
  const hist = { t0: new Date(t0).toISOString(), step: 3600, w: {} };
  for (const w of WATERS) {
    const ft = (DATA.ranges || {})[w.id]?.unit === 'ft';
    let s = null, u = 'cfs';
    if (w.usgs) { s = series[w.usgs + '|' + (ft ? '00065' : '00060')] || (!ft && series[w.usgs + '|00065']); if (ft || !series[w.usgs + '|00060']) u = 'ft'; }
    else if (w.fiman) {
      u = 'ft'; s = Array(HOURS).fill(null);
      const old = prevH && prevH.w && prevH.w[w.id];
      if (old && old.u === 'ft') { const shift = Math.round((t0 - Date.parse(prevH.t0)) / 3600e3); old.v.forEach((v, i) => { const n = i - shift; if (n >= 0 && n < HOURS && v != null) s[n] = v; }); }
      const r = out.waters[w.id] && out.waters[w.id].height;
      if (r && !r.stale) { const n = slot(r.time); if (n >= 0 && n < HOURS) s[n] = r.value; }
    }
    if (s && s.filter(v => v != null).length >= 2) hist.w[w.id] = { u, v: s };
  }
  await writeFile(new URL('../site/data/history.json', import.meta.url), JSON.stringify(hist));
  console.log(`History: ${Object.keys(hist.w).length} waters with 48-hour series.`);
}

// --- Admin status file (site/data/status.json) ------------------------------------------------
// Data health only, for site/admin.html. Holds no keys or request URLs.
{
  let bands = {};
  try { bands = JSON.parse(await readFile(new URL('../site/data/bands.json', import.meta.url), 'utf8')).gauges || {}; } catch {}
  const RANGES = DATA.ranges || {};
  const age = r => r && r.time ? Math.round((Date.now() - Date.parse(r.time)) / 60000) : null;
  const waters = {};
  for (const w of WATERS) {
    const o = out.waters[w.id] || {}, r = o.flow || o.height;
    const gauged = !!(w.usgs || w.fiman);
    const status = !gauged ? 'no gauge' : !r ? 'no reading' : (r.stale || age(r) > 1440) ? 'stale' : 'live';
    const hits = (out.stocking && out.stocking.hits && out.stocking.hits[w.id]) || [];
    waters[w.id] = {
      n: w.n, a: w.a, k: w.k, st: stateOf(w), usgs: w.usgs || null, fiman: w.fiman || null, proxy: !!w.gproxy, status,
      tier: !gauged ? 'ref' : (RANGES[w.id] || (w.usgs && bands[w.usgs])) ? 'full' : 'gauge',
      flow: o.flow ? o.flow.value : null, height: o.height ? o.height.value : null, temp: o.temp ? o.temp.value : null, temp_est: o.temp_est ? o.temp_est.value : null,
      age_min: age(r), time: r ? r.time : null,
      range: RANGES[w.id] ? 'local' : (w.usgs && bands[w.usgs]) ? 'bands' : 'none',
      stocked: hits[0] ? hits[0].date : null,
      closures: ((out.roads && out.roads.near) || {})[w.id] ? out.roads.near[w.id].length : 0,
      note: w.gnote || null,
    };
  }
  // Open findings from the weekly check (the public "data-check" issue), so the admin page shows one list.
  let weekly = null;
  try {
    const repo = process.env.GITHUB_REPOSITORY || 'blckbeardOG/guides-friend';
    const t0 = Date.now();
    const r = await fetch(`https://api.github.com/repos/${repo}/issues?labels=data-check&state=open&per_page=1`, { headers: { 'User-Agent': 'FishermansFriend status', Accept: 'application/vnd.github+json', ...(process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {}) }, signal: AbortSignal.timeout(15000) });
    track('Weekly check', r.ok, Date.now() - t0, 'HTTP ' + r.status);
    if (r.ok) {
      const [i] = await r.json();
      weekly = i ? { url: i.html_url, updated: i.updated_at, items: (i.body || '').split('\n').filter(l => /^\s*[-*] /.test(l)).map(l => l.replace(/^\s*[-*] /, '').trim()).slice(0, 40) } : { url: null, items: [] };
    }
  } catch (e) { track('Weekly check', false, 15000, e.message); }
  const counts = {
    USGS: Object.keys(got).length + ' readings for ' + ids.length + ' gauges',
    FIMAN: Object.keys(fiman).length + ' of ' + fimanIds.length + ' gauges',
    NWS: Object.values(out.waters).filter(x => x.weather && x.weather.periods).length + ' of ' + WATERS.length + ' forecasts',
    'NWS observations': Object.values(out.waters).filter(x => x.temp_est).length + ' waters with an estimated water temperature (recomputed every 3 hours)',
    'NC stocking': out.stocking && out.stocking.fetched ? 'fetched ' + out.stocking.fetched : 'not fetched',
    'NC DH schedule': stockHist.sources.dh ? stockHist.sources.dh.t + (stockHist.unmatched.length ? '; not on this site: ' + stockHist.unmatched.join('; ') : '') : 'not fetched',
    'VA stocking': out.stocking && out.stocking.va && out.stocking.va.fetched ? 'fetched ' + out.stocking.va.fetched : 'not fetched',
    'VA stocking plan': (P => P && P.fetched ? `${Object.keys(P.next).length} waters with a planned date ahead; ${P.rows} schedule rows, ${P.skipped} skipped (dated outside their month, moved with no new date, or no date)` : 'not fetched')(out.stocking && out.stocking.va && out.stocking.va.plan),
    NPS: out.parkway ? (out.parkway.alerts || []).length + ' alerts' : 'not configured',
    DriveNC: out.roads ? Object.keys(out.roads.near).length + ' waters with closures' : 'not configured',
    'NWS alerts': ALERTRES.checked ? ALERTRES.waters + ' waters under a storm or flood warning (' + ALERTRES.active + ' NWS alerts in effect in NC and VA)' : 'not checked',
    'USGS cameras': CAMRES.cams ? CAMRES.photos + ' of ' + CAMRES.cams + ' cameras with a photo from the last 3 hours (they post in daylight only)' : 'none listed',
  };
  const sources = {};
  // Carry each source's last success forward from the previous run, so "no success for 2 hours" can be judged.
  let prevS = {};
  if (process.env.PREV_URL) { const j = await getJSON(process.env.PREV_URL.replace(/conditions\.json$/, 'status.json'), UA, 1); prevS = (j && j.sources) || {}; }
  const later = (a, b) => (!a ? b || null : !b ? a : a > b ? a : b);
  // Sources fetched less often than every run (stocking every 6 h, DH schedule daily) are skipped on most runs;
  // report their last successful fetch from the cached data instead of "never".
  const cachedAt = { 'NC stocking': out.stocking && out.stocking.fetched, 'VA stocking': out.stocking && out.stocking.va && out.stocking.va.fetched, 'VA stocking plan': out.stocking && out.stocking.va && out.stocking.va.plan && out.stocking.va.plan.fetched, 'NC DH schedule': stockHist.sources.dh && stockHist.sources.dh.fetched };
  for (const k of ['USGS', 'USGS cameras', 'FIMAN', 'NWS', 'NWS observations', 'NWS alerts', 'NC stocking', 'NC DH schedule', 'VA stocking', 'VA stocking plan', 'NPS', 'DriveNC', 'Weekly check']) {
    const s = SRC[k];
    sources[k] = s ? { calls: s.calls, failed: s.failed, ms_avg: Math.round(s.ms_total / s.calls), ms_max: s.ms_max, last_ok: later(s.last_ok || cachedAt[k], (prevS[k] || {}).last_ok), error: s.failed ? s.error : null, result: counts[k] || null }
      : { calls: 0, failed: 0, last_ok: later(cachedAt[k], (prevS[k] || {}).last_ok), error: null, cached: !!cachedAt[k], result: (cachedAt[k] ? 'cached, not due this run; ' : '') + (counts[k] || 'skipped this run') };
  }
  await writeFile(new URL('../site/data/status.json', import.meta.url), JSON.stringify({ updated: out.updated, finished: new Date().toISOString(), sources, waters, weekly, dh_unmatched: stockHist.unmatched || [] }, null, 1));
  console.log('Wrote status.json.');
}
