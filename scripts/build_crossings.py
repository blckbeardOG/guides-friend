"""Road crossings on each trout water's mapped stream: public road bridges and culverts, for the card's Access section
("Roadside: check parking signs and posted land"). North Carolina from NCDOT, Virginia from VDOT.

Run by hand after build_map_data.py:  python3 scripts/build_crossings.py   (needs shapely)

Inputs:
  site/data/streams.geojson   trout stream lines (NCWRC Public Mountain Trout Waters, Virginia DWR), built by build_map_data.py
  NCDOT Bridge Locations      gis11.services.ncdot.gov/arcgis/rest/services/NCDOT_Bridges/MapServer/0 (NCDOT GIS Unit):
                              structure number, type, feature intersected (the stream), facility carried (the road),
                              route, maintenance responsibility
  NCDOT Access Control        gis11.services.ncdot.gov/arcgis/rest/services/NCDOT_AccessControlQtr/MapServer/0: roads with
                              full or partial access control (freeways and divided bypasses such as US 52 at Mount Airy),
                              where stopping at a bridge is not allowed or not safe
  VDOT Structures (SNBI)      services.arcgis.com/p5v98VHDX9Atv3l7/arcgis/rest/services/VDOT_Structures/FeatureServer/0 (VDOT):
                              structure number, type, features intersected, facility, route, owner
  VDOT Roads Prohibited to Bicycles and Pedestrians
                              services.arcgis.com/p5v98VHDX9Atv3l7/arcgis/rest/services/ProhibitedRoadways_NoRamp/FeatureServer/0:
                              limited access roads where walking is prohibited
Rules, for each trout water (not lakes or tailwaters):
  - its stream lines are the mapped trout stream lines in its state with a matching name that pass within 2 km of the
    pin (as access.json) and carry one of the water's classes in waters.json (nc_classes, or va_classes against the
    Virginia line's class and stocking category), so a crossing is on the water the card describes (a Delayed Harvest
    card does not list bridges on the same river's wild trout section);
  - a structure counts when it is a road bridge or culvert in the state inventory (no railroad, pedestrian or sign
    structures) on a public road, within 100 m of one of those lines, the inventory's feature intersected names the
    same stream, and its road is not an Interstate or an access-controlled road where stopping or walking is not allowed;
  - twin structures on one road within 150 m are kept once.
Only public road crossings of streams that agency layers already map are listed: no other points on wild trout water.
Output: site/data/crossings.json  { built, src: { nc, va }, note, w: { <id>: [ { r, t, lat, lon, km, no } ] } },
  r road (route and name as the state gives them), t bridge or culvert, km straight-line distance from the pin, no the
  state's structure number; nearest to the pin first.
"""
import json, math, re, subprocess, sys, time, urllib.parse, urllib.request
from datetime import date
from pathlib import Path
from shapely.geometry import shape, Point
from shapely.strtree import STRtree

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / 'site' / 'data'
UA = {'User-Agent': 'FishermansFriend map builder'}
NB = 'https://gis11.services.ncdot.gov/arcgis/rest/services/NCDOT_Bridges/MapServer'
AC = 'https://gis11.services.ncdot.gov/arcgis/rest/services/NCDOT_AccessControlQtr/MapServer/0'
VS = 'https://services.arcgis.com/p5v98VHDX9Atv3l7/arcgis/rest/services/VDOT_Structures/FeatureServer/0'
VP = 'https://services.arcgis.com/p5v98VHDX9Atv3l7/arcgis/rest/services/ProhibitedRoadways_NoRamp/FeatureServer/0'
WJ = json.loads((D / 'waters.json').read_text())
_R = WJ['region']
_dl, _dn = (_R['radius_mi'] + 5) / 69.0, (_R['radius_mi'] + 5) / (69.0 * math.cos(math.radians(_R['lat'])))
BBOX = (round(_R['lon'] - _dn, 2), round(_R['lat'] - _dl, 2), round(_R['lon'] + _dn, 2), round(_R['lat'] + _dl, 2))

def get(url, params):
    q = urllib.parse.urlencode(params)
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url + '?' + q, headers=UA), timeout=180) as r: return json.load(r)
        except Exception:
            if t == 3: raise
            time.sleep(5 * (t + 1))

def pages(url, params):
    out, off = [], 0
    while True:
        j = get(url + '/query', dict(params, resultOffset=off, resultRecordCount=2000, orderByFields='OBJECTID'))
        fs = j.get('features', [])
        out += fs; off += len(fs)
        print(url.split('/')[-3 if url.endswith('/0') else -1], off, file=sys.stderr)
        if len(fs) < 2000: return out
        time.sleep(1)

