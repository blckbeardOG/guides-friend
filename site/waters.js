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
    'BWOs, October caddis; streamers for pre-spawn browns'],
    tip: 'Blue Ridge Trout Unlimited favorites, no seasons given: Blue Winged Olive, Yallerhammer, Zebra Midge, RS2 Emerger, Pat\'s Rubber Legs, Blackburn Tellico Nymph, Bionic Ant, Pine Squirrel Zonker, Hot Head and Perdi-Worm Euro nymphs.' },
  dh: { name: 'Delayed Harvest stocked water', s: [
    "Eggs, Mop flies, Squirmy Worms, Pat's Rubber Legs, Woolly Buggers",
    'Same, then nymph-and-dry rigs as hatches start',
    'Opens to harvest in June; fish freestone patterns early in the day',
    'Stocking starts Oct 1; bright attractors and Woolly Buggers'],
    tip: 'Stocked trout: start with big, bright flies, search slower pools and deeper runs, and go tiny with tippet. In fall, twitch the fly and avoid spawning beds. Carry a thermometer, since NC water temperature swings are large.' },
  warm: { name: 'River smallmouth', s: [
    'Slow, deep crayfish and baitfish patterns on sinking lines',
    'Clousers and crayfish as water warms; pre-spawn fish on slower flats',
    'Poppers, terrestrials, hellgrammites; topwater at dawn and dusk',
    'Poppers in Sept to Oct; then Clouser, Deceiver, Half & Half, Game Changer, conehead Woolly Buggers size 2 to 4 on a sinktip'] },
};

