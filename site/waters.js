// The list of waters and seasonal flies. Edit this file to add or change a water.
// Used by the web page (index.html) and by the data updater (scripts/update.mjs).

const NCSTOCK = 'https://ncpaws.org/PAWS/Fish/Stocking/Schedule/OnlineSchedule.aspx';
const VASTOCK = 'https://dwr.virginia.gov/fishing/trout-stocking-schedule';

export const SEASONS = ['Winter', 'Spring', 'Summer', 'Fall'];

// Season index from a month (0 = January).
export const seasonOf = m => (m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3);

export const FLIES = {
  tail: { name: 'Smith River tailwater', s: [
    'Cream, red and light green midges; winter stoneflies; black fly larva; small BWOs',
    'Blue Quills, Quill Gordons, Hendricksons (mid-Mar to mid-Apr); Little Black Caddis; Little Brown Stones; Sulphurs and Pale Evening Duns from May',
    'Sulphurs; Cinnamon Caddis; Tricos on the lower river; beetles, ants, hoppers, inchworms',
    'Tricos, Mahogany Duns, size 18 BWOs, blood midges; sculpin and leech streamers for big browns'] },
  free: { name: 'NC freestone trout', s: [
    'Midges, BWOs, winter stoneflies; nymphs deep and slow',
    'Quill Gordon, Blue Quill, Hendrickson, March Brown, caddis; Yellow Sally late spring',
    'Light Cahill, Yellow Sally, terrestrials; fish early, small streams stay cooler',
    'BWOs, October caddis; streamers for pre-spawn browns'] },
  dh: { name: 'Delayed Harvest stocked water', s: [
    "Eggs, Mop flies, Squirmy Worms, Pat's Rubber Legs, Woolly Buggers",
    'Same, then nymph-and-dry rigs as hatches start',
    'Opens to harvest in June; fish freestone patterns early in the day',
    'Stocking starts Oct 1; bright attractors and Woolly Buggers'] },
  warm: { name: 'River smallmouth', s: [
    'Slow, deep crayfish and baitfish patterns on sinking lines',
    'Clousers and crayfish as water warms; pre-spawn fish on slower flats',
    'Poppers, terrestrials, hellgrammites; topwater at dawn and dusk',
    'Poppers in Sept to Oct; then Clouser, Deceiver, Half & Half, Game Changer, conehead Woolly Buggers size 2 to 4 on a sinktip'] },
};

// usgs: gauge number for live flow and water temperature (null if none).
// range: optional fishable flow in cfs, [low, high]. Fill in from guide knowledge.
export const WATERS = [
  { id: 'watauga', n: 'Watauga River', a: 'Watauga Co., NC · Shulls Mill to Valle Crucis', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from NC 1557 to Hwy 105, and NC 1114 to NC 194. Water between is largely private.', v: 0, lat: 36.21, lon: -81.78, usgs: '03479000', gname: 'near Sugar Grove', st: NCSTOCK },
  { id: 'elkriver', n: 'Elk River', a: 'Avery Co., NC · Banner Elk', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section.', v: 1, lat: 36.16, lon: -81.88, st: NCSTOCK },
  { id: 'boonefork', n: 'Boone Fork and Parkway streams', a: 'Price Lake area, Blue Ridge Parkway', k: 'trout', f: ['free'], reg: 'Wild trout water inside the Parkway; NPS rules apply.', v: 1, lat: 36.12, lon: -81.70 },
  { id: 'wilson', n: 'Wilson Creek', a: 'Caldwell and Avery Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section plus wild water upstream. Hurricane Helene damage; check access status.', v: 1, lat: 35.98, lon: -81.76, link: { t: 'Gauge at Adako', u: 'https://www.americanwhitewater.org/content/Gauge2/detail/id/274389' }, st: NCSTOCK },
  { id: 'helton', n: 'Helton and Big Horse Creeks', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest sections.', v: 1, lat: 36.55, lon: -81.55, st: NCSTOCK },
  { id: 'sfnew', n: 'South Fork New River', a: 'Ashe Co., NC · near Jefferson', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, redbreast and musky.', v: 0, lat: 36.42, lon: -81.40, usgs: '03161000', gname: 'near Jefferson' },
  { id: 'new', n: 'New River', a: 'Alleghany Co., NC into Grayson Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and musky.', v: 0, lat: 36.64, lon: -80.98, usgs: '03164000', gname: 'near Galax' },
  { id: 'newwilson', n: 'New River: Mouth of Wilson', a: 'Grayson Co., VA · SR 93 bridge and public boat landing', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast and musky. Virginia has special bass and musky limits from Fields Dam downstream; check whether they cover this stretch.', v: 1, lat: 36.5865, lon: -81.3141, usgs: '03164000', gname: 'near Galax (downstream, no gauge at Mouth of Wilson)' },
  { id: 'newfoster', n: 'New River: Foster Falls', a: 'Wythe Co., VA · New River Trail State Park, Foster Falls', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast, musky and occasional walleye. Virginia upper New River rule: no bass 14 to 22 in., one over 22 in., five bass a day. Musky: one a day, 42 in. minimum.', v: 0, lat: 36.8845, lon: -80.8561, usgs: '03165500', gname: 'at Ivanhoe (upstream)', usgs2: '03168000', gname2: 'Allisonia (downstream)' },
  { id: 'elkcreek', n: 'Elk Creek', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section.', v: 1, lat: 36.07, lon: -81.42, usgs: '02111180', gname: 'at Elkville (verify)', st: NCSTOCK },
  { id: 'reddies', n: 'Reddies River', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section.', v: 1, lat: 36.22, lon: -81.20, usgs: '02111500', gname: 'at North Wilkesboro (verify)', st: NCSTOCK },
  { id: 'roaring', n: 'East Prong Roaring River', a: 'Stone Mountain State Park, NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest in the park, wild water upstream.', v: 1, lat: 36.39, lon: -81.04, st: NCSTOCK },
  { id: 'mitchell', n: 'Mitchell River', a: 'Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest and Catch and Release sections.', v: 1, lat: 36.40, lon: -80.82, st: NCSTOCK },
  { id: 'bigreed', n: 'Big Reed Island and Rock Castle Creeks', a: 'Carroll and Patrick Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water.', v: 1, lat: 36.72, lon: -80.55, st: VASTOCK },
  { id: 'updan', n: 'Upper Dan River', a: 'Patrick Co., VA · Pinnacles and Talbott', k: 'trout', f: ['free'], reg: 'Virginia stocked water with special regulation sections.', v: 1, lat: 36.63, lon: -80.38, st: VASTOCK },
  { id: 'lowdan', n: 'Lower Dan River', a: 'Stokes Co., NC · near Francisco and Hanging Rock', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.48, lon: -80.27, usgs: '02068500', gname: 'near Francisco' },
  { id: 'mayo', n: 'Mayo River', a: 'Rockingham Co., NC and Henry/Patrick Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.53, lon: -79.99, usgs: '02070500', gname: 'near Price' },
  { id: 'smith', n: 'Smith River tailwater', a: 'Philpott Dam to Martinsville, VA', k: 'trout', f: ['tail'], reg: '31-mile special regulation section from Philpott Dam to Rt. 636: brown trout 10 to 24 in. must be released, one over 24 in. may be kept; 7 in. minimum, 6 trout a day.', v: 0, lat: 36.75, lon: -80.00, usgs: '02072000', gname: 'near Philpott', usgs2: '0207190001', gname2: 'Dam outfall', phone: 'Philpott generation schedule: 276-629-2432. Levels change daily; call before you go.', st: VASTOCK },
];
