# Buduje zasoby mapy gry (src/ui/zasoby/mapaPolski.ts, mapaRelief.ts, mapaStadiony.ts) z danych otwartych.
# Uruchamiane przez scripts/mapa/pobierz.sh (pobiera dane i wywołuje: python3 buduj_mape.py <dane> <src/ui/zasoby> <repo> <kluby.json>).
# Wejście: PRG GUGiK (ppatrzyk/polska-geojson: województwa, powiaty), Natural Earth 10m (rzeki, jeziora, kraje), OSM Overpass
# (autostrady, ODbL), Terrain Tiles (terrarium z8; SRTM/EU-DEM), scripts/stadiony/dane/obiekty.json (boiska OSM), kluby.json (zrzut gry).
import json, math, sys, io, base64, re, os
from collections import Counter, defaultdict
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import shape, Point, Polygon, MultiPolygon, LineString, MultiLineString, box, mapping
from shapely.ops import unary_union, linemerge, polylabel
from shapely import transform as _tr

DL = sys.argv[1]; OUT = sys.argv[2]; REPO = sys.argv[3]
R = 6371.0
F1, F2, F0, L0 = map(math.radians, (50.0, 54.0, 52.0, 19.0))
N = math.log(math.cos(F1) / math.cos(F2)) / math.log(math.tan(math.pi / 4 + F2 / 2) / math.tan(math.pi / 4 + F1 / 2))
FF = math.cos(F1) * math.tan(math.pi / 4 + F1 / 2) ** N / N
RHO0 = R * FF / math.tan(math.pi / 4 + F0 / 2) ** N
print("N", N, "FF", FF, "RHO0", RHO0)

def rzut(lon, lat):
    rho = R * FF / np.tan(np.pi / 4 + np.radians(lat) / 2) ** N
    th = N * (np.radians(lon) - L0)
    return rho * np.sin(th), -(RHO0 - rho * np.cos(th))  # y w dół (SVG)

def odwrot(x, y):
    yy = -y
    rho = np.sign(N) * np.sqrt(x ** 2 + (RHO0 - yy) ** 2)
    th = np.arctan2(x, RHO0 - yy)
    lat = 2 * np.arctan((R * FF / rho) ** (1 / N)) - np.pi / 2
    return np.degrees(L0 + th / N), np.degrees(lat)

def proj(g):
    return _tr(g, lambda c: np.column_stack(rzut(c[:, 0], c[:, 1])))

def wczytaj(n):
    return json.load(open(os.path.join(DL, n)))

def f1(v):
    s = f"{v:.1f}"
    if s.endswith(".0"): s = s[:-2]
    if s == "-0": s = "0"
    return s

def sciezka_ring(coords, zamknij=True):
    pts = list(coords)
    if zamknij and len(pts) > 1 and pts[0] == pts[-1]: pts = pts[:-1]
    out = []; px = py = None
    for i, (x, y) in enumerate(pts):
        x = round(x, 1); y = round(y, 1)
        if i == 0: out.append(f"M{f1(x)} {f1(y)}")
        else:
            dx, dy = round(x - px, 1), round(y - py, 1)
            if dx == 0 and dy == 0: continue
            out.append(f"l{f1(dx)} {f1(dy)}")
        px, py = x, y
    if zamknij: out.append("z")
    return "".join(out).replace(" -", "-")

def d_poly(g, min_area=0.0):
    out = []
    polys = [g] if isinstance(g, Polygon) else list(getattr(g, "geoms", []))
    for p in polys:
        if not isinstance(p, Polygon) or p.is_empty or p.area < min_area: continue
        out.append(sciezka_ring(p.exterior.coords))
        for r in p.interiors:
            if Polygon(r).area >= min_area: out.append(sciezka_ring(r.coords))
    return "".join(out)

def d_line(g, min_len=0.0):
    lines = [g] if isinstance(g, LineString) else [x for x in getattr(g, "geoms", []) if isinstance(x, LineString)]
    return "".join(sciezka_ring(l.coords, False) for l in lines if l.length >= min_len)

# ——— Województwa (PRG) ———
woj_geo = {f["properties"]["nazwa"]: proj(shape(f["geometry"]).buffer(0)) for f in wczytaj("wojewodztwa-medium.geojson")["features"]}
polska = unary_union(list(woj_geo.values())).buffer(0.05).buffer(-0.05)
minx, miny, maxx, maxy = polska.bounds
M = 130
RAMA = (math.floor(minx - M), math.floor(miny - M), math.ceil(maxx + M), math.ceil(maxy + M))
rama = box(*RAMA)
print("RAMA", RAMA, "Polska", polska.bounds)

SIMP_WOJ = 0.4
WOJ = {}
for n, g in woj_geo.items():
    gs = g.simplify(SIMP_WOJ, preserve_topology=True)
    big = max(g.geoms, key=lambda p: p.area) if hasattr(g, "geoms") else g
    lab = polylabel(big, 1.0)
    WOJ[n] = {"d": d_poly(gs, 0.3), "l": [round(lab.x, 1), round(lab.y, 1)], "b": [round(v, 1) for v in g.bounds]}
POLSKA_D = d_poly(polska.simplify(SIMP_WOJ), 0.5)

