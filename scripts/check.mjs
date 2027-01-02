// Weekly health check. Looks for dead USGS and FIMAN gauges, quiet river cameras, broken links and stale stocking data,
// and writes a Markdown report to check-report.md (and the Actions job summary).
// Exit code is 0 even when problems are found; the workflow reads the report and opens an issue.
// Optional env: USGS_API_KEY, SITE_URL (default: https:// plus the domain in site/CNAME).
import { readFile, writeFile, appendFile } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const D = JSON.parse(await readFile(new URL('site/data/waters.json', ROOT), 'utf8'));
const HTML = (await Promise.all(['index', 'admin'].map(p => readFile(new URL(`site/${p}.html`, ROOT), 'utf8')))).join('\n');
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
// USGS river cameras (cams in waters.json): flagged when USGS no longer lists the camera, hides it, or its newest
// photo is over 3 days old. The cards hide old photos on their own; this only reports a camera that has gone quiet.
const camUse = new Map();
for (const [id, c] of Object.entries(D.cams || {})) camUse.set(c.cam, (camUse.get(c.cam) || []).concat(id));
for (const [cam, used] of camUse) {
  try {
    const r = await fetch('https://api.waterdata.usgs.gov/nims/v0/cameras?returnFields=newestImageDT,hideCam&camId=' + encodeURIComponent(cam), { headers: h, signal: AbortSignal.timeout(30000) });
    const c = r.ok ? ((await r.json()) || [])[0] : null;
    if (!c) problems.gauges.push(`USGS camera ${cam}: not listed by USGS (HTTP ${r.status}). Used by ${used.join(', ')}.`);
    else if (c.hideCam) problems.gauges.push(`USGS camera ${cam}: USGS has hidden it, so the cards no longer show it. Used by ${used.join(', ')}.`);
    else if (!c.newestImageDT || Date.now() - Date.parse(c.newestImageDT) > 3 * DAY) problems.gauges.push(`USGS camera ${cam}: newest photo ${c.newestImageDT ? c.newestImageDT.slice(0, 10) : 'none'}. Used by ${used.join(', ')}.`);
  } catch (e) { problems.gauges.push(`USGS camera ${cam}: could not check (${e.message}).`); }
  await sleep(500);
}

// --- Links --------------------------------------------------------------------------------
// Every URL in waters.json and every external link in index.html and admin.html (which holds the source credits), each fetched once.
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
  else if (status === 403 && /(^|\.)(usgs\.gov|drivenc\.gov|deq\.virginia\.gov)$/.test(new URL(u).hostname)) {}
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

