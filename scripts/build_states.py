"""Builds site/data/states.geojson: state lines and state names for the Simple map.

Run by hand when the region changes:  python3 scripts/build_states.py
Needs: pip install shapely

Source (public, no key): USDA Forest Service EDW "States - Regional Extent" layer
(EDW_State_01/MapServer/1), the Forest Service Standard Reference copy of the US Census
TIGER 2015 state boundaries at full resolution. Shared borders come out once (one line
between two states), clipped to the box around the region in waters.json and simplified
to about 20 m, which is about one screen pixel at the Simple map's closest zoom (13).
"""
import json, math, urllib.parse, urllib.request
from pathlib import Path
from shapely.geometry import shape, mapping, box, Point
from shapely.ops import unary_union, linemerge

ROOT = Path(__file__).resolve().parent.parent
_R = json.loads((ROOT / 'site/data/waters.json').read_text())['region']
_dl, _dn = (_R['radius_mi'] + 5) / 69.0, (_R['radius_mi'] + 5) / (69.0 * math.cos(math.radians(_R['lat'])))
BBOX = (round(_R['lon'] - _dn, 2), round(_R['lat'] - _dl, 2), round(_R['lon'] + _dn, 2), round(_R['lat'] + _dl, 2))
SRC = 'https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_State_01/MapServer/1'
UA = {'User-Agent': 'FishermansFriend map builder'}
TOL = 0.0002  # degrees, about 20 m

def query(params):
    q = urllib.parse.urlencode({'geometry': ','.join(map(str, BBOX)), 'geometryType': 'esriGeometryEnvelope', 'inSR': 4326,
                                'outSR': 4326, 'spatialRel': 'esriSpatialRelIntersects', 'f': 'geojson', **params})
    with urllib.request.urlopen(urllib.request.Request(SRC + '/query?' + q, headers=UA), timeout=300) as r:
        return json.load(r)

ids = query({'where': '1=1', 'returnIdsOnly': 'true', 'f': 'json'})['objectIds']
states = []
for oid in ids:  # one state per request: full-resolution polygons are large
    f = query({'objectIds': oid, 'outFields': 'statename,state_postal_abbr', 'geometryPrecision': 6})['features'][0]
    states.append((f['properties']['statename'], shape(f['geometry'])))
    print(f"{f['properties']['statename']}: fetched")

clip = box(*BBOX)
# Every state's outline, merged so a border shared by two states is one line, then clipped and simplified.
lines = linemerge(unary_union([g.boundary for _, g in states]).intersection(clip))
lines = lines.simplify(TOL, preserve_topology=False)
rnd = lambda c: [round(c[0], 5), round(c[1], 5)]
geom = mapping(lines)
if geom['type'] == 'LineString': geom = {'type': 'MultiLineString', 'coordinates': [geom['coordinates']]}
geom['coordinates'] = [[rnd(c) for c in part] for part in geom['coordinates']]

# State names, placed by hand in open space (away from pins, cities and the state line) and checked to fall inside
# the state they name (checked against pins and city names at zooms 7 and 8, where they do not touch; NORTH CAROLINA
# sits far enough east of Charlotte that both show at zoom 6, the first view on phones up to 375 px wide). The page
# hides a state name that would cover a city name at any other zoom (placeCities in index.html).
LABELS = {'VIRGINIA': (-79.0, 36.8), 'NORTH CAROLINA': (-79.35, 35.15), 'TENNESSEE': (-82.5, 36.35),
          'WEST VIRGINIA': (-80.9, 37.6), 'SOUTH CAROLINA': (-81.0, 34.75)}
feats = [{'type': 'Feature', 'properties': {'k': 'border'}, 'geometry': geom}]
for name, (x, y) in LABELS.items():
    g = next(g for n, g in states if n.upper() == name)
    if not g.contains(Point(x, y)): raise SystemExit(f'{name} label point is outside {name}')
    feats.append({'type': 'Feature', 'properties': {'k': 'label', 'n': name}, 'geometry': {'type': 'Point', 'coordinates': [x, y]}})

out = {'type': 'FeatureCollection', 'source': 'US Census TIGER 2015 state boundaries via USDA Forest Service EDW_State_01 layer 1',
       'url': SRC, 'bbox': list(BBOX), 'features': feats}
(ROOT / 'site/data/states.geojson').write_text(json.dumps(out, separators=(',', ':')))
n = sum(len(p) for p in geom['coordinates'])
print(f"states.geojson: {len(geom['coordinates'])} lines, {n} points, labels: {[f['properties']['n'] for f in feats[1:]]}")