# ——— Kraje sąsiednie i ląd (Natural Earth) ———
kraje = wczytaj("ne_10m_admin_0_countries.geojson")["features"]
rama_ll = box(10.5, 46.5, 28.0, 57.5)
inne, nepl = [], None
for f in kraje:
    g = shape(f["geometry"])
    if not g.intersects(rama_ll): continue
    a3 = f["properties"]["ADM0_A3"]
    gp = proj(g.intersection(rama_ll)).intersection(rama.buffer(5))
    if a3 == "POL": nepl = gp; continue
    if not gp.is_empty: inne.append((a3, gp))
inne_u = unary_union([g for _, g in inne])
pierscien = polska.buffer(6).difference(polska)
lata = pierscien.intersection(inne_u.buffer(6)).intersection(unary_union([inne_u, nepl]))
lad = unary_union([inne_u, lata]).simplify(0.6, preserve_topology=True)
LAD_D = d_poly(lad, 2.0)
# granice państw sąsiednich między sobą (linie), bez granicy z Polską (tę rysuje kontur Polski)
gr = []
for i, (a, g) in enumerate(inne):
    for b, h in inne[i + 1:]:
        x = g.boundary.intersection(h.buffer(0.5))
        if not x.is_empty: gr.append(x)
GRANICE_D = d_line(unary_union(gr).difference(polska.buffer(1)).simplify(0.8), 3) if gr else ""
NAZWY_KRAJOW = {"DEU": "NIEMCY", "CZE": "CZECHY", "SVK": "SŁOWACJA", "UKR": "UKRAINA", "BLR": "BIAŁORUŚ", "LTU": "LITWA", "RUS": "ROSJA", "DNK": "", "SWE": "", "AUT": "", "HUN": "", "LVA": ""}
KRAJE = []
POZ_KRAJU = {"DEU": (13.0, 52.3), "CZE": (15.5, 49.75), "SVK": (19.6, 48.75), "UKR": (24.3, 49.9), "BLR": (24.6, 52.9), "LTU": (23.9, 54.85), "RUS": (21.0, 54.82)}
for a3, (lo, la) in POZ_KRAJU.items():
    x, y = rzut(lo, la); KRAJE.append({"n": NAZWY_KRAJOW[a3], "x": round(float(x), 1), "y": round(float(y), 1)})

# ——— Wody: jeziora NE + zalewy ———
JEZIORA_ETYKIETY = [("Śniardwy", 53.74, 21.69), ("Mamry", 54.12, 21.69), ("Jeziorak", 53.71, 19.63), ("Wigry", 54.04, 23.09),
    ("Zalew Wiślany", 54.36, 19.6), ("Zalew Szczeciński", 53.78, 14.28), ("Łebsko", 54.72, 17.39), ("Gardno", 54.66, 17.11),
    ("Miedwie", 53.29, 14.89), ("Dąbie", 53.47, 14.67), ("Drawsko", 53.61, 16.17), ("Gopło", 52.59, 18.34),
    ("Jezioro Włocławskie", 52.6, 19.48), ("Jeziorsko", 51.81, 18.68), ("Zalew Sulejowski", 51.44, 19.93),
    ("Jezioro Goczałkowickie", 49.93, 18.88), ("Jezioro Solińskie", 49.36, 22.44), ("Niegocin", 53.96, 21.76), ("Roś", 53.67, 21.93), ("Siemianówka", 52.93, 23.82)]
wody = []
for n in ("ne_10m_lakes.geojson", "ne_10m_lakes_europe.geojson"):
    for f in wczytaj(n)["features"]:
        g = shape(f["geometry"])
        if g.intersects(rama_ll): wody.append(proj(g.intersection(rama_ll)))
# Zalew Szczeciński: wody wewnętrzne w PRG, których nie ma w lądzie NE
ns = [proj(shape(f["geometry"])) for f in kraje if f["properties"]["ADM0_A3"] in ("POL", "DEU")]
ladne = unary_union(ns)
zs_box = proj(box(14.05, 53.62, 14.75, 53.97))
zs = polska.intersection(zs_box).difference(ladne.buffer(0.2)).buffer(-0.3).buffer(0.3)
zs = unary_union([p for p in getattr(zs, "geoms", [zs]) if p.area > 5])
wody.append(zs)
# niemiecka część Zalewu: morze poza lądem NE w ramce zalewu — tło morza ją pokrywa (ląd jest rysowany tylko tam, gdzie NE ma ląd)
woda = unary_union(wody).intersection(rama).simplify(0.25, preserve_topology=True)
WODY_D = d_poly(woda, 0.8)
JEZIORA = []
for n, la, lo in JEZIORA_ETYKIETY:
    x, y = rzut(lo, la); p = Point(float(x), float(y))
    if woda.buffer(1.5).contains(p):
        g = [q for q in getattr(woda, "geoms", [woda]) if q.buffer(1.5).contains(p)]
        a = g[0].area if g else 0
        JEZIORA.append({"n": n, "x": round(float(x), 1), "y": round(float(y), 1), "a": round(a)})
    else: print("brak jeziora", n)

# ——— Rzeki (NE) ———
PL_RZEKI = {"Vistula": "Wisła", "Oder": "Odra", "Warta": "Warta", "Bug": "Bug", "Zakhidnyy Buh": "Bug", "Narew": "Narew", "San": "San",
    "Pilica": "Pilica", "Noteć": "Noteć", "Bzura": "Bzura", "Wieprz": "Wieprz", "Drwęca": "Drwęca", "Dunajec": "Dunajec",
    "Nysa Kłodzka": "Nysa Kłodzka", "Bóbr": "Bóbr", "Luzicka Nisa": "Nysa Łużycka", "Prosna": "Prosna", "Łyna": "Łyna", "Gwda": "Gwda",
    "Wkra": "Wkra", "Pissa": "Pisa", "Neman": "Niemen", "Elbe": "Łaba", "Spree": "Sprewa", "Dniester": "Dniestr", "Morava": "Morawa",
    "Váh": "Wag", "Mukhavyets": "Muchawiec", "Neris": "Wilia", "Hornád": "Hornad", "Merkys": "Merkys", "Yasyelda": "Jasiołda"}
