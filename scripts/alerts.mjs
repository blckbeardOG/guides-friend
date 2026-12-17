// Site alerts. Runs at the end of every deploy job (also when an earlier step failed).
// Opens or updates one GitHub issue labeled "site-alert" when something needs a person, and closes it
// once everything has recovered, so nobody has to watch the admin page.
// Alerts when: a data source has had no success for 2 hours, more than 2 gauged waters have no reading or one
// over 2 hours old, the update script did not finish, or the deploy failed on two runs in a row
// (single deploy failures are usually a transient GitHub Pages error and recover on the next run).
// Env: GH_TOKEN, GITHUB_REPOSITORY, DEPLOY_OUTCOME (steps.deployment.outcome), UPDATE_OUTCOME, GITHUB_RUN_ID.
import { readFile } from 'node:fs/promises';

const REPO = process.env.GITHUB_REPOSITORY;
const TOKEN = process.env.GH_TOKEN;
if (!REPO || !TOKEN) { console.log('alerts: no GITHUB_REPOSITORY or GH_TOKEN, skipping.'); process.exit(0); }
const LABEL = 'site-alert';
const HOURS = 2;
const STALE_MAX = 2;
const gh = async (path, opts = {}) => {
  const r = await fetch('https://api.github.com/' + path, { ...opts, headers: { Authorization: 'Bearer ' + TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'FishermansFriend alerts', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${opts.method || 'GET'} ${path}: HTTP ${r.status}`);
  return r.status === 204 ? null : r.json();
};

const problems = [];
let S = null;
try { S = JSON.parse(await readFile(new URL('../site/data/status.json', import.meta.url), 'utf8')); } catch {}
if (process.env.UPDATE_OUTCOME && process.env.UPDATE_OUTCOME !== 'success') problems.push(`The data update script did not finish (step outcome: ${process.env.UPDATE_OUTCOME}). Live data on the site is not refreshing.`);
if (S) {
  const now = Date.now();
  for (const [k, s] of Object.entries(S.sources || {})) {
    // Skip sources not tried this run: not configured, or cached and not due (stocking pages are fetched every 6 hours).
    if (k === 'Weekly check' || s.cached || !s.calls || /not configured/.test(s.result || '')) continue;
    const age = s.last_ok ? (now - Date.parse(s.last_ok)) / 3600e3 : Infinity;
    if (age > HOURS) problems.push(`**${k}**: no successful fetch ${s.last_ok ? 'since ' + s.last_ok.replace('T', ' ').slice(0, 16) + ' UTC' : 'on record'}${s.error ? ` (last error: ${s.error})` : ''}.`);
  }
  // A single failed fetch marks every gauge from that source stale while the last reading is minutes old,
  // so count a gauge only once its reading is over 2 hours old (or it has none at all).
  const bad = Object.entries(S.waters || {}).filter(([, w]) => (w.status === 'stale' && !(w.age_min < HOURS * 60)) || w.status === 'no reading');
  if (bad.length > STALE_MAX) problems.push(`**${bad.length} gauged waters** are stale or have no reading: ${bad.map(([id, w]) => `${w.n} (${w.usgs ? 'USGS ' + w.usgs : 'FIMAN ' + w.fiman}, ${w.status})`).join('; ')}.`);
}
if (process.env.DEPLOY_OUTCOME === 'failure') {
  // Count this run as a failure and look at the previous completed run of this workflow.
  let prevFailed = false;
  try {
    const runs = await gh(`repos/${REPO}/actions/workflows/deploy.yml/runs?status=completed&per_page=1`);
    prevFailed = !!(runs.workflow_runs[0] && runs.workflow_runs[0].conclusion === 'failure');
  } catch (e) { console.warn('alerts:', e.message); }
  if (prevFailed) problems.push(`**Deploy failed** on two runs in a row (latest: run ${process.env.GITHUB_RUN_ID}, step outcome ${process.env.DEPLOY_OUTCOME}). The site is not updating.`);
}

const open = (await gh(`repos/${REPO}/issues?labels=${LABEL}&state=open&per_page=1`))[0];
const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
if (problems.length) {
  const body = `Something on the site needs attention (checked ${stamp}). This issue updates itself every run and closes when everything recovers.\n\n${problems.map(p => '- ' + p).join('\n')}\n\nDetails: the site's Data health page (admin.html).`;
  if (!open) {
    await gh(`repos/${REPO}/issues`, { method: 'POST', body: JSON.stringify({ title: 'Site alert: ' + problems[0].replace(/\*\*/g, '').slice(0, 80), body, labels: [LABEL] }) });
    console.log(`alerts: opened issue (${problems.length} problems).`);
  } else {
    const was = (open.body || '').split('\n').filter(l => l.startsWith('- ')).map(l => l.replace(/since .*$/, '')).join('|');
    const is = problems.map(p => '- ' + p.replace(/since .*$/, '')).join('|');
    await gh(`repos/${REPO}/issues/${open.number}`, { method: 'PATCH', body: JSON.stringify({ body }) });
    if (was !== is) await gh(`repos/${REPO}/issues/${open.number}/comments`, { method: 'POST', body: JSON.stringify({ body: `Changed at ${stamp}:\n\n${problems.map(p => '- ' + p).join('\n')}` }) });
    console.log(`alerts: updated issue #${open.number} (${problems.length} problems).`);
  }
} else if (open) {
  await gh(`repos/${REPO}/issues/${open.number}/comments`, { method: 'POST', body: JSON.stringify({ body: `Recovered at ${stamp}: all sources fetched within ${HOURS} hours, gauges reporting, deploy working.` }) });
  await gh(`repos/${REPO}/issues/${open.number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) });
  console.log(`alerts: closed issue #${open.number}.`);
} else console.log('alerts: all clear.');
