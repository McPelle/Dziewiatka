# Surowe otoczenie z OSM (raw/*.json) → zwięzły binarny format (varint/zigzag, delty, kwantyzacja) → base64 per klub.
# Wynik: src/data/otoczenieOsm.ts (OTOCZENIE_OSM: Record<nazwa klubu, base64>), dekodowany leniwie w grze (src/ui/three/otoczenieDane.ts).
# Format v1 (zob. dekoder src/ui/three/otoczenieDane.ts):
#   bajt wersji=2; bajt kąta osi boiska (0..255 = 0..360°, od wschodu przeciwnie do zegara); potem sekcje w stałej kolejności, każda: varint liczba elementów
#   [0] budynki: typ(1B) wys(1B, 0,5 m; 0=brak) n(varint) + punkty (Q=0,5 m; delta od poprzedniego punktu w sekcji)
#   [1] drzewa: n; punkt (Q=1 m) — x zakodowane razem z rodzajem: zz(dx)*4+rodzaj (0 liściaste,1 iglaste,2 nieznane)
#   [2] lasy: rodzaj(1B) n + punkty (Q=2 m)
#   [3] użytki: klasa(1B) n + punkty (Q=2 m)
#   [4] drogi: klasa(1B) n + punkty (Q=1 m)
#   [5] tory: n + punkty (Q=1 m)
#   [6] parkingi: n + punkty (Q=1 m)
#   [7] boiska obok: klasa(1B) cx cz (Q=0,5) dl sz (Q=0,5, varint) kąt(1B, 0..255 = 0..180°)
#   [8] ogrodzenia: rodzaj(1B) n + punkty (Q=1 m)
#   [9] wody: n + punkty (Q=2 m)
#   [10] cieki: klasa(1B) n + punkty (Q=2 m)
#   [11] punkty POI: klasa(1B) x z (Q=1 m)
import json, math, os, sys, glob, base64, hashlib
G = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = 300
LIM_BUD = int(os.environ.get('LIM_BUD', 75)); LIM_DRZ = int(os.environ.get('LIM_DRZ', 150))

TYP_BUD = {  # 0 dom,1 blok,2 kościół,3 hala/przemysł/handel,4 garaż/gospodarczy,5 publiczny (szkoła, urząd),6 stodoła/rolniczy,7 kamienica/usługi,8 remiza,9 trybuna/stadion
    'house': 0, 'detached': 0, 'semidetached_house': 0, 'bungalow': 0, 'terrace': 7, 'farm': 0, 'cabin': 4, 'hut': 4,
    'apartments': 1, 'residential': 0, 'dormitory': 1, 'hotel': 1,
    'church': 2, 'chapel': 2, 'cathedral': 2, 'basilica': 2, 'religious': 2, 'monastery': 2,
    'industrial': 3, 'warehouse': 3, 'retail': 3, 'commercial': 3, 'supermarket': 3, 'sports_hall': 3, 'sports_centre': 3, 'manufacture': 3, 'factory': 3, 'hangar': 3, 'service': 4, 'transportation': 3, 'train_station': 5,
    'garage': 4, 'garages': 4, 'shed': 4, 'roof': 4, 'carport': 4, 'storage_tank': 4, 'container': 4, 'kiosk': 4, 'toilets': 4, 'greenhouse': 4,
    'school': 5, 'public': 5, 'civic': 5, 'office': 5, 'kindergarten': 5, 'hospital': 5, 'university': 5, 'college': 5, 'government': 5, 'library': 5,
    'barn': 6, 'farm_auxiliary': 6, 'cowshed': 6, 'stable': 6, 'sty': 6, 'silo': 6,
    'fire_station': 8, 'grandstand': 9, 'stadium': 9, 'stand': 9,
}
KL_DROGI = {'motorway': 0, 'trunk': 0, 'primary': 0, 'secondary': 1, 'tertiary': 1, 'motorway_link': 1, 'trunk_link': 1, 'primary_link': 1, 'secondary_link': 1,
            'residential': 2, 'unclassified': 2, 'living_street': 2, 'service': 3, 'track': 4, 'pedestrian': 5, 'footway': 6, 'path': 6, 'cycleway': 6, 'steps': 6, 'bridleway': 6}