GLOWNE = {"Wisła": 1, "Odra": 1, "Warta": 2, "Bug": 2, "Narew": 2, "San": 2, "Noteć": 3, "Pilica": 3, "Nysa Łużycka": 3, "Dunajec": 3, "Wieprz": 3, "Bzura": 3, "Nysa Kłodzka": 3, "Bóbr": 3, "Prosna": 3, "Drwęca": 3, "Łyna": 3, "Gwda": 3, "Wkra": 3, "Pisa": 3, "Niemen": 3, "Muchawiec": 3}
rz = defaultdict(list)
for n in ("ne_10m_rivers_lake_centerlines.geojson", "ne_10m_rivers_europe.geojson"):
    for f in wczytaj(n)["features"]:
        nm = f["properties"].get("name"); g = shape(f["geometry"])
        if not g.intersects(rama_ll): continue
        pn = PL_RZEKI.get(nm)
        if not pn: continue
        rz[pn].append(proj(g.intersection(rama_ll)))
RZEKI = []
for n, gs in rz.items():
    g = linemerge(unary_union(gs)) if len(gs) > 1 else gs[0]
    g = g.intersection(rama).simplify(0.4)
    if g.is_empty: continue
    # etykieta: najdłuższy fragment w Polsce, punkt w 45% długości, kąt odcinka
    linie = [g] if isinstance(g, LineString) else [x for x in g.geoms if isinstance(x, LineString)]
    wPl = [l.intersection(polska) for l in linie]
    kand = []
    for l in wPl:
        for x in ([l] if isinstance(l, LineString) else getattr(l, "geoms", [])):
            if isinstance(x, LineString): kand.append(x)
    lab = None
    if kand:
        l = max(kand, key=lambda q: q.length)
        if l.length > 25:
            p = l.interpolate(0.45, normalized=True); q = l.interpolate(min(1, 0.45 + 8 / l.length), normalized=True)
            k = math.degrees(math.atan2(q.y - p.y, q.x - p.x))
            if k > 90: k -= 180
            if k < -90: k += 180
            lab = [round(p.x, 1), round(p.y, 1), round(k)]
    e = {"n": n, "d": d_line(g, 2), "r": GLOWNE.get(n, 4)}
    if lab: e["l"] = lab
    RZEKI.append(e)
RZEKI.sort(key=lambda e: -e["r"])

# ——— Autostrady (OSM) ———
AUTOSTRADY = []
for ref in ("A1", "A2", "A4", "A6", "A8", "A18"):
    fn = os.path.join(DL, f"aut_{ref}.json")
    if not os.path.exists(fn): continue
    els = json.load(open(fn))["elements"]
    ls_ = [LineString([(p["lon"], p["lat"]) for p in e["geometry"]]) for e in els if e.get("geometry") and len(e["geometry"]) > 1]
    g = proj(unary_union(ls_))
    # dwie jezdnie → jedna oś: bufor i szkielet uproszczony przez linemerge środków
    lm = lambda q: linemerge(q) if not isinstance(q, LineString) else q
    g2 = lm(g.simplify(0.5))
    # usuń zdublowane jezdnie: zostaw odcinki, których środek nie leży w buforze wcześniej wziętych
    wziete = []; acc = None
    linie = sorted([x for x in getattr(g2, "geoms", [g2]) if isinstance(x, LineString)], key=lambda l: -l.length)
    for l in linie:
        if acc is not None and acc.buffer(0.6).contains(l.interpolate(0.5, normalized=True)) and acc.buffer(0.9).contains(l): continue
        wziete.append(l); acc = l if acc is None else unary_union([acc, l])
    gg = lm(unary_union(wziete)).simplify(0.5)
    best = max([x for x in getattr(gg, "geoms", [gg])], key=lambda l: l.length)
    p = best.interpolate(0.5, normalized=True)
    AUTOSTRADY.append({"n": ref, "d": d_line(gg, 1.0), "l": [round(p.x, 1), round(p.y, 1)]})
    print(ref, round(gg.length), "km")

