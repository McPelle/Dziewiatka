#!/usr/bin/env python3
# Dane terenu dla mapy 3D (src/ui/menu/Mapa3D.tsx): rzeźba terenu i zdjęcie satelitarne w układzie mapy gry (Lambert, km).
# Surowe dane trafiają do katalogu roboczego POZA repozytorium (podanego w argumencie; po zbudowaniu można go usunąć),
# do repozytorium trafiają tylko małe pliki wynikowe w src/ui/menu/teren/ (ładowane leniwie, osobne kawałki JS):
#   wysokosci.ts      — wysokości Polski i okolic, siatka 1,25 km, 8 bitów (pierwiastek wysokości: nizinna rzeźba nie znika),
#                       0 = morze / wody poniżej poziomu morza poza lądem (maska lądu z reliefu gry);
#   sat_polska.ts     — zdjęcie całej ramy mapy, 1 km/px (tryb „Polska”);
#   sat_<woj>.ts      — zdjęcie ramki województwa (+ margines 30 km), ok. 0,3 km/px.
# Źródła i licencje (atrybucja wyłącznie na ekranie licencji w grze):
#   Terrain Tiles na AWS Open Data (terrarium z8; SRTM — domena publiczna, EU-DEM — Copernicus): rzeźba terenu;
#   Sentinel-2 cloudless 2016 — s2maps.eu, EOX IT Services GmbH (CC BY 4.0; zawiera zmodyfikowane dane Copernicus Sentinel 2016).
# Pobieranie: uczciwy User-Agent, pamięć podręczna w katalogu roboczym, przerwa między zapytaniami.
# Użycie (z katalogu gra-menedzer):  python3 -I scripts/mapa3d/buduj_teren.py /ścieżka/robocza src/ui/menu/teren
import base64, io, json, math, os, re, sys, time, urllib.request
import numpy as np
from PIL import Image, ImageDraw

DL, OUT = sys.argv[1], sys.argv[2]
REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(os.path.join(DL, "dem"), exist_ok=True); os.makedirs(os.path.join(DL, "sat"), exist_ok=True); os.makedirs(OUT, exist_ok=True)
UA = "dziewiatka-mapa3d/1.0 (gra menedzer pilkarski; jednorazowe pobranie do makiety terenu)"

def pobierz(url, plik):
    if os.path.exists(plik) and os.path.getsize(plik) > 0: return True
    for proba in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r: dane = r.read()
            open(plik, "wb").write(dane); time.sleep(0.25); return True
        except Exception as e:
            print("  ponawiam", url, e); time.sleep(3 + proba * 5)
    return False

# ——— rzut mapy gry (ten sam co scripts/mapa/buduj_mape.py i src/ui/mapaKlubow.ts) ———
src = open(os.path.join(REPO, "src/ui/zasoby/mapaPolski.ts"), encoding="utf8").read()
PROJ = json.loads(re.sub(r"(\w+):", r'"\1":', re.search(r"export const PROJ = (\{.*?\});", src).group(1)))
RAMA = json.loads(re.search(r"export const RAMA[^=]*= (\[.*?\]);", src).group(1))
WOJ = json.loads(re.search(r"export const WOJ_GEO[^=]*= (\{.*?\});\n", src).group(1))
N, FF, RHO0, L0, R = PROJ["n"], PROJ["ff"], PROJ["rho0"], math.radians(PROJ["l0"]), PROJ["r"]
def odwrot(x, y):
    yy = -y
    rho = np.sign(N) * np.sqrt(x ** 2 + (RHO0 - yy) ** 2)
    th = np.arctan2(x, RHO0 - yy)
    lat = 2 * np.arctan((R * FF / rho) ** (1 / N)) - np.pi / 2
    return np.degrees(L0 + th / N), np.degrees(lat)

def siatka(b, res):
    x0, y0, x1, y1 = b
    W = int(round((x1 - x0) / res)); H = int(round((y1 - y0) / res))
    xs = x0 + (np.arange(W) + 0.5) * res; ys = y0 + (np.arange(H) + 0.5) * res
    XX, YY = np.meshgrid(xs, ys)
    return odwrot(XX, YY)

