# Analiza danych OSM obszaru: (1) układ stadionu — boisko (wymiary, kierunek, nawierzchnia), trybuny po bokach, bieżnia,
# maszty, budynek (jak dotychczasowe osm.py/osm2.py → src/data/stadionyOsm.ts); (2) otoczenie — budynki, drzewa, lasy,
# użytki, drogi, tory, parkingi, boiska obok, ogrodzenia, wody, POI w metrach w układzie boiska (x wzdłuż osi, z = −v).
import math
R = 300
def xy(lat, lon, lat0, lon0): return ((lon - lon0) * 111320 * math.cos(math.radians(lat0)), (lat - lat0) * 110540)
def pole(pts):
    a = 0
    for i in range(len(pts)): x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % len(pts)]; a += x1 * y2 - x2 * y1
    return abs(a) / 2
def pilkarskie(t): return t.get('leisure') == 'pitch' and ('soccer' in t.get('sport', '') or not t.get('sport'))

def srodek(g, ang):
    """Środek boiska: połowa rozpiętości wzdłuż i w poprzek osi (średnia wierzchołków liczyła pierwszy narożnik dwa razy — błąd ok. 10 × 7 m)."""
    ca, sa = math.cos(ang), math.sin(ang); u = [x * ca + y * sa for x, y in g]; v = [-x * sa + y * ca for x, y in g]
    a, b = (max(u) + min(u)) / 2, (max(v) + min(v)) / 2
    return a * ca - b * sa, a * sa + b * ca

def analiza_stadionu(lat0, lon0, m, osm_id=None):
    """Układ obiektu (format osm_wyniki: boisko, trybuny, bieżnia, maszty, budynek) — algorytm jak w osm2.py."""
    nodes, ways, _ = m
    def geo(refs): return [xy(nodes[r][0], nodes[r][1], lat0, lon0) for r in refs if r in nodes]
    boiska = []
    for wid, (refs, t) in ways.items():
        if pilkarskie(t):
            g = geo(refs)
            if len(g) >= 4: boiska.append((g, t, sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g), pole(g), wid))
    if not boiska: return None
    wyb = [b for b in boiska if b[5] == osm_id]
    if not wyb:
        duze = [b for b in boiska if b[4] > 3500] or boiska
        wyb = [min(duze, key=lambda b: math.hypot(b[2], b[3]) - b[4] / 400)]
    g, t, cx, cy, ar, wid = wyb[0]
    best = max(((g[i], g[(i + 1) % len(g)]) for i in range(len(g))), key=lambda e: math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]))
    ang = math.atan2(best[1][1] - best[0][1], best[1][0] - best[0][0]); cx, cy = srodek(g, ang); ca, sa = math.cos(ang), math.sin(ang)
    loc = lambda p: ((p[0] - cx) * ca + (p[1] - cy) * sa, -(p[0] - cx) * sa + (p[1] - cy) * ca)
    us = [loc(p) for p in g]; L = max(u for u, v in us) - min(u for u, v in us); W = max(v for u, v in us) - min(v for u, v in us)
    if W > L: L, W = W, L
    wynik = {'boisko': {'dl': round(L), 'sz': round(W), 'nawierzchnia': t.get('surface', ''), 'kat': round(math.degrees(ang)) % 180, 'osm': wid}, 'trybuny': [], 'bieznia': False, 'maszty': 0, 'budynek': False}
    for w2, (refs, tg) in ways.items():
        gg = geo(refs)
        if len(gg) < 3: continue
        c = (sum(p[0] for p in gg) / len(gg), sum(p[1] for p in gg) / len(gg)); u, v = loc(c)
        if abs(u) > L / 2 + 90 or abs(v) > W / 2 + 90: continue
        if tg.get('building') in ('grandstand', 'stadium', 'stand') or tg.get('leisure') == 'bleachers' or tg.get('man_made') == 'grandstand' or tg.get('building:part') == 'grandstand':
            lp = [loc(p) for p in gg]
            if abs(v) >= W / 2 - 2 and abs(u) <= L / 2 + 5: bok = 'S' if v < 0 else 'N'; ext = (max(p[0] for p in lp) - min(p[0] for p in lp)) / L
            else: bok = 'W' if u < 0 else 'E'; ext = (max(p[1] for p in lp) - min(p[1] for p in lp)) / W
            wynik['trybuny'].append({'bok': bok, 'd': round(min(1, ext), 2), 'pole': round(pole(gg)), 'dach': tg.get('roof:shape') not in (None, 'flat') or 'roof' in tg.get('building', '') or tg.get('covered') == 'yes'})
        elif tg.get('leisure') == 'track' or tg.get('sport') == 'athletics': wynik['bieznia'] = True
        elif tg.get('building') and tg.get('building') != 'grandstand' and math.hypot(u, v) < max(L, W) * 0.9: wynik['budynek'] = True
    for nid, (la, lo, tg) in nodes.items():
        if tg.get('man_made') in ('mast', 'tower', 'floodlight') and (tg.get('tower:type') == 'lighting' or tg.get('man_made') == 'floodlight' or 'flood' in tg.get('light:type', '')) or tg.get('light_source') == 'floodlight':
            u, v = loc(xy(la, lo, lat0, lon0))
            if abs(u) < L / 2 + 40 and abs(v) < W / 2 + 40: wynik['maszty'] += 1
    return wynik