# ——— Miasta, szczyty, krainy (współrzędne geograficzne — powszechnie znane, zaokrąglone) ———
MIASTA = [
 ("Warszawa", 52.230, 21.012, 0), ("Kraków", 50.062, 19.938, 1), ("Łódź", 51.759, 19.457, 1), ("Wrocław", 51.108, 17.038, 1), ("Poznań", 52.406, 16.925, 1),
 ("Gdańsk", 54.352, 18.646, 1), ("Szczecin", 53.428, 14.553, 1), ("Bydgoszcz", 53.123, 18.008, 1), ("Toruń", 53.013, 18.598, 1), ("Lublin", 51.246, 22.568, 1),
 ("Białystok", 53.132, 23.169, 1), ("Katowice", 50.264, 19.024, 1), ("Kielce", 50.866, 20.628, 1), ("Olsztyn", 53.778, 20.480, 1), ("Opole", 50.675, 17.921, 1),
 ("Rzeszów", 50.041, 21.999, 1), ("Zielona Góra", 51.936, 15.506, 1), ("Gorzów Wlkp.", 52.731, 15.238, 1),
 ("Gdynia", 54.518, 18.530, 2), ("Częstochowa", 50.812, 19.120, 2), ("Radom", 51.403, 21.147, 2), ("Sosnowiec", 50.286, 19.104, 3), ("Gliwice", 50.294, 18.665, 2),
 ("Zabrze", 50.324, 18.786, 3), ("Bielsko-Biała", 49.822, 19.044, 2), ("Bytom", 50.348, 18.916, 3), ("Rybnik", 50.102, 18.546, 2), ("Tychy", 50.136, 18.966, 3),
 ("Elbląg", 54.156, 19.404, 2), ("Płock", 52.547, 19.706, 2), ("Wałbrzych", 50.771, 16.284, 2), ("Włocławek", 52.648, 19.068, 2), ("Tarnów", 50.013, 20.989, 2),
 ("Koszalin", 54.194, 16.172, 2), ("Legnica", 51.207, 16.155, 2), ("Grudziądz", 53.484, 18.754, 2), ("Słupsk", 54.464, 17.028, 2), ("Jelenia Góra", 50.904, 15.719, 2),
 ("Nowy Sącz", 49.625, 20.692, 2), ("Kalisz", 51.761, 18.091, 2), ("Konin", 52.223, 18.251, 3), ("Piła", 53.151, 16.738, 3), ("Łomża", 53.178, 22.059, 3),
 ("Suwałki", 54.111, 22.931, 3), ("Ełk", 53.828, 22.364, 3), ("Siedlce", 52.168, 22.290, 3), ("Zamość", 50.723, 23.252, 3), ("Przemyśl", 49.784, 22.768, 3),
 ("Chełm", 51.143, 23.472, 3), ("Biała Podlaska", 52.032, 23.116, 3), ("Ostrołęka", 53.086, 21.575, 3), ("Piotrków Tryb.", 51.405, 19.703, 3), ("Głogów", 51.663, 16.084, 3),
 ("Lubin", 51.400, 16.201, 3), ("Stargard", 53.336, 15.050, 3), ("Kołobrzeg", 54.176, 15.583, 3), ("Nysa", 50.474, 17.334, 3), ("Zakopane", 49.299, 19.950, 3),
 ("Leszno", 51.840, 16.575, 3), ("Krosno", 49.688, 21.770, 3), ("Tarnobrzeg", 50.573, 21.679, 3), ("Mielec", 50.287, 21.424, 3), ("Kędzierzyn-Koźle", 50.350, 18.226, 3),
 ("Racibórz", 50.092, 18.219, 3), ("Oświęcim", 50.034, 19.211, 3), ("Świnoujście", 53.910, 14.247, 3), ("Chojnice", 53.697, 17.557, 3), ("Malbork", 54.036, 19.037, 3),
 ("Giżycko", 54.038, 21.765, 3), ("Świdnica", 50.843, 16.490, 3), ("Kłodzko", 50.435, 16.661, 3), ("Żary", 51.638, 15.138, 3), ("Brzeg", 50.861, 17.467, 3),
 ("Lębork", 54.540, 17.750, 3), ("Szczecinek", 53.708, 16.699, 3), ("Inowrocław", 52.798, 18.261, 3), ("Gniezno", 52.535, 17.583, 3), ("Ostrów Wlkp.", 51.655, 17.807, 3),
 ("Hel", 54.608, 18.801, 3), ("Łeba", 54.760, 17.556, 3), ("Nowy Targ", 49.477, 20.032, 3), ("Wadowice", 49.883, 19.493, 3), ("Sanok", 49.556, 22.205, 3),
 ("Cieszyn", 49.750, 18.632, 3), ("Żywiec", 49.686, 19.192, 3), ("Gorlice", 49.655, 21.160, 3), ("Kluczbork", 50.972, 18.218, 3), ("Augustów", 53.844, 22.979, 3),
 ("Stalowa Wola", 50.583, 22.054, 3), ("Ostrowiec Św.", 50.930, 21.385, 3), ("Skierniewice", 51.955, 20.159, 3), ("Sieradz", 51.596, 18.730, 3), ("Bełchatów", 51.369, 19.357, 3),
 ("Kwidzyn", 53.731, 18.931, 3), ("Iława", 53.596, 19.568, 3), ("Bartoszyce", 54.254, 20.810, 3), ("Wałcz", 53.270, 16.468, 3), ("Nowa Sól", 51.803, 15.715, 3),
]
MIASTA_OUT = []
for n, la, lo, t in MIASTA:
    x, y = rzut(lo, la); MIASTA_OUT.append({"n": n, "x": round(float(x), 1), "y": round(float(y), 1), "t": t})
SZCZYTY = [("Rysy", 2499, 49.179, 20.088), ("Babia Góra", 1725, 49.573, 19.529), ("Śnieżka", 1603, 50.736, 15.740), ("Śnieżnik", 1425, 50.207, 16.848),
    ("Tarnica", 1346, 49.075, 22.726), ("Turbacz", 1310, 49.543, 20.112), ("Skrzyczne", 1257, 49.684, 19.031), ("Radziejowa", 1266, 49.449, 20.604),
    ("Ślęża", 718, 50.865, 16.709), ("Łysica", 612, 50.892, 20.900), ("Góra św. Anny", 408, 50.454, 18.170), ("Wieżyca", 329, 54.228, 18.133)]
