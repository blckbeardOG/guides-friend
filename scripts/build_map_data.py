"""Builds the map layers in site/data from public state and federal GIS services.

Run by hand when the source layers change:  python3 scripts/build_map_data.py
Needs: pip install shapely

Sources (all public, no key):
  NC trout streams   NCWRC Public Mountain Trout Waters layer (via NCDOT ArcGIS). Approximate,
                     reflects the 2015-16 digest, so it is drawn for location only.
  VA wild trout      Virginia DWR TroutApp layer 2 (class I-IV, brook/brown/rainbow flags).
  VA stocked trout   Virginia DWR Public/StockedTroutWaters layer 1.
  National Forest    USDA Forest Service EDW Basic Ownership (Forest Service owned land only).
"""
import json, math, re, subprocess, sys, urllib.parse, urllib.request
from pathlib import Path
from shapely.geometry import shape, mapping, box, Point

ROOT = Path(__file__).resolve().parent.parent
BBOX = (-82.1, 34.6, -78.3, 37.6)  # covers 100 miles around Winston-Salem
UA = {'User-Agent': 'FishermansFriend map builder'}

def get(url, params):
    q = urllib.parse.urlencode({**params, 'geometry': ','.join(map(str, BBOX)), 'geometryType': 'esriGeometryEnvelope',
                                'inSR': 4326, 'outSR': 4326, 'spatialRel': 'esriSpatialRelIntersects', 'f': 'geojson'})
    with urllib.request.urlopen(urllib.request.Request(url + '/query?' + q, headers=UA), timeout=180) as r:
        j = json.load(r)
    if j.get('exceededTransferLimit') or (j.get('properties') or {}).get('exceededTransferLimit'):
        sys.exit('Too many features from ' + url)
    return j['features']

NC = 'https://gis11.services.ncdot.gov/arcgis/rest/services/NCDOTApp_ESM/NCDOT_WRCPMTWStreams/MapServer/0'
VAW = 'https://services.dwr.virginia.gov/arcgis/rest/services/Projects/TroutApp/FeatureServer/2'
VAS = 'https://services.dwr.virginia.gov/arcgis/rest/services/Public/StockedTroutWaters/FeatureServer/1'
USFS = 'https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_BasicOwnership_02/MapServer/0'

NCCODE = {'Hatchery Supported Trout Waters': 'HS', 'Delayed Harvest Trout Waters': 'DH', 'Wild Trout Waters': 'WT',
          'Wild Trout/Natural Bait Waters': 'WT', 'Catch and Release/Artificial Lures Only Trout Waters': 'CR',
          'Catch and Release/Artificial Flies Only Trout Waters': 'CR', 'Special Regulation Trout Waters': 'SR'}
clip = box(*BBOX)

def rnd(g, tol):
    g = g.intersection(clip).simplify(tol, preserve_topology=False)
    if g.is_empty: return None
    m = mapping(g)
    def r(c): return [r(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 4), round(c[1], 4)]
    m['coordinates'] = r(m['coordinates'])
    return m

streams, raw = [], []
for f in get(NC, {'where': '1=1', 'outFields': 'Displ_Name,FIRST_WRC_'}):
    p = f['properties']; g = shape(f['geometry'])
    code = NCCODE.get(p.get('FIRST_WRC_'))
    if not code: continue
    name = (p.get('Displ_Name') or '').strip() or 'Unnamed stream'
    raw.append(('NC', name, code, g, {}))
for f in get(VAW, {'where': '1=1', 'outFields': 'NAME,CLASS,BROOK,BROWN,RAINBOW'}):
    p = f['properties']; g = shape(f['geometry'])
    sp = [s for s, k in (('brook', 'BROOK'), ('brown', 'BROWN'), ('rainbow', 'RAINBOW')) if (p.get(k) or '').upper() == 'Y']
    raw.append(('VA', (p.get('NAME') or 'Unnamed stream').strip(), 'WT', g, {'cls': p.get('CLASS'), 'sp': sp}))
for f in get(VAS, {'where': '1=1', 'outFields': 'Waterbody,StockSched,Designation'}):
    p = f['properties']; g = shape(f['geometry'])
    d = (p.get('Designation') or '').strip(); s = (p.get('StockSched') or '').strip()
    if d == 'WT' or (not s and d != 'DH'): continue  # wild reaches come from the TroutApp layer
    code = 'DH' if d == 'DH' else 'SR' if d == 'SR' else 'FF' if d == 'FF' else 'HS'
    raw.append(('VA', (p.get('Waterbody') or '').strip(), code, g, {'cat': s if s in 'ABC' and s else None}))

for st, name, code, g, extra in raw:
    m = rnd(g, 0.0003)
    if m: streams.append({'type': 'Feature', 'geometry': m, 'properties': {'s': st, 'n': name, 'c': code, **{k: v for k, v in extra.items() if v}}})

forest, fraw = [], []
for f in get(USFS, {'where': "ownerclassification='USDA FOREST SERVICE'", 'outFields': 'forestname', 'maxAllowableOffset': 0.001}):
    g = shape(f['geometry']).buffer(0)
    fraw.append((g, f['properties']['forestname']))
    m = rnd(g, 0.0015)
    if m: forest.append({'type': 'Feature', 'geometry': m, 'properties': {'n': f['properties']['forestname']}})

# Tags per water: wild trout details (VA from DWR TroutApp; NC from the current digest in CLASSES)
# and whether the pin sits on National Forest land.
waters = json.loads(subprocess.check_output(['node', '-e', "import('./site/waters.js').then(m=>console.log(JSON.stringify(m.WATERS.map(w=>({id:w.id,n:w.n,a:w.a,lat:w.lat,lon:w.lon})))))"], cwd=ROOT))
def km(g, lon, lat):
    d = g.distance(Point(lon, lat))
    return d * 111 * (0.85)
def key(n): return re.sub(r'\(.*?\)|\b(creek|river|fork|prong|east|west|north|south|middle|upper|lower)\b|[^a-z ]', ' ', n.lower()).split()
derived = {'wild': {}, 'forest': {}}
fpolys = [(g.buffer(0.004), n) for g, n in fraw]  # within about 400 m of Forest Service land
for w in waters:
    pt = Point(w['lon'], w['lat'])
    for g, n in fpolys:
        if g.contains(pt): derived['forest'][w['id']] = n
    if ', VA' not in w['a'] and 'VA ·' not in w['a']: continue
    k = set(key(w['n']))
    best = None
    for st, name, code, g, extra in raw:
        if st != 'VA' or code != 'WT' or not (k & set(key(name))): continue
        d = km(g, w['lon'], w['lat'])
        if d < 3 and (not best or d < best[0]): best = (d, name, extra)
    if best: derived['wild'][w['id']] = {'n': best[1], 'cls': best[2].get('cls'), 'sp': best[2].get('sp')}

out = ROOT / 'site' / 'data'
(out / 'streams.geojson').write_text(json.dumps({'type': 'FeatureCollection', 'features': streams}, separators=(',', ':')))
(out / 'forest.geojson').write_text(json.dumps({'type': 'FeatureCollection', 'features': forest}, separators=(',', ':')))
(out / 'derived.json').write_text(json.dumps(derived, indent=1))
print(len(streams), 'stream reaches;', len(forest), 'forest areas;', 'wild', derived['wild'], 'forest', derived['forest'])
