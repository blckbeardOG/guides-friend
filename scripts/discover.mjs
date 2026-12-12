// One-off discovery: lists USGS stream gauges with live flow in the given HUC-8 basins.
// Run by .github/workflows/discover.yml; results are printed to the job log.
const KEY = process.env.USGS_API_KEY;
const HUCS = (process.env.HUCS || '03040101,05050001,03010103,03010101,03010102,03010104').split(',');
const BASE = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/';
const H = { 'User-Agent': 'FishermansFriend discovery', Accept: 'application/geo+json, application/json' };
if (KEY) H['X-Api-Key'] = KEY;

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: H, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.json();
      console.log('HTTP', r.status, url.slice(0, 160));
    } catch (e) { console.log('ERR', e.message, url.slice(0, 160)); }
    await new Promise(r => setTimeout(r, 2000 * (i + 1)));
  }
  return null;
}

for (const huc of HUCS) {
  console.log(`\n=== HUC ${huc} ===`);
  // Gauges currently reporting discharge (00060).
  const j = await get(`${BASE}latest-continuous/items?f=json&parameter_code=00060&hydrologic_unit_code=${huc}&limit=500`);
  const seen = new Map();
  for (const f of (j && j.features) || []) {
    const p = f.properties || {};
    const id = p.monitoring_location_id;
    if (!seen.has(id)) seen.set(id, { id, p, g: f.geometry && f.geometry.coordinates });
  }
  console.log(`${seen.size} gauges with live discharge`);
  for (const { id, p, g } of seen.values()) {
    console.log(['GAUGE', huc, id, p.monitoring_location_name, g ? `${g[1].toFixed(4)},${g[0].toFixed(4)}` : '', p.county_name || p.county_code || '', p.state_name || p.state_code || '', p.value, p.unit_of_measure, p.time].join(' | '));
  }
  // Also ask the monitoring-locations collection by HUC for stream sites.
  const m = await get(`${BASE}monitoring-locations/items?f=json&hydrologic_unit_code=${huc}&site_type_code=ST&limit=500`);
  const ms = (m && m.features) || [];
  console.log(`${ms.length} stream sites in monitoring-locations`);
  for (const f of ms) {
    const p = f.properties || {}, g = f.geometry && f.geometry.coordinates;
    if (!seen.has(p.monitoring_location_id || p.id)) console.log(['SITE', huc, p.id || p.monitoring_location_id, p.monitoring_location_name, g ? `${g[1].toFixed(4)},${g[0].toFixed(4)}` : '', p.county_name || '', p.state_name || ''].join(' | '));
  }
}

// Check the station IDs a person supplied.
const CHECK = (process.env.CHECK || '').split(',').filter(Boolean);
if (CHECK.length) console.log('\n=== Supplied station IDs ===');
for (const id of CHECK) {
  const j = await get(`${BASE}monitoring-locations/items/USGS-${id}?f=json`);
  const p = (j && j.properties) || {}, g = j && j.geometry && j.geometry.coordinates;
  console.log(['CHECK', id, p.monitoring_location_name || 'NOT FOUND', g ? `${g[1].toFixed(4)},${g[0].toFixed(4)}` : '', p.county_name || '', p.state_name || '', p.hydrologic_unit_code || ''].join(' | '));
}
