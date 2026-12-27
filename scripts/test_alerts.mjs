// Fixture tests for scripts/nws_alerts.mjs (which NWS warnings show on which water). Run by npm run validate.
import { warningsAt, covers, zonesOf, WARN_EVENTS } from './nws_alerts.mjs';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL ' + m); } };
const NOW = Date.parse('2026-12-27T18:00:00Z'), h = n => new Date(NOW + n * 36e5).toISOString();
// A square around the point (-81.0, 36.5), and the same square with a hole in its middle.
const sq = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r], [x - r, y - r]];
const box = { type: 'Polygon', coordinates: [sq(-81, 36.5, 0.1)] };
const holed = { type: 'MultiPolygon', coordinates: [[sq(-81, 36.5, 0.1), sq(-81, 36.5, 0.02)], [sq(-80, 36, 0.05)]] };
const al = (props, geometry = null) => ({ geometry, properties: { status: 'Actual', messageType: 'Alert', onset: h(0), expires: h(2), ends: h(2), senderName: 'NWS Blacksburg VA', id: 'urn:x:' + Math.random(), geocode: { UGC: [] }, ...props } });
const pin = { lon: -81.0, lat: 36.5 }, away = { lon: -81.5, lat: 36.5 }, zones = ['VAZ015', 'VAC077'];

ok(covers(box, -81, 36.5) && !covers(box, -81.5, 36.5), 'polygon covers its center and not a point outside');
ok(!covers(holed, -81, 36.5) && covers(holed, -81.05, 36.45) && covers(holed, -80, 36), 'MultiPolygon: hole excluded, both parts counted');
ok(JSON.stringify(zonesOf({ properties: { forecastZone: 'https://api.weather.gov/zones/forecast/NCZ033', county: 'https://api.weather.gov/zones/county/NCC189' } })) === '{"zone":"NCZ033","county":"NCC189"}', 'zone and county codes from a points answer');
ok(JSON.stringify(zonesOf(null)) === '{"zone":null,"county":null}', 'no points answer: no zones');

const F = [
  al({ event: 'Severe Thunderstorm Warning', geocode: { UGC: ['VAC077'] } }, box),
  al({ event: 'Flash Flood Warning', ends: h(4), expires: h(4), geocode: { UGC: ['VAC077'] } }, box),
  al({ event: 'Flood Watch', geocode: { UGC: ['VAZ015'] } }),
  al({ event: 'Wind Advisory', geocode: { UGC: ['VAZ015'] } }),
];
let r = warningsAt(F, pin, zones, NOW);
ok(r.map(a => a.event).join() === 'Flash Flood Warning,Severe Thunderstorm Warning', 'polygon warnings at the pin, sorted by priority; watches and advisories never shown');
ok(r[0].ends === h(4) && r[0].sender === 'NWS Blacksburg VA', 'end time and sender kept');
ok(warningsAt(F, away, zones, NOW).length === 0, 'a pin outside the polygon gets nothing, even in a listed zone');

// Zone and county warnings (no polygon)
r = warningsAt([al({ event: 'Winter Storm Warning', onset: h(5), ends: h(20), expires: h(8), geocode: { UGC: ['VAZ014', 'VAZ015'] } })], away, zones, NOW);
ok(r.length === 1 && r[0].onset === h(5) && r[0].ends === h(20), 'winter storm warning by forecast zone, with its later start kept');
ok(warningsAt([al({ event: 'Flood Warning', geocode: { UGC: ['VAC077'] } })], away, zones, NOW).length === 1, 'warning by county code');
ok(warningsAt([al({ event: 'Winter Storm Warning', geocode: { UGC: ['VAZ016'] } })], pin, zones, NOW).length === 0, 'other zones: nothing');
ok(warningsAt([al({ event: 'Winter Storm Warning', geocode: { UGC: ['VAZ015'] } })], pin, [], NOW).length === 0, 'water with no known zone: zone warnings cannot match');

// Messages that must never show
ok(warningsAt([al({ event: 'Tornado Warning', status: 'Test' }, box)], pin, zones, NOW).length === 0, 'test message ignored');
ok(warningsAt([al({ event: 'Tornado Warning', messageType: 'Cancel' }, box)], pin, zones, NOW).length === 0, 'cancellation ignored');
ok(warningsAt([al({ event: 'Severe Thunderstorm Warning', response: 'AllClear' }, box)], pin, zones, NOW).length === 0, 'all-clear ignored');
ok(warningsAt([al({ event: 'Severe Thunderstorm Warning', ends: h(-0.1), expires: h(-0.1) }, box)], pin, zones, NOW).length === 0, 'ended warning ignored');
ok(warningsAt([al({ event: 'Flood Warning', ends: null, expires: h(-1) }, box)], pin, zones, NOW).length === 0, 'until further notice, but the message expired: ignored');

// One entry per event: the one that runs longest; no end time (until further notice) counts as longest
r = warningsAt([al({ event: 'Flood Warning', ends: h(3) }, box), al({ event: 'Flood Warning', ends: null, expires: h(6) }, box), al({ event: 'Flood Warning', ends: h(9) }, box)], pin, zones, NOW);
ok(r.length === 1 && r[0].ends === null && r[0].expires === h(6), 'two flood warnings: the one until further notice is kept');
r = warningsAt([al({ event: 'Flood Warning', ends: h(3) }, box), al({ event: 'Flood Warning', ends: h(9), expires: h(9) }, box)], pin, zones, NOW);
ok(r.length === 1 && r[0].ends === h(9), 'two flood warnings: the later end is kept');

ok(WARN_EVENTS.length === 7 && WARN_EVENTS[0] === 'Tornado Warning', 'event list');

if (fails) { console.error(fails + ' alert test(s) failed'); process.exit(1); }
console.log('✓ NWS warning tests pass');
