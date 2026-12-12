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
// Pins for mitchell, ararat, roaring, elkcreek, reddies, littleriver, bigelkin, littlefisher, meatcamp, mfnew and covecreek
// sit at the middle of the stocked section on the NCWRC Public Mountain Trout Waters streams layer (checked Dec 2026).
// That layer reflects the 2015-16 digest, so regulations still come from the current digest.
export const WATERS = [
  { id: 'watauga', n: 'Watauga River', a: 'Watauga Co., NC · Shulls Mill to Valle Crucis', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest in two sections: SR 1114 bridge to Valle Crucis Community Park, and SR 1103 bridge to Laurel Creek (NC regulations digest). Much of the water between is private.', v: 0, lat: 36.21, lon: -81.78, usgs: '03479000', gname: 'near Sugar Grove', st: NCSTOCK , sp: 'Wild and stocked trout. Classic High Country wade water.' },
  { id: 'elkriver', n: 'Elk River', a: 'Avery Co., NC · Banner Elk', k: 'trout', f: ['dh', 'free'], reg: 'Catch and release, artificial flies and lures only, on the Lees-McRae College property (excluding the millpond). Hatchery Supported from the SR 1305 crossing above Big Falls to the Tennessee line.', v: 0, lat: 36.16, lon: -81.88, st: NCSTOCK },
  { id: 'boonefork', n: 'Boone Fork and Parkway streams', a: 'Price Lake area, Blue Ridge Parkway', k: 'trout', f: ['free'], reg: 'Wild trout water inside the Parkway; NPS rules apply.', v: 1, lat: 36.12, lon: -81.70 },
  { id: 'wilson', n: 'Wilson Creek', a: 'Caldwell and Avery Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest on the game land portion below Lost Cove Creek to Phillips Branch. Hatchery Supported from Phillips Branch to Brown Mountain Beach Dam, except where posted. Hurricane Helene damage; check access status.', v: 0, lat: 35.98, lon: -81.76, usgs: '02140510', gname: 'Wilson Creek at SR 1335 at Adako', st: NCSTOCK , sp: 'Delayed Harvest and wild trout. This gauge reports water temperature.' },
  { id: 'helton', n: 'Helton and Big Horse Creeks', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest: Helton Creek from 900 yards upstream of the SR 1372 bridge to near NC 16 and SR 1536; Big Horse Creek from the SR 1324 bridge to the North Fork New River. Big Horse Creek is catch and release, artificial flies and lures only, from the Virginia line to Mud Creek. Helton Creek runs through Helton Creek Campground, open seasonally.', v: 0, lat: 36.55, lon: -81.55, st: NCSTOCK },
  { id: 'sfnew', n: 'South Fork New River', a: 'Ashe Co., NC · near Jefferson', k: 'warm', f: ['warm', 'dh'], reg: 'Delayed Harvest trout from the upstream end of Todd Island to the SR 1351 bridge (Ashe County). Elsewhere warmwater: smallmouth, redbreast and musky. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in.; muskellunge 42 in., 1 a day.', v: 0, lat: 36.42, lon: -81.40, usgs: '03161000', gname: 'near Jefferson', st: NCSTOCK , sp: 'Delayed Harvest trout, smallmouth, musky. Wade and float.' },
  { id: 'new', n: 'New River', a: 'Alleghany Co., NC into Grayson Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and musky.', v: 0, lat: 36.64, lon: -80.98, usgs: '03164000', gname: 'near Galax' },
  { id: 'newwilson', n: 'New River: Mouth of Wilson', a: 'Grayson Co., VA · SR 93 bridge and public boat landing', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast and musky. Virginia has special bass and musky limits from Fields Dam downstream; check whether they cover this stretch.', v: 1, lat: 36.5865, lon: -81.3141, usgs: '03164000', gname: 'near Galax (downstream, no gauge at Mouth of Wilson)' },
  { id: 'newfoster', n: 'New River: Foster Falls', a: 'Wythe Co., VA · New River Trail State Park, Foster Falls', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, rock bass, redbreast, musky and occasional walleye. Virginia upper New River rule: no bass 14 to 22 in., one over 22 in., five bass a day. Musky: one a day, 42 in. minimum.', v: 0, lat: 36.8845, lon: -80.8561, usgs: '03165500', gname: 'at Ivanhoe (upstream)', usgs2: '03168000', gname2: 'Allisonia (downstream)' },
  { id: 'elkcreek', n: 'Elk Creek', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest on Elk Creek from the Watauga line to the Blue Ridge Mountain Club boundary, and the portion inside Leatherwood Mountains Development. Hatchery Supported from Triplett to the Wilkes line in Watauga County.', v: 0, lat: 36.1186, lon: -81.4781, usgs: '02111180', gname: 'at Elkville (verify)', st: NCSTOCK },
  { id: 'reddies', n: 'Reddies River', a: 'Wilkes Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from the North Wilkesboro water intake dam to the Yadkin River. Upper forks are Hatchery Supported.', v: 0, lat: 36.1568, lon: -81.1509, usgs: '02111500', gname: 'at North Wilkesboro (verify)', st: NCSTOCK , sp: 'Smallmouth and redbreast. Upper stocked trout forks drain to this gauge.' },
  { id: 'roaring', n: 'East Prong Roaring River', a: 'Stone Mountain State Park, NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest on the East Prong Roaring River from Bullhead Creek to Stone Mountain State Park\'s lower boundary. Hatchery Supported from the park boundary to Low Meadows Lane bridge. Other waters in the park are wild trout water.', v: 0, lat: 36.3856, lon: -81.0661, st: NCSTOCK , usgs: '02112120' , gname: 'Roaring River near Roaring River (downstream)' , gproxy: 'Roaring River near Roaring River' },
  { id: 'mitchell', n: 'Mitchell River', a: 'Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from 0.6 mi above the end of SR 1333 to the lowermost SR 1330 bridge, per the NC regulations digest. Blue Ridge Trout Unlimited describes about three miles north of Kapps Mill, with wild trout downstream. The 2018 Kapps Mill dam failure lowered water for about a mile upstream.', v: 0, lat: 36.4126, lon: -80.8486, link: { t: 'Blue Ridge TU Mitchell River page', u: 'https://www.blueridgetu.org/mitchell-river.html' }, usgs: '02112360', gname: 'Mitchell River near State Road', st: NCSTOCK , sp: 'Delayed Harvest and wild trout water.' },
  { id: 'ararat', n: 'Ararat River', a: 'Mount Airy, Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest on the Greenway section below the NC 103 bridge. Hatchery Supported above it. Stocked March to May and October to December; rainbow, brown and some brook trout.', v: 0, lat: 36.4922, lon: -80.5915, link: { t: 'Blue Ridge TU local streams', u: 'https://www.blueridgetu.org/local-streams.html' }, st: NCSTOCK , usgs: '02113850' , gname: 'Ararat River at Ararat' , sp: 'Delayed Harvest trout and smallmouth near Mount Airy.' },
  { id: 'littlereed', n: 'Little Reed Island Creek', a: 'Carroll Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: the stocked reach is the East Fork Little Reed Island Creek, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.726, lon: -80.7365, st: VASTOCK },
  { id: 'rockcastle', n: 'Rockcastle Creek', a: 'Patrick Co., VA · near Woolwine', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B (five stockings) per the Virginia DWR stocking plan.', v: 0, lat: 36.806, lon: -80.2735, st: VASTOCK },
  { id: 'chestnut', n: 'Chestnut Creek', a: 'Carroll Co., VA · near Galax', k: 'trout', f: ['dh', 'free'], reg: 'Virginia Delayed Harvest water, per the Virginia DWR stocked trout waters layer. The East Fork in Grayson County has a catch and release special regulation section.', v: 0, lat: 36.6824, lon: -80.9238, st: VASTOCK , usgs: '03165000' , gname: 'Chestnut Creek at Galax' },
  { id: 'bigwilson', n: 'Big Wilson Creek', a: 'Grayson Co., VA · Grayson Highlands area', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer. Upper Big Wilson and Little Wilson Creek are special regulation waters with a 9 in. minimum.', v: 0, lat: 36.6244, lon: -81.4077, st: VASTOCK },
  { id: 'littleriver', n: 'Little River', a: 'Alleghany Co., NC · near Sparta', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from 400 yards upstream of the SR 1128 bridge to McCann Dam in the current NC digest. It was on the 2024 Delayed Harvest list, so verify the category.', v: 1, lat: 36.5028, lon: -81.0883, st: NCSTOCK },
  { id: 'stonemtn', n: 'Stone Mountain Creek', a: 'Wilkes Co., NC · Stone Mountain State Park', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from the falls at the Alleghany line to the East Prong and Bullhead Creek confluence. Other waters in the park are wild trout water.', v: 0, lat: 36.40, lon: -81.02, st: NCSTOCK , usgs: '02112120' , gname: 'Roaring River near Roaring River (downstream)' , gproxy: 'Roaring River near Roaring River' },
  { id: 'updan', n: 'Upper Dan River', a: 'Patrick Co., VA · above Talbott and below the powerhouse', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Dan River (Category B) and below the powerhouse, the Kibbler section (Category A), per the Virginia DWR stocked trout waters layer. Above the powerhouse: catch and release, wild browns and brook trout, Danville city permit required. Above Townes Reservoir: 16 in. minimum, 2 trout, city permit required.', v: 0, lat: 36.6222, lon: -80.4455, st: VASTOCK },
  { id: 'lowdan', n: 'Lower Dan River', a: 'Stokes Co., NC · near Francisco and Hanging Rock', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.48, lon: -80.27, usgs: '02068500', gname: 'near Francisco' , sp: 'Upper Dan smallmouth, redbreast and seasonal trout.' },
  { id: 'mayo', n: 'Mayo River', a: 'Rockingham Co., NC and Henry/Patrick Co., VA', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth and redbreast.', v: 0, lat: 36.53, lon: -79.99, usgs: '02070500', gname: 'near Price' , sp: 'Clear, rocky Piedmont river for smallmouth and Roanoke bass.' },
  { id: 'smith', n: 'Smith River tailwater', a: 'Philpott Dam to Martinsville, VA', k: 'trout', f: ['tail'], link: { t: 'Smith River Blueway map', u: 'https://www.smithriverblueway.com/map' }, reg: '31-mile special regulation section from Philpott Dam to Rt. 636: brown trout 10 to 24 in. must be released, one over 24 in. may be kept; 7 in. minimum, 6 trout a day.', v: 0, lat: 36.75, lon: -80.00, usgs: '02072000', gname: 'near Philpott', usgs2: '0207190001', gname2: 'Dam outfall', phone: 'Philpott generation schedule: 276-629-2432. Levels change daily; call before you go.', st: VASTOCK },
  { id: 'linville', n: 'Linville River', a: 'Burke Co., NC · near Nebo, below Linville Gorge', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported: SR 1504 to the Blue Ridge Parkway boundary (Avery County), and below the Lake James powerhouse from the SR 1223 bridge to Muddy Creek (Burke County). It is not Delayed Harvest in the current NC digest, so the wild and Delayed Harvest note on your station list needs checking.', v: 1, lat: 35.7956, lon: -81.8911, usgs: '02138500', gname: 'Linville River near Nebo', sp: 'Listed as wild and Delayed Harvest trout below the Linville Gorge.', st: NCSTOCK },
  { id: 'yadkinpat', n: 'Upper Yadkin River', a: 'Caldwell Co., NC · Patterson', k: 'warm', f: ['warm', 'free'], reg: 'Hatchery Supported trout water on the Yadkin from Happy Valley Ruritan Park to SR 1515 (Caldwell County). Warmwater downstream. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 35.9908, lon: -81.5583, usgs: '02111000', gname: 'Yadkin River at Patterson', sp: 'Upper Yadkin trout and smallmouth. This gauge may report water temperature.', st: NCSTOCK },
  { id: 'yadkinkerr', n: 'Yadkin River below W. Kerr Scott Dam', a: 'Wilkes Co., NC · Buck to Wilkesboro', k: 'warm', f: ['warm'], reg: 'Warmwater. Flows here follow releases from W. Kerr Scott Dam, so check the gauge before you go. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.1361, lon: -81.2233, usgs: '0211139110', gname: 'Yadkin River below W. Kerr Scott Dam near Buck', xg: [{ id: '02112000', label: 'Yadkin River at Wilkesboro' }], sp: 'Dam-release tailwater. Fishery details need checking.' },
  { id: 'yadkinelkin', n: 'Yadkin River at Elkin', a: 'Yadkin Co., NC · Elkin', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.2410, lon: -80.8491, usgs: '02112250', gname: 'Yadkin River at Elkin', sp: 'Smallmouth, spotted bass, flatheads. Good float indicator.' },
  { id: 'yadkinsiloam', n: 'Yadkin River at Siloam', a: 'Surry Co., NC · Siloam', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.2821, lon: -80.5626, usgs: '02113500', gname: 'Yadkin River at Siloam', sp: 'Mainstem Yadkin float water.' },
  { id: 'fisher', n: 'Fisher River', a: 'Surry Co., NC · near Copeland', k: 'warm', f: ['warm'], reg: 'Warmwater near the gauge. Upstream, the Fisher River (Cooper Creek) from the Virginia line to the I-77 bridge is Hatchery Supported trout water. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.3411, lon: -80.6858, usgs: '02113000', gname: 'Fisher River near Copeland', sp: 'Smallmouth bass. This gauge reflects the upper Surry County trout waters upstream.', st: NCSTOCK },
  { id: 'yadkinenon', n: 'Yadkin River at Enon', a: 'Forsyth and Yadkin Co., NC · Enon', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.1329, lon: -80.4453, usgs: '02115360', gname: 'Yadkin River at Enon', sp: 'Closest mainstem Yadkin gauge to the Winston-Salem and Clemmons area.' },
  { id: 'yadkincollege', n: 'Yadkin River at Yadkin College', a: 'Davie Co., NC · Yadkin College', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest). White bass 10 a day, no size limit.', v: 0, lat: 35.8567, lon: -80.3869, usgs: '02116500', gname: 'Yadkin River at Yadkin College', sp: 'Mainstem float river with spring white bass and striper runs.' },
  { id: 'southyadkin', n: 'South Yadkin River', a: 'Rowan and Davie Co., NC · near Mocksville', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 35.8450, lon: -80.6589, usgs: '02118000', gname: 'South Yadkin River near Mocksville', sp: 'Wade and kayak water for smallmouth, spotted bass and panfish.' },
  { id: 'pinehall', n: 'Dan River at Pine Hall', a: 'Stokes Co., NC · Pine Hall', k: 'warm', f: ['warm'], reg: 'Warmwater. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 0, lat: 36.3193, lon: -80.0500, usgs: '02069000', gname: 'Dan River at Pine Hall', sp: 'Popular kayak and canoe stretch for smallmouth and walleye.' },
  { id: 'smitheden', n: 'Smith River at Eden', a: 'Rockingham Co., NC · Eden, below Martinsville', k: 'warm', f: ['warm'], reg: 'Warmwater with trout influence from Philpott Dam releases upstream. NC bass limit: 5 a day, 14 in. minimum with up to 2 under 14 in. Spotted bass have no limit. Muskellunge 42 in., 1 a day. Walleye 8 a day (NC regulations digest).', v: 1, lat: 36.5256, lon: -79.7656, usgs: '02074000', gname: 'Smith River at Eden', sp: 'Tailwater influence below Martinsville. Trout and smallmouth.' },
  { id: 'haw', n: 'Haw River', a: 'Chatham Co., NC · near Bynum', k: 'warm', f: ['warm'], reg: 'Warmwater. Below Jordan Lake Dam: crappie 8 in. minimum, 20 a day; sunfish 30 a day with no more than 12 redbreast (NC regulations digest).', v: 0, lat: 35.7653, lon: -79.1358, usgs: '02096960', gname: 'Haw River near Bynum', sp: 'Rocky Piedmont shoals. Largemouth, white bass and panfish.' },
  { id: 'deep', n: 'Deep River', a: 'Randolph Co., NC · Ramseur', k: 'warm', f: ['warm'], reg: 'Warmwater. Below Lockville Dam: crappie 8 in. minimum, 20 a day; sunfish 30 a day with no more than 12 redbreast (NC regulations digest).', v: 0, lat: 35.7264, lon: -79.6556, usgs: '02100500', gname: 'Deep River at Ramseur', sp: 'Wade and paddle water for bass and redbreast sunfish.' },
  { id: 'bigreedisland', n: 'Big Reed Island Creek', a: 'Pulaski and Carroll Co., VA · near Allisonia', k: 'warm', f: ['warm'], reg: 'Warmwater creek. Check Virginia regulations for the species you target.', v: 1, lat: 36.8890, lon: -80.7276, usgs: '03167500', gname: 'Big Reed Island Creek near Allisonia' },
  { id: 'bigelkin', n: 'Big Elkin Creek', a: 'Surry Co., NC · near Elkin', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported between a dam and a point below NC 268, marked by signs.', v: 0, lat: 36.2529, lon: -80.8624, st: NCSTOCK },
  { id: 'littlefisher', n: 'Little Fisher River', a: 'Surry Co., NC · Virginia line to NC 89 bridge', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the Virginia line to the NC 89 bridge.', v: 0, lat: 36.5301, lon: -80.7748, st: NCSTOCK },
  { id: 'covecreek', n: 'Cove Creek', a: 'Watauga Co., NC · Zionville to Sherwood', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from Zionville to Sherwood.', v: 0, lat: 36.307, lon: -81.766, st: NCSTOCK },
  { id: 'meatcamp', n: 'Meat Camp Creek', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1340 and SR 1384 intersection to NC 194.', v: 0, lat: 36.2957, lon: -81.6728, st: NCSTOCK },
  { id: 'mfnew', n: 'Middle Fork New River', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1539 and US 321 intersection to the South Fork New River.', v: 0, lat: 36.1683, lon: -81.6471, st: NCSTOCK },
  // Virginia trout waters added from the Virginia DWR stocked trout waters layer
  // (services.dwr.virginia.gov/arcgis/rest/services/Public/StockedTroutWaters). Pins at the middle of the stocked reach.
  { id: 'foxva', n: 'Fox Creek', a: 'Grayson Co., VA · near Grayson Highlands', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.7003, lon: -81.4803, st: VASTOCK },
  { id: 'elkva', n: 'Elk Creek (Virginia)', a: 'Grayson Co., VA · near Elk Creek', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A on the upper and lower sections, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.7210, lon: -81.2157, st: VASTOCK },
  { id: 'heltonva', n: 'Helton Creek (Virginia)', a: 'Grayson Co., VA · above the NC line', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer. Flows south into Ashe County, NC.', v: 0, lat: 36.6049, lon: -81.5539, st: VASTOCK },
  { id: 'stewarts', n: 'Stewarts Creek', a: 'Carroll Co., VA · Stewarts Creek WMA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B on the lower main stem, per the Virginia DWR stocked trout waters layer. North Fork and South Fork Stewarts Creek are special regulation catch and release waters.', v: 0, lat: 36.5804, lon: -80.7642, st: VASTOCK },
  { id: 'crooked', n: 'Crooked Creek', a: 'Carroll Co., VA · near Woodlawn', k: 'trout', f: ['free'], reg: 'Fee fishing area on Crooked Creek, so a daily permit is needed in season, and the East Fork is Category A stocked water, per the Virginia DWR stocked trout waters layer.', v: 1, lat: 36.6810, lon: -80.8055, st: VASTOCK },
  { id: 'southmayo', n: 'South Mayo River', a: 'Patrick Co., VA · North and South Forks', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category C on both the North Fork and South Fork, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.6401, lon: -80.2994, st: VASTOCK },
  { id: 'roundmeadow', n: 'Round Meadow Creek', a: 'Patrick Co., VA · below the Parkway', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category C, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.7121, lon: -80.4257, st: VASTOCK },
  { id: 'clarks', n: 'Clarks Creek', a: 'Patrick Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.5670, lon: -80.5307, st: VASTOCK },
  { id: 'araratva', n: 'Ararat River (Virginia)', a: 'Patrick Co., VA · headwaters above Mount Airy', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.5924, lon: -80.5400, st: VASTOCK },
  // Added Dec 2026 to cover 100 miles around Winston-Salem. Virginia waters and pins from the Virginia DWR
  // stocked trout layer; NC pins from the NCWRC trout streams layer, with classes checked against the current NC digest.
  // Gauges are USGS stations on the same stream within about 6 km of the stocked reach.
  { id: 'wolfbland', n: 'Wolf Creek (Bland)', a: 'Bland Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.2453, lon: -81.0995, st: VASTOCK },
  { id: 'lickcreek', n: 'Lick Creek', a: 'Bland Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.036, lon: -81.3752, st: VASTOCK },
  { id: 'burksfork', n: 'Burks Fork', a: 'Floyd Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer. Upper reaches hold wild trout.', v: 0, lat: 36.8149, lon: -80.5051, st: VASTOCK },
  { id: 'littleriverva', n: 'Little River (Floyd)', a: 'Floyd Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Little River (Category A) and West Fork Little River (Category B), per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.9016, lon: -80.414, st: VASTOCK },
  { id: 'laurelfloyd', n: 'Laurel Fork (Floyd)', a: 'Floyd Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.7587, lon: -80.4404, st: VASTOCK },
  { id: 'goosecreek', n: 'Goose Creek', a: 'Floyd Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.0946, lon: -80.2073, usgs: '02053730', gname: 'Goose Creek at Rt 653 near Crockett Spring', st: VASTOCK },
  { id: 'littleindian', n: 'Little Indian Creek', a: 'Floyd Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.9753, lon: -80.5225, st: VASTOCK },
  { id: 'pigg', n: 'Pigg River', a: 'Franklin Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.9667, lon: -79.9414, st: VASTOCK },
  { id: 'runnettbag', n: 'Runnett Bag Creek', a: 'Franklin Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.9052, lon: -80.1572, st: VASTOCK },
  { id: 'stonygiles', n: 'Stony Creek (Giles)', a: 'Giles Co., VA · near Pembroke', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer. Little Stony Creek and Mill Creek nearby are special regulation waters.', v: 0, lat: 37.4142, lon: -80.6224, st: VASTOCK },
  { id: 'dismal', n: 'Dismal Creek', a: 'Giles Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.1894, lon: -80.8912, st: VASTOCK },
  { id: 'wolfgiles', n: 'Wolf Creek (Giles)', a: 'Giles Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.3224, lon: -80.8282, usgs: '03175500', gname: 'Wolf Creek near Narrows', st: VASTOCK },
  { id: 'craigcreek', n: 'Craig Creek', a: 'Montgomery Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.3336, lon: -80.3353, st: VASTOCK },
  { id: 'toms', n: 'Toms Creek', a: 'Montgomery Co., VA · near Blacksburg', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.2234, lon: -80.5304, st: VASTOCK },
  { id: 'peakcreek', n: 'Peak Creek', a: 'Pulaski Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category B, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.0437, lon: -80.7527, st: VASTOCK },
  { id: 'roanokeriver', n: 'Roanoke River (Salem and Roanoke)', a: 'Roanoke Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Category A in Salem and the City of Roanoke, plus Delayed Harvest sections in Salem and at Green Hill Park, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.2823, lon: -80.069, usgs: '02055000', gname: 'Roanoke River at Roanoke', st: VASTOCK },
  { id: 'glade', n: 'Glade Creek', a: 'Roanoke Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.2885, lon: -79.8884, st: VASTOCK },
  { id: 'tinker', n: 'Tinker Creek', a: 'Roanoke Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 37.2909, lon: -79.9218, usgs: '0205551614', gname: 'Tinker Creek above Glade Creek at Roanoke', st: VASTOCK },
  { id: 'mfholston', n: 'Middle Fork Holston River', a: 'Smyth Co., VA · Marion and Chilhowie', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Category A at Marion and Chilhowie, Category B upstream, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.8832, lon: -81.3684, usgs: '03474000', gname: 'Middle Fork Holston at Seven Mile Ford', st: VASTOCK },
  { id: 'sfholston', n: 'South Fork Holston River', a: 'Smyth Co., VA · Sugar Grove', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A (including below Buller Dam), plus a special regulation section, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.7634, lon: -81.4922, usgs: '03471500', gname: 'South Fork Holston at Riverside near Chilhowie', st: VASTOCK },
  { id: 'staley', n: 'Staley Creek', a: 'Smyth Co., VA · near Marion', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.823, lon: -81.4874, st: VASTOCK },
  { id: 'whitetop', n: 'Whitetop Laurel Creek', a: 'Washington Co., VA · near Damascus', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water: Category A sections and special regulation sections, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.646, lon: -81.689, st: VASTOCK },
  { id: 'cripple', n: 'Cripple Creek', a: 'Wythe Co., VA', k: 'trout', f: ['free'], reg: 'Virginia stocked trout water, Category A, per the Virginia DWR stocked trout waters layer.', v: 0, lat: 36.8322, lon: -81.0579, st: VASTOCK },
  { id: 'bigglade', n: 'Big Glade Creek', a: 'Alleghany Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported, per the NC regulations digest.', v: 0, lat: 36.4813, lon: -81.0485, st: NCSTOCK },
  { id: 'bigpine', n: 'Big Pine Creek', a: 'Alleghany Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported, per the NC regulations digest.', v: 0, lat: 36.4885, lon: -80.9921, st: NCSTOCK },
  { id: 'beaverashe', n: 'Beaver Creek (Ashe)', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from NC 221 to South Beaver Creek, per the NC regulations digest.', v: 0, lat: 36.3663, lon: -81.4481, st: NCSTOCK },
  { id: 'biglaurel', n: 'Big Laurel Creek', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1315 bridge to the North Fork New River, per the NC regulations digest.', v: 0, lat: 36.4681, lon: -81.6438, st: NCSTOCK },
  { id: 'buffalo', n: 'Buffalo Creek', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1133 bridge to the NC 194-88 bridge, per the NC regulations digest.', v: 0, lat: 36.4295, lon: -81.525, st: NCSTOCK },
  { id: 'cranberry', n: 'Cranberry Creek', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the Alleghany line to the South Fork New River, per the NC regulations digest.', v: 0, lat: 36.4483, lon: -81.3, st: NCSTOCK },
  { id: 'nfnew', n: 'North Fork New River', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the Watauga line to Sharp Dam, per the NC regulations digest.', v: 0, lat: 36.4326, lon: -81.6354, st: NCSTOCK },
  { id: 'roan', n: 'Roan Creek', a: 'Ashe Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported, per the NC regulations digest.', v: 0, lat: 36.3923, lon: -81.366, st: NCSTOCK },
  { id: 'lostcove', n: 'Lost Cove Creek', a: 'Avery Co., NC · Wilson Creek game land', k: 'trout', f: ['free'], reg: 'Catch and release, artificial flies and lures only, game land portion; Gragg Prong and Rockhouse Creek excluded, per the NC regulations digest.', v: 0, lat: 36.0295, lon: -81.8356, st: NCSTOCK },
  { id: 'northtoe', n: 'North Toe River', a: 'Avery Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported in two sections (Watauga Street to the Roby Shoemaker park, and SR 1164 to the Mitchell line), per the NC regulations digest.', v: 0, lat: 36.066, lon: -82.0018, st: NCSTOCK },
  { id: 'catawba', n: 'Catawba River tailwater', a: 'Burke Co., NC · below Lake James', k: 'trout', f: ['free'], reg: 'Special Regulation from Muddy Creek to the Morganton water intake dam: 2 trout a day, 14 in. minimum, no bait restrictions, no closed season, per the NC regulations digest.', v: 0, lat: 35.7571, lon: -81.7914, usgs: '0213903612', gname: 'Catawba River at Calvin', st: NCSTOCK },
  { id: 'henryfork', n: 'Henry Fork', a: 'Burke Co., NC · South Mountains State Park', k: 'trout', f: ['free'], reg: 'Catch and release, artificial flies and lures only, inside South Mountains State Park, per the NC regulations digest.', v: 0, lat: 35.6074, lon: -81.7286, st: NCSTOCK },
  { id: 'jacobfork', n: 'Jacob Fork', a: 'Burke Co., NC · South Mountains State Park', k: 'trout', f: ['dh', 'free'], reg: 'Delayed Harvest from Shinny Creek to the lower park boundary, per the NC regulations digest.', v: 0, lat: 35.5956, lon: -81.6201, usgs: '02143040', gname: 'Jacob Fork at Ramsey', st: NCSTOCK },
  { id: 'nfcatawba', n: 'North Fork Catawba River', a: 'McDowell Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the headwaters to the SR 1569 bridge, per the NC regulations digest.', v: 0, lat: 35.9135, lon: -81.9407, st: NCSTOCK },
  { id: 'danstokes', n: 'Dan River (Stokes trout water)', a: 'Stokes Co., NC · below the Virginia line', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the Virginia line to 200 yards below the end of SR 1421, per the NC regulations digest.', v: 0, lat: 36.5335, lon: -80.3933, st: NCSTOCK },
  { id: 'lovills', n: 'Lovills Creek', a: 'Surry Co., NC · Mount Airy', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the US 52 Business bridge to the Ararat River, per the NC regulations digest.', v: 0, lat: 36.4962, lon: -80.6192, st: NCSTOCK },
  { id: 'pauls', n: 'Pauls Creek', a: 'Surry Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the Virginia line to 0.3 mi below the SR 1625 bridge, per the NC regulations digest.', v: 0, lat: 36.5414, lon: -80.6715, st: NCSTOCK },
  { id: 'beaverdam', n: 'Beaverdam Creek', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported, per the NC regulations digest.', v: 0, lat: 36.2927, lon: -81.8517, st: NCSTOCK },
  { id: 'beech', n: 'Beech Creek', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported, per the NC regulations digest.', v: 0, lat: 36.2369, lon: -81.8814, st: NCSTOCK },
  { id: 'dutch', n: 'Dutch Creek', a: 'Watauga Co., NC · Valle Crucis', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1136 bridge to the mouth; wild trout water above the bridge, per the NC regulations digest.', v: 0, lat: 36.2033, lon: -81.7818, st: NCSTOCK },
  { id: 'laurelwat', n: 'Laurel Creek (Watauga)', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Catch and release, artificial flies and lures only, from the North and South Fork confluence to Elk Creek; Hatchery Supported from the SR 1123 bridge to the Watauga River, per the NC regulations digest.', v: 0, lat: 36.1677, lon: -81.5224, st: NCSTOCK },
  { id: 'stonyfork', n: 'Stony Fork', a: 'Watauga Co., NC', k: 'trout', f: ['dh', 'free'], reg: 'Hatchery Supported from the SR 1500 bridge to the Wilkes line, per the NC regulations digest.', v: 0, lat: 36.1972, lon: -81.4662, st: NCSTOCK },
  { id: 'newradford', n: 'New River at Radford', a: 'Montgomery and Pulaski Co., VA · Radford', k: 'warm', f: ['warm'], reg: 'Warmwater. Smallmouth, musky and walleye. Virginia has special New River bass and musky limits; check which apply to this stretch.', v: 1, lat: 37.1418, lon: -80.5692, usgs: '03171000', gname: 'New River at Radford' },
  { id: 'uwharrie', n: 'Uwharrie River', a: 'Montgomery and Randolph Co., NC · near Eldorado', k: 'warm', f: ['warm'], reg: 'Warmwater. Bass and sunfish in the Uwharrie National Forest. Check the NC digest for limits.', v: 0, lat: 35.4315, lon: -80.0166, usgs: '02123500', gname: 'Uwharrie River near Eldorado' },
  { id: 'eno', n: 'Eno River', a: 'Orange and Durham Co., NC · Hillsborough to Durham', k: 'warm', f: ['warm'], reg: 'Warmwater. Bass and sunfish through Eno River State Park. Check the NC digest for limits.', v: 0, lat: 36.0722, lon: -78.9078, usgs: '02085070', gname: 'Eno River near Durham' },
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
// Virginia launch types and positions from the Virginia DWR boating access layer
// (services.dwr.virginia.gov/arcgis/rest/services/Public/BoatingAccessSites), checked Dec 2026.
export const LAUNCHES = {
  newwilson: [
    { n: 'Mouth of Wilson public boat landing', t: 'ramp', lat: 36.5853, lon: -81.3143, note: 'SR 93 bridge. Wilson Creek enters about a mile upstream.' },
    { n: 'Bridle Creek', t: 'ramp', lat: 36.5958, lon: -81.2422 },
    { n: 'Independence', t: 'ramp', lat: 36.5722, lon: -81.1524 },
  ],
  new: [
    { n: 'Baywood', t: 'ramp', lat: 36.6137, lon: -81.0458 },
    { n: 'Riverside', t: 'ramp', lat: 36.6726, lon: -81.0222 },
    { n: 'Oldtown', t: 'ramp', lat: 36.6813, lon: -80.9735 },
  ],
  newfoster: [
    { n: 'Ivanhoe', t: 'gravel', lat: 36.8223, lon: -80.9492 },
    { n: 'Loafers Rest', t: 'shore', lat: 36.816, lon: -80.9463 },
    { n: 'Byllesby Pool', t: 'ramp', lat: 36.7736, lon: -80.9366 },
    { n: 'Austinville', t: 'ramp', lat: 36.8539, lon: -80.9185 },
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

// ---------------------------------------------------------------------------
// Fishable ranges, by water id. Compared with the live reading at the water's gauge.
//   ideal  [low, high] best wade or float range
//   high   above this the water is high or blown out
//   unit   'cfs' (default) or 'ft' (gauge height, for gauges used by height)
//   wade   wadeable comfortably up to this flow
//   note   short advice shown on the card
// These are local estimates, not official numbers. Edit them as guides learn better.
export const RANGES = {
  watauga: { ideal: [60, 180], high: 300, wade: 120, note: 'Easy wading under 120 cfs. Strong winter and spring flows up to 200 cfs.' },
  wilson: { unit: 'ft', ideal: [3.5, 4.3], high: 4.8, note: 'This gauge reports gauge height and water temperature rather than flow. The gorge water rises fast.' },
  mitchell: { ideal: [50, 130], high: 220, note: 'Prime Delayed Harvest and wild trout wading water. Clears quickly after rain.' },
  ararat: { ideal: [100, 250], high: 400, wade: 180, note: 'Good wading below 180 cfs. Fishable from the bank or a kayak up to about 280 cfs.' },
  linville: { ideal: [70, 180], high: 300, wade: 140, note: 'Steep pocket water. Stay below 140 cfs for comfortable boulder hopping.' },
  sfnew: { ideal: [200, 550], high: 850, wade: 320, note: 'Smallmouth, musky and Delayed Harvest trout. Wadeable under about 320 cfs. Ideal kayak or drift float between 300 and 550 cfs.' },
  lowdan: { ideal: [80, 200], high: 320, note: 'Smallmouth and seasonal trout. Prime upper Dan wading and shallow-draft canoe water.' },
  mayo: { ideal: [110, 280], high: 450, wade: 160, note: 'Smallmouth and Roanoke bass. Wade the shoals below 160 cfs. Ideal kayak float around 180 to 280 cfs.' },
  yadkinenon: { ideal: [900, 2200], high: 3500, note: 'Smallmouth and spotted bass. A float river near Winston-Salem and Clemmons that turns muddy fast above 3,000 cfs.' },
  yadkincollege: { ideal: [1100, 2800], high: 4500, note: 'Smallmouth, white bass and stripers. Bigger mainstem float water with strong winter and spring current.' },
};

// NC trout water classifications, shown as sign triangles on the tiles.
// Sign colors from the NC regulations digest (eregulations.com/northcarolina, general mountain trout regulations).
export const NCSIGNS = {
  HS: { name: 'Hatchery Supported', fill: '#1f7a3a', edge: '#ffffff' },     // green-and-white
  DH: { name: 'Delayed Harvest', fill: '#111111', edge: '#ffffff' },        // black-and-white
  WT: { name: 'Wild Trout', fill: '#1d4f9c', edge: '#f2c200' },             // blue-and-yellow
  CR: { name: 'Catch and Release, Artificial Flies and Lures Only', fill: '#c4262e', edge: '#f2c200' }, // red-and-yellow
  SR: { name: 'Special Regulation', fill: '#ffffff', edge: '#c4262e' },     // white-and-red
};
// Classifications on each NC water, taken from the regulation text above (same NC digest).
export const CLASSES = {
  bigglade: ['HS'], bigpine: ['HS'], beaverashe: ['HS'], biglaurel: ['HS'], buffalo: ['HS'], cranberry: ['HS'], nfnew: ['HS'], roan: ['HS'], lostcove: ['CR'], northtoe: ['HS'], catawba: ['SR'], henryfork: ['CR'], jacobfork: ['DH'], nfcatawba: ['HS'], danstokes: ['HS'], lovills: ['HS'], pauls: ['HS'], beaverdam: ['HS'], beech: ['HS'], dutch: ['HS', 'WT'], laurelwat: ['CR', 'HS'], stonyfork: ['HS'],
  watauga: ['DH'], elkriver: ['CR', 'HS'], wilson: ['DH', 'HS'], helton: ['DH', 'CR'], sfnew: ['DH'],
  elkcreek: ['DH', 'HS'], reddies: ['DH', 'HS'], roaring: ['DH', 'HS', 'WT'], mitchell: ['DH'], ararat: ['DH', 'HS'],
  littleriver: ['HS'], stonemtn: ['DH', 'WT'], linville: ['HS'], yadkinpat: ['HS'], fisher: ['HS'],
  bigelkin: ['HS'], littlefisher: ['HS'], covecreek: ['HS'], meatcamp: ['HS'], mfnew: ['HS'],
};
// Waters matched against the NCWRC Daily Trout Stockings table (County and Stream columns).
// county may be one county or a list. History builds up from Dec 12, 2026, when tracking started.
export const STOCKMATCH = {
  watauga: { county: 'Watauga', stream: /WATAUGA/i },
  elkriver: { county: 'Avery', stream: /ELK RIVER/i },
  wilson: { county: ['Caldwell', 'Avery'], stream: /WILSON/i },
  helton: { county: 'Ashe', stream: /HELTON|BIG HORSE/i },
  sfnew: { county: 'Ashe', stream: /SOUTH FORK NEW|S\.? ?F\.? NEW/i },
  elkcreek: { county: ['Wilkes', 'Watauga'], stream: /^ELK CREEK/i },
  reddies: { county: 'Wilkes', stream: /REDDIES/i },
  roaring: { county: 'Wilkes', stream: /\bE(AST|\.)? ?PRONG ROARING/i },
  mitchell: { county: 'Surry', stream: /MITCHELL/i },
  ararat: { county: 'Surry', stream: /ARARAT/i },
  littleriver: { county: 'Alleghany', stream: /^LITTLE RIVER/i },
  stonemtn: { county: ['Wilkes', 'Alleghany'], stream: /STONE MOUNTAIN/i },
  linville: { county: ['Burke', 'Avery'], stream: /LINVILLE/i },
  yadkinpat: { county: 'Caldwell', stream: /YADKIN/i },
  fisher: { county: 'Surry', stream: /^(?!LITTLE).*FISHER|COOPER/i },
  bigelkin: { county: 'Surry', stream: /BIG ELKIN/i },
  littlefisher: { county: 'Surry', stream: /LITTLE FISHER/i },
  covecreek: { county: 'Watauga', stream: /^COVE CREEK/i },
  meatcamp: { county: 'Watauga', stream: /MEAT CAMP/i },
  mfnew: { county: 'Watauga', stream: /MIDDLE FORK.*NEW/i },
  bigglade: { county: 'Alleghany', stream: /GLADE/i },
  bigpine: { county: 'Alleghany', stream: /BIG PINE/i },
  beaverashe: { county: 'Ashe', stream: /^BEAVER CREEK/i },
  biglaurel: { county: 'Ashe', stream: /BIG LAUREL/i },
  buffalo: { county: 'Ashe', stream: /BUFFALO/i },
  cranberry: { county: 'Ashe', stream: /CRANBERRY/i },
  nfnew: { county: 'Ashe', stream: /NORTH FORK NEW|N\.? ?F\.? NEW/i },
  roan: { county: 'Ashe', stream: /ROAN/i },
  northtoe: { county: 'Avery', stream: /NORTH TOE|N\.? TOE/i },
  jacobfork: { county: 'Burke', stream: /JACOB/i },
  nfcatawba: { county: 'McDowell', stream: /NORTH FORK CATAWBA|N\.? ?F\.? CATAWBA/i },
  danstokes: { county: 'Stokes', stream: /^DAN RIVER/i },
  lovills: { county: 'Surry', stream: /LOVILLS/i },
  pauls: { county: 'Surry', stream: /PAULS/i },
  beaverdam: { county: 'Watauga', stream: /BEAVERDAM/i },
  beech: { county: 'Watauga', stream: /BEECH/i },
  dutch: { county: 'Watauga', stream: /DUTCH/i },
  laurelwat: { county: 'Watauga', stream: /^LAUREL CREEK/i },
  stonyfork: { county: 'Watauga', stream: /STONY FORK/i },
};

// Virginia trout regulation types per water, from the DWR-based regulation text above.
// A, B, C = DWR stocking categories; DH Delayed Harvest; SR special regulation; CR catch and release; FF fee fishing.
export const VACLASS = {
  littlereed: ['A'],
  rockcastle: ['B'],
  chestnut: ['DH', 'SR', 'CR'],
  bigwilson: ['A', 'SR'],
  updan: ['A', 'B', 'SR', 'CR'],
  smith: ['SR'],
  foxva: ['B'],
  elkva: ['A'],
  heltonva: ['B'],
  stewarts: ['B', 'SR', 'CR'],
  crooked: ['A', 'FF'],
  southmayo: ['C'],
  roundmeadow: ['C'],
  clarks: ['B'],
  araratva: ['B'],
  wolfbland: ['A'],
  lickcreek: ['B'],
  burksfork: ['A'],
  littleriverva: ['A', 'B'],
  laurelfloyd: ['B'],
  goosecreek: ['B'],
  littleindian: ['B'],
  pigg: ['A'],
  runnettbag: ['B'],
  stonygiles: ['A', 'SR'],
  dismal: ['B'],
  wolfgiles: ['B'],
  craigcreek: ['B'],
  toms: ['B'],
  peakcreek: ['B'],
  roanokeriver: ['A', 'DH'],
  glade: ['A'],
  tinker: ['A'],
  mfholston: ['A', 'B'],
  sfholston: ['A', 'SR'],
  staley: ['A'],
  whitetop: ['A', 'SR'],
  cripple: ['A'],
};

// Virginia waters matched against the Virginia DWR trout stocking report (County and Waterbody columns).
// County names are compared without "County" or "City". History builds up from Dec 12, 2026.
export const VASTOCKMATCH = {
  littlereed: { county: 'Carroll', stream: /LITTLE REED/i },
  rockcastle: { county: 'Patrick', stream: /ROCK ?CASTLE/i },
  chestnut: { county: ['Carroll', 'Grayson'], stream: /CHESTNUT/i },
  bigwilson: { county: 'Grayson', stream: /BIG WILSON/i },
  updan: { county: 'Patrick', stream: /^DAN RIVER/i },
  smith: { county: 'Henry', stream: /SMITH RIVER/i },
  foxva: { county: 'Grayson', stream: /FOX CREEK/i },
  elkva: { county: 'Grayson', stream: /^ELK CREEK/i },
  heltonva: { county: 'Grayson', stream: /HELTON/i },
  stewarts: { county: 'Carroll', stream: /STEWARTS/i },
  crooked: { county: 'Carroll', stream: /CROOKED/i },
  southmayo: { county: 'Patrick', stream: /SOUTH MAYO|S\.? ?MAYO/i },
  roundmeadow: { county: 'Patrick', stream: /ROUND MEADOW/i },
  clarks: { county: 'Patrick', stream: /CLARKS/i },
  araratva: { county: 'Patrick', stream: /ARARAT/i },
  wolfbland: { county: 'Bland', stream: /WOLF CREEK/i },
  lickcreek: { county: 'Bland', stream: /LICK CREEK/i },
  burksfork: { county: 'Floyd', stream: /BURKS/i },
  littleriverva: { county: 'Floyd', stream: /LITTLE RIVER/i },
  laurelfloyd: { county: 'Floyd', stream: /LAUREL FORK/i },
  goosecreek: { county: 'Floyd', stream: /GOOSE/i },
  littleindian: { county: 'Floyd', stream: /LITTLE INDIAN/i },
  pigg: { county: 'Franklin', stream: /PIGG/i },
  runnettbag: { county: 'Franklin', stream: /RUNNETT/i },
  stonygiles: { county: 'Giles', stream: /^(BIG )?STONE?Y CREEK/i },
  dismal: { county: 'Giles', stream: /DISMAL/i },
  wolfgiles: { county: 'Giles', stream: /WOLF CREEK/i },
  craigcreek: { county: 'Montgomery', stream: /CRAIG CREEK/i },
  toms: { county: 'Montgomery', stream: /TOMS/i },
  peakcreek: { county: 'Pulaski', stream: /PEAK CREEK/i },
  roanokeriver: { county: ['Roanoke', 'Salem'], stream: /ROANOKE RIVER/i },
  glade: { county: 'Roanoke', stream: /GLADE/i },
  tinker: { county: 'Roanoke', stream: /TINKER/i },
  mfholston: { county: ['Smyth', 'Washington'], stream: /MIDDLE FORK HOLSTON|M\.? ?F\.? HOLSTON/i },
  sfholston: { county: 'Smyth', stream: /SOUTH FORK HOLSTON|S\.? ?F\.? HOLSTON/i },
  staley: { county: 'Smyth', stream: /STALEY/i },
  whitetop: { county: 'Washington', stream: /WHITETOP/i },
  cripple: { county: 'Wythe', stream: /CRIPPLE/i },
};
