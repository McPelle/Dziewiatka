#!/usr/bin/env python3
# Mniejszy obraz oka od razu w modelu postaci (modelPilkarza.ts): 2048 → 1024 px, bez ruszania reszty modelu.
# Kanał A obrazu oka to maska tęczówki: białko ma A = 0, a jego kolor leży „pod spodem”. Pomniejszanie w przeglądarce (płótno 2D) mnoży kolor przez A i kasuje go do czerni —
# postacie miały czarne białka. Tu kanały RGB i A są uśredniane osobno (jak pierwsza mipmapa na karcie), a WebP zapisuje kolor także pod A = 0 (exact).
# Użycie: python scripts/postac4k/oko_mniejsze.py [src/ui/three/modelPilkarza.ts] [1024]
import sys, re, io, json, base64, struct
import numpy as np
from PIL import Image

PLIK = sys.argv[1] if len(sys.argv) > 1 else "src/ui/three/modelPilkarza.ts"; BOK = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
tekst = open(PLIK, encoding="utf8").read(); b64 = max(re.findall(r'"([A-Za-z0-9+/=]{1000,})"', tekst), key=len); glb = base64.b64decode(b64)
nJ = struct.unpack("<I", glb[12:16])[0]; J = json.loads(glb[20:20 + nJ]); BIN = glb[20 + nJ + 8:]
im = next(x for x in J["images"] if x.get("name") == "oko"); nr = im["bufferView"]; V = J["bufferViews"]; v = V[nr]
obraz = Image.open(io.BytesIO(BIN[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]])).convert("RGBA"); a = np.asarray(obraz).astype(np.float64)
if a.shape[0] <= BOK: sys.exit(f"obraz oka ma już {a.shape[1]} × {a.shape[0]} px")
k = a.shape[0] // BOK; m = a.reshape(BOK, k, BOK, k, 4).mean((1, 3)).round().astype(np.uint8)
wy = io.BytesIO(); Image.fromarray(m, "RGBA").save(wy, "WEBP", quality=94, method=6, exact=True, alpha_quality=100); nowy = wy.getvalue()
s = np.asarray(Image.open(io.BytesIO(nowy)).convert("RGBA")).astype(int); d = np.abs(s - m.astype(int)); assert d[..., :3].mean() < 3 and d[..., 3].max() <= 2, "WebP zgubił kolor"
czesci, poz, miejsca = [], 0, {}
for i, w in enumerate(V):  # widoki w tej samej kolejności, wyrównane do 4 bajtów
    klucz = (w.get("byteOffset", 0), w["byteLength"]) if i != nr else ("oko",); dane = nowy if i == nr else BIN[w.get("byteOffset", 0):w.get("byteOffset", 0) + w["byteLength"]]
    if klucz not in miejsca: miejsca[klucz] = poz; czesci.append(dane + b"\0" * (-len(dane) % 4)); poz += len(czesci[-1])
    w["byteOffset"] = miejsca[klucz]; w["byteLength"] = len(dane)
B = b"".join(czesci); J["buffers"][0]["byteLength"] = len(B); j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode(); j += b" " * (-len(j) % 4)
nowyGlb = struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(B)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(B), 0x004E4942) + B
tekst = tekst.replace(b64, base64.b64encode(nowyGlb).decode()); tekst = re.sub(r"\d+\.\d+ MB\.", f"{len(nowyGlb) / 1e6:.2f} MB.", tekst, count=1); open(PLIK, "w", encoding="utf8").write(tekst)
print(f"oko {a.shape[1]} → {BOK} px, obraz {v['byteLength']} B, model {len(glb)} → {len(nowyGlb)} B")