KL_UZ = {'farmland': 0, 'meadow': 1, 'grass': 1, 'grassland': 1, 'village_green': 1, 'recreation_ground': 1, 'residential': 2, 'industrial': 3, 'commercial': 3, 'retail': 3, 'garages': 3, 'railway': 3, 'brownfield': 3, 'construction': 3,
         'cemetery': 4, 'religious': 4, 'orchard': 5, 'vineyard': 5, 'plant_nursery': 5, 'allotments': 6, 'garden': 6, 'park': 7, 'playground': 7, 'scrub': 8, 'heath': 8, 'wetland': 8, 'farmyard': 9, 'school': 10, 'sports_centre': 11, 'sand': 12}
KL_POI = {'water_tower': 0, 'chimney': 1, 'mast': 2, 'tower': 2, 'communications_tower': 2, 'generator': 3, 'wayside_shrine': 4, 'wayside_cross': 4, 'memorial': 4,
          'bench': 5, 'waste_basket': 6, 'bicycle_parking': 7, 'street_lamp': 8, 'bus_stop': 9, 'playground': 10}
KL_OGR = {'fence': 0, 'wall': 1, 'hedge': 2, 'retaining_wall': 1}
KL_RZ = {'river': 0, 'canal': 0, 'stream': 1, 'ditch': 2, 'drain': 2}

def zz(v): return (v << 1) ^ (v >> 31) if v >= 0 else ((-v) << 1) - 1
class W:
    def __init__(s): s.b = bytearray()
    def u(s, v):
        v = int(v)
        assert v >= 0
        while v >= 0x80: s.b.append((v & 0x7f) | 0x80); v >>= 7
        s.b.append(v)
    def s(s_, v): s_.u(zz(int(v)))
    def by(s, v): s.b.append(max(0, min(255, int(v))))

def dp(pts, tol):  # Douglas-Peucker
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-9
    mx, mi = -1, 0
    for i in range(1, len(pts) - 1):
        d = abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L
        if d > mx: mx, mi = d, i
    if mx <= tol: return [a, b]
    return dp(pts[:mi + 1], tol)[:-1] + dp(pts[mi:], tol)
def dp_ring(pts, tol):
    if len(pts) <= 4: return pts
    # podział pierścienia w najdalszym punkcie od pierwszego
    far = max(range(len(pts)), key=lambda i: math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]))
    r = dp(pts[:far + 1], tol)[:-1] + dp(pts[far:] + [pts[0]], tol)[:-1]
    return r if len(r) >= 3 else pts[:3]
def pole(p):
    a = 0
    for i in range(len(p)): x1, y1 = p[i]; x2, y2 = p[(i + 1) % len(p)]; a += x1 * y2 - x2 * y1
    return a / 2
def clip_poly(pts, lim=R):
    def clip(pts, inside, inter):
        out = []
        for i in range(len(pts)):
            c, p = pts[i], pts[i - 1]
            if inside(c):
                if not inside(p): out.append(inter(p, c))
                out.append(c)
            elif inside(p): out.append(inter(p, c))
        return out
    for ax, sg in ((0, 1), (0, -1), (1, 1), (1, -1)):
        if not pts: return []
        def inside(q, ax=ax, sg=sg): return q[ax] * sg <= lim
        def inter(p, q, ax=ax, sg=sg):
            t = (sg * lim - p[ax]) / ((q[ax] - p[ax]) or 1e-9); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
        pts = clip(pts, inside, inter)
    return pts
def clip_line(pts, lim=R):
    czesci, cur = [], []
    def inn(p): return abs(p[0]) <= lim and abs(p[1]) <= lim
    for i in range(len(pts)):
        p = pts[i]
        if inn(p):
            if not cur and i > 0: cur.append(lb(pts[i - 1], p, lim))
            cur.append(p)
        else:
            if cur: cur.append(lb(p, cur[-1], lim)); czesci.append(cur); cur = []
            elif i > 0:  # odcinek przecinający kwadrat z oboma końcami poza nim
                a, b = pts[i - 1], p; seg = lbs(a, b, lim)
                if seg: czesci.append(seg)
    if cur: czesci.append(cur)
    return [c for c in czesci if len(c) >= 2]
