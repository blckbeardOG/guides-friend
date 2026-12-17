// Weekly health check. Looks for dead USGS and FIMAN gauges, broken links and stale stocking data,
// and writes a Markdown report to check-report.md (and the Actions job summary).
// Exit code is 0 even when problems are found; the workflow reads the report and opens an issue.
// Optional env: USGS_API_KEY, SITE_URL (default: https:// plus the domain in site/CNAME).
import { readFile, writeFile, appendFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const D = JSON.parse(await readFile(new URL('site/data/waters.json', ROOT), 'utf8'));
const HTML = await readFile(new URL('site/index.html', ROOT), 'utf8');
const SITE = (process.env.SITE_URL || 'https://' + (await readFile(new URL('site/CNAME', ROOT), 'utf8')).trim()).replace(/\/$/, '');
const UA = 'FishermansFriend weekly link check (personal fishing conditions site)';
const DAY = 864e5;
const problems = { gauges: [], links: [], manual: [], stocking: [] };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// --- Gauges -------------------------------------------------------------------------------
// A gauge is flagged when USGS returns no reading for it, or its newest reading is over 3 days old.
const gauges = new Map();
for (const w of D.waters) {
  if (w.usgs) gauges.set(w.usgs, (gauges.get(w.usgs) || []).concat(w.id));
  if (w.usgs2) gauges.set(w.usgs2, (gauges.get(w.usgs2) || []).concat(w.id + ' (2nd gauge)'));
  for (const x of w.xg || []) gauges.set(x.id, (gauges.get(x.id) || []).concat(w.id + ' (extra gauge)'));
}
const newest = {};
const ids = [...gauges.keys()];
const h = { 'User-Agent': UA, Accept: 'application/geo+json, application/json' };
if (process.env.USGS_API_KEY) h['X-Api-Key'] = process.env.USGS_API_KEY;
let usgsOk = true;
for (let i = 0; i < ids.length; i += 12) {
  const q = new URLSearchParams({ f: 'json', limit: '1000', monitoring_location_id: ids.slice(i, i + 12).map(x => (/-/.test(x) ? x : 'USGS-' + x)).join(','), parameter_code: '00060,00065,00010' });
  try {
    const r = await fetch('https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?' + q, { headers: h, signal: AbortSignal.timeout(30000) });
    if (!r.ok) { usgsOk = false; console.warn('USGS', r.status); continue; }
    for (const f of (await r.json()).features || []) {
      const p = f.properties || {};
      const id = String(p.monitoring_location_id || '').replace(/^USGS-/, '');
      if (p.value != null && (!newest[id] || p.time > newest[id])) newest[id] = p.time;
    }
  } catch (e) { usgsOk = false; console.warn('USGS', e.message); }
  await sleep(500);
}
if (usgsOk) for (const [id, used] of gauges) {
  const t = newest[id];
  if (!t) problems.gauges.push(`USGS ${id}: no current reading. Used by ${used.join(', ')}. [Gauge page](https://waterdata.usgs.gov/monitoring-location/${/-/.test(id) ? id : 'USGS-' + id}/)`);
  else if (Date.now() - Date.parse(t) > 3 * DAY) problems.gauges.push(`USGS ${id}: last reading ${t.slice(0, 10)}. Used by ${used.join(', ')}. [Gauge page](https://waterdata.usgs.gov/monitoring-location/${/-/.test(id) ? id : 'USGS-' + id}/)`);
}
else problems.gauges.push('The USGS API did not answer every request, so gauges were not checked this week.');
// NC Emergency Management FIMAN gauges (height only), flagged the same way.
const fim = new Map();
for (const w of D.waters) if (w.fiman) fim.set(w.fiman, (fim.get(w.fiman) || []).concat(w.id));
if (fim.size) {
  try {
    const q = new URLSearchParams({ where: `SITE_ID IN (${[...fim.keys()].map(i => `'${i}'`).join(',')})`, outFields: 'SITE_ID,HYDRO_ALL_DATE', returnGeometry: 'false', f: 'json' });
    const r = await fetch('https://spartagis.ncem.org/arcgis/rest/services/FIMAN/GAGES_ALL/MapServer/0/query?' + q, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    const t = Object.fromEntries(((await r.json()).features || []).map(f => [f.attributes.SITE_ID, f.attributes.HYDRO_ALL_DATE]));
    for (const [id, used] of fim) {
      if (!t[id]) problems.gauges.push(`FIMAN ${id}: no current reading. Used by ${used.join(', ')}.`);
      else if (Date.now() - t[id] > 3 * DAY + 5 * 3600e3) problems.gauges.push(`FIMAN ${id}: last reading ${new Date(t[id]).toISOString().slice(0, 10)}. Used by ${used.join(', ')}.`);
    }
  } catch (e) { problems.gauges.push('The FIMAN map service did not answer, so FIMAN gauges were not checked this week.'); }
}

// --- Links --------------------------------------------------------------------------------
// Every URL in waters.json and every external link in index.html, each fetched once.
const urls = new Set();
JSON.stringify(D, (k, v) => { if (typeof v === 'string' && /^https?:\/\//.test(v) && !k.startsWith('$')) urls.add(v); return v; });
for (const m of HTML.matchAll(/href="(https?:\/\/[^"]+)"/g)) if (!/fonts\.(googleapis|gstatic)/.test(m[1]) && !m[1].includes("${")) urls.add(m[1].replace(/&amp;/g, '&'));
for (const u of [...urls].sort()) {
  let status = 0, err = '';
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(u, { method, redirect: 'follow', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
      status = r.status;
      if (r.body) await r.body.cancel();
      if (r.ok) break;
    } catch (e) { err = e.cause ? e.cause.code || e.message : e.message; }
  }
  if (status >= 200 && status < 400) {}
  // These hosts answer automated requests with 403 but open normally in a browser; not worth a finding each week.
  else if (status === 403 && /(^|\.)(usgs\.gov|drivenc\.gov)$/.test(new URL(u).hostname)) {}
  else if ([401, 403, 405, 429].includes(status)) problems.manual.push(`${u} (HTTP ${status}, the site may block automated checks)`);
  else problems.links.push(`${u} (${status ? 'HTTP ' + status : err || 'no answer'})`);
  await sleep(300);
}

// --- Stocking -----------------------------------------------------------------------------
// Uses the live conditions.json, which carries the stocking history the updater has built.
let C = null;
try { const r = await fetch(SITE + '/data/conditions.json', { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) }); if (r.ok) C = await r.json(); } catch {}
if (!C) problems.stocking.push(`Could not read ${SITE}/data/conditions.json, so stocking was not checked.`);
else {
  const S = C.stocking || {};
  if (Date.now() - Date.parse(C.updated || 0) > DAY) problems.stocking.push(`conditions.json was last updated ${C.updated || 'never'}. The 30-minute update job may be failing.`);
  for (const [name, f, src] of [['NC stocking table', S.fetched, S.source], ['Virginia stocking report', (S.va || {}).fetched, (S.va || {}).source]])
    if (!f || Date.now() - Date.parse(f) > 2 * DAY) problems.stocking.push(`${name} last read ${f ? f.slice(0, 10) : 'never'} (it is read every 6 hours). Check the page layout at ${src}.`);
  // A matcher that never finds anything while the same state is stocking elsewhere may have a bad name or county.
  const hits = S.hits || {};
  const latest = id => ((hits[id] || [])[0] || {}).date;
  for (const [state, sec, since] of [['NC', 'nc_stock_match', S.since], ['VA', 'va_stock_match', (S.va || {}).since]]) {
    const ids = Object.keys(D[sec] || {});
    const active = ids.some(id => latest(id) && Date.now() - Date.parse(latest(id)) < 14 * DAY);
    if (!active || !since || Date.now() - Date.parse(since) < 60 * DAY) continue;
    const none = ids.filter(id => !latest(id));
    if (none.length) problems.stocking.push(`${state}: other waters were stocked in the last 2 weeks, but these have no stocking on record since ${since}: ${none.join(', ')}. Check their county and stream pattern in waters.json against the source table.`);
  }
}

// --- Report -------------------------------------------------------------------------------
const sec = (title, list, empty) => `### ${title}\n\n${list.length ? list.map(x => '- ' + x).join('\n') : empty}\n`;
const count = problems.gauges.length + problems.links.length + problems.stocking.length;
const md = [
  `## Weekly data check, ${new Date().toISOString().slice(0, 10)}`,
  count ? `${count} problem(s) found.` : 'No problems found.',
  sec('Gauges', problems.gauges, `All ${gauges.size} gauges reported in the last 3 days.`),
  sec('Broken links', problems.links, `All ${urls.size} links answered.`),
  sec('Links to check by hand', problems.manual, 'None.'),
  sec('Stocking data', problems.stocking, 'Stocking data is current.'),
].join('\n\n');
await writeFile(new URL('check-report.md', ROOT), md + '\n');
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n');
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `problems=${count}\n`);
console.log(md);
