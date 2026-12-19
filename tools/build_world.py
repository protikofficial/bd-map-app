#!/usr/bin/env python3
"""Builds compact, topology-preserving admin boundaries (ADM1..ADM5) for every country
from geoBoundaries gbOpen (CC BY 4.0) so the app works offline and instantly.

usage: build_world.py OUT_DIR [ISO3 ...]
Output per country (levels are lazy-loaded by the app):
  <ISO>_1.json, <ISO>_2.json              {"l":[{n,a,c,bb,p,k,g}, ...]}   (p = index in previous level)
  <ISO>_<n>_<k>.json  (n>=3)              items whose level-1 ancestor is k (p = index in previous level file/chunk)
  index.json                               {ISO:{"g":[gb levels],"c":[counts per level]}}
"""
import gc, json, math, os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import shapely
from shapely.geometry import shape, mapping
from shapely.strtree import STRtree
from pyproj import Geod

GEOD = Geod(ellps='WGS84')
BASE = 'https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/main/releaseData/gbOpen/{iso}/ADM{n}/geoBoundaries-{iso}-ADM{n}_simplified.geojson'
TOL = {1: 0.012, 2: 0.006, 3: 0.003, 4: 0.0015, 5: 0.001}
NCOL = 8
LAST_TOL = [0.01]


def fetch(iso, n):
    url = BASE.format(iso=iso, n=n)
    for attempt in range(3):
        r = subprocess.run(['curl', '-fsSL', '-m', '180', url], capture_output=True)
        if r.returncode == 0 and r.stdout[:1] == b'{':
            try:
                return json.loads(r.stdout)
            except Exception:
                pass
        if r.returncode == 22:  # 404
            return None
        time.sleep(1.5 * (attempt + 1))
    return None


def rnd(c, d=4):
    if isinstance(c[0], (int, float)):
        return [round(c[0], d), round(c[1], d)]
    return [rnd(x, d) for x in c]


def clean(g):
    if g.is_empty:
        return g
    if not g.is_valid:
        g = g.buffer(0)
    if g.geom_type == 'GeometryCollection':
        parts = [x for x in g.geoms if x.geom_type in ('Polygon', 'MultiPolygon')]
        g = shapely.union_all(parts) if parts else g
    return g


def process_level(feats, lvl, diag):
    geoms = []
    for f in feats:
        try:
            geoms.append(clean(shape(f['geometry'])))
        except Exception:
            geoms.append(shapely.Polygon())
    tol = min(TOL[lvl], max(0.0003, diag * 0.0025))
    LAST_TOL[0] = tol
    try:
        simp = list(shapely.coverage_simplify(geoms, tol))
    except Exception:
        simp = [g.simplify(tol, preserve_topology=True) for g in geoms]
    out = []
    for g0, g in zip(geoms, simp):
        if g is None or g.is_empty:
            g = g0
        out.append(g)
    return geoms, out


def greedy_colour(groups, simp):
    col = {}
    for idxs in groups.values():
        sub = [simp[i] for i in idxs]
        tree = STRtree(sub)
        nb = [set() for _ in idxs]
        try:
            a, b = tree.query(sub, predicate='dwithin', distance=0.0006)
            for x, y in zip(a, b):
                if x != y:
                    nb[x].add(y)
        except Exception:
            pass
        order = sorted(range(len(idxs)), key=lambda i: -len(nb[i]))
        c = [-1] * len(idxs)
        for i in order:
            used = {c[j] for j in nb[i]}
            k = 0
            while k in used:
                k += 1
            c[i] = k % NCOL
        for i, k in zip(idxs, c):
            col[i] = k
    return col


meta = {}
MAXF = int(os.environ.get('MAXF', '30000'))
VERBOSE = bool(os.environ.get('VERBOSE'))


