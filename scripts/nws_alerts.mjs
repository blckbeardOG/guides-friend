// NWS storm and flood warnings at each water (api.weather.gov/alerts/active). Pure functions, so
// scripts/test_alerts.mjs can check them against fixtures; scripts/update.mjs does the fetching.

// Only warnings that mean get off the water or don't drive there: the four in the plan (Flood, Flash Flood, Severe
// Thunderstorm and Winter Storm warnings) plus Tornado, Ice Storm and Blizzard warnings. Watches, advisories and
// statements are never shown. The order is the order of priority on a card.
export const WARN_EVENTS = ['Tornado Warning', 'Flash Flood Warning', 'Severe Thunderstorm Warning', 'Flood Warning', 'Blizzard Warning', 'Ice Storm Warning', 'Winter Storm Warning'];

function inRing(r, x, y) {
  let k = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[i], [c, d] = r[j];
    if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) k = !k;
  }
  return k;
}
// True when a GeoJSON Polygon or MultiPolygon covers the point (holes excluded).
export function covers(g, lon, lat) {
  const P = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return P.some(p => p && p[0] && inRing(p[0], lon, lat) && !p.slice(1).some(h => inRing(h, lon, lat)));
}

// The NWS zone and county codes for a point, from api.weather.gov/points (forecastZone and county URLs end in the code).
export function zonesOf(points) {
  const p = (points && points.properties) || {};
  const code = u => (typeof u === 'string' && /\/([A-Z]{2}[CZ]\d{3})$/.exec(u) || [])[1] || null;
  return { zone: code(p.forecastZone), county: code(p.county) };
}

// Warnings in effect at a water: the warning's polygon covers the pin, or, for a warning with no polygon (issued by
// zone or county, as winter storm warnings are), the water's forecast zone or county is listed in it. Test messages,
// cancellations, all-clears and messages past their end are left out. One entry per event: the one that runs longest
// (no end time, which NWS gives river flood warnings "until further notice", counts as longest). Sorted by priority.
export function warningsAt(features, w, zones, now = Date.now()) {
  const by = {}, len = a => (a.ends ? Date.parse(a.ends) : Infinity);
  for (const f of features || []) {
    const p = (f && f.properties) || {};
    if (!WARN_EVENTS.includes(p.event) || p.status !== 'Actual' || p.messageType === 'Cancel' || p.response === 'AllClear') continue;
    if (!(Date.parse(p.ends || p.expires) > now)) continue;
    const hit = f.geometry ? covers(f.geometry, w.lon, w.lat) : ((p.geocode && p.geocode.UGC) || []).some(z => zones.includes(z));
    if (!hit) continue;
    const a = { event: p.event, onset: p.onset || p.effective || null, ends: p.ends || null, expires: p.expires || null, sender: p.senderName || null, id: p.id || null };
    if (!by[a.event] || len(a) > len(by[a.event])) by[a.event] = a;
  }
  return Object.values(by).sort((a, b) => WARN_EVENTS.indexOf(a.event) - WARN_EVENTS.indexOf(b.event));
}
