# Pakowanie masek linii włosów wypalonych w Blenderze (wypiek.py) — sesja 5.
#   python3 scripts/postac4k/liniaWlosow/pakuj.py <katalog_wypieków> [szerokość]
# Wejście (dla każdej fryzury z KANALY): <fryzura>_<roz>.npy (RGBA float32 z Cycles: A = pokrycie), <fryzura>_pola.npy, <fryzura>.json.
# Wyjście: src/ui/three/zasoby/liniaWlosowDane.ts — maski fryzur jedna pod drugą w jednym obrazie w skali szarości (WebP bezstratny,
#   base64; bez kanału alfa — przeglądarka mnożyłaby RGB przez alfę). postac4k/liniaWlosow4k.ts rozkłada je na kanały R, G, B, A
#   jednej tekstury RGBA 1024×512 (wszystkie fryzury łącznie ≈ 2,8 MB GPU z mipmapami). Wartość = pokrycie skóry włoskami 0…1
#   (miękki brzeg z gęstości pojedynczych włosków; pod kartami fryzury pełne). Cień nasad shader bierze z mipmapy, strefę kart z uKartW.
import os, sys, json, io, base64
import numpy as np
from PIL import Image

KAT = sys.argv[1]
SZER = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
KANALY = ["undercut", "krotkie", "boki", "maszynka"]   # kolejność = kanały R, G, B, A (liniaWlosow4k.ts: KANAL)
GRA = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))


def zmniejsz(x, w):  # uśrednianie pudełkowe do szerokości w (AA renderu)
    k = x.shape[1] // w
    return x.reshape(x.shape[0] // k, k, w, k, *x.shape[2:]).mean((1, 3)) if k > 1 else x


def powieksz(x, h, w):
    return np.array(Image.fromarray(x.astype(np.float32), "F").resize((w, h), Image.BILINEAR))


maski = []
for FR in KANALY:
    meta = json.load(open(os.path.join(KAT, f"{FR}.json")))
    a = np.load(os.path.join(KAT, f"{FR}_{meta['roz']}.npy")).astype(np.float64)
    pola = np.load(os.path.join(KAT, f"{FR}_pola.npy")).astype(np.float64)
    a = zmniejsz(a, SZER); H, W = a.shape[:2]
    alfa = np.clip(a[..., 3], 0, 1)
    karty = np.clip(powieksz(pola[..., 1], H, W), 0, 1)
    odl = powieksz(pola[..., 0], H, W)   # odległość od linii włosów [mm]
    # pod kartami pełne pokrycie (rdzeń fryzury) dopiero 1–8 mm za linią (miękki brzeg na czole)
    alfa = np.maximum(alfa, (karty * np.clip((odl - 1.0) / 7.0, 0, 1)) ** 1.5)
    Image.fromarray(np.round(alfa * 255).astype(np.uint8), "L").save(os.path.join(KAT, f"{FR}_maska.png"))
    print(f"{FR}: pokrycie średnie {alfa.mean():.3f}")
    maski.append(alfa)
img = Image.fromarray(np.round(np.concatenate(maski, 0) * 255).astype(np.uint8), "L")
buf = io.BytesIO(); img.save(buf, "WEBP", lossless=True, method=6); dane = buf.getvalue()
print(f"atlas {W}×{H * len(KANALY)}: WebP {len(dane) / 1024:.0f} KB")
ts = os.path.join(GRA, "src/ui/three/zasoby/liniaWlosowDane.ts")
open(ts, "w", encoding="utf-8").write(
    "// Maski linii włosów i boków postaci 4K — wypalone w Blenderze z pojedynczych włosków (scripts/postac4k/liniaWlosow/wypiek.py\n"
    "// + pakuj.py). Plik generowany — nie edytować ręcznie. Każda maska: mapa kątowa głowy X = |azymut|/180°, Y = elewacja EL1 (góra) … EL0\n"
    "// (dół); jasność = pokrycie skóry włoskami. Maski jedna pod drugą w kolejności LINIA_WLOSOW_FRYZURY. Ładowany leniwie (postac4k/liniaWlosow4k.ts).\n"
    f"export const LINIA_WLOSOW_EL = [{meta['EL0']}, {meta['EL1']}] as const;\n"
    f"export const LINIA_WLOSOW_FRYZURY = {json.dumps(KANALY)} as const;\n"
    f"export const LINIA_WLOSOW_ATLAS = \"data:image/webp;base64,{base64.b64encode(dane).decode()}\";\n")
print(ts, os.path.getsize(ts))