def lbs(a, b, lim):
    t0, t1 = 0, 1; dx, dy = b[0] - a[0], b[1] - a[1]
    for p, q in ((-dx, a[0] + lim), (dx, lim - a[0]), (-dy, a[1] + lim), (dy, lim - a[1])):
        if p == 0:
            if q < 0: return None
        else:
            t = q / p
            if p < 0: t0 = max(t0, t)
            else: t1 = min(t1, t)
    if t0 > t1: return None
    return [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]]
def lb(out, inn, lim):  # punkt na brzegu między out a inn
    s = lbs(out, inn, lim); return s[0] if s else inn

def pts_w(w, pts, q, last):
    w.u(len(pts))
    for x, z in pts:
        X, Z = round(x / q), round(z / q); w.s(X - last[0]); w.s(Z - last[1]); last[0], last[1] = X, Z

def wysokosc(b):
    if b['h'] and 2 < b['h'] < 200: return b['h']
    if b['lv'] and 0 < b['lv'] < 60: return b['lv'] * 3 + 1.0
    return 0
def typ_bud(b, pole_m2):
    t = b['t']; a = b['a']
    if a in ('place_of_worship',) or b['rel']: return 2
    if a == 'fire_station': return 8
    if a in ('school', 'kindergarten', 'townhall', 'library', 'community_centre', 'post_office', 'clinic', 'hospital'): return 5
    if t in TYP_BUD:
        k = TYP_BUD[t]
        if k == 0 and (b['lv'] or 0) >= 4: return 1
        if k == 0 and pole_m2 > 600: return 1 if (b['lv'] or 0) >= 3 else 3
        return k
    # building=yes: zgadnij z kształtu i kondygnacji
    lv = b['lv'] or 0
    if lv >= 4: return 1
    if pole_m2 < 40: return 4
    if pole_m2 > 900: return 3
    if lv == 3: return 7
    return 0

