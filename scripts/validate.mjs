// Checks site/data/waters.json against site/data/waters.schema.json, then checks things
// a schema cannot: unique ids, references to real water ids and fly keys, regexes that
// compile, and pins inside the region. Run: npm run validate. Exits 1 on any error.
import { readFile } from 'node:fs/promises';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const load = async p => JSON.parse(await readFile(new URL(p, import.meta.url), 'utf8'));
const schema = await load('../site/data/waters.schema.json');
const d = await load('../site/data/waters.json');
const errors = [];

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
if (!ajv.validate(schema, d)) for (const e of ajv.errors) errors.push(`schema: ${e.instancePath || '/'} ${e.message}${e.params && e.params.additionalProperty ? ' (' + e.params.additionalProperty + ')' : ''}`);

const ids = new Set();
for (const w of d.waters || []) {
  if (ids.has(w.id)) errors.push(`duplicate water id: ${w.id}`);
  ids.add(w.id);
  for (const f of w.f || []) if (!d.flies[f]) errors.push(`${w.id}: unknown fly key "${f}"`);
  // About 100 miles around Winston-Salem (36.10, -80.24), with room for reaches that run past it.
  if (w.lat < 34.5 || w.lat > 37.8 || w.lon < -82.6 || w.lon > -78.2) errors.push(`${w.id}: pin ${w.lat},${w.lon} is outside the region`);
}
for (const sec of ['launches', 'launch_extra', 'floats', 'access', 'ranges', 'nc_classes', 'va_classes', 'nc_stock_match', 'va_stock_match'])
  for (const id of Object.keys(d[sec] || {})) if (!ids.has(id)) errors.push(`${sec}: "${id}" is not a water id`);
for (const sec of ['nc_stock_match', 'va_stock_match'])
  for (const [id, m] of Object.entries(d[sec] || {})) { try { new RegExp(m.stream.pattern, m.stream.flags); } catch (e) { errors.push(`${sec}.${id}: bad regex: ${e.message}`); } }
for (const [id, r] of Object.entries(d.ranges || {})) if (r.ideal && !(r.ideal[0] < r.ideal[1] && r.ideal[1] <= r.high)) errors.push(`ranges.${id}: expected ideal low < ideal high <= high`);
for (const [id, f] of Object.entries(d.floats || {})) if (f.max != null && f.min >= f.max) errors.push(`floats.${id}: min must be below max`);
for (const id of Object.keys(d.floats || {})) { const w = d.waters.find(x => x.id === id); if (w && !w.usgs) errors.push(`floats.${id}: water has no usgs gauge to compare with`); }
for (const id of Object.keys(d.ranges || {})) { const w = d.waters.find(x => x.id === id); if (w && !w.usgs && !w.gnote) errors.push(`ranges.${id}: water has no usgs gauge to compare with (set gnote to explain)`); }

if (errors.length) { console.error(errors.map(e => '✗ ' + e).join('\n')); console.error(`\n${errors.length} problem(s) in site/data/waters.json`); process.exit(1); }
console.log(`✓ waters.json is valid: ${ids.size} waters, schema v${d.schema_version}`);