def liczba_duzych_boisk(m):
    nodes, ways, _ = m; n = 0
    for refs, t in ways.values():
        if pilkarskie(t):
            g = [xy(nodes[r][0], nodes[r][1], 0, 0) for r in refs if r in nodes]
            if len(g) >= 4 and pole(g) > 3500: n += 1
    return n

def otoczenie(k, lat0, lon0, osm_id, m):
    """Otoczenie w układzie boiska (surowe, w metrach) — wejście dla koduj.py."""
    nodes, ways, rels = m
    def geo(refs): return [xy(nodes[r][0], nodes[r][1], lat0, lon0) for r in refs if r in nodes]
    # boisko: z osm_wyniki (ten sam algorytm osi co osm2.py → zgodne boki trybun) albo najbliższe duże piłkarskie
    g = None
    if osm_id and osm_id in ways: g = geo(ways[osm_id][0])
    if not g or len(g) < 4:
        kand = []
        for wid, (refs, t) in ways.items():
            if pilkarskie(t):
                gg = geo(refs)
                if len(gg) >= 4 and pole(gg) > 3000:
                    cx = sum(p[0] for p in gg) / len(gg); cy = sum(p[1] for p in gg) / len(gg)
                    if math.hypot(cx, cy) < 250: kand.append((math.hypot(cx, cy) - pole(gg) / 400, gg, wid))
        if kand: _, g, osm_id = min(kand)
    if g and len(g) >= 4:
        cx = sum(p[0] for p in g) / len(g); cy = sum(p[1] for p in g) / len(g)
        best = max(((g[i], g[(i + 1) % len(g)]) for i in range(len(g))), key=lambda e: math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]))
        ang = math.atan2(best[1][1] - best[0][1], best[1][0] - best[0][0]); cx, cy = srodek(g, ang); boisko = True
    else: cx = cy = 0; ang = 0; boisko = False; osm_id = None
    ca, sa = math.cos(ang), math.sin(ang)
    def L(p):  # → układ gry: x wzdłuż boiska, z = -v (S = główna po v<0 → z>0)
        u = (p[0] - cx) * ca + (p[1] - cy) * sa; v = -(p[0] - cx) * sa + (p[1] - cy) * ca
        return [round(u, 1), round(-v, 1)]
    def Lg(refs): return [L(p) for p in geo(refs)]
    def blisko(pts, lim=R + 40): return any(abs(p[0]) < lim and abs(p[1]) < lim for p in pts)
    out = {'nazwa': k['nazwa'], 'poziom': k['poziom'], 'lat': lat0, 'lon': lon0, 'boisko': boisko, 'osm': osm_id, 'kat': round(math.degrees(ang), 2),
           'b': [], 'drz': [], 'las': [], 'uz': [], 'dr': [], 'tor': [], 'park': [], 'bo': [], 'ogr': [], 'woda': [], 'rzeka': [], 'poi': []}
    # relacje wielokątów: zewnętrzne pierścienie dołączamy do drogi z tagami relacji
    extra = []
    for mem, t in rels:
        if t.get('type') != 'multipolygon': continue
        for typ, ref, rola in mem:
            if typ == 'way' and rola in ('outer', '') and ref in ways and ways[ref][0] and ways[ref][0][0] == ways[ref][0][-1]: extra.append((ref + 'r', ways[ref][0], t))
    def lv(t):
        try: return float(t.get('building:levels', '').replace(',', '.'))
        except ValueError: return None
    def hh(t):
        try: return float(t.get('height', '').replace('m', '').replace(',', '.').strip())
        except ValueError: return None
    for wid, refs, t in [(a, b[0], b[1]) for a, b in ways.items()] + extra:
        if not t: continue
        if wid == osm_id: continue
        zamk = len(refs) > 3 and refs[0] == refs[-1]
        if t.get('building', 'no') != 'no' or t.get('building:part'):
            if not zamk or t.get('building:part'): continue
            pts = Lg(refs[:-1])
            if len(pts) < 3 or not blisko(pts): continue
            out['b'].append({'t': t.get('building'), 'a': t.get('amenity', ''), 'lv': lv(t), 'h': hh(t), 'rs': t.get('roof:shape', ''), 'rk': t.get('roof:colour', ''), 'bk': t.get('building:colour', ''), 'rel': t.get('religion', ''), 'p': pts, 'n': t.get('name', '')[:40]})
            continue
        if t.get('highway') and t.get('area') != 'yes':
            pts = Lg(refs)
            if len(pts) >= 2 and blisko(pts): out['dr'].append({'h': t['highway'], 's': t.get('surface', ''), 'ln': t.get('lanes', ''), 'p': pts, 'n': t.get('name', '')[:30]})
            continue
        if t.get('railway') in ('rail', 'tram', 'narrow_gauge', 'light_rail', 'disused', 'abandoned') and not zamk:
            pts = Lg(refs)
            if len(pts) >= 2 and blisko(pts): out['tor'].append({'r': t['railway'], 'p': pts})
            continue
        if t.get('barrier') in ('fence', 'wall', 'hedge', 'retaining_wall') and not zamk or (t.get('barrier') in ('fence', 'wall', 'hedge') and zamk):
            pts = Lg(refs)
            if len(pts) >= 2 and blisko(pts, 260): out['ogr'].append({'b': t['barrier'], 'f': t.get('fence_type', ''), 'p': pts})
            continue
        if t.get('natural') == 'tree_row':
            pts = Lg(refs)
            if len(pts) >= 2 and blisko(pts): out['drz'].append({'row': pts, 'g': t.get('leaf_type', '')})
            continue
        if t.get('waterway') in ('river', 'stream', 'canal', 'ditch', 'drain') and not zamk:
            pts = Lg(refs)
            if len(pts) >= 2 and blisko(pts): out['rzeka'].append({'w': t['waterway'], 'p': pts})
            continue
        if not zamk: continue
        pts = Lg(refs[:-1])
        if len(pts) < 3 or not blisko(pts): continue
        if t.get('leisure') in ('pitch', 'track') or t.get('leisure') == 'stadium' and False:
            out['bo'].append({'l': t['leisure'], 's': t.get('sport', ''), 'n': t.get('surface', ''), 'p': pts}); continue
        if t.get('amenity') == 'parking' and t.get('parking', 'surface') in ('surface', ''):
            out['park'].append({'p': pts}); continue
        if t.get('natural') == 'water' or t.get('landuse') in ('reservoir', 'basin') or t.get('water'):
            out['woda'].append({'p': pts}); continue
        if t.get('natural') == 'wood' or t.get('landuse') == 'forest':
            out['las'].append({'g': t.get('leaf_type', ''), 'p': pts}); continue
        u = t.get('landuse') or t.get('leisure') or t.get('natural') or t.get('amenity')
        if u in ('farmland', 'meadow', 'grass', 'residential', 'industrial', 'commercial', 'retail', 'cemetery', 'orchard', 'allotments', 'park', 'garden',
                 'scrub', 'heath', 'grassland', 'farmyard', 'construction', 'railway', 'garages', 'brownfield', 'village_green', 'playground', 'school', 'recreation_ground', 'sports_centre', 'wetland', 'sand', 'plant_nursery', 'vineyard', 'religious'):
            out['uz'].append({'u': u, 'c': t.get('crop', ''), 'p': pts})
    for nid, (la, lo, t) in nodes.items():
        if not t: continue
        p = L(xy(la, lo, lat0, lon0))
        if abs(p[0]) > R + 20 or abs(p[1]) > R + 20: continue
        if t.get('natural') == 'tree': out['drz'].append({'p': p, 'g': t.get('leaf_type', ''), 'gat': (t.get('genus') or t.get('species') or '')[:20]})
        elif t.get('man_made') in ('water_tower', 'chimney', 'mast', 'tower', 'communications_tower') or t.get('power') in ('tower', 'generator') and t.get('generator:source', 'x') in ('wind', 'x') \
                or t.get('historic') in ('wayside_shrine', 'wayside_cross', 'memorial') or t.get('amenity') in ('bench', 'waste_basket', 'bicycle_parking') and abs(p[0]) < 120 and abs(p[1]) < 100 \
                or t.get('highway') in ('street_lamp', 'bus_stop') or t.get('leisure') == 'playground':
            out['poi'].append({'p': p, 'k': t.get('man_made') or t.get('power') or t.get('historic') or t.get('amenity') or t.get('highway') or t.get('leisure'), 'h': hh(t), 'tt': t.get('tower:type', '')})
    return out