SZCZYTY_OUT = []
for n, h, la, lo in SZCZYTY:
    x, y = rzut(lo, la); SZCZYTY_OUT.append({"n": n, "h": h, "x": round(float(x), 1), "y": round(float(y), 1)})
KRAINY = [("TATRY", 49.235, 19.98, "g"), ("BIESZCZADY", 49.25, 22.45, "g"), ("BESKIDY", 49.62, 19.75, "g"), ("PIENINY", 49.43, 20.38, "g"), ("KARKONOSZE", 50.79, 15.62, "g"),
    ("SUDETY", 50.55, 16.35, "g"), ("GÓRY ŚWIĘTOKRZYSKIE", 50.95, 20.95, "g"), ("JURA KRAKOWSKO-CZĘSTOCHOWSKA", 50.55, 19.55, "g"), ("ROZTOCZE", 50.45, 23.25, "g"),
    ("MAZURY", 53.92, 21.45, "k"), ("KASZUBY", 54.22, 17.95, "k"), ("ŻUŁAWY", 54.13, 19.05, "k"), ("BORY TUCHOLSKIE", 53.72, 17.95, "k"), ("SUWALSZCZYZNA", 54.18, 22.85, "k"),
    ("PUSZCZA BIAŁOWIESKA", 52.72, 23.82, "k"), ("POMORZE ZACHODNIE", 53.85, 15.6, "k"), ("KUJAWY", 52.68, 18.55, "k"), ("PODHALE", 49.43, 19.95, "k"), ("ŁEMKOWSZCZYZNA", 49.47, 21.35, "k"),
    ("ŚLĄSK OPOLSKI", 50.55, 17.7, "k"), ("GÓRNY ŚLĄSK", 50.2, 18.85, "k"), ("WARMIA", 54.05, 20.45, "k"), ("PODLASIE", 52.85, 22.9, "k"), ("ZIEMIA LUBUSKA", 52.25, 15.25, "k"),
    ("POJEZIERZE DRAWSKIE", 53.55, 16.1, "k"), ("ZIEMIA KŁODZKA", 50.3, 16.55, "k"), ("MORZE BAŁTYCKIE", 55.05, 17.6, "m"), ("ZATOKA GDAŃSKA", 54.6, 19.05, "m")]
KRAINY_OUT = []
for n, la, lo, t in KRAINY:
    x, y = rzut(lo, la); KRAINY_OUT.append({"n": n, "x": round(float(x), 1), "y": round(float(y), 1), "t": t})

# ——— Podokręgi ZPN z powiatów (wyznaczone z lokalizacji klubów lig podokręgów) ———
obiekty = json.load(open(os.path.join(REPO, "scripts/stadiony/dane/obiekty.json")))
kluby = json.load(open(sys.argv[4]))
pow_geo = [(f["properties"]["nazwa"], proj(shape(f["geometry"]).buffer(0))) for f in wczytaj("powiaty-medium.geojson")["features"]]
def podokreg_z_nazwy(nazwa):
    m = re.search(r"\(([^)]*)\)", nazwa) or re.search(r"—\s+(.+)$", nazwa)
    if not m: return None
    t = m.group(1).strip()
    if re.search(r"(^|\s)(gr\.|grupa)(\s|$)", t, re.I): return None  # „opolska gr. 1”, „grupa II” — numer grupy, nie podokręg
    t = re.sub(r"\s+([IVX]+|\d+)$", "", t).strip()
    return t or None
pod_kand = defaultdict(set)
for k in kluby:
    if k["poz"] >= 6 and re.match(r"^Klasa [ABC]\b", k["liga"]):
        p = podokreg_z_nazwy(k["liga"])
        if p: pod_kand[k["woj"]].add(p)
def kanon(woj, p):
    # „Zielona Góra Nowa Sól” → „Zielona Góra” (grupa B w podokręgu): najdłuższy znany prefiks
    best = None
    for q in pod_kand[woj]:
        if p == q or p.startswith(q + " ") or p.startswith(q + "-"):
            if best is None or len(q) < len(best): best = q
    return best or p
glosy = defaultdict(Counter)
pkt_kluby = []
for k in kluby:
    if k["poz"] < 6 or not re.match(r"^Klasa [ABC]\b", k["liga"]): continue
    p = podokreg_z_nazwy(k["liga"])
    if not p: continue
    p = kanon(k["woj"], p)
    o = obiekty.get(k["nazwa"])
    ll = (o["lon"], o["lat"]) if o and "lat" in o else ((k["wsp"][1], k["wsp"][0]) if k["wsp"] else None)
    if not ll: continue
    x, y = rzut(*ll); pkt_kluby.append((k["woj"], p, Point(float(x), float(y))))
# Województwa bez podokręgów w nazwach lig (grupy numerowane: „gr. 1”, „grupa II”): strefy terytorialne grup nadrzędnych
# z terminarzy — klub należy do grupy klasy okręgowej swojej ścieżki (B → A → okręgowa wg regulaminu ZPN); gdy okręgówka
# jest jedna — do grupy klasy A. Okręgówka z podokręgiem w nazwie („Klasa okręgowa — łódzka (Łódź)”) daje podokręg.
TYP_STREFY = {}
WOJ_PODSC = set()  # województwa z podokręgami z nazw ścieżek
def strefa_grupy(nazwa, poziom):
    m = re.search(r"\(([^)]*)\)", nazwa)
    if m and not re.match(r"^(gr\.|grupa)", m.group(1).strip(), re.I):
        return re.sub(r"\s+([IVX]+|\d+)$", "", m.group(1).strip()), "podokreg"
    g = re.search(r"(?:gr\.|grupa)\s*([IVX]+|\d+)", nazwa, re.I)
    if not g: return None, None
    return f"{'Okręgówka' if poziom == 'OKR' else 'Klasa A'} gr. {g.group(1)}", "strefa"
