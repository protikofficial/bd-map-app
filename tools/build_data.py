#!/usr/bin/env python3
"""Builds the offline map data bundled inside the app.

Inputs (downloaded by tools/fetch_data.sh into tools/raw/):
  ne50.geojson     Natural Earth 1:50m countries
  countries.json   mledoze/countries (capital, flag, languages, Bengali names ...)
  ADM1..ADM4.geojson  geoBoundaries Bangladesh (division, district, upazila, union)
  geocode/*.json   nuhil/bangladesh-geocode (Bengali names, websites, coordinates)

Output: app/src/main/assets/www/data/*.json
"""
import json, math, os, re, sys
from difflib import SequenceMatcher

RAW = os.path.join(os.path.dirname(__file__), "raw")
OUT = os.path.join(os.path.dirname(__file__), "..", "app", "src", "main", "assets", "www", "data")
os.makedirs(OUT, exist_ok=True)


def load(p):
    with open(os.path.join(RAW, p), encoding="utf-8") as f:
        return json.load(f)


def _ring(ring, nd):
    out = []
    for x, y in ((c[0], c[1]) for c in ring):
        p = [round(x, nd), round(y, nd)]
        if not out or p != out[-1]:
            out.append(p)
    if out and out[0] != out[-1]:
        out.append(out[0])
    return out if len(out) >= 4 else None


def rnd_geom(geom, nd):
    """Round coordinates, drop duplicate points and rings that collapse."""
    polys_out = []
    for poly in polys(geom):
        rings = [_ring(r, nd) for r in poly]
        if rings[0] is None:
            continue
        # d3 wants exterior rings clockwise and holes counter-clockwise
        fixed = []
        for k, r in enumerate(rings):
            if not r:
                continue
            cw = sum((r[i + 1][0] - r[i][0]) * (r[i + 1][1] + r[i][1]) for i in range(len(r) - 1)) > 0
            if cw != (k == 0):
                r = r[::-1]
            fixed.append(r)
        polys_out.append(fixed)
    if not polys_out:
        return None
    if len(polys_out) == 1:
        return {"type": "Polygon", "coordinates": polys_out[0]}
    return {"type": "MultiPolygon", "coordinates": polys_out}


