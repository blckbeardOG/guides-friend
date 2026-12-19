"""Land status along the trout stream lines: public, restricted or unknown (assume private).

Run by hand after build_map_data.py:  python3 scripts/build_access.py   (needs shapely)

Inputs:
  site/data/streams.geojson   trout stream lines (NCWRC PMTW, Virginia DWR), built by build_map_data.py
  USGS PAD-US 4.1 Fee layer   edits.nationalmap.gov/arcgis/rest/services/PAD-US/PAD_US_4_1/MapServer/0
                              Pub_Access: OA open, RA restricted, XA closed, UK unknown. Citation: USGS GAP 2025 PAD-US 4.1.
  site/data/land.geojson, forest.geojson   NC game lands, state parks and forests, WRC land, VA WMAs, National Forest
                              (all open to public entry; used where PAD-US has no polygon).
Rules: open (OA, or our public layers) is public. PAD-US also holds overlapping records such as funding projects
and easements marked RA on top of open game land (checked on Wilson Creek, Dec 2026), so open wins where they
overlap. Restricted or closed (RA, XA) with no open record is restricted. Everything else, including PAD-US
"unknown", is unknown and treated as private. No owner names are kept:
only the manager type (federal, state, local, private, nonprofit).
Outputs:
  site/data/access.geojson    stream segments, properties a (p public, r restricted, u unknown), n stream, m manager type
  site/data/access.json       per water: miles of public, restricted and unknown mapped trout stream within 2 km of the pin
                              with a matching name, plus the build date and sources
"""
import json, math, re, subprocess, sys, time, urllib.parse, urllib.request
from datetime import date
from pathlib import Path
from shapely.geometry import shape, mapping, Point
from shapely.ops import unary_union
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'site' / 'data'
UA = {'User-Agent': 'FishermansFriend map builder'}
PAD = 'https://edits.nationalmap.gov/arcgis/rest/services/PAD-US/PAD_US_4_1/MapServer/0'
_R = json.loads((D / 'waters.json').read_text())['region']
_dl, _dn = (_R['radius_mi'] + 5) / 69.0, (_R['radius_mi'] + 5) / (69.0 * math.cos(math.radians(_R['lat'])))
BBOX = (round(_R['lon'] - _dn, 2), round(_R['lat'] - _dl, 2), round(_R['lon'] + _dn, 2), round(_R['lat'] + _dl, 2))
MT = {'FED': 'federal', 'STAT': 'state', 'LOC': 'local government', 'DIST': 'special district', 'JNT': 'joint', 'NGO': 'nonprofit',
      'PVT': 'private', 'TRIB': 'tribal', 'TERR': 'territorial', 'UNK': 'unknown'}

def pad():
    out, off = [], 0
    while True:
        q = urllib.parse.urlencode({'where': '1=1', 'geometry': ','.join(map(str, BBOX)), 'geometryType': 'esriGeometryEnvelope', 'inSR': 4326,
                                    'outSR': 4326, 'spatialRel': 'esriSpatialRelIntersects', 'outFields': 'Pub_Access,Mang_Type',
                                    'maxAllowableOffset': 0.0002, 'resultOffset': off, 'resultRecordCount': 2000, 'orderByFields': 'OBJECTID', 'f': 'geojson'})
        for t in range(4):
            try:
                with urllib.request.urlopen(urllib.request.Request(PAD + '/query?' + q, headers=UA), timeout=300) as r: j = json.load(r); break
            except Exception as e:
                if t == 3: raise
                time.sleep(5 * (t + 1))
        fs = j.get('features', [])
        out += fs; off += len(fs)
        print('PAD-US', off, file=sys.stderr)
        if len(fs) < 2000: return out

polys = {'open': [], 'res': []}
mang = []
for f in pad():
    if not f.get('geometry'): continue
    p = f['properties']; a = p.get('Pub_Access')
    g = shape(f['geometry']).buffer(0)
    if a == 'OA': polys['open'].append(g); mang.append((g, MT.get(p.get('Mang_Type'), 'unknown')))
    elif a in ('RA', 'XA'): polys['res'].append(g); mang.append((g, MT.get(p.get('Mang_Type'), 'unknown')))