def mozaika(z, lon, lat, czytaj):
    """Próbkuje kafelki Web Mercator (z) w punktach lon/lat (dwuliniowo). czytaj(tx, ty) → tablica HxWxC lub None."""
    n2 = 2 ** z * 256
    px = (lon + 180) / 360 * n2
    py = (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n2
    tx0, tx1 = int(px.min() // 256), int(px.max() // 256); ty0, ty1 = int(py.min() // 256), int(py.max() // 256)
    kan = None; mos = None
    for tx in range(tx0, tx1 + 1):
        for ty in range(ty0, ty1 + 1):
            a = czytaj(tx, ty)
            if a is None: continue
            if mos is None: kan = a.shape[2]; mos = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256, kan), np.float32)
            mos[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = a
    px = np.clip(px - tx0 * 256, 0, mos.shape[1] - 2); py = np.clip(py - ty0 * 256, 0, mos.shape[0] - 2)
    ix = px.astype(int); iy = py.astype(int); fx = (px - ix)[..., None]; fy = (py - iy)[..., None]
    return mos[iy, ix] * (1 - fx) * (1 - fy) + mos[iy, ix + 1] * fx * (1 - fy) + mos[iy + 1, ix] * (1 - fx) * fy + mos[iy + 1, ix + 1] * fx * fy

def dem_kafel(tx, ty):
    p = os.path.join(DL, "dem", f"t8_{tx}_{ty}.png")
    if not pobierz(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/8/{tx}/{ty}.png", p): return None
    a = np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
    return (a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768)[..., None]

def sat_kafel(z):
    def f(tx, ty):
        p = os.path.join(DL, "sat", f"s{z}_{tx}_{ty}.jpg")
        if not pobierz(f"https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{ty}/{tx}.jpg", p): return None
        return np.asarray(Image.open(p).convert("RGB")).astype(np.float32)
    return f

def data_uri(im, fmt, **kw):
    b = io.BytesIO(); im.save(b, fmt, **kw); return f"data:image/{fmt.lower()};base64," + base64.b64encode(b.getvalue()).decode()

def zapisz_ts(nazwa, nag, tresc):
    p = os.path.join(OUT, nazwa)
    open(p, "w", encoding="utf8").write(nag + tresc)
    print(f"  {nazwa}: {os.path.getsize(p) // 1024} kB")

NAG = ("// WYGENEROWANE skryptem scripts/mapa3d/buduj_teren.py — nie edytować ręcznie. Dane terenu dla mapy 3D (ładowane leniwie).\n"
       "// Rzeźba: Terrain Tiles (SRTM / EU-DEM — Copernicus). Zdjęcie: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0; zmodyfikowane dane Copernicus Sentinel).\n")

# ——— maska lądu: kanał alfa reliefu gry (ta sama rama co RAMA) ———
rel = open(os.path.join(REPO, "src/ui/zasoby/mapaRelief.ts"), encoding="utf8").read()
uri = re.search(r'uri: "data:image/webp;base64,([^"]+)"', rel).group(1)
lad_img = Image.open(io.BytesIO(base64.b64decode(uri))).convert("RGBA").split()[3]

# ——— wysokości ———
RES_H = 1.25
print("wysokości…")
lon, lat = siatka(RAMA, RES_H)
dem = mozaika(8, lon, lat, dem_kafel)[..., 0]
H, W = dem.shape
lad = np.asarray(lad_img.resize((W, H), Image.BILINEAR)).astype(np.float32) / 255
dem = np.maximum(dem, 0)
v = np.sqrt(np.clip(dem, 0, 2600) / 2600) * 254 + 1
v = np.where(lad > 0.5, v, 0)  # morze, zalewy poza lądem → 0
print(f"  siatka {W}×{H}, maks. {dem.max():.0f} m")
zapisz_ts("wysokosci.ts", NAG, "/** Wysokości: piksel v (0 = woda), wysokość w m = ((v − 1) / 254)² · 2600. Rama = RAMA mapy gry (km). */\n"
          f"export const WYSOKOSCI = {{ rama: {json.dumps(RAMA)} as [number, number, number, number], maks: 2600, uri: \"{data_uri(Image.fromarray(v.astype(np.uint8), 'L'), 'WEBP', lossless=True, method=6)}\" }};\n")

# ——— zdjęcia satelitarne ———
def sat(b, res, z, jakosc):
    lon, lat = siatka(b, res)
    a = mozaika(z, lon, lat, sat_kafel(z))
    a = (np.clip(a, 0, 255) / 255) ** 0.8 * 255 * 1.05  # rozjaśnienie cieni (lasy na zdjęciu są bardzo ciemne)
    sr = a.mean(axis=2, keepdims=True); a = np.clip(sr + (a - sr) * 1.15, 0, 255)  # odrobina nasycenia
    return data_uri(Image.fromarray(a.astype(np.uint8), "RGB"), "WEBP", quality=jakosc, method=6)

def slug(n):
    t = str.maketrans("ąćęłńóśźż", "acelnoszz"); return re.sub(r"[^a-z]+", "_", n.lower().translate(t)).strip("_")

print("zdjęcie Polski…")
zapisz_ts("sat_polska.ts", NAG, f"export const SAT = {{ rama: {json.dumps(RAMA)} as [number, number, number, number], uri: \"{sat(RAMA, 1.0, 8, 70)}\" }};\n")
MARG = 30
for n, w in WOJ.items():
    x0, y0, x1, y1 = w["b"]; b = [round(x0 - MARG), round(y0 - MARG), round(x1 + MARG), round(y1 + MARG)]
    print("zdjęcie", n)
    zapisz_ts(f"sat_{slug(n)}.ts", NAG, f"export const SAT = {{ rama: {json.dumps(b)} as [number, number, number, number], uri: \"{sat(b, 0.3, 9, 70)}\" }};\n")

# ——— indeks: leniwe importy (każdy plik = osobny kawałek JS) ———
wpisy = "\n".join(f'  "{n}": () => import("./sat_{slug(n)}").then((m) => m.SAT),' for n in WOJ)
open(os.path.join(OUT, "index.ts"), "w", encoding="utf8").write(
    NAG + "// Indeks leniwych zasobów terenu: każdy plik jest osobnym kawałkiem JS pobieranym dopiero przy otwarciu mapy 3D danego obszaru.\n"
    "export type Zdjecie = { rama: [number, number, number, number]; uri: string };\n"
    "export const wysokosci = () => import(\"./wysokosci\").then((m) => m.WYSOKOSCI);\n"
    "export const zdjeciePolski = (): Promise<Zdjecie> => import(\"./sat_polska\").then((m) => m.SAT);\n"
    f"export const ZDJECIA_WOJ: Record<string, () => Promise<Zdjecie>> = {{\n{wpisy}\n}};\n")
print("gotowe")