// --- Regulation class cross-check ----------------------------------------------------------
// Compares each trout water's class codes (nc_classes, va_classes) with the state layers near its pin,
// on the same stream name. Findings are for review: the NCWRC layer reflects the 2015-16 digest, so the
// current digest decides. Neither layer is used for regulation text.
problems.classes = [];
const NCL = 'https://gis11.services.ncdot.gov/arcgis/rest/services/NCDOTApp_ESM/NCDOT_WRCPMTWStreams/MapServer/0/query';
const VAL = 'https://services.dwr.virginia.gov/arcgis/rest/services/Public/StockedTroutWaters/FeatureServer/1/query';
const NCCODE = { 'Hatchery Supported Trout Waters': 'HS', 'Delayed Harvest Trout Waters': 'DH', 'Wild Trout Waters': 'WT', 'Wild Trout/Natural Bait Waters': 'WT', 'Catch and Release/Artificial Lures Only Trout Waters': 'CR', 'Catch and Release/Artificial Flies Only Trout Waters': 'CR', 'Special Regulation Trout Waters': 'SR' };
const km = (a, b, c, d) => { const r = x => x * Math.PI / 180; return 12742 * Math.asin(Math.sqrt(Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2)); };
// Stream key: the name without generic words, e.g. "Big Horse Creek" -> "big horse".
const key = n => String(n || '').toLowerCase().replace(/\b(creek|river|fork|prong|ck|cr|r|the|of|and|north|south|east|west|n|s|e|w|nf|sf|ef|wf|lake)\b\.?/g, ' ').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
async function near(url, w, nameField, extra) {
  const q = new URLSearchParams({ where: '1=1', outFields: nameField + ',' + extra, geometry: `${w.lon - 0.03},${w.lat - 0.03},${w.lon + 0.03},${w.lat + 0.03}`, geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', spatialRel: 'esriSpatialRelIntersects', returnGeometry: 'true', f: 'json' });
  const r = await fetch(url + '?' + q, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const wk = key(w.n);
  return ((await r.json()).features || []).filter(f => {
    const nk = key(f.attributes[nameField]); if (!nk || !wk.includes(nk.split(' ')[0])) return false;
    return (f.geometry.paths || []).some(p => p.some(([x, y]) => km(w.lat, w.lon, y, x) < 2));
  }).map(f => f.attributes);
}
let classChecked = 0;
// Lakes are not in the stream layers.
for (const w of D.waters.filter(w => w.k === 'trout' && !/\bLake\b/.test(w.n))) {
  const nc = (D.nc_classes || {})[w.id], va = (D.va_classes || {})[w.id];
  if (!nc && !va) continue;
  try {
    let site, layer, src;
    if (nc) {
      site = new Set(nc.filter(c => ['HS', 'DH', 'WT', 'CR', 'SR'].includes(c)));
      layer = new Set((await near(NCL, w, 'Displ_Name', 'FIRST_WRC_')).map(a => NCCODE[a.FIRST_WRC_]).filter(Boolean));
      src = 'NCWRC trout waters layer';
    } else {
      site = new Set(va.filter(c => ['A', 'B', 'C', 'DH', 'FF', 'SR', 'CR'].includes(c)).map(c => c === 'CR' ? 'SR' : c));
      layer = new Set((await near(VAL, w, 'Waterbody', 'Designation,StockSched')).flatMap(a => [['A', 'B', 'C'].includes(a.StockSched) ? a.StockSched : null, ['DH', 'FF', 'SR'].includes(a.Designation) ? a.Designation : null]).filter(Boolean));
      src = 'Virginia DWR stocked trout layer';
    }
    classChecked++;
    if (!layer.size) { problems.classes.push(`${w.id} (${w.n}): no ${src} reach with this name within 2 km of the pin. Check the pin or the name.`); continue; }
    const miss = [...site].filter(c => !layer.has(c)), extra = [...layer].filter(c => !site.has(c));
    if (miss.length || extra.length) problems.classes.push(`${w.id} (${w.n}): site has ${[...site].join(', ') || 'none'}; ${src} near the pin has ${[...layer].join(', ')}.${miss.length ? ' Not in the layer: ' + miss.join(', ') + '.' : ''}${extra.length ? ' Only in the layer: ' + extra.join(', ') + '.' : ''} Check the current ${nc ? 'NC digest' : 'Virginia DWR list'}.`);
  } catch (e) { problems.classes.push(`${w.id}: could not check (${e.message})`); }
  await sleep(250);
}

// --- Re-verification ------------------------------------------------------------------------
// A source checked more than 12 months ago is due for a fresh look.
for (const w of D.waters) for (const [k, p] of Object.entries(w.prov || {})) {
  const d = new Date(p.ver + 'T12:00:00'); d.setFullYear(d.getFullYear() + 1);
  if (d < new Date()) problems.classes.push(`${w.id} (${w.n}): ${k} source last checked ${p.ver}; due for re-verification${p.u ? ' at ' + p.u : ''}.`);
  // A temporary notice (closure, moved stocking) carries its own check date.
  else if (p.due && new Date(p.due + 'T12:00:00') < new Date()) problems.classes.push(`${w.id} (${w.n}): ${k} source holds a temporary notice to check again by ${p.due}${p.u ? ' at ' + p.u : ''}; update the card if it changed, then set ver and due.`);
}

// --- Pages ---------------------------------------------------------------------------------
// The live index.html and classic.html (the old layout, kept while Bill compares the two) load in a real browser past
// the password screen and draw their waters, with no page errors, so the old page cannot break unnoticed. Needs
// Playwright, which check.yml installs; without it the pages are listed to check by hand.
problems.pages = [];
let pagesChecked = 0;
{
  let pw = null;
  try { pw = await import('playwright'); } catch {}
  if (!pw) problems.manual.push('Playwright is not installed here, so index.html and classic.html were not loaded in a browser.');
  else {
    const hash = ((await readFile(new URL('site/gate.js', ROOT), 'utf8')).match(/PASSWORD_SHA256 = '([0-9a-f]{64})'/) || [])[1];
    const b = await pw.chromium.launch();
    // index.html opens on its map; its Today section (#today) lists every water at any screen size.
    for (const [page, sel] of [['#today', '#list .wrow'], ['classic.html', '#list article']]) {
      const ctx = await b.newContext({ userAgent: UA });
      await ctx.addInitScript(h => localStorage.setItem('ff-pass', h), hash);
      const p = await ctx.newPage(), errs = [];
      p.on('pageerror', e => errs.push(e.message));
      try {
        await p.goto(`${SITE}/${page}`, { waitUntil: 'load', timeout: 60000 });
        await p.waitForFunction(s => document.querySelectorAll(s).length >= 50, sel, { timeout: 30000 });
        pagesChecked++;
      } catch (e) { problems.pages.push(`${SITE}/${page}: did not draw its waters (${String(e.message).split('\n')[0]}).`); }
      if (errs.length) problems.pages.push(`${SITE}/${page}: page errors: ${errs.slice(0, 3).join(' | ')}`);
      await ctx.close();
    }
    await b.close();
  }
}

// --- Report -------------------------------------------------------------------------------
const sec = (title, list, empty) => `### ${title}\n\n${list.length ? list.map(x => '- ' + x).join('\n') : empty}\n`;
const count = problems.gauges.length + problems.links.length + problems.stocking.length + problems.classes.length + problems.pages.length;
const md = [
  `## Weekly data check, ${new Date().toISOString().slice(0, 10)}`,
  count ? `${count} problem(s) found.` : 'No problems found.',
  sec('Gauges', problems.gauges, `All ${gauges.size} gauges reported in the last 3 days${camUse.size ? `, and all ${camUse.size} river cameras posted photos` : ''}.`),
  sec('Broken links', problems.links, `All ${urls.size} links answered.`),
  sec('Pages', problems.pages, pagesChecked ? 'The new and old layouts both loaded and drew their waters.' : 'Not loaded in a browser this week (see Links to check by hand).'),
  sec('Links to check by hand', problems.manual, 'None.'),
  sec('Stocking data', problems.stocking, 'Stocking data is current.'),
  sec('Regulation class vs state layers (review against the current digest)', problems.classes, `All ${classChecked} trout waters with class codes match the state layers near their pins.`),
].join('\n\n');
await writeFile(new URL('check-report.md', ROOT), md + '\n');
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md + '\n');
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `problems=${count}\n`);
console.log(md);