for woj in sorted({k["woj"] for k in kluby if k.get("woj")}):
    if len(pod_kand[woj]) >= 2: continue
    # podokręgi ZPN z nazw ścieżek (generator województw: konfig `podokregi` — przydział grup do podokręgów wg ZPN),
    # gdy nazwy lig ich nie niosą (grupy numerowane) — pierwszeństwo przed strefami terytorialnymi grup
    ps = [k for k in kluby if k.get("woj") == woj and k.get("podSc") and k["poz"] >= 6]
    if len({k["podSc"] for k in ps}) >= 2:
        WOJ_PODSC.add(woj)
        for k in ps:
            pod_kand[woj].add(k["podSc"])
            o = obiekty.get(k["nazwa"])
            ll = (o["lon"], o["lat"]) if o and "lat" in o else ((k["wsp"][1], k["wsp"][0]) if k["wsp"] else None)
            if not ll: continue
            x, y = rzut(*ll); pkt_kluby.append((woj, k["podSc"], Point(float(x), float(y))))
        continue
    kw = [k for k in kluby if k.get("woj") == woj and k.get("okr")]
    pole = "okr" if len({k["okr"] for k in kw}) >= 2 else "grA" if len({k.get("grA") for k in kluby if k.get("woj") == woj and k.get("grA")}) >= 2 else None
    if not pole: continue
    for k in kluby:
        if k.get("woj") != woj or not k.get(pole): continue
        p, typ = strefa_grupy(k[pole], "OKR" if pole == "okr" else "A")
        if not p: continue
        TYP_STREFY[(woj, p)] = typ
        o = obiekty.get(k["nazwa"])
        ll = (o["lon"], o["lat"]) if o and "lat" in o else ((k["wsp"][1], k["wsp"][0]) if k["wsp"] else None)
        if not ll: continue
        x, y = rzut(*ll); pkt_kluby.append((woj, p, Point(float(x), float(y))))
woj_pow = {}
for pn, g in pow_geo:
    c = g.representative_point()
    w = next((n for n, wg in woj_geo.items() if wg.contains(c)), None)
    woj_pow[pn] = w
for woj, p, pt in pkt_kluby:
    for pn, g in pow_geo:
        if woj_pow[pn] == woj and g.contains(pt): glosy[pn][p] += 1; break
PODOKREGI = {}; PODOKREGI_GR = {}; PRZYPISANIE = {}
for woj in sorted({w for w, _, _ in pkt_kluby}):
    przyp = defaultdict(list)
    powy = [(pn, g) for pn, g in pow_geo if woj_pow[pn] == woj]
    nieprz = []
    for pn, g in powy:
        c = glosy.get(pn)
        if c and sum(c.values()) >= 2:
            (p, n), = c.most_common(1)
            if n / sum(c.values()) >= 0.6: przyp[p].append((pn, g)); PRZYPISANIE[f"{woj}|{pn}"] = f"{p} ({n}/{sum(c.values())})"; continue
        nieprz.append((pn, g, dict(c) if c else {}))
    if len(przyp) < 2: continue
    # powiaty bez rozstrzygnięcia: dołączamy tylko powiaty-miasta (grodzkie) leżące wewnątrz podokręgu otaczającego
    for pn, g, c in nieprz:
        sas = Counter()
        for p, lst in przyp.items():
            for _, h in lst:
                if g.buffer(0.5).intersects(h): sas[p] += g.buffer(0.5).intersection(h.boundary).length
        tot = g.boundary.length
        if sas and sas.most_common(1)[0][1] / tot > 0.8:
            p = sas.most_common(1)[0][0]; przyp[p].append((pn, g)); PRZYPISANIE[f"{woj}|{pn}"] = f"{p} (otoczony)"
        elif woj in WOJ_PODSC and c:
            # podokręgi ZPN pokrywają całe województwo (bez dziur): powiat graniczny — większość klubów
            p = Counter(c).most_common(1)[0][0]; przyp[p].append((pn, g)); PRZYPISANIE[f"{woj}|{pn}"] = f"{p} (większość {c})"
        else: PRZYPISANIE[f"{woj}|{pn}"] = f"— nierozstrzygnięty {c}"
    polig = []
    for p, lst in sorted(przyp.items()):
        u = unary_union([g for _, g in lst]).buffer(0.05).buffer(-0.05)
        big = max(getattr(u, "geoms", [u]), key=lambda q: q.area)
        lab = polylabel(big, 1.0)
        polig.append({"n": p, "d": d_poly(u.simplify(0.45, preserve_topology=True), 1.0), "l": [round(lab.x, 1), round(lab.y, 1)], "p": len(lst), **({"t": "strefa"} if TYP_STREFY.get((woj, p)) == "strefa" else {})})
        PODOKREGI.setdefault(woj, polig)
    gran = unary_union([unary_union([g for _, g in lst]).boundary for lst in przyp.values()]).difference(woj_geo[woj].boundary.buffer(0.4))
    PODOKREGI_GR[woj] = d_line(linemerge(gran).simplify(0.45) if not gran.is_empty else gran, 1.0)
