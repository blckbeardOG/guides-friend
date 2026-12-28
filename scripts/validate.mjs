// Checks site/data/waters.json against site/data/waters.schema.json, then checks things
// a schema cannot: unique ids, references to real water ids and fly keys, regexes that
// compile, and pins inside the region. Run: npm run validate. Exits 1 on any error.
import { readFile } from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { hashWater } from './baseline.mjs';
import { createHash } from 'node:crypto';

const load = async p => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const schema = await load('../site/data/waters.schema.json');
const d = await load('../site/data/waters.json');
const errors = [];

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
if (!ajv.validate(schema, d)) for (const e of ajv.errors) errors.push(`schema: ${e.instancePath || '/'} ${e.message}${e.params && e.params.additionalProperty ? ' (' + e.params.additionalProperty + ')' : ''}`);

const R = d.region || {};
const miles = (a, b, c, e) => { const r = x => x * Math.PI / 180; return 2 * 3958.8 * Math.asin(Math.sqrt(Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(e - b) / 2) ** 2)); };
if (R.max_mi != null && R.radius_mi > R.max_mi) errors.push(`region: radius_mi ${R.radius_mi} is past max_mi ${R.max_mi}. Bill set the ceiling; ask him before widening.`);
// The page's static description text must name the same radius.
const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
for (const m of html.matchAll(/within (\d+) miles of/g)) if (+m[1] !== R.radius_mi) errors.push(`site/index.html says "within ${m[1]} miles"; region.radius_mi is ${R.radius_mi}`);
// The pages import the site's own modules as ./name.js?v=<first 8 hex digits of the file's SHA-256>, so a phone fetches
// the new copy after an update. Without it a browser can pair a new page with an old module from its cache (GitHub Pages
// lets browsers keep files 10 minutes), and a page importing a name the old copy lacks is blank (Dec 27, 2026).
const hash8 = async f => createHash('sha256').update((await readFile(new URL('../site/' + f, import.meta.url), 'utf8')).replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
// classic.html is the old layout, kept live while Bill compares the two: it must keep loading, so its imports are
// checked like the others, and every name a page imports must still be exported.
for (const page of ['index.html', 'classic.html', 'trip.html', 'admin.html']) {
  const src = await readFile(new URL('../site/' + page, import.meta.url), 'utf8');
  for (const m of src.matchAll(/(?:from|import)\s*\(?\s*['"]\.\/([\w-]+\.js)(?:\?v=([^'"]*))?['"]/g)) {
    const want = await hash8(m[1]);
    if (m[2] !== want) errors.push(`site/${page} imports ./${m[1]}${m[2] != null ? '?v=' + m[2] + ', but the file has changed' : ' with no version'}. Change it to ./${m[1]}?v=${want}, so phones fetch the new copy after an update instead of an old one.`);
  }
  for (const m of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"]\.\/([\w-]+\.js)/g)) {
    const mod = await import('../site/' + m[2]);
    for (const n of m[1].split(',').map(x => x.trim().split(/\s+as\s+/)[0]).filter(Boolean))
      if (!(n in mod)) errors.push(`site/${page} imports ${n} from ./${m[2]}, which no longer exports it, so that page would be blank. Read new data through DATA instead of renaming or removing an export.`);
  }
}
const ids = new Set();
for (const w of d.waters || []) {
  if (ids.has(w.id)) errors.push(`duplicate water id: ${w.id}`);
  ids.add(w.id);
  for (const f of w.f || []) if (!d.flies[f]) errors.push(`${w.id}: unknown fly key "${f}"`);
  // True distance from the region center. A water whose reach runs past the edge needs an edge note.
  const mi = miles(R.lat, R.lon, w.lat, w.lon);
  if (mi > R.radius_mi && !w.edge) errors.push(`${w.id}: pin is ${mi.toFixed(1)} miles from ${R.name}, past the ${R.radius_mi}-mile region`);
}
// Provenance: a new water, or one changed since the Dec 2026 snapshot, needs a label, source and date
// for its regulations and pin (and its gauge, when it has one). Older untouched waters are listed by the admin page instead.
const base = (await load('./baseline-waters.json')).w;
const today = new Date().toISOString().slice(0, 10);
let exempt = 0;
for (const w of d.waters || []) {
  if (base[w.id] && base[w.id] === hashWater(w)) { exempt++; continue; }
  const why = base[w.id] ? 'changed since the Dec 2026 snapshot' : 'new';
  const need = ['reg', 'pin'].concat(w.usgs || w.fiman ? ['gauge'] : []);
  for (const k of need) {
    const p = (w.prov || {})[k];
    if (!p) { errors.push(`${w.id} (${why}): prov.${k} missing. Give conf, a source (t, u) and the date checked (ver).`); continue; }
    if (p.conf === 'verified' && !p.u) errors.push(`${w.id}: prov.${k} is verified but has no source URL`);
  }
  for (const [k, p] of Object.entries(w.prov || {})) if (p.ver > today) errors.push(`${w.id}: prov.${k}.ver ${p.ver} is in the future`);
  const anyVerify = Object.values(w.prov || {}).some(p => p.conf === 'verify');
  if (w.prov && anyVerify !== (w.v === 1)) errors.push(`${w.id}: v ${w.v} but ${anyVerify ? 'a' : 'no'} prov part is "verify" (the Verify label shows when v is 1, so they must agree)`);
}
// Gauge rule for new or changed waters: a gauge, if set, must have reported in the last 30 days.
// Network trouble is a warning, not an error, so a service outage never blocks a deploy.
const warnings = [];
const checkG = (d.waters || []).filter(w => (w.usgs || w.fiman) && !(base[w.id] && base[w.id] === hashWater(w)));
const MONTH = 30 * 864e5, UA = { 'User-Agent': 'FishermansFriend data check' };
for (const w of checkG) {
  try {
    let t = null;
    if (w.usgs) {
      const id = /-/.test(w.usgs) ? w.usgs : 'USGS-' + w.usgs;
      const r = await fetch(`https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?f=json&monitoring_location_id=${id}&properties=time&skipGeometry=true`, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('USGS HTTP ' + r.status);
      t = ((await r.json()).features || []).map(f => f.properties.time).sort().pop() || null;
    } else {
      const q = new URLSearchParams({ where: `SITE_ID='${w.fiman}'`, outFields: 'HYDRO_ALL_DATE', returnGeometry: 'false', f: 'json' });
      const r = await fetch('https://spartagis.ncem.org/arcgis/rest/services/FIMAN/GAGES_ALL/MapServer/0/query?' + q, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('FIMAN HTTP ' + r.status);
      const a = ((await r.json()).features || [])[0];
      t = a && a.attributes.HYDRO_ALL_DATE ? new Date(a.attributes.HYDRO_ALL_DATE).toISOString() : null;
    }
    if (!t || Date.now() - Date.parse(t) > MONTH) errors.push(`${w.id}: gauge ${w.usgs || 'FIMAN ' + w.fiman} has ${t ? 'not reported since ' + t.slice(0, 10) : 'no readings'}. Remove it and set gnote, so the card says "no live gauge".`);
  } catch (e) { warnings.push(`${w.id}: could not check gauge (${e.message})`); }
}
for (const id of Object.keys(base)) if (!ids.has(id)) errors.push(`baseline-waters.json lists "${id}", which is not a water; remove it`);
for (const sec of ['launches', 'launch_extra', 'floats', 'access', 'cams', 'ranges', 'nc_classes', 'va_classes', 'nc_stock_match', 'va_stock_match'])
  for (const id of Object.keys(d[sec] || {})) if (!ids.has(id)) errors.push(`${sec}: "${id}" is not a water id`);
// Parkway and National Forest rules: ids are waters, sources exist, and the National Forest permit list matches the
// Virginia waters tagged National Forest in derived.json (a new Virginia forest water must be added to it).
{
  const PR = d.park_rules;
  if (PR) {
    for (const part of ['parkway', 'vanf']) for (const k of PR[part].src) if (!PR.src[k]) errors.push(`park_rules.${part}: source "${k}" is not in park_rules.src`);
    for (const id of Object.keys(PR.parkway.w)) if (!ids.has(id)) errors.push(`park_rules.parkway.w: "${id}" is not a water id`);
    const der = await load('../site/data/derived.json'), vaOf = w => /\b(VA|Virginia)\b/.test(w.a.split(' · ')[0]);
    const want = new Set(d.waters.filter(w => vaOf(w) && (der.forest || {})[w.id]).map(w => w.id)), have = new Set(PR.vanf.w);
    for (const id of have) if (!ids.has(id)) errors.push(`park_rules.vanf.w: "${id}" is not a water id`); else if (!want.has(id)) errors.push(`park_rules.vanf.w: "${id}" is not a Virginia water tagged National Forest in derived.json`);
    for (const id of want) if (!have.has(id)) errors.push(`park_rules.vanf.w: Virginia water "${id}" is tagged National Forest in derived.json; add it so its card shows the National Forest Permit`);
  }
}
for (const sec of ['nc_stock_match', 'va_stock_match'])
  for (const [id, m] of Object.entries(d[sec] || {})) { try { new RegExp(m.stream.pattern, m.stream.flags); } catch (e) { errors.push(`${sec}.${id}: bad regex: ${e.message}`); } }
for (const [id, r] of Object.entries(d.ranges || {})) if (r.ideal && !(r.ideal[0] < r.ideal[1] && r.ideal[1] <= r.high)) errors.push(`ranges.${id}: expected ideal low < ideal high <= high`);
for (const [id, f] of Object.entries(d.floats || {})) if (f.max != null && f.min >= f.max) errors.push(`floats.${id}: min must be below max`);
for (const id of Object.keys(d.floats || {})) { const w = d.waters.find(x => x.id === id); if (w && !w.usgs) errors.push(`floats.${id}: water has no usgs gauge to compare with`); }
for (const id of Object.keys(d.ranges || {})) { const w = d.waters.find(x => x.id === id); if (w && !w.usgs && !w.gnote) errors.push(`ranges.${id}: water has no usgs gauge to compare with (set gnote to explain)`); }

// NC hatch chart: every month in exactly one block, a row's months inside its block, and a row for every month
// (the card shows this month's rows on NC trout streams).
if (d.hatches) {
  const H = d.hatches, seen = {};
  for (const g of H.groups) for (const m of g.m) seen[m] = (seen[m] || 0) + 1;
  for (let m = 1; m <= 12; m++) {
    if (seen[m] !== 1) errors.push(`hatches: month ${m} is in ${seen[m] || 0} blocks; every month needs exactly one`);
    const g = H.groups.find(g => g.m.includes(m));
    if (g && !g.rows.some(r => !r.m || r.m.includes(m))) errors.push(`hatches: no row for month ${m}`);
  }
  for (const g of H.groups) for (const r of g.rows) if (r.m && r.m.some(m => !g.m.includes(m))) errors.push(`hatches: ${r.n} names a month outside its block (${g.m.join(', ')})`);
  if (H.src.ver > today) errors.push(`hatches.src.ver ${H.src.ver} is in the future`);
}
// Road crossings (site/data/crossings.json, built by scripts/build_crossings.py): keyed by water id, each a bridge or
// culvert with a road label and a point inside the region box.
{
  const X = await load('../site/data/crossings.json').catch(() => null);
  if (X) for (const [id, L] of Object.entries(X.w || {})) {
    if (!ids.has(id)) errors.push(`crossings.json: "${id}" is not a water id; rebuild with scripts/build_crossings.py`);
    for (const x of L) if (!x.r || !['bridge', 'culvert'].includes(x.t) || !(Math.abs(x.lat - d.region.lat) < 3 && Math.abs(x.lon - d.region.lon) < 3)) errors.push(`crossings.json: ${id} has a bad entry ${JSON.stringify(x)}`);
  }
}
if (warnings.length) console.warn(warnings.map(e => '! ' + e).join('\n'));
if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); console.error(`\n${errors.length} problem(s) in site/data/waters.json`); process.exit(1); }
console.log(exempt ? `(${exempt} older waters have no prov yet and are listed on the admin page)` : ''), console.log(`✓ waters.json is valid: ${ids.size} waters, schema v${d.schema_version}`);
