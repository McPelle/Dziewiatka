# Pakuje mapy darni z murawa_blender.py i gleby (ambientCG Ground048, CC0) dla murawy 4K (src/ui/three/zasoby/murawa4k.ts):
#   darn-a: R jasność źdźbła, G zeschnięcie, B wysokość; darn-n: R, G — normalna bez średniego pochylenia (pochylenie pasów dodaje shader),
#   B — zasłonięcie nieba (średnia 0,5); gleba-a: barwa; gleba-n: R, G normalna, B okluzja.
# Pełne 2048 px → PNG do kodera KTX2 (tekstury_ktx2.mjs) i do public3d/tekstury/murawa/*.webp (zapas), 1024 px → murawa4kDane.ts (w paczce).
# Użycie: python3 scripts/generatory/murawa_pakuj.py <katalog map a.png n.png> <katalog z ao.png> <katalog Ground048_1K-JPG> <katalog roboczy na PNG>
import sys, os, io, base64
import numpy as np
from PIL import Image

KM, KAO, KG, WY = sys.argv[1:5]; REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
def wczytaj(p):
    im = Image.open(p); a = np.asarray(im).astype(np.float64); return a / (65535.0 if a.max() > 255 else 255.0)
def png8(p):  # PIL czyta RGB 16-bit jako 8-bit — wystarcza (mapy danych bez dużych gradientów)
    return np.asarray(Image.open(p).convert("RGB")).astype(np.float64) / 255.0
def skaluj(a, n):  # filtr obszarowy (przez PIL, każdy kanał osobno)
    return np.stack([np.asarray(Image.fromarray((np.clip(a[..., k], 0, 1) * 65535).astype(np.uint16).astype(np.int32), "I").convert("F").resize((n, n), Image.LANCZOS)) / 65535.0 for k in range(a.shape[-1])], -1)
A = png8(os.path.join(KM, "a.png")); N = png8(os.path.join(KM, "n.png")) * 2 - 1; W = A.shape[0]
ao = wczytaj(os.path.join(KAO, "ao.png")); ao = ao[..., 0] if ao.ndim == 3 else ao; ao = skaluj(ao[..., None], W)[..., 0]
# zasłonięcie: średnia 0,5, wyższy kontrast w dole darni; drobny składnik z wysokości (render AO ma ½ rozdzielczości)
o = ao / max(1e-6, ao.mean()) * 0.5; h = A[..., 2]; o = np.clip(o * (0.55 + 0.45 * h / h.mean()), 0, 1); o *= 0.5 / o.mean()
N[..., 0] -= N[..., 0].mean(); N[..., 1] -= N[..., 1].mean()
def zloz_n(nx, ny, b): return np.stack([np.clip(nx * 0.5 + 0.5, 0, 1), np.clip(ny * 0.5 + 0.5, 0, 1), np.clip(b, 0, 1)], -1)
D = {"darn-a": A, "darn-n": zloz_n(N[..., 0], N[..., 1], o)}
g = "Ground048_1K-JPG_"; ga = png8(os.path.join(KG, g + "Color.jpg")); gn = png8(os.path.join(KG, g + "NormalGL.jpg")) * 2 - 1; go = png8(os.path.join(KG, g + "AmbientOcclusion.jpg"))[..., 0]
# gleba boiska: piaszczysta warstwa wegetacyjna — mniej czerwona i jaśniejsza niż leśna ściółka ze skanu
lum = (ga * [0.299, 0.587, 0.114]).sum(-1, keepdims=True); ga = np.clip((lum + (ga - lum) * 0.62) * [1.24, 1.22, 1.12] + [0.02, 0.018, 0.012], 0, 1)
D["gleba-a"] = ga; D["gleba-n"] = zloz_n(gn[..., 0], gn[..., 1], go)
os.makedirs(WY, exist_ok=True); PUB = os.path.join(REPO, "public3d/tekstury/murawa"); os.makedirs(PUB, exist_ok=True); ts = []
for k, a in D.items():
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)); im.save(os.path.join(WY, f"{k}-{im.width}.png")); im.save(os.path.join(PUB, f"{k}-{im.width}.webp"), quality=84, method=6)
    m = 1024 if k.startswith("darn") else 512; mi = im.resize((m, m), Image.LANCZOS); b = io.BytesIO(); mi.save(b, "WEBP", quality=74 if k.startswith("darn") else 80, method=6)
    ts.append(f'export const M4_{k.upper().replace("-", "_")} = "data:image/webp;base64,{base64.b64encode(b.getvalue()).decode()}";'); print(k, im.size, "w paczce", m, len(b.getvalue()), "B; średnia", (a.reshape(-1, 3).mean(0)).round(3), "odch.", a.reshape(-1, 3).std(0).round(3))
open(os.path.join(REPO, "src/ui/three/zasoby/murawa4kDane.ts"), "w", encoding="utf8").write("// Murawa 4K (generator scripts/generatory/murawa_blender.py + murawa_pakuj.py): darń z własnych źdźbeł 3D wypalona z góry, gleba ambientCG Ground048 (CC0,\n// LICENCJE/MAPA.md). Wersja 1024/512 px w paczce; 2048 px: public3d/tekstury/murawa. Plik generowany — nie edytować ręcznie.\n" + "\n".join(ts) + "\n")
