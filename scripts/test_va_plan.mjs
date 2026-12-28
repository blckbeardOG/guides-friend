// Fixture tests for scripts/va_plan.mjs (Virginia DWR monthly trout stocking schedule). Run by npm run validate.
// The fixture copies the page's markup, including its notes, a DWR year typo and a moved stocking with no date.
import { parseVaPlan, plannedFor, countyKey } from './va_plan.mjs';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL ' + m); } };
const row = (date, water, county, note) => `<tr><td data-label="Date of stocking">${date}</td><td data-label="Stocked water">${water}${note ? `<p class="trout-stockings__notes"><strong>Note:</strong> ${note}</p>` : ''}</td><td data-label="County">${county}</td></tr>`;
const table = (cap, rows) => `<table><caption>Trout stocking schedule for ${cap}</caption><thead><tr><th>Date of stocking</th><th>Stocked water</th><th>County</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
const html = '<html><body>' +
  table('January 2027', [
    row('01/04/2027', 'Glade Creek', 'Roanoke County'),
    row('01/05/2026', 'Pedlar River (Below Dam) &#8211; DH', 'Amherst County'),            // DWR typo: year outside the table
    row('01/14/2027', 'Accotink Creek &#8211; DH', 'Fairfax County', 'Rescheduled to 1/14'),
    row('01/19/2027', 'Smith River (Dam)', 'Henry County'),
    row('01/19/2027', 'Smith River (Lower)', 'Henry County'),
    row('01/12/2027', 'Piney River (S. Fork &#038; Proper) &#8211; NSF', 'Amherst County'),
  ]) +
  table('December 2026', [
    row('', 'Paddy Run', 'Frederick County', 'Postponed due to conditions'),                 // moved, no new date
    row('12/30/2026', 'Tye River', 'Nelson County', 'postponed until further notice'),       // moved, no new date, date cell kept
    row('12/29/2026', 'Roanoke River (City)', 'City of Roanoke', 'postponed to 1/13'),       // moved into next year
    row('', 'South River [Greene]', 'Greene County'),                                        // no date
    row('12/02/2026', 'Big Wilson Creek', 'Grayson County'),
  ]) +
  table('November 2026', [row('11/05/2026', 'Mill Creek [Rockbridge County]', 'Rockbridge County', 'postponed to 11/5/26')]) +
  '<table><caption>Something else</caption>' + row('01/01/2027', 'Not a schedule', 'Nowhere County') + '</table></body></html>';

const { rows, skipped } = parseVaPlan(html);
const get = s => rows.find(r => r.stream === s);
ok(rows.length === 8, `8 rows kept, got ${rows.length}: ${rows.map(r => r.stream).join('; ')}`);
ok(skipped.length === 4, `4 rows skipped, got ${skipped.length}: ${skipped.map(s => s.why + ' ' + s.stream).join('; ')}`);
ok(skipped.some(s => s.why === 'date outside its month' && /Pedlar/.test(s.stream)), 'a date outside its table (01/05/2026 in January 2027) is skipped');
ok(skipped.some(s => s.why === 'moved with no new date' && s.stream === 'Paddy Run'), 'postponed with no date is skipped');
ok(skipped.some(s => s.why === 'moved with no new date' && s.stream === 'Tye River'), 'postponed until further notice is skipped even with a date cell');
ok(skipped.some(s => s.why === 'no date' && /South River/.test(s.stream)), 'a row with no date is skipped');
ok(!rows.some(r => r.stream === 'Not a schedule'), 'tables without a month caption are ignored');
ok(get('Glade Creek') && get('Glade Creek').date === '2027-01-04' && get('Glade Creek').county === 'Roanoke County', 'plain row: date, stream, county');
ok(get('Accotink Creek – DH') && get('Accotink Creek – DH').date === '2027-01-14' && get('Accotink Creek – DH').note === 'Rescheduled to 1/14', 'rescheduled: note date, note kept, dash decoded');
ok(get('Roanoke River (City)') && get('Roanoke River (City)').date === '2027-01-13', 'postponed to 1/13 from a December table lands in January 2027: ' + (get('Roanoke River (City)') || {}).date);
ok(get('Mill Creek [Rockbridge County]') && get('Mill Creek [Rockbridge County]').date === '2026-11-05', 'note with a 2-digit year');
ok(get('Piney River (S. Fork & Proper) – NSF'), 'numeric entities decoded (&#038; and &#8211;)');
ok(countyKey('City of Roanoke') === 'roanoke' && countyKey('Roanoke County') === 'roanoke' && countyKey('Grayson County') === 'grayson', 'county names normalized like the daily report');

const smith = { county: 'Henry', stream: /\bSMITH RIVER\b/i };
const P = plannedFor(rows, smith, '2026-12-28');
ok(P.length === 2 && P.every(r => r.date === '2027-01-19') && P[0].stream === 'Smith River (Dam)', 'both Smith River rows on Jan 19, soonest first');
ok(plannedFor(rows, { county: 'Grayson', stream: /BIG WILSON/i }, '2026-12-28').length === 0, 'a past planned date is not offered');
ok(plannedFor(rows, { county: 'Grayson', stream: /BIG WILSON/i }, '2026-12-02').length === 1, 'a planned date today still counts');
ok(plannedFor(rows, { county: 'Bedford', stream: /GLADE/i }, '2026-12-28').length === 0, 'county must match too');
ok((plannedFor(rows, { county: ['Roanoke'], stream: /ROANOKE RIVER/i }, '2026-12-28')[0] || {}).date === '2027-01-13', 'City of Roanoke matches county Roanoke; moved date used');

if (fails) { console.error(`\n${fails} Virginia stocking schedule test(s) failed`); process.exit(1); }
console.log('✓ Virginia stocking schedule tests pass');