def polys(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    return geom["coordinates"]


def ring_area_centroid(ring):
    a = cx = cy = 0.0
    for i in range(len(ring) - 1):
        x0, y0 = ring[i][:2]
        x1, y1 = ring[i + 1][:2]
        w = x0 * y1 - x1 * y0
        a += w
        cx += (x0 + x1) * w
        cy += (y0 + y1) * w
    a *= 0.5
    if abs(a) < 1e-12:
        return 0.0, ring[0][0], ring[0][1]
    return a, cx / (6 * a), cy / (6 * a)


def in_ring(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][:2]
        xj, yj = ring[j][:2]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def in_geom(x, y, geom):
    for poly in polys(geom):
        if in_ring(x, y, poly[0]) and not any(in_ring(x, y, h) for h in poly[1:]):
            return True
    return False


def bbox(geom):
    xs, ys = [], []
    for poly in polys(geom):
        for x, y in ((p[0], p[1]) for p in poly[0]):
            xs.append(x)
            ys.append(y)
    return min(xs), min(ys), max(xs), max(ys)


def area_km2(geom):
    """Approximate geodesic area (spherical, per-ring shoelace)."""
    R = 6371.0088
    total = 0.0
    for poly in polys(geom):
        for k, ring in enumerate(poly):
            s = 0.0
            for i in range(len(ring) - 1):
                x0, y0 = math.radians(ring[i][0]), math.radians(ring[i][1])
                x1, y1 = math.radians(ring[i + 1][0]), math.radians(ring[i + 1][1])
                s += (x1 - x0) * (2 + math.sin(y0) + math.sin(y1))
            a = abs(s) * R * R / 2
            total += a if k == 0 else -a
    return total


def inner_point(geom):
    """A point that lies inside the geometry (centroid of largest ring if inside)."""
    best = max(polys(geom), key=lambda p: abs(ring_area_centroid(p[0])[0]))
    _, cx, cy = ring_area_centroid(best[0])
    if in_geom(cx, cy, geom):
        return cx, cy
    xs = [p[0] for p in best[0]]
    ys = [p[1] for p in best[0]]
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    # scan a grid for an interior point
    for n in (8, 16, 32):
        for i in range(1, n):
            for j in range(1, n):
                x = x0 + (x1 - x0) * i / n
                y = y0 + (y1 - y0) * j / n
                if in_geom(x, y, geom):
                    return x, y
    return best[0][0][0], best[0][0][1]


def norm(s):
    return re.sub(r"[^a-z]", "", s.lower().replace("ph", "f").replace("w", "o").replace("v", "b"))


def sim(a, b):
    return SequenceMatcher(None, norm(a), norm(b)).ratio()


# ---------------------------------------------------------------- world
def build_world():
    ne = load("ne50.geojson")
    cc = {c["cca3"]: c for c in load("countries.json")}
    feats = []
    for f in ne["features"]:
        p = f["properties"]
        iso = p.get("ISO_A3_EH") if p.get("ISO_A3_EH") not in (None, "-99") else p.get("ADM0_A3")
        c = cc.get(iso, {})
        ben = c.get("translations", {}).get("ben", {}).get("common", "")
        langs = list((c.get("languages") or {}).values())
        curr = [f'{v["name"]} ({v.get("symbol", "")})' for v in (c.get("currencies") or {}).values()]
        props = {
            "id": iso,
            "n": p["NAME"],
            "b": p.get("NAME_BN") or ben,
            "official": (c.get("name") or {}).get("official", p.get("FORMAL_EN") or ""),
            "cont": p.get("CONTINENT"),
            "sub": p.get("SUBREGION"),
            "pop": p.get("POP_EST"),
            "popyear": p.get("POP_YEAR"),
            "gdp": p.get("GDP_MD"),
            "gdpyear": p.get("GDP_YEAR"),
            "econ": p.get("ECONOMY"),
            "inc": p.get("INCOME_GRP"),
            "cap": ", ".join(c.get("capital") or []),
            "flag": c.get("flag", ""),
            "area": c.get("area"),
            "lang": langs,
            "cur": curr,
            "tld": c.get("tld"),
            "idd": (c.get("idd", {}).get("root", "") + (c.get("idd", {}).get("suffixes") or [""])[0]) if c else "",
            "ll": c.get("latlng"),
            "land": c.get("landlocked"),
            "un": c.get("unMember"),
            "indep": c.get("independent"),
            "borders": c.get("borders") or [],
            "bd": iso == "BGD",
        }
        geom = rnd_geom(f["geometry"], 2)
        if geom is None:
            continue
        feats.append({"type": "Feature", "properties": props, "geometry": geom})
    write("adm0.json", {"type": "FeatureCollection", "features": feats})


# ---------------------------------------------------------------- bangladesh
def table(name):
    for e in load(f"geocode/{name}.json"):
        if e.get("type") == "table":
            return e["data"]
    return []


def build_bd():
    gc = {
        1: [{**r, "lat": float(r["lat"] or 0), "lon": float(r.get("long") or r.get("lon") or 0)} for r in table("divisions")],
        2: [{**r, "lat": float(r["lat"] or 0), "lon": float(r.get("long") or r.get("lon") or 0)} for r in table("districts")],
        3: [{**r, "lat": float(r["lat"] or 0), "lon": float(r.get("long") or r.get("lon") or 0)} for r in table("upazilas")],
        4: [{**r, "lat": float(r["lat"] or 0), "lon": float(r.get("lon") or 0)} for r in table("unions")],
    }
    levels = {}
    for lv in (1, 2, 3, 4):
        levels[lv] = load(f"ADM{lv}.geojson")["features"]
        for i, f in enumerate(levels[lv]):
            f["_bb"] = bbox(f["geometry"])
            f["_pt"] = inner_point(f["geometry"])
            f["_id"] = f"{lv}-{i}"
            f["_area"] = area_km2(f["geometry"])
        print(f"ADM{lv}: {len(levels[lv])} polygons", file=sys.stderr)

    def inside(f, x, y):
        b = f["_bb"]
        return b[0] <= x <= b[2] and b[1] <= y <= b[3] and in_geom(x, y, f["geometry"])

    # parents by geometry
    for lv in (2, 3, 4):
        for f in levels[lv]:
            x, y = f["_pt"]
            par = next((p for p in levels[lv - 1] if inside(p, x, y)), None)
            if par is None:  # fall back to nearest parent centre
                par = min(levels[lv - 1], key=lambda p: (p["_pt"][0] - x) ** 2 + (p["_pt"][1] - y) ** 2)
            f["_parent"] = par["_id"]
    for f in levels[1]:
        f["_parent"] = "0"

    # Bengali names + modern English spellings from geocode: hierarchical one-to-one matching
    parent_key = {2: "division_id", 3: "district_id", 4: "upazilla_id"}
    by_gcid = {lv: {g["id"]: g for g in gc[lv]} for lv in gc}
    byid = {f["_id"]: f for lv in levels for f in levels[lv]}
    matched = 0
    for lv in (1, 2, 3, 4):
        pairs = []
        for f in levels[lv]:
            name = f["properties"]["shapeName"]
            par = byid.get(f["_parent"]) if lv >= 2 else None
            pg = par.get("_gc") if par else None
            cands = gc[lv]
            if pg is not None:
                sub = [g for g in gc[lv] if g.get(parent_key[lv]) == pg["id"]]
                if sub:
                    cands = sub
            for g in cands:
                ins = bool(g["lat"]) and inside(f, g["lon"], g["lat"])
                sc = sim(name, g["name"]) + (0.6 if ins else 0.0)
                if sc >= 0.62:
                    pairs.append((sc, f["_id"], g["id"], f, g))
        pairs.sort(key=lambda t: -t[0])
        used_f, used_g = set(), set()
        for sc, fid, gid, f, g in pairs:
            if fid in used_f or gid in used_g:
                continue
            used_f.add(fid); used_g.add(gid)
            f["_gc"] = g
            matched += 1
        for f in levels[lv]:
            f.setdefault("_gc", None)
        if lv >= 2:  # leftovers inside the same matched parent: pair what remains
            groups = {}
            for f in levels[lv]:
                if f["_gc"] is None:
                    par = byid.get(f["_parent"]); pg = par.get("_gc") if par else None
                    if pg is not None:
                        groups.setdefault(pg["id"], []).append(f)
            for pgid, fl in groups.items():
                left = [g for g in gc[lv] if g.get(parent_key[lv]) == pgid and g["id"] not in used_g]
                cand = sorted(((sim(f["properties"]["shapeName"], g["name"]), f["_id"], g["id"], f, g) for f in fl for g in left), key=lambda t: -t[0])
                uf, ug = set(), set()
                for sc, fid, gid, f, g in cand:
                    if fid in uf or gid in ug:
                        continue
                    if sc >= 0.3 or (len(fl) == 1 and len(left) == 1):
                        uf.add(fid); ug.add(gid); used_g.add(gid); f["_gc"] = g; matched += 1; used_f.add(fid)
        print(f"ADM{lv}: matched {len(used_f)}/{len(levels[lv])}", file=sys.stderr)
    print("matched with Bengali data:", matched, file=sys.stderr)

    # children counts
    kids = {}
    for lv in (2, 3, 4):
        for f in levels[lv]:
            kids[f["_parent"]] = kids.get(f["_parent"], 0) + 1

    nd = {1: 3, 2: 3, 3: 3, 4: 3}
    for lv in (1, 2, 3, 4):
        feats = []
        for f in levels[lv]:
            g = f["_gc"] or {}
            x, y = f["_pt"]
            props = {
                "id": f["_id"],
                "p": f["_parent"],
                "n": g.get("name") or f["properties"]["shapeName"],
                "b": g.get("bn_name", ""),
                "iso": f["properties"].get("shapeISO", ""),
                "area": round(f["_area"], 2),
                "kids": kids.get(f["_id"], 0),
                "c": [round(x, 4), round(y, 4)],
                "web": g.get("url", ""),
                "code": g.get("bbs_code", ""),
            }
            geom = rnd_geom(f["geometry"], nd[lv])
            if geom is None:
                geom = f["geometry"]
            feats.append({"type": "Feature", "properties": props, "geometry": geom})
        write(f"adm{lv}.json", {"type": "FeatureCollection", "features": feats})


def write(name, obj):
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {name}: {os.path.getsize(path) / 1e6:.2f} MB", file=sys.stderr)


if __name__ == "__main__":
    build_world()
    if "--world-only" not in sys.argv:
        build_bd()