ENV = {'geometry': ','.join(map(str, BBOX)), 'geometryType': 'esriGeometryEnvelope', 'inSR': 4326, 'outSR': 4326, 'spatialRel': 'esriSpatialRelIntersects'}
bridges = [f['attributes'] for f in pages(NB + '/0', dict(ENV, where="BRDG_TYP_NM IN ('BRIDGE','CULVERT','NON-NBIS PIPE','FEDERAL BRIDGE')",
           outFields='BRDG_NBR,BRDG_TYP_NM,FTR_INTRSC,F_CARRIED,ROUTE,MAINT_RESP,LAT_DD,LONG_DD', returnGeometry='false', f='json'))]
pub = (re.search(r'Latest Publication Date:\s*([0-9/]+)', get(NB, {'f': 'json'}).get('serviceDescription', '')) or [None, None])[1]
# Access-controlled pieces by route (RouteId starts with the 8-digit route, as a bridge's ROUTE does).
controlled = {}
for f in pages(AC, dict(ENV, where="AccessControl IN ('Full','Partial')", outFields='RouteId', maxAllowableOffset=0.0001, f='geojson')):
    if f.get('geometry'): controlled.setdefault(str(f['properties'].get('RouteId') or '')[:8], []).append(shape(f['geometry']))
def limited(b, bp):
    return any(km(g.distance(bp)) * 1000 <= 100 for g in controlled.get(str(b.get('ROUTE') or ''), []))

# Stream names as the road inventories write them ("S. FORK MITCHELL RIVER", "N TOE RIVER", "JACOB FORK CREEK",
# "SFork Little Chestnut Cr", "GREENWAY; ARARAT RIVER") and as the trout layers do ("South Fork Mitchell River", "Jacob
# Fork", "Little Reed Island Ck., EF", "Elk Creek Upper A"): the words that name the stream, abbreviations expanded,
# without creek, river, upper, lower or section letters, and without a VDOT location note after "@". Two names match
# when the words are the same, or, for a structure within 30 m of the line, differ only by "Big" (VDOT's "Wilson Creek"
# over the trout layer's Big Wilson Creek, "Big Fox Creek" over Fox Creek).
AB = {'s': 'south', 'n': 'north', 'e': 'east', 'w': 'west', 'm': 'middle', 'fk': 'fork', 'frk': 'fork', 'prg': 'prong', 'prng': 'prong',
      'ck': 'creek', 'cr': 'creek', 'crk': 'creek', 'br': 'branch', 'mtn': 'mountain', 'r': 'river', 'trib': 'tributary'}
def skey(s):
    s = re.sub(r'\(.*?\)', ' ', (s or '').lower()).strip()
    m = re.match(r'^(.*?),\s*([nsewm])\.?\s*f\.?$', s)
    if m: s = m.group(2) + ' fork ' + m.group(1)
    s = re.sub(r'\b([nsewm])(fork|fk|prong|prg)\b', r'\1 \2', s)
    w = [AB.get(t, t) for t in re.sub(r'[^a-z ]', ' ', s).split()]
    return frozenset(t for t in w if t not in ('creek', 'river', 'upper', 'lower', 'section', 'the', 'of', 'and', 'a', 'b', 'c', 'd'))
def names(s):
    s = re.sub(r'@.*$', '', s or '', flags=re.M)
    return {skey(x) for x in [s] + re.split(r'[;,\n]', s)} - {frozenset()}
def same(want, nm, m): return want in nm or (m <= 30 and any((want ^ x) == {'big'} for x in nm))

# Road names as the inventories write them ("SR1103[ HUBERT THOMAS RD", "KiblerValley Rd", "Holly Tree Rd.802",
# "Spring Br.Rd", "13TH STREET"): spaced, numbers and periods cleaned, capitalized; kept only when the name ends in a
# road word, so a name the inventory cut short ("Hunters Chap") is left out and the route alone is shown.
SUFFIX = r'(Rd|Road|Dr|Drive|Ln|Lane|St|Street|Pike|Hwy|Highway|Trl|Trail|Way|Ave|Avenue|Pkwy|Parkway|Cir|Circle|Ct|Loop|Blvd|Tpke|Turnpike)'
def clean(nm):
    nm = ' '.join((nm or '').split())
    nm = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', nm)
    nm = re.sub(r'(?<=[A-Za-z.])\d+[A-Z]?$', '', nm)
    nm = re.sub(r'\.(?=[A-Za-z])', '. ', nm).strip(' ./')
    nm = ' '.join(w if not (w.isupper() or w.islower()) else (w.lower() if w[0].isdigit() else w.capitalize()) for w in nm.split())
    for a, b in ((r'\bMtn\b\.?', 'Mountain'), (r'\bCrk\b\.?', 'Creek'), (r'\bBr\b\.', 'Branch'), (r'\bRoad$', 'Rd'), (r'\bRd\.$', 'Rd')): nm = re.sub(a, b, nm)
    return nm if re.search(r'[A-Za-z]{2}.*\b' + SUFFIX + r'\.?$', nm) else None
