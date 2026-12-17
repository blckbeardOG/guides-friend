// One-time snapshot of every water as it stood before the provenance rule (Dec 2026).
// validate.mjs holds a water to the rule once it is new or its entry differs from this snapshot.
// Do not regenerate it to get past the check: remove ids from it as waters gain prov, and add none.
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const d = JSON.parse(await readFile(new URL('../site/data/waters.json', import.meta.url), 'utf8'));
export const hashWater = w => createHash('sha1').update(JSON.stringify(w)).digest('hex').slice(0, 12);
if (process.argv[1] && process.argv[1].endsWith('baseline.mjs')) {
  const out = Object.fromEntries(d.waters.filter(w => !w.prov).map(w => [w.id, hashWater(w)]));
  await writeFile(new URL('./baseline-waters.json', import.meta.url), JSON.stringify({ made: new Date().toISOString().slice(0, 10), note: 'Waters exempt from the prov rule until edited. Only remove entries.', w: out }, null, 1) + '\n');
  console.log(`Baseline: ${Object.keys(out).length} waters.`);
}
