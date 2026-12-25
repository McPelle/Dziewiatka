# Pakowanie maski linii włosów wypalonej w Blenderze (wypiek.py) — sesja 5.
#   python3 scripts/postac4k/liniaWlosow/pakuj.py <katalog_wypieku> [fryzura] [szerokość]
# Wejście: <fryzura>_<roz>.npy (RGBA float32 z Cycles: RGB = jasność włosków × alfa, A = pokrycie), <fryzura>_pola.npy (pola fryzury).
# Wyjście: src/ui/three/zasoby/liniaWlosowDane.ts — jeden kanał (szarość, WebP bezstratny w base64; ładowany leniwie, tylko postać 4K):
#   pokrycie skóry włoskami 0…1 (miękki brzeg z gęstości pojedynczych włosków; pod kartami fryzury pełne). Cień nasad (rozmyte
#   pokrycie) shader bierze z mipmapy tej samej tekstury, strefę kart liczy z tej samej formuły co wypiek.py (strefa_kart).
import os, sys, json, io, base64
import numpy as np
from PIL import Image

KAT = sys.argv[1]
FR = sys.argv[2] if len(sys.argv) > 2 else "undercut"
SZER = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
GRA = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
meta = json.load(open(os.path.join(KAT, f"{FR}.json")))
a = np.load(os.path.join(KAT, f"{FR}_{meta['roz']}.npy")).astype(np.float64)
pola = np.load(os.path.join(KAT, f"{FR}_pola.npy")).astype(np.float64)


def zmniejsz(x, w):  # uśrednianie pudełkowe do szerokości w (AA renderu)
    k = x.shape[1] // w
    return x.reshape(x.shape[0] // k, k, w, k, *x.shape[2:]).mean((1, 3)) if k > 1 else x


def powieksz(x, h, w):
    return np.array(Image.fromarray(x.astype(np.float32), "F").resize((w, h), Image.BILINEAR))


a = zmniejsz(a, SZER); H, W = a.shape[:2]
alfa = np.clip(a[..., 3], 0, 1)
karty = np.clip(powieksz(pola[..., 1], H, W), 0, 1)
# pod kartami pełne pokrycie (rdzeń fryzury), ku brzegowi kart — włoski z wypieku
odl = powieksz(pola[..., 0], H, W)   # odległość od linii włosów [mm]
alfa = np.maximum(alfa, (karty * np.clip((odl - 1.0) / 7.0, 0, 1)) ** 1.5)   # pełne dopiero 1–8 mm za linią (miękki brzeg na czole)
img = Image.fromarray(np.round(alfa * 255).astype(np.uint8), "L")
img.save(os.path.join(KAT, f"{FR}_maska.png"))
buf = io.BytesIO(); img.save(buf, "WEBP", lossless=True, method=6); dane = buf.getvalue()
print(f"maska {W}×{H}: WebP {len(dane) / 1024:.0f} KB, pokrycie średnie {alfa.mean():.3f}")
NAZWA = f"LINIA_WLOSOW_{FR.upper()}"
ts = os.path.join(GRA, "src/ui/three/zasoby/liniaWlosowDane.ts")
open(ts, "w", encoding="utf-8").write(
    "// Maska linii włosów i boków postaci 4K — wypalona w Blenderze z pojedynczych włosków (scripts/postac4k/liniaWlosow/wypiek.py\n"
    "// + pakuj.py). Plik generowany — nie edytować ręcznie. Mapa kątowa głowy: X = |azymut|/180°, Y = elewacja EL1 (góra) … EL0 (dół);\n"
    "// jasność = pokrycie skóry włoskami. Ładowany leniwie (postac4k/liniaWlosow4k.ts).\n"
    f"export const LINIA_WLOSOW_EL = [{meta['EL0']}, {meta['EL1']}] as const;\n"
    f"export const {NAZWA} = \"data:image/webp;base64,{base64.b64encode(dane).decode()}\";\n")
print(ts, os.path.getsize(ts))