json.dump(PRZYPISANIE, open(os.path.join(os.path.dirname(sys.argv[4]), "przypisanie_powiatow.json"), "w"), ensure_ascii=False, indent=1)

# ——— Relief (Terrain Tiles z8 → LCC, cieniowanie + barwa wysokości jako nakładka RGBA) ———
RES = float(os.environ.get("RES", "0.55"))
x0, y0, x1, y1 = RAMA
W = int((x1 - x0) / RES); H = int((y1 - y0) / RES)
xs = x0 + (np.arange(W) + 0.5) * RES; ys = y0 + (np.arange(H) + 0.5) * RES
XX, YY = np.meshgrid(xs, ys)
LON, LAT = odwrot(XX, YY)
Z = 8; TX0, TX1, TY0, TY1 = 135, 147, 78, 90
mos = np.zeros(((TY1 - TY0 + 1) * 256, (TX1 - TX0 + 1) * 256), np.float32)
for tx in range(TX0, TX1 + 1):
    for ty in range(TY0, TY1 + 1):
        im = np.asarray(Image.open(os.path.join(DL, "dem", f"t_{tx}_{ty}.png")).convert("RGB")).astype(np.float32)
        mos[(ty - TY0) * 256:(ty - TY0 + 1) * 256, (tx - TX0) * 256:(tx - TX0 + 1) * 256] = im[..., 0] * 256 + im[..., 1] + im[..., 2] / 256 - 32768
n2 = 2 ** Z * 256
px = (LON + 180) / 360 * n2 - TX0 * 256
py = (1 - np.arcsinh(np.tan(np.radians(LAT))) / np.pi) / 2 * n2 - TY0 * 256
px = np.clip(px, 0, mos.shape[1] - 2); py = np.clip(py, 0, mos.shape[0] - 2)
ix = px.astype(int); iy = py.astype(int); fx = px - ix; fy = py - iy
dem = (mos[iy, ix] * (1 - fx) * (1 - fy) + mos[iy, ix + 1] * fx * (1 - fy) + mos[iy + 1, ix] * (1 - fx) * fy + mos[iy + 1, ix + 1] * fx * fy)
dem = np.maximum(dem, 0)
# maska lądu (ląd NE + Polska)
maska = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(maska)
def rys(g):
    for p in getattr(g, "geoms", [g]):
        if not isinstance(p, Polygon): continue
        dr.polygon([((x - x0) / RES, (y - y0) / RES) for x, y in p.exterior.coords], fill=255)
        for r in p.interiors: dr.polygon([((x - x0) / RES, (y - y0) / RES) for x, y in r.coords], fill=0)
rys(unary_union([lad, polska]))
mw = Image.new("L", (W, H), 0); dr = ImageDraw.Draw(mw)
for p in getattr(woda, "geoms", [woda]):
    if isinstance(p, Polygon): dr.polygon([((x - x0) / RES, (y - y0) / RES) for x, y in p.exterior.coords], fill=255)