def key(n): return set(re.sub(r'\(.*?\)|\b(creek|river|fork|prong|east|west|north|south|middle|upper|lower|the|and|of)\b|[^a-z ]', ' ', (n or '').lower()).split())

def road(b):
    """Road label from NCDOT's facility carried: "SR 1103 (Hubert Thomas Rd)", "US 221", "Stone Mtn. Rd"."""
    f = ' '.join((b.get('F_CARRIED') or '').split())
    rt, nm = None, None
    m = re.match(r'^(I-?\s?\d+|US\s?\d+[A-Z]?|NC\s?\d+[A-Z]?|SR\s?\d+|\d{2,4}(?=$|\W))\s*', f, re.I)
    if m:
        t = m.group(1).upper().replace(' ', '').replace('-', '')
        if t.isdigit(): t = {'2': 'US', '3': 'NC', '4': 'SR'}.get(str(b.get('ROUTE') or '')[:1], 'SR') + t  # a bare number: NCDOT's route class says which
        t = re.sub(r'^(US|NC)(\d+)[NS]$', r'\1\2', t)  # "US221N" is the northbound side of US 221
        rt = re.sub(r'^(I|US|NC|SR)', lambda x: {'I': 'I-'}.get(x.group(1), x.group(1) + ' '), t)
        rest = f[m.end():]
        n2 = re.match(r'^[\[\|,]\s*([A-Za-z][A-Za-z .\'-]+)$', rest)
        if n2 and not re.search(r'sidewalk', n2.group(1), re.I): nm = n2.group(1).strip()
    elif re.match(r'^[A-Za-z][A-Za-z .\'-]+$', f): nm = f
    nm = clean(nm)
    return (rt + (' (' + nm + ')' if nm else '')) if rt else nm

def va_road(b):
    """Road label from VDOT's route and facility: "Route 793 (Gambetta Rd)", "US 58", "VA 16 (name)"."""
    if re.search(r'\bRamp\b', b.get('ROUTE_COMMON_NAME') or '', re.I): return None
    m = re.match(r'^(SC|SR|VA|US)-0*(\d+)', b.get('ROUTE_COMMON_NAME') or '')
    rt = ({'SC': 'Route ', 'SR': 'VA ', 'VA': 'VA ', 'US': 'US '}[m.group(1)] + m.group(2)) if m else None
    nm = re.sub(r'[/ ]+(Rte\.? ?|Route ?)?\d+[A-Z]?$', '', ' '.join((b.get('FACILITY') or '').split())).strip(' /')
    nm = None if re.match(r'^(Rte|Route|US|VA|SR|I)\b', nm, re.I) else clean(nm)
    return (rt + (' (' + nm + ')' if nm else '')) if rt else nm

km = lambda deg: deg * 111 * 0.85
# Virginia: VDOT structures carrying a public road over the stream (one record per direction; kept once below).
VPUB = {'SC', 'SR', 'US', 'ST', 'UR', 'FR'}
vstr = [f for f in pages(VS, dict(ENV, where="STRUCTURE_TYPE IN ('Bridge','Culvert') AND STRUCTURE_ON_OVER_CODE='1'",
        outFields='VA_STRUCTURE_NUMBER,STRUCTURE_TYPE,FEATURES_INTERSECTED,FACILITY,ROUTE_COMMON_NAME,ROUTE_NAME,RTE_TYPE_CD,OWNER,JURIS_NM', f='json'))
        if f.get('geometry') and (f['attributes'].get('RTE_TYPE_CD') in VPUB) and (f['attributes'].get('OWNER') or '01') not in ('26', '27', '80')]
noped = {}
for f in pages(VP, dict(ENV, where='1=1', outFields='RTE_NM', maxAllowableOffset=0.0001, f='geojson')):
    if f.get('geometry'): noped.setdefault(' '.join((f['properties'].get('RTE_NM') or '').split()), []).append(shape(f['geometry']))