ours = [shape(f['geometry']).buffer(0) for fn in ('land.geojson', 'forest.geojson') for f in json.loads((D / fn).read_text())['features']]
polys['open'] += ours
print(len(polys['open']), 'open,', len(polys['res']), 'restricted polygons', file=sys.stderr)
T = {k: (STRtree(v), v) for k, v in polys.items()}
MTREE = STRtree([g for g, _ in mang])

def near(kind, g):
    tree, v = T[kind]
    hits = [v[i] for i in tree.query(g) if v[i].intersects(g)]
    return unary_union(hits) if hits else None

def km(g):  # length in km, local equirectangular
    lat = g.centroid.y
    import shapely
    return shapely.transform(g, lambda c: c * [111.32 * math.cos(math.radians(lat)), 110.57]).length

def rnd(g):
    m = mapping(g.simplify(0.00015, preserve_topology=False))
    def r(c): return [r(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], 4), round(c[1], 4)]
    m['coordinates'] = r(m['coordinates'])
    return m

segs, per = [], []
for f in json.loads((D / 'streams.geojson').read_text())['features']:
    g = shape(f['geometry']); n = f['properties'].get('n')
    R = near('res', g); O = near('open', g)
    pub = g.intersection(O) if O is not None else None
    res = (g.intersection(R).difference(O) if O is not None else g.intersection(R)) if R is not None else None
    unk = g
    for x in (R, O):
        if x is not None: unk = unk.difference(x)
    for a, part in (('r', res), ('p', pub), ('u', unk)):
        if part is None or part.is_empty or part.length == 0: continue
        lines = [x for x in getattr(part, 'geoms', [part]) if x.geom_type in ('LineString', 'MultiLineString') and x.length > 0]
        if not lines: continue
        part = unary_union(lines)
        m = None
        if a != 'u':
            c = part.interpolate(0.5, normalized=True) if part.geom_type == 'LineString' else part.representative_point()
            for i in MTREE.query(c.buffer(0.0005)):
                if mang[i][0].intersects(c.buffer(0.0005)): m = mang[i][1]; break
        props = {'a': a, 'n': n}
        if m: props['m'] = m
        segs.append({'type': 'Feature', 'geometry': rnd(part), 'properties': props})
        per.append((n, a, part))

waters = json.loads(subprocess.check_output(['node', '-e', "import('./site/waters.js').then(m=>console.log(JSON.stringify(m.WATERS.map(w=>({id:w.id,n:w.n,k:w.k,lat:w.lat,lon:w.lon})))))"], cwd=ROOT))
def key(n): return set(re.sub(r'\(.*?\)|\b(creek|river|fork|prong|east|west|north|south|middle|upper|lower|the|and|of)\b|[^a-z ]', ' ', (n or '').lower()).split())
summary = {}
for w in waters:
    if w['k'] != 'trout': continue
    pt, k = Point(w['lon'], w['lat']), key(w['n'])
    mi = {'p': 0.0, 'r': 0.0, 'u': 0.0}
    for n, a, part in per:
        if not (k & key(n)): continue
        if part.distance(pt) * 111 * 0.85 > 2: continue
        mi[a] += km(part) / 1.609
    if sum(mi.values()) > 0: summary[w['id']] = {x: round(v, 1) for x, v in mi.items()}

meta = {'built': date.today().isoformat(), 'src': 'USGS GAP 2025 PAD-US 4.1 (Fee, Pub_Access); NC game lands, state parks and forests, WRC land and Virginia WMAs; USDA Forest Service land',
        'note': 'Miles of mapped trout stream within 2 km of the pin with a matching name.', 'w': summary}
(D / 'access.geojson').write_text(json.dumps({'type': 'FeatureCollection', 'features': segs}, separators=(',', ':')))
(D / 'access.json').write_text(json.dumps(meta, indent=1) + '\n')
print(len(segs), 'segments;', len(summary), 'waters with mapped trout stream near the pin')
