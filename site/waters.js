// Loads the water data from data/waters.json, the single source of truth.
// To add or change a water, edit site/data/waters.json (schema: site/data/waters.schema.json),
// then run `npm run validate`. This file only turns the JSON into the names the page
// (index.html) and the updater (scripts/update.mjs) import. A mobile app can read
// data/waters.json and data/conditions.json directly.

const url = new URL('./data/waters.json', import.meta.url);
const D = typeof window === 'undefined'
  ? JSON.parse(await (await import('node:fs/promises')).readFile(url, 'utf8'))
  : await (await fetch(url, { cache: 'no-cache' })).json();

// Stock-match patterns are stored as { pattern, flags } because JSON has no regex type.
const rx = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { county: v.county, stream: new RegExp(v.stream.pattern, v.stream.flags) }]));

export const DATA = D;
// Area the site covers: { name, lat, lon, radius_mi, max_mi }. The one place to change it.
export const REGION = D.region;
// Great-circle distance in miles.
export const miles = (a, b, c, d) => { const r = x => x * Math.PI / 180; return 2 * 3958.8 * Math.asin(Math.sqrt(Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2)); };
export const SEASONS = D.seasons;
// Season index from a month (0 = January).
export const seasonOf = m => (m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3);
export const FLIES = D.flies;
export const NC_STOCK_NOTE = D.nc_stock_note;
export const WATERS = D.waters;
export const LAUNCHES = D.launches;
export const LAUNCH_SRC = D.launch_source;
export const LAUNCH_EXTRA = D.launch_extra;
export const LAUNCH_EASE = D.launch_ease;
export const FLOATS = D.floats;
export const ACCESS = D.access;
// USGS river camera per water id: { cam, where, src, ver }. The updater copies each camera's newest photo.
// Pages read it as DATA.cams. This export stays for copies of index.html cached before Dec 27, 2026 that import it.
export const CAMS = D.cams || {};
export const RANGES = D.ranges;
export const NCSIGNS = D.nc_signs;
export const CLASSES = D.nc_classes;
export const STOCKMATCH = rx(D.nc_stock_match);
export const VACLASS = D.va_classes;
export const VASTOCKMATCH = rx(D.va_stock_match);