def va_limited(b, bp): return any(km(g.distance(bp)) * 1000 <= 100 for g in noped.get(' '.join((b.get('ROUTE_NAME') or '').split()), []))

CLS = {'NC': WJ.get('nc_classes', {}), 'VA': WJ.get('va_classes', {})}
LINES = {st: [(f['properties'], shape(f['geometry'])) for f in json.loads((D / 'streams.geojson').read_text())['features'] if f['properties'].get('s') == st] for st in ('NC', 'VA')}
# One list of candidate structures per state: (stream names, road label, type, number, point, excluded?)
CAND = {'NC': [], 'VA': []}
for b in bridges:
    if not (b.get('LAT_DD') and b.get('LONG_DD')) or (b.get('MAINT_RESP') or '')[:1] not in ('S', 'L'): continue
    bp = Point(b['LONG_DD'], b['LAT_DD'])
    CAND['NC'].append((names(b['FTR_INTRSC']), road(b), 'culvert' if b['BRDG_TYP_NM'] in ('CULVERT', 'NON-NBIS PIPE') else 'bridge', b['BRDG_NBR'], bp,
                       lambda b=b, bp=bp: str(b.get('ROUTE') or '').startswith('1') or limited(b, bp)))
for f in vstr:
    b = f['attributes']; bp = Point(f['geometry']['x'], f['geometry']['y'])
    CAND['VA'].append((names(b['FEATURES_INTERSECTED']), va_road(b), 'culvert' if b['STRUCTURE_TYPE'] == 'Culvert' else 'bridge',
                       '%s %s' % (b.get('JURIS_NM') or '', b.get('VA_STRUCTURE_NUMBER')), bp, lambda b=b, bp=bp: va_limited(b, bp)))
TREES = {st: STRtree([c[4] for c in CAND[st]]) for st in CAND}
waters = json.loads(subprocess.check_output(['node', '-e', "import('./site/waters.js').then(m=>console.log(JSON.stringify(m.WATERS.map(w=>({id:w.id,n:w.n,a:w.a,k:w.k,lat:w.lat,lon:w.lon})))))"], cwd=ROOT))
out = {}
for w in waters:
    if w['k'] != 'trout' or re.search(r'tailwater|\b(lake|reservoir|pond)\b', w['n'], re.I): continue
    st = 'VA' if re.search(r'\b(VA|Virginia)\b', w['a'].split(' · ')[0]) else 'NC'
    pin, k, cls = Point(w['lon'], w['lat']), key(w['n']), CLS[st].get(w['id'])
    mine = [(p, g) for p, g in LINES[st] if k & key(p['n']) and km(g.distance(pin)) <= 2 and (not cls or {p.get('c'), p.get('cat')} & set(cls))]
    hits = []
    for p, g in mine:
        want = skey(p['n'])
        for i in TREES[st].query(g.buffer(0.0012)):
            nm, r, t, no, bp, excluded = CAND[st][i]
            m = km(g.distance(bp)) * 1000
            if m > 100 or not same(want, nm, m) or not r or excluded(): continue
            x = {'r': r, 't': t, 'lat': round(bp.y, 5), 'lon': round(bp.x, 5), 'km': round(km(bp.distance(pin)), 1), 'no': no}
            if any(h['no'] == x['no'] or (h['r'].split(' (')[0] == x['r'].split(' (')[0] and km(Point(h['lon'], h['lat']).distance(bp)) * 1000 <= 150) for h in hits): continue
            hits.append(x)
    if hits: out[w['id']] = sorted(hits, key=lambda h: h['km'])

meta = {'built': date.today().isoformat(),
        'src': {'nc': {'t': 'NCDOT Bridge Locations' + (' (published ' + pub + ')' if pub else ''), 'u': NB},
                'va': {'t': 'VDOT Structures (SNBI)', 'u': VS.rsplit('/', 1)[0]}},
        'note': 'Public road bridges and culverts on the mapped trout stream of each water, from the state road inventory. '
                'The right-of-way at a crossing is public road; the banks beyond it may be private and posted.',
        'w': out}
(D / 'crossings.json').write_text(json.dumps(meta, indent=1, ensure_ascii=False) + '\n')
print(sum(len(v) for v in out.values()), 'crossings at', len(out), 'trout waters;', sum(map(len, controlled.values())), 'NC access-controlled and',
      sum(map(len, noped.values())), 'VA no-pedestrian road pieces checked')