def build(iso, out_dir):
    path = os.path.join(out_dir, iso + '.json')
    levels, got = [], []
    prev = None
    diag = None
    for n in range(1, 6):
        try:
            j = fetch(iso, n)
        except MemoryError:
            gc.collect(); print(f'  {iso} ADM{n}: memory error on fetch, stopping at level {len(levels)}', flush=True); break
        if not j:
            continue
        feats = [f for f in j.get('features', []) if f.get('geometry') and f['geometry']['type'] in ('Polygon', 'MultiPolygon')]
        del j
        if not feats:
            continue
        if len(feats) > MAXF:
            print(f'  {iso} ADM{n}: {len(feats)} features is too many for an offline bundle, stopping at level {len(levels)}', flush=True)
            del feats; gc.collect(); break
        got.append(n)
        if diag is None:
            minx = miny = 1e9; maxx = maxy = -1e9
            for f in feats:
                bb = shape(f['geometry']).bounds
                minx = min(minx, bb[0]); miny = min(miny, bb[1]); maxx = max(maxx, bb[2]); maxy = max(maxy, bb[3])
            diag = math.hypot(maxx - minx, maxy - miny)
        li = len(levels)
        if VERBOSE:
            import resource
            print(f'  {iso} ADM{n}: {len(feats)} features, rss={resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e6:.1f}GB', flush=True)
        try:
            geoms, simp = process_level(feats, n, diag)
        except MemoryError:
            del feats; gc.collect(); print(f'  {iso} ADM{n}: memory error, stopping at level {len(levels)}', flush=True); got.pop(); break
        tol = LAST_TOL[0]
        items = []
        parents = {}
        tree = STRtree(prev[0]) if prev is not None else None
        for i, (f, g0, g) in enumerate(zip(feats, geoms, simp)):
            if g.is_empty:
                continue
            pr = f.get('properties', {})
            name = (pr.get('shapeName') or pr.get('shapeID') or '').strip() or '—'
            try:
                area = abs(GEOD.geometry_area_perimeter(g0)[0]) / 1e6
            except Exception:
                area = 0
            rp = g0.representative_point() if not g0.is_empty else g.representative_point()
            p = -1
            if tree is not None:
                hit = tree.query(rp, predicate='intersects')
                if len(hit):
                    p = int(hit[0])
                else:
                    p = int(tree.nearest(rp))
                p = prev[1].get(p, -1)
            b = g.bounds
            items.append({'n': name, 'a': int(round(area)), 'c': [round(rp.x, 4), round(rp.y, 4)], 'bb': [round(b[0], 4), round(b[1], 4), round(b[2], 4), round(b[3], 4)],
                          'p': p, 'g': {'type': g.geom_type, 'coordinates': rnd(mapping(g)['coordinates'], 3 if tol >= 0.0015 else 4)}, '_i': i, '_g': g})
            parents.setdefault(p, []).append(len(items) - 1)
        cols = greedy_colour(parents, [it['_g'] for it in items])
        idxmap = {}
        for k, it in enumerate(items):
            it['k'] = cols.get(k, 0)
            idxmap[it['_i']] = k
            del it['_g']; del it['_i']
        levels.append(items)
        prev = ([s if not s.is_empty else g0 for s, g0 in zip(simp, geoms)], idxmap)
        del feats, geoms, simp, tree
        gc.collect()
    if not levels:
        return iso, 0, 0
    raw = [(n, None) for n in got]
    os.makedirs(out_dir, exist_ok=True)
    total = 0
    def dump(name, items):
        data = json.dumps({'l': items}, ensure_ascii=False, separators=(',', ':'))
        with open(os.path.join(out_dir, name), 'w', encoding='utf-8') as fh:
            fh.write(data)
        return len(data)
    anc = []          # per level: ancestor level-1 index of every item
    for li, items in enumerate(levels):
        if li == 0:
            anc.append(list(range(len(items))))
        else:
            pa = anc[li - 1]
            anc.append([pa[it['p']] if 0 <= it['p'] < len(pa) else 0 for it in items])
    local = []        # per level: (chunk index, local index) of every item for chunked levels
    for li, items in enumerate(levels):
        n = li + 1
        if n <= 2:
            total += dump(f'{iso}_{n}.json', items)
            local.append(None)
        else:
            chunks = {}
            loc = [None] * len(items)
            for gi, it in enumerate(items):
                k = anc[li][gi]
                lst = chunks.setdefault(k, [])
                loc[gi] = (k, len(lst))
                lst.append(it)
            for k, lst in chunks.items():
                for it in lst:
                    if n >= 4 and local[li - 1] is not None and 0 <= it['p'] < len(local[li - 1]):
                        it['p'] = local[li - 1][it['p']][1]
                total += dump(f'{iso}_{n}_{k}.json', lst)
            local.append(loc)
    meta[iso] = {'g': [n for n, _ in raw], 'c': [len(x) for x in levels]}
    return iso, len(levels), total


if __name__ == '__main__':
    import resource
    lim = int(float(os.environ.get('MEMLIM_GB', '5.5')) * 1e9)
    resource.setrlimit(resource.RLIMIT_AS, (lim, lim))
    out = sys.argv[1]
    isos = sys.argv[2:]
    if not isos:
        c = json.load(open(os.path.join(os.path.dirname(__file__), 'raw', 'countries.json')))
        isos = sorted(x['cca3'] for x in c if x['cca3'] != 'BGD')
    os.makedirs(out, exist_ok=True)
    idxp = os.path.join(out, 'index.json')
    if os.path.exists(idxp):
        meta.update(json.load(open(idxp)))
    tot = 0
    t0 = time.time()
    for iso in isos:
        if iso in meta and os.environ.get('SKIP_DONE'):
            continue
        try:
            r = build(iso, out)
            tot += r[2]
            json.dump(meta, open(idxp, 'w'), separators=(',', ':'))
            print(f'{r[0]} levels={r[1]} {r[2]/1e6:.2f}MB total={tot/1e6:.1f}MB t={time.time()-t0:.0f}s', flush=True)
        except Exception as e:
            print(f'{iso} FAILED {e!r}', flush=True)