m = (np.asarray(maska.filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255) * (1 - np.asarray(mw).astype(np.float32) / 255)
cell = RES * 1000
def cien(z, az, alt, zf):
    gy, gx = np.gradient(z * zf, cell)
    slope = np.pi / 2 - np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    a = np.radians(az); h = np.radians(alt)
    return np.sin(h) * np.sin(slope) + np.cos(h) * np.cos(slope) * np.cos(a - aspect - np.pi / 2)
def rozmyj(a):
    k = np.array([0.25, 0.5, 0.25], np.float32)
    a = np.pad(a, 1, mode="edge")
    a = k[0] * a[:-2, :] + k[1] * a[1:-1, :] + k[2] * a[2:, :]
    return k[0] * a[:, :-2] + k[1] * a[:, 1:-1] + k[2] * a[:, 2:]
zg = rozmyj(dem.astype(np.float32))
# cieniowanie wielokierunkowe (NW dominujące), przesada pionowa większa na nizinach (wzgórza morenowe)
def wielo(zf): return 0.55 * cien(zg, 315, 40, zf) + 0.25 * cien(zg, 270, 45, zf) + 0.2 * cien(zg, 360, 50, zf)
wgor = np.clip((zg - 250) / 450, 0, 1)
hs = wielo(7.0) * (1 - wgor) + wielo(1.8) * wgor
flat = np.sin(np.radians(42))
d = hs - flat
cienA = np.clip(-d * 1.25, 0, 0.58); swiatA = np.clip(d * 0.8, 0, 0.26)
# Jeden obraz RGB do mieszania „hard-light” (CSS mix-blend-mode): 50% szarości = bez zmian, jaśniej = rozjaśnia (screen),
# ciemniej = przyciemnia (multiply). Cieniowanie wielokierunkowe + ciepła barwa wyżyn i gór, jasna skała w Tatrach.
def ramp(e, a, b): return np.clip((e - a) / (b - a), 0, 1)
L = np.clip(d, -1, 1) * 0.85                                     # cieniowanie
L += 0.05 * ramp(zg, 150, 500) + 0.07 * ramp(zg, 500, 1200) + 0.05 * ramp(zg, 1500, 2300)   # wyżyny i góry jaśniejsze
ciepl = 0.55 * ramp(zg, 160, 450) * (1 - 0.5 * ramp(zg, 1500, 2100))
blend = 0.5 + L[..., None] + ciepl[..., None] * np.array([0.10, 0.045, -0.06], np.float32)
blend = 0.5 + (blend - 0.5) * m[..., None]                       # morze i jeziora — neutralne
rgb8 = np.clip(blend * 255, 0, 255).astype(np.uint8)
img = Image.fromarray(rgb8, "RGB")
img.save(os.path.join(os.path.dirname(sys.argv[4]), "relief.png"))
buf = io.BytesIO(); img.save(buf, "WEBP", quality=int(os.environ.get("Q", "65")), method=6)
print("relief", W, H, len(buf.getvalue()) // 1024, "KB")

# ——— Stadiony (GPS z OSM) ———
GPS = {k: [round(v["lat"], 3), round(v["lon"], 3)] for k, v in sorted(obiekty.items()) if "lat" in v}

# ——— Zapis ———
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
NAG = ("// WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — nie edytować ręcznie.\n"
       "// Źródła: granice województw i powiatów — PRG © GUGiK (dane otwarte, przez repozytorium ppatrzyk/polska-geojson);\n"
       "// rzeki, jeziora, kraje sąsiednie — Natural Earth (domena publiczna); autostrady — © autorzy OpenStreetMap (ODbL);\n"
       "// podokręgi ZPN — zestawione z powiatów wg położenia klubów lig podokręgów w danych gry (przybliżenie); w ZPN bez podokręgów\n"
       "// w nazwach lig — strefy terytorialne grup klasy okręgowej (lub klasy A) wg przydziału grup na ścieżkach.\n"
       "// Układ: stożkowe konforemne Lamberta (równoleżniki 50° i 54°, środek 52°N 19°E), jednostki: km, oś y w dół.\n")
with open(os.path.join(OUT, "mapaPolski.ts"), "w") as f:
    f.write(NAG)
    f.write(f"export const PROJ = {{ n: {N!r}, ff: {FF!r}, rho0: {RHO0!r}, l0: 19, r: 6371 }};\n")
    f.write(f"export const RAMA: [number, number, number, number] = {J(list(RAMA))};\n")
    f.write("export const WOJ_GEO: Record<string, { d: string; l: [number, number]; b: [number, number, number, number] }> = " + J(WOJ) + ";\n")
    f.write("export const POLSKA_D = " + J(POLSKA_D) + ";\n")
    f.write("export const LAD_D = " + J(LAD_D) + ";\n")
    f.write("export const GRANICE_PANSTW_D = " + J(GRANICE_D) + ";\n")
    f.write("export const KRAJE: { n: string; x: number; y: number }[] = " + J([k for k in KRAJE if k["n"]]) + ";\n")
    f.write("export const WODY_D = " + J(WODY_D) + ";\n")
    f.write("export const JEZIORA: { n: string; x: number; y: number; a: number }[] = " + J(JEZIORA) + ";\n")
    f.write("export const RZEKI: { n: string; d: string; r: number; l?: [number, number, number] }[] = " + J(RZEKI) + ";\n")
    f.write("export const AUTOSTRADY: { n: string; d: string; l: [number, number] }[] = " + J(AUTOSTRADY) + ";\n")
    f.write("export const MIASTA_MAPY: { n: string; x: number; y: number; t: number }[] = " + J(MIASTA_OUT) + ";\n")
    f.write("export const SZCZYTY: { n: string; h: number; x: number; y: number }[] = " + J(SZCZYTY_OUT) + ";\n")
    f.write("export const KRAINY: { n: string; x: number; y: number; t: \"g\" | \"k\" | \"m\" }[] = " + J(KRAINY_OUT) + ";\n")
    f.write("// t: \"strefa\" — strefa terytorialna grupy (ZPN bez podokręgów w nazwach lig), inaczej podokręg/okręg ZPN.\n")
    f.write("export const PODOKREGI: Record<string, { n: string; d: string; l: [number, number]; p: number; t?: \"strefa\" }[]> = " + J(PODOKREGI) + ";\n")
    f.write("export const PODOKREGI_GRANICE: Record<string, string> = " + J(PODOKREGI_GR) + ";\n")
with open(os.path.join(OUT, "mapaRelief.ts"), "w") as f:
    f.write("// WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — cieniowany relief Polski i okolic (Terrain Tiles: SRTM / EU-DEM —\n"
            "// Copernicus, przez AWS Open Data „Terrain Tiles”), w układzie mapy (km). Nakładka RGBA na ląd.\n")
    f.write(f"export const RELIEF = {{ x: {x0}, y: {y0}, w: {x1 - x0}, h: {y1 - y0}, uri: \"data:image/webp;base64,{base64.b64encode(buf.getvalue()).decode()}\" }};\n")
with open(os.path.join(OUT, "mapaStadiony.ts"), "w") as f:
    f.write("// WYGENEROWANE skryptem scripts/mapa/buduj_mape.py — położenie boisk klubów [szer., dł.] z OpenStreetMap (© autorzy OSM, ODbL),\n"
            "// zlokalizowane przez scripts/stadiony (Nominatim). Klucz: nazwa klubu.\n")
    f.write("export const GPS_STADIONOW: Record<string, [number, number]> = " + J(GPS) + ";\n")
for fn in ("mapaPolski.ts", "mapaRelief.ts", "mapaStadiony.ts"):
    print(fn, os.path.getsize(os.path.join(OUT, fn)) // 1024, "KB")
print("podokręgi", {k: [p["n"] for p in v] for k, v in PODOKREGI.items()})