def koduj(d):
    w = W(); w.by(3)  # wersja 3: po kącie przesunięcie środka (x, z) co 0,5 m + 128 — nowe dane mają już dokładny środek
    w.by(round((d.get('kat', 0) % 360) / 360 * 256) % 256)  # kąt osi boiska względem wschodu (do kierunku północy w 3D)
    w.by(128); w.by(128)
    # ——— budynki: najbliższe stadionowi i duże (bloki/kościoły widać z daleka) ———
    bud = []
    for b in d['b']:
        p = [tuple(x) for x in b['p']]
        if len(p) < 3: continue
        A = abs(pole(p))
        if A < 12: continue
        p = clip_poly([list(x) for x in p])
        if len(p) < 3: continue
        cx = sum(x for x, _ in p) / len(p); cz = sum(z for _, z in p) / len(p)
        t = typ_bud(b, A)
        dist = max(0, max(abs(cx) - 60, 0) + max(abs(cz) - 45, 0))
        waga = dist - min(60, math.sqrt(A) * 1.2) - (40 if t in (2, 1, 8) else 0)
        bud.append((waga, t, wysokosc(b), p, A))
    bud.sort(key=lambda x: x[0]); bud = bud[:LIM_BUD]
    bud.sort(key=lambda x: (x[3][0][0], x[3][0][1]))
    w.u(len(bud)); last = [0, 0]
    for _, t, h, p, A in bud:
        p = dp_ring(p, 0.7 if A < 2000 else 1.2)
        if len(p) > 16: p = dp_ring(p, 2.0)
        if pole(p) < 0: p = p[::-1]  # stała orientacja (CCW w x,z)
        w.by(t); w.by(round(h * 2) if h else 0); pts_w(w, p, 0.5, last)
    # ——— drzewa ———
    drz = []
    for t in d['drz']:
        rod = {'broadleaved': 0, 'needleleaved': 1}.get(t.get('g', ''), 2)
        if 'row' in t:
            row = t['row']
            for i in range(len(row) - 1):
                a, b = row[i], row[i + 1]; L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 9))
                for k in range(n): drz.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, rod))
        else: drz.append((t['p'][0], t['p'][1], rod))
    drz = [x for x in drz if abs(x[0]) <= R and abs(x[1]) <= R]
    drz.sort(key=lambda x: math.hypot(x[0], x[1])); drz = drz[:LIM_DRZ]; drz.sort()
    w.u(len(drz)); lx = lz = 0
    for x, z, rod in drz:
        X, Z = round(x), round(z); w.u(zz(X - lx) * 4 + rod); w.s(Z - lz); lx, lz = X, Z
    # ——— lasy ———
    def poly_sec(lista, tol, q, kl=None, minA=300, lim=60):
        el = []
        for it in lista:
            p = clip_poly([list(x) for x in it['p']])
            if len(p) < 3 or abs(pole(p)) < minA: continue
            p = dp_ring(p, tol)
            if len(p) < 3: continue
            if pole(p) < 0: p = p[::-1]
            el.append((-abs(pole(p)), kl(it) if kl else None, p))
        el.sort(key=lambda x: x[0]); el = el[:lim]
        w.u(len(el)); last = [0, 0]
        for _, k, p in el:
            if k is not None: w.by(k)
            pts_w(w, p, q, last)
    poly_sec(d['las'], 2.5, 2, lambda it: {'broadleaved': 0, 'needleleaved': 1, 'mixed': 2}.get(it['g'], 2), 200)
    poly_sec([u for u in d['uz'] if u['u'] in KL_UZ], 4, 2, lambda it: KL_UZ[it['u']], 700, 35)
    # ——— drogi ———
    dr = []
    for r in d['dr']:
        k = KL_DROGI.get(r['h'])
        if k is None: continue
        if k == 4 and r['s'] in ('asphalt', 'paved', 'concrete'): k = 3
        for cz in clip_line(r['p']):
            cz = dp(cz, 1.6)
            if len(cz) >= 2: dr.append((k, cz))
    # łączenie: najpierw ważniejsze; ścieżki tylko blisko
    dr = [x for x in dr if x[0] < 6 or min(math.hypot(p[0], p[1]) for p in x[1]) < 110]
    dr.sort(key=lambda x: x[0]); dr = dr[:55]
    w.u(len(dr)); last = [0, 0]
    for k, p in dr: w.by(k); pts_w(w, p, 1, last)
    tory = []
    for t in d['tor']:
        for cz in clip_line(t['p']):
            cz = dp(cz, 1.5)
            if len(cz) >= 2: tory.append(cz)
    tory = tory[:12]; w.u(len(tory)); last = [0, 0]
    for p in tory: pts_w(w, p, 1, last)
    poly_sec(d['park'], 1.0, 1, None, 80, 20)
    # ——— boiska obok (orliki, treningowe, korty) jako prostokąty ———
    bo = []
    for b in d['bo']:
        p = b['p']
        if len(p) < 3: continue
        A = abs(pole(p))
        if A < 150: continue
        cx = sum(x for x, _ in p) / len(p); cz = sum(z for _, z in p) / len(p)
        if abs(cx) > R or abs(cz) > R: continue
        if abs(cx) < 50 and abs(cz) < 32 and A > 3000: continue  # to główne boisko (inny obrys)
        best = None
        for i in range(len(p)):  # prostokąt o najmniejszym polu wzdłuż krawędzi
            a, c = p[i], p[(i + 1) % len(p)]; ang = math.atan2(c[1] - a[1], c[0] - a[0]); ca, sa = math.cos(ang), math.sin(ang)
            us = [(q[0] * ca + q[1] * sa) for q in p]; vs = [(-q[0] * sa + q[1] * ca) for q in p]
            L, Wd = max(us) - min(us), max(vs) - min(vs)
            if best is None or L * Wd < best[0]:
                uc, vc = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
                best = (L * Wd, uc * ca - vc * sa, uc * sa + vc * ca, L, Wd, ang)
        _, X, Z, L, Wd, ang = best
        if Wd > L: L, Wd = Wd, L; ang += math.pi / 2
        sport = b['s']; naw = b['n']
        if b['l'] == 'track': k = 6
        elif 'soccer' in sport or not sport and A > 600: k = 0 if naw in ('grass', '') else 1
        elif 'basketball' in sport: k = 2
        elif 'tennis' in sport: k = 3
        elif 'volleyball' in sport or 'beachvolleyball' in sport: k = 4
        else: k = 5
        if k == 0 and naw in ('artificial_turf', 'artificial') : k = 1
        bo.append((k, X, Z, L, Wd, ang))
    bo = bo[:16]; w.u(len(bo))
    for k, X, Z, L, Wd, ang in bo:
        w.by(k); w.s(round(X * 2)); w.s(round(Z * 2)); w.u(round(L * 2)); w.u(round(Wd * 2)); w.by(round((ang % math.pi) / math.pi * 256) % 256)
    og = []
    for o in d['ogr']:
        for cz in clip_line(o['p'], 220):
            cz = dp(cz, 1.0)
            if len(cz) >= 2: og.append((KL_OGR.get(o['b'], 0) * 4 + (1 if o.get('f') in ('chain_link', 'metal', 'railing') else 2 if o.get('f') in ('concrete', 'panel') else 3 if o.get('f') == 'wood' else 0), cz))
    og.sort(key=lambda x: min(math.hypot(p[0], p[1]) for p in x[1])); og = og[:15]
    w.u(len(og)); last = [0, 0]
    for k, p in og: w.by(k); pts_w(w, p, 1, last)
    poly_sec(d['woda'], 2, 2, None, 60, 15)
    rz = []
    for r in d['rzeka']:
        for cz in clip_line(r['p']):
            cz = dp(cz, 2)
            if len(cz) >= 2: rz.append((KL_RZ.get(r['w'], 1), cz))
    rz = rz[:12]; w.u(len(rz)); last = [0, 0]
    for k, p in rz: w.by(k); pts_w(w, p, 2, last)
    poi = [(KL_POI[p['k']], p['p']) for p in d['poi'] if p['k'] in KL_POI and abs(p['p'][0]) <= R and abs(p['p'][1]) <= R]
    poi.sort(key=lambda x: math.hypot(*x[1])); poi = poi[:28]
    w.u(len(poi))
    for k, (x, z) in poi: w.by(k); w.s(round(x)); w.s(round(z))
    return bytes(w.b)


