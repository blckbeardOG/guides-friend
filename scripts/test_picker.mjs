// Fixture tests for the "Pick a stream for me" rules (site/picker.js). Run: npm test (also run by validate).
import { spin, pool, explain } from '../site/picker.js';

const base = { k: 'trout', st: 'ok', sc: 3, why: [], fresh: true, rising: false, tempF: 50, roadClosed: false, rain: 10, tags: [], float: null, flow: 300, miles: null };
const mk = (id, o = {}) => ({ ...base, id, ...o });
const good = [mk('good1'), mk('good2', { sc: 4, tags: ['wild'] }), mk('good3', { k: 'warm', tempF: null, tags: ['float'], float: { min: 200, max: 1000 } }), mk('good4', { sc: 3, tags: ['stocked'] })];
const bad = [
  mk('blownout', { st: 'high', sc: 9 }),
  mk('rising', { rising: true, sc: 9 }),
  mk('toowarm', { tempF: 70, sc: 9 }),
  mk('stale', { fresh: false, sc: 9 }),
  mk('road', { roadClosed: true, sc: 9 }),
  mk('rainy', { rain: 80, sc: 9 }),
  mk('nodata', { st: null, sc: 9 }),
];
let fail = 0;
const t = (name, ok) => { if (!ok) { fail++; console.error('FAIL', name); } };

// 1. Excluded waters never come up in 1,000 spins.
const items = [...good, ...bad], seen = new Set(), got = new Set();
for (let i = 0; i < 1000; i++) { const r = spin(items, [], seen); t('spin returns a pick', !!r.pick); if (r.pick) got.add(r.pick.id); }
for (const b of bad) t(`never picks ${b.id}`, !got.has(b.id));
// 2. Styles return only matching waters.
for (let i = 0; i < 200; i++) {
  t('wild only', spin(items, ['wild']).pick.id === 'good2');
  t('warm only', spin(items, ['warm']).pick.k === 'warm');
  t('stocked only', spin(items, ['stocked']).pick.id === 'good4');
  t('float only in range', spin(items, ['float']).pick.id === 'good3');
}
t('float out of range gives no pick', !spin([mk('f', { float: { min: 500 }, flow: 300 })], ['float']).pick);
// 3. Empty pool explains and never falls back.
const storm = [mk('a', { st: 'high' }), mk('b', { st: 'high' }), mk('c', { rising: true })];
const r3 = spin(storm, []);
t('storm: no pick', !r3.pick);
t('storm: explains high water', /running high/.test(r3.reason));
t('no match explains', /No water/.test(explain(items, ['near'])));
// 4. No repeat until the pool is used up.
const P = pool(good, []), s4 = new Set(), order = [];
for (let i = 0; i < P.length; i++) order.push(spin(good, [], s4).pick.id);
t('no repeat within a cycle', new Set(order).size === P.length);
// Median cut: a low scorer is never drawn when better water exists.
const cut = [mk('top', { sc: 5 }), mk('mid', { sc: 4 }), mk('low', { sc: 1 })];
for (let i = 0; i < 300; i++) t('median cut', spin(cut).pick.id !== 'low');
// Low water only with Easy wading.
t('low excluded by default', !spin([mk('lo', { st: 'low' })]).pick);
t('low allowed with easy wading', spin([mk('lo', { st: 'low' })], ['wade']).pick.id === 'lo');

if (fail) { console.error(`${fail} picker test(s) failed`); process.exit(1); }
console.log('✓ picker tests pass (1,000 spins, no excluded water picked)');
