// "Pick a stream for me": the rules for who may be picked, and the weighted random draw.
// Pure functions on plain objects, so scripts/test_picker.mjs can test them with fixtures.
// Spec: planning/spec-pick-a-stream-randomizer.md. Each item:
//   { id, k: 'trout'|'warm', st: 'low'|'ok'|'mid'|'high'|null, sc, why: [..], fresh, rising, tempF, roadClosed,
//     rain (today's NWS chance, %), tags: [..], float: {min,max}|null, flow, miles (null unless Near me is on) }

export const STYLES = [
  ['trout', 'Trout'], ['warm', 'Smallmouth and warmwater'], ['wild', 'Wild trout'], ['stocked', 'Stocked trout'],
  ['float', 'Float or raft'], ['wade', 'Easy wading'], ['near', 'Close to me'],
];
export const NEAR_MI = 50; // "Close to me": straight-line miles, only offered when Near me is on

// Why an item can never be picked, whatever the styles. null = it may be picked.
export function blocked(x, styles = []) {
  if (!x.fresh || !x.st) return 'no current reading and range';
  if (x.st === 'high') return 'running high';
  if (x.st === 'low' && !styles.includes('wade')) return 'low';
  if (x.rising) return 'rising';
  if (x.k === 'trout' && x.tempF != null && x.tempF >= 68) return 'too warm for trout';
  if (x.roadClosed) return 'road closure nearby';
  if (x.rain != null && x.rain >= 60) return 'rain likely today';
  return null;
}

// Does the item match every chosen style?
export function matches(x, styles = []) {
  return styles.every(s =>
    s === 'trout' ? x.k === 'trout'
    : s === 'warm' ? x.k === 'warm'
    : s === 'wild' ? x.tags.includes('wild')
    : s === 'stocked' ? x.tags.includes('stocked') || x.tags.includes('dh')
    : s === 'float' ? !!x.float && x.flow != null && x.flow >= x.float.min && (!x.float.max || x.flow <= x.float.max)
    : s === 'wade' ? x.st === 'ok' || x.st === 'low'
    : s === 'near' ? x.miles != null && x.miles <= NEAR_MI
    : true);
}

// The pool: matching, unblocked items scoring at or above the pool's median, so a mediocre water is never drawn.
export function pool(items, styles = []) {
  const ok = items.filter(x => matches(x, styles) && !blocked(x, styles));
  if (!ok.length) return [];
  const s = ok.map(x => x.sc).sort((a, b) => a - b), med = s[Math.floor((s.length - 1) / 2)];
  return ok.filter(x => x.sc >= med);
}

// Weighted draw (weight grows with score), never repeating an id in `seen` until the pool is used up.
export function spin(items, styles = [], seen = new Set(), rnd = Math.random) {
  const P = pool(items, styles);
  if (!P.length) return { pick: null, reason: explain(items, styles) };
  let left = P.filter(x => !seen.has(x.id));
  if (!left.length) { for (const x of P) seen.delete(x.id); left = P; }
  const wt = x => Math.max(0.5, x.sc), tot = left.reduce((a, x) => a + wt(x), 0);
  let r = rnd() * tot, pick = left[left.length - 1];
  for (const x of left) { r -= wt(x); if (r < 0) { pick = x; break; } }
  seen.add(pick.id);
  return { pick, size: P.length };
}

// When nothing can be picked: which rule removed the waters that match the styles.
export function explain(items, styles = []) {
  const m = items.filter(x => matches(x, styles));
  if (!m.length) return styles.length ? 'No water on the site matches that style right now.' : 'No water has a current reading right now.';
  const n = {};
  for (const x of m) { const b = blocked(x, styles); if (b) n[b] = (n[b] || 0) + 1; }
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]);
  if (top.length && top[0][0] === 'running high' && top[0][1] >= m.length / 2) return 'Most waters are running high right now. Check back after flows drop.';
  return 'Nothing safe matches right now: ' + top.map(([k, v]) => `${v} ${k}`).join(', ') + '.';
}