# ——— zapis zasobów gry ———
PLIK_OT = os.path.join(G, 'src', 'data', 'otoczenieOsm.ts')
PLIK_KS = os.path.join(G, 'src', 'data', 'stadionyOsm.ts')
def wczytaj_otoczenie():
    """Istniejące wpisy z src/data/otoczenieOsm.ts (plik TS jest trwałym magazynem — pamięć podręczna surowych danych bywa pusta)."""
    import re
    wyn = {}
    if os.path.exists(PLIK_OT):
        for m in re.finditer(r'^  ("(?:[^"\\]|\\.)*"): "([A-Za-z0-9+/=]*)",$', open(PLIK_OT, encoding='utf-8').read(), re.M): wyn[json.loads(m.group(1))] = m.group(2)
    return wyn
def zapisz_otoczenie(wyn):  # zapis atomowy (plik tymczasowy + os.replace) — gra/bundler nigdy nie widzi połowy pliku
    with open(PLIK_OT + '.tmp', 'w', encoding='utf-8') as o:
        o.write('// Prawdziwe otoczenie stadionów z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap): budynki, drzewa, lasy, użytki,\n'
                '// drogi, tory, parkingi, boiska obok, ogrodzenia, wody — w metrach względem środka boiska (x wzdłuż boiska).\n'
                '// Format binarny (varint, delty, kwantyzacja) w base64, dekodowany leniwie dla jednego klubu (src/ui/three/otoczenieDane.ts).\n'
                '// WYGENEROWANE: python3 scripts/stadiony/buduj.py (opis: scripts/stadiony/README.md) — nie edytować ręcznie.\n')
        o.write('export const OTOCZENIE_OSM: Record<string, string> = {\n')
        for k in sorted(wyn): o.write(f'  {json.dumps(k, ensure_ascii=False)}: "{wyn[k]}",\n')
        o.write('};\n')
    os.replace(PLIK_OT + '.tmp', PLIK_OT)