// usgs: gauge number for live flow and water temperature (null if none).
// range: optional fishable flow in cfs, [low, high]. Fill in from local knowledge.
export const WATERS = [
  { id: 'watauga', n: 'Watauga River', a: 'Watauga Co., NC · Shulls Mill to Valle Crucis', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from NC 1557 to Hwy 105, and NC 1114 to NC 194. Water between is largely private.', v: 0, lat: 36.21, lon: -81.78, usgs: '03479000', gname: 'near Sugar Grove', st: NCSTOCK },
  { id: 'elkriver', n: 'Elk River', a: 'Avery Co., NC · Banner Elk', k: 'trout', f: ['dh', 'free'], reg: 'Not on the 2024 NC Delayed Harvest list. Check the NC trout waters search for its category.', v: 1, lat: 36.16, lon: -81.88, st: NCSTOCK },
  { id: 'boonefork', n: 'Boone Fork and Parkway streams', a: 'Price Lake area, Blue Ridge Parkway', k: 'trout', f: ['free'], reg: 'Wild trout water inside the Parkway; NPS rules apply.', v: 1, lat: 36.12, lon: -81.70 },
  { id: 'wilson', n: 'Wilson Creek', a: 'Caldwell and Avery Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Wild water, Delayed Harvest and Hatchery Supported sections on game land (Blue Ridge Trout Unlimited). Hurricane Helene damage; check access status.', v: 0, lat: 35.98, lon: -81.76, link: { t: 'Gauge at Adako', u: 'https://www.americanwhitewater.org/content/Gauge2/detail/id/274389' }, usgs: '02140991', gname: 'Johns River at Arneys Store (nearby river, not on Wilson Creek)', gproxy: 'Johns River at Arneys Store', st: NCSTOCK },
  { id: 'helton', n: 'Helton and Big Horse Creeks', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest. Big Horse Creek fishes all season. Stocked March to May and October to December (Blue Ridge Trout Unlimited). Helton Creek runs through Helton Creek Campground, open seasonally.', v: 0, lat: 36.55, lon: -81.55, st: NCSTOCK },
  { id: 'sfnew', n: 'South Fork New River', a: 'Ashe Co., NC · near Jefferson', k: 'warm', f: ['warm', 'dh'], reg: 'Mostly warmwater: smallmouth, redbreast and musky. A section in Ashe County is stocked Delayed Harvest trout water (2024 NC list); check its limits in the NC trout waters search.', v: 1, lat: 36.42, lon: -81.40, usgs: '03161000', gname: 'near Jefferson', st: NCSTOCK },
  { id: 'new', n: 'New River', a: 'Alleghany Co., NC into Grayson Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and musky.', v: 0, lat: 36.64, lon: -80.98, usgs: '03164000', gname: 'near Galax' },
  { id: 'newwilson', n: 'New River: Mouth of Wilson', a: 'Grayson Co., VA · SR 93 bridge and public boat landing', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast and musky. Virginia has special bass and musky limits from Fields Dam downstream; check whether they cover this stretch.', v: 1, lat: 36.5865, lon: -81.3141, usgs: '03164000', gname: 'near Galax (downstream, no gauge at Mouth of Wilson)' },
  { id: 'newfoster', n: 'New River: Foster Falls', a: 'Wythe Co., VA · New River Trail State Park, Foster Falls', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast, musky and occasional walleye. Virginia upper New River rule: no bass 14 to 22 in., one over 22 in., five bass a day. Musky: one a day, 42 in. minimum.', v: 0, lat: 36.8845, lon: -80.8561, usgs: '03165500', gname: 'at Ivanhoe (upstream)', usgs2: '03168000', gname2: 'Allisonia (downstream)' },
  { id: 'elkcreek', n: 'Elk Creek', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section.', v: 1, lat: 36.07, lon: -81.42, usgs: '02111180', gname: 'at Elkville (verify)', st: NCSTOCK },
  { id: 'reddies', n: 'Reddies River', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest section.', v: 1, lat: 36.22, lon: -81.20, usgs: '02111500', gname: 'at North Wilkesboro (verify)', st: NCSTOCK },
  { id: 'roaring', n: 'East Prong Roaring River', a: 'Stone Mountain State Park, NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest in the park, wild water upstream.', v: 1, lat: 36.39, lon: -81.04, st: NCSTOCK },
  { id: 'mitchell', n: 'Mitchell River', a: 'Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest on about three miles of river north of Kapps Mill, with wild trout downstream (Blue Ridge Trout Unlimited). Delayed Harvest rules apply on that section. The 2018 Kapps Mill dam failure lowered water for about a mile upstream.', v: 0, lat: 36.40, lon: -80.82, link: { t: 'Blue Ridge TU Mitchell River page', u: 'https://www.blueridgetu.org/mitchell-river.html' }, usgs: '02112250', gname: 'Yadkin River at Elkin (nearest gauge, not on the Mitchell)', gproxy: 'Yadkin River at Elkin', st: NCSTOCK },
  { id: 'ararat', n: 'Ararat River', a: 'Mount Airy, Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest, spring and fall. Stocked with rainbow, brown and some brook trout March to May and October to December (Blue Ridge Trout Unlimited).', v: 0, lat: 36.485, lon: -80.64, link: { t: 'Blue Ridge TU local streams', u: 'https://www.blueridgetu.org/local-streams.html' }, st: NCSTOCK },
  { id: 'littlereed', n: 'Little Reed Island Creek', a: 'Carroll Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A (eight stockings) per the Virginia DWR stocking plan.', v: 0, lat: 36.77, lon: -80.80, st: VASTOCK },
  { id: 'rockcastle', n: 'Rockcastle Creek', a: 'Patrick Co., VA · near Woolwine', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B (five stockings) per the Virginia DWR stocking plan.', v: 0, lat: 36.62, lon: -80.25, st: VASTOCK },
  { id: 'chestnut', n: 'Chestnut Creek', a: 'Carroll Co., VA · near Galax', k: 'trout', f: ['dh', 'free'], reg: 'Virginia Delayed Harvest special regulations, stocked per the Virginia DWR plan.', v: 1, lat: 36.66, lon: -80.95, st: VASTOCK },
  { id: 'bigwilson', n: 'Big Wilson Creek', a: 'Grayson Co., VA · Grayson Highlands area', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A (eight stockings) per the Virginia DWR stocking plan.', v: 0, lat: 36.60, lon: -81.40, st: VASTOCK },
  { id: 'littleriver', n: 'Little River', a: 'Alleghany Co., NC · near Sparta', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest water on the 2024 NC list.', v: 1, lat: 36.50, lon: -81.12, st: NCSTOCK },
  { id: 'stonemtn', n: 'Stone Mountain Creek', a: 'Wilkes Co., NC · Stone Mountain State Park', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest water on the 2024 NC list.', v: 1, lat: 36.40, lon: -81.02, st: NCSTOCK },
  { id: 'updan', n: 'Upper Dan River', a: 'Patrick Co., VA · above Talbott and below the powerhouse', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Dan River above Talbott (Category B, five stockings) and below the powerhouse (Category A, eight stockings), per the Virginia DWR stocking plan.', v: 0, lat: 36.63, lon: -80.38, st: VASTOCK },
  { id: 'lowdan', n: 'Lower Dan River', a: 'Stokes Co., NC · near Francisco and Hanging Rock', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.48, lon: -80.27, usgs: '02068500', gname: 'near Francisco' },
  { id: 'mayo', n: 'Mayo River', a: 'Rockingham Co., NC and Henry/Patrick Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.53, lon: -79.99, usgs: '02070500', gname: 'near Price' },
  { id: 'smith', n: 'Smith River tailwater', a: 'Philpott Dam to Martinsville, VA', k: 'trout', f: ['tail'], link: { t: 'Smith River Blueway map', u: 'https://www.smithriverblueway.com/map' }, reg: '31-mile special regulation section from Philpott Dam to Rt. 636: brown trout 10 to 24 in. must be released, one over 24 in. may be kept; 7 in. minimum, 6 trout a day.', v: 0, lat: 36.75, lon: -80.00, usgs: '02072000', gname: 'near Philpott', usgs2: '0207190001', gname2: 'Dam outfall', phone: 'Philpott generation schedule: 276-629-2432. Levels change daily; call before you go.', st: VASTOCK },
];

// ---------------------------------------------------------------------------
// Boat launches, by water id. t = launch type, which sets the ease rating:
//   ramp   concrete ramp: easy, trailers and large rafts
//   gravel gravel launch: moderate, rafts by hand or trailer at low water
//   shore  shoreline access, no ramp: hand carry, small rafts only
//   ramp?  DWR lists a ramp but not its surface
//   ?      type not published
// Virginia sites come from the Virginia DWR boating access list.
// Sites with no coordinates (lat null) get a map search from q instead.
export const LAUNCH_SRC = { t: 'Virginia DWR boating access sites', u: 'https://dwr.virginia.gov/boating/access/all-boating-access/' };
export const LAUNCHES = {
  newwilson: [
    { n: 'Mouth of Wilson public boat landing', t: 'gravel', lat: 36.5865, lon: -81.3141, note: 'SR 93 bridge. Wilson Creek enters about a mile upstream.' },
    { n: 'Bridle Creek', t: 'ramp', lat: 36.5958, lon: -81.2422 },
    { n: 'Independence', t: 'gravel', lat: 36.5722, lon: -81.1524 },
  ],
  new: [
    { n: 'Baywood', t: 'shore', lat: 36.6137, lon: -81.0458 },
    { n: 'Riverside', t: 'gravel', lat: 36.6726, lon: -81.0222 },
    { n: 'Oldtown', t: 'gravel', lat: 36.6813, lon: -80.9735 },
  ],
  newfoster: [
    { n: 'Ivanhoe', t: 'shore', lat: 36.8223, lon: -80.9494 },
    { n: 'Byllesby Pool', t: 'ramp', lat: 36.7736, lon: -80.9366 },
    { n: 'Austinville', t: 'ramp?', lat: 36.8539, lon: -80.9185 },
    { n: 'Foster Falls, New River Trail State Park', t: '?', lat: 36.8845, lon: -80.8561, note: 'State park parking area.' },
  ],
  sfnew: [
    { n: 'New River State Park, Wagoner Access', t: '?', lat: null, q: 'New River State Park Wagoner Access, Ashe County NC', note: 'Check the park page for the launch type.' },
  ],
  // Smith River: the official Smith River Blueway access points, upstream to downstream.
  // The Blueway gives street addresses, distances and rapids, but no launch types, so ease shows Unknown.
  smith: [
    { n: 'Philpott Dam Access, Henry County', t: '?', lat: null, q: '740 Dam Spillway Rd, Bassett, VA', note: '740 Dam Spillway Rd. 6.4 mi to Bassett, 2 to 3 hours, Class I to III.' },
    { n: 'Philpott Dam Access, Franklin County', t: '?', lat: null, q: 'Riverbrook Rd, Henry, VA 24102', note: 'Riverbrook Rd, Henry. Opposite bank. 6.4 mi to Bassett, 2 to 3 hours, Class I to III.' },
    { n: 'Bassett River Access', t: '?', lat: null, q: '271 Trent Hill Dr, Bassett, VA', note: '271 Trent Hill Dr. 5.0 mi to The Great Road, 2 to 3 hours, Class I to III.' },
    { n: 'Great Road River Access', t: '?', lat: null, q: '4313 The Great Rd, Fieldale, VA', note: '4313 The Great Rd. 3.3 mi to Fieldale, 1 to 2 hours, Class I to II.' },
    { n: 'Fieldale River Access', t: '?', lat: null, q: '3521 River Rd, Fieldale, VA', note: '3521 River Rd. 5.0 mi to Doe Run, 2 to 3 hours, Class I.' },
    { n: 'Doe Run River Access', t: '?', lat: null, q: '303 Dupont Rd, Martinsville, VA', note: '303 Dupont Rd. Last access before Martinsville Dam. The next access is below the dam.' },
    { n: 'South Martinsville River Access', t: '?', lat: null, q: '280 Tensbury Rd, Martinsville, VA', note: '280 Tensbury Rd. 1.6 mi to Frith Drive, about 1 hour, Class I to II.' },
    { n: 'Frith Drive River Access', t: '?', lat: null, q: '425 Frith Dr, Ridgeway, VA', note: '425 Frith Dr. 3.0 mi to the Sports Complex, 2 to 2.5 hours, Class I to II.' },
    { n: 'Smith River Sports Complex River Access', t: '?', lat: null, q: '1000 Irisburg Rd, Axton, VA', note: '1000 Irisburg Rd. 2.4 mi to Marrowbone Creek, 2 to 3 hours, Class I to III. Includes Eggleston Falls.' },
    { n: 'Marrowbone Creek River Access', t: '?', lat: null, q: '2120 Eggleston Falls Rd, Ridgeway, VA', note: '2120 Eggleston Falls Rd. 3.4 mi to Mitchell Bridge, 2 to 3 hours, Class I to II.' },
    { n: 'Mitchell Bridge River Access', t: '?', lat: null, q: '2404 Mitchell Rd, Ridgeway, VA', note: '2404 Mitchell Rd. 7.3 mi to Morgan Ford Bridge (not an official access), 5 to 6 hours, Class I.' },
  ],
};
// Extra links shown under a water's launch list.
export const LAUNCH_EXTRA = {
  smith: [
    { t: 'Smith River Blueway access points', u: 'https://www.smithriverblueway.com/access-points' },
    { t: 'Blueway map and brochure', u: 'https://www.smithriverblueway.com/map' },
    { t: 'Smith River Trout Unlimited events and newsletters', u: 'https://smithriver.tu.org/smith-river-tu-calendar-of-events/' },
  ],
};
export const LAUNCH_EASE = {
  ramp: ['Easy', 'Concrete ramp. Trailers and large rafts.'],
  'ramp?': ['Likely easy', 'DWR lists one ramp but not its surface.'],
  gravel: ['Moderate', 'Gravel launch. Rafts by hand, trailers only at low water.'],
  shore: ['Hand carry', 'Shoreline access with no ramp. Small rafts only.'],
  '?': ['Unknown', 'Launch type not published.'],
};

// ---------------------------------------------------------------------------
// Raft floatability, by water id. Compares live flow (cfs) at the water's gauge with:
//   min  lowest flow where boats float without much scraping (from the source below)
//   max  top of the runnable range, where one is published
//   big  lowest flow for larger rafts (13 to 16 ft). Where the source gives none,
//        this is an estimate of 1.5 times min, shown as "est." on the card.
// Only waters with a published flow range are listed. Others show no rating.
// Edit these numbers whenever a guide knows better.
export const FLOATS = {
  new: { min: 1200, max: 10000, big: 1800, est: true, from: 'Stuart Dam to Fries, 44 mi, runnable 1,200 to 10,000 cfs at the Galax gauge', src: 'https://www.howsyourriver.com/runs/01-stuart-dam-route-58-to-fries-route-94-new-va' },
  newwilson: { min: 1200, max: 10000, big: 1800, est: true, from: 'Stuart Dam (at Mouth of Wilson) to Fries, runnable 1,200 to 10,000 cfs at the Galax gauge, which is about 19 mi downstream', src: 'https://www.howsyourriver.com/runs/01-stuart-dam-route-58-to-fries-route-94-new-va' },
  smith: { min: 500, big: 750, est: true, from: 'Reviewers on American Whitewater rate Philpott Dam to Fieldale good from about 500 cfs, and 650 cfs "perfect". The river is too low without Philpott releases.', src: 'https://www.americanwhitewater.org/content/River/detail/id/10185' },
};

// Walk-in public access points for wading, by water id. Same fields as LAUNCHES but no ease rating.
export const ACCESS = {
  mitchell: {
    src: { t: 'Blue Ridge Trout Unlimited', u: 'https://www.blueridgetu.org/mitchell-river.html' },
    pts: [
      { n: 'Stairs 1, primary parking', lat: null, q: '438 River Road, Dobson, NC', note: '438 River Road.' },
      { n: 'Stairs 2', lat: null, q: '622 River Road, Dobson, NC', note: '622 River Road.' },
      { n: 'Stairs 3', lat: null, q: 'Grover Cockerham Road, Dobson, NC', note: 'Grover Cockerham Road.' },
      { n: 'Stairs 4', lat: null, q: 'Grover Cockerham Road, Dobson, NC', note: 'Grover Cockerham Road, beyond the gate.' },
    ],
  },
};

ACCESS.wilson = {
  src: { t: 'Blue Ridge Trout Unlimited', u: 'https://www.blueridgetu.org/local-streams.html' },
  pts: [
    { n: 'Brown Mountain Beach Road (SR 1337)', lat: null, q: 'Brown Mountain Beach Road, Collettsville, NC', note: 'From I-40 west to Morganton, NC 18/181 north, then right on SR 1337.' },
  ],
};
