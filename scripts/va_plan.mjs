// Virginia DWR monthly trout stocking schedule: planned stockings, read by scripts/update.mjs.
// Page: https://dwr.virginia.gov/fishing/trout/monthly-trout-stocking-schedule/ . One table per month, captioned
// "Trout stocking schedule for <Month YYYY>", with columns Date of stocking (MM/DD/YYYY), Stocked water and County.
// A moved stocking carries a note in the Stocked water cell, e.g. "Note: Rescheduled to 1/14", "Note: postponed to
// 11/5/26" or "Note: Postponed due to conditions".
// Rules (planned dates only; the daily stocking report says what was actually stocked):
//   - a note's new date wins over the date cell; a note that moves or cancels a stocking with no new date drops the row;
//   - a row whose date is outside its table's month and year is dropped (DWR typos such as 01/05/2026 in January 2027);
//   - a row with no date is dropped.
// Fixture tests: scripts/test_va_plan.mjs (run by npm run validate).

export const VAPLAN_URL = 'https://dwr.virginia.gov/fishing/trout/monthly-trout-stocking-schedule/';
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const ENT = { amp: '&', nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', quot: '"', apos: "'", lt: '<', gt: '>' };
const text = h => String(h || '').replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m).replace(/\s+/g, ' ').trim();
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
// Same county rule as the daily report's matcher in update.mjs: "Carroll County" and "City of Roanoke" -> "carroll", "roanoke".
export const countyKey = c => String(c || '').replace(/\s+County$/i, '').replace(/^City of\s+/i, '').replace(/\s+City$/i, '').trim().toLowerCase();

export function parseVaPlan(html) {
  const rows = [], skipped = [];
  for (const t of String(html).match(/<table[\s\S]*?<\/table>/gi) || []) {
    const cap = text((t.match(/<caption[^>]*>([\s\S]*?)<\/caption>/i) || [])[1]).match(/for\s+([A-Za-z]+)\s+(\d{4})/);
    if (!cap || !MONTHS.includes(cap[1].toLowerCase())) continue;
    const mon = MONTHS.indexOf(cap[1].toLowerCase()) + 1, yr = +cap[2];
    for (const tr of t.match(/<tr[\s\S]*?<\/tr>/gi) || []) {
      const td = tr.match(/<td[^>]*>[\s\S]*?<\/td>/gi) || [];
      if (td.length < 3) continue;
      const noteHtml = (td[1].match(/<p[^>]*>[\s\S]*?<\/p>/i) || [])[0] || '';
      const note = text(noteHtml).replace(/^Note:\s*/i, '');
      const stream = text(noteHtml ? td[1].replace(noteHtml, '') : td[1]), county = text(td[2]), cell = text(td[0]);
      const dm = cell.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const nm = note.match(/\b(?:to|until|on)\s+(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/i);
      let date = null;
      if (nm) {
        const m = +nm[1], d = +nm[2];
        const y = nm[3] ? (nm[3].length === 2 ? 2000 + +nm[3] : +nm[3]) : (m < mon ? yr + 1 : yr);
        date = iso(y, m, d);
      } else if (/postpon|reschedul|cancel/i.test(note)) { skipped.push({ why: 'moved with no new date', cell, stream, county }); continue; }
      else if (!dm) { skipped.push({ why: 'no date', cell, stream, county }); continue; }
      else if (+dm[1] !== mon || +dm[3] !== yr) { skipped.push({ why: 'date outside its month', cell, stream, county }); continue; }
      else date = iso(+dm[3], +dm[1], +dm[2]);
      if (isNaN(Date.parse(date + 'T12:00:00Z'))) { skipped.push({ why: 'bad date', cell, stream, county }); continue; }
      rows.push({ date, stream, county, ...(note ? { note } : {}) });
    }
  }
  return { rows, skipped };
}

// The planned stockings still ahead for one water (match: { county, stream } from va_stock_match), soonest first.
// today: YYYY-MM-DD in Virginia. Keeps at most `max` rows, so the page can drop a date once it has passed.
export function plannedFor(rows, match, today, max = 3) {
  const counties = [].concat(match.county).map(c => c.toLowerCase());
  const seen = new Set();
  return rows.filter(r => r.date >= today && counties.includes(countyKey(r.county)) && match.stream.test(r.stream))
    .sort((a, b) => a.date.localeCompare(b.date) || a.stream.localeCompare(b.stream))
    .filter(r => { const k = r.date + '|' + r.stream; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, max);
}