NAW = {'artificial_turf': 'sztuczna', 'artificial': 'sztuczna', 'grass': 'naturalna', '': None}
def zapisz_ksztalty(W):
    """Układ obiektów (dane/obiekty.json) → src/data/stadionyOsm.ts (KSZTALTY_OSM + OBIEKTY_OSM) — jak dawny osm_do_gry.py."""
    ks, obiekty = ksztalty_z(W)
    return _zapisz_ks(ks, obiekty)

def ksztalty_z(W):
    """Układ obiektów → (KSZTALTY_OSM, OBIEKTY_OSM) bez zapisu (też dla boisk nowych klubów #1160)."""
    ks = {}; obiekty = {}
    for n, v in W.items():
        b = v.get('boisko')
        if not b: continue
        naw = NAW.get(b.get('nawierzchnia', ''), None)
        o = {}
        if naw: o['murawa'] = naw
        if v.get('maszty', 0) >= 2: o['oswietlenie'] = True
        o['boisko'] = [b['dl'], b['sz']]
        if v.get('bieznia'): o['bieznia'] = True
        obiekty[n] = o
        tr = v.get('trybuny') or []
        if not tr: continue
        boki = {}
        for t in tr:
            x = boki.setdefault(t['bok'], {'pole': 0, 'd': 0, 'dach': False}); x['pole'] += t['pole']; x['d'] = max(x['d'], t['d']); x['dach'] = x['dach'] or bool(t.get('dach'))
        suma = sum(x['pole'] for x in boki.values()) or 1
        trybuny = {k: {'u': round(x['pole'] / suma, 2), 'd': round(max(0.15, min(1, x['d'])), 2), **({'dach': True} if x['dach'] else {})} for k, x in boki.items()}
        nazwy = {'S': 'główna', 'N': 'naprzeciw głównej', 'W': 'za bramką', 'E': 'za bramką'}
        opis = f"Boisko {b['dl']}×{b['sz']} m" + (f", murawa {naw}" if naw else "") + "; trybuny: " + ", ".join(f"{nazwy[k]}{' (zadaszona)' if x.get('dach') else ''}" for k, x in trybuny.items()) + ("; bieżnia lekkoatletyczna" if v.get('bieznia') else "") + "."
        ks[n] = {'trybuny': trybuny, **({'bieznia': 'lekkoatletyczna'} if v.get('bieznia') else {}), 'opis': opis}
    return ks, obiekty

def _zapisz_ks(ks, obiekty):
    body = lambda d: ''.join(f'  {json.dumps(k, ensure_ascii=False)}: {json.dumps(x, ensure_ascii=False)},\n' for k, x in sorted(d.items()))
    open(PLIK_KS + '.tmp', 'w', encoding='utf-8').write(
        "// Układ obiektów klubów odwzorowany z OpenStreetMap (dane otwarte ODbL, © autorzy OpenStreetMap): wymiary boiska, nawierzchnia,\n"
        "// położenie i zadaszenie trybun, bieżnia, maszty oświetleniowe. WYGENEROWANE: python3 scripts/stadiony/buduj.py — nie edytować ręcznie.\n"
        "import type { KsztaltStadionu } from './ksztaltyStadionow';\n"
        "export const KSZTALTY_OSM: Record<string, KsztaltStadionu> = {\n" + body(ks) + "};\n"
        "export const OBIEKTY_OSM: Record<string, { murawa?: 'naturalna' | 'sztuczna'; oswietlenie?: boolean; boisko?: [number, number]; bieznia?: boolean }> = {\n" + body(obiekty) + "};\n")
    os.replace(PLIK_KS + '.tmp', PLIK_KS)
    return len(ks), len(obiekty)
