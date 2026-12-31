#!/usr/bin/env python3
# Skóra modelu postaci (modelPilkarza.ts) bez skoków koloru na szwach tekstury: nadgarstek (wyspa dłoni i wyspa ręki mają w teksturze MakeHuman inny odcień),
# szew wzdłuż przedramienia i nóg. Na szwie obie strony dostają tę samą barwę, a poprawka wygasa łagodnie w głąb wyspy (metoda najmniejszych kwadratów na wierzchołkach),
# więc drobny rysunek skóry zostaje. Głowa i szyja bez zmian (twarz ma własne mapy). Tylko numpy i Pillow.
# Użycie: python scripts/postac4k/szwy_skory.py [src/ui/three/modelPilkarza.ts] [--zapisz] [--podglad katalog]
import sys, re, io, json, base64, struct, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glb import KOMP, TYP_N

ARG = [a for a in sys.argv[1:] if not a.startswith("--")]; PLIK = ARG[0] if ARG and ARG[0].endswith(".ts") else "src/ui/three/modelPilkarza.ts"; ZAPISZ = "--zapisz" in sys.argv; POD = sys.argv[sys.argv.index("--podglad") + 1] if "--podglad" in sys.argv else None
CZESCI = ("Skora", "Przedramie", "Dlonie")  # ręce i nogi od kolana w górę; głowa, szyja i stopy bez zmian
tekst = open(PLIK, encoding="utf8").read(); b64 = max(re.findall(r'"([A-Za-z0-9+/=]{1000,})"', tekst), key=len); glb = base64.b64decode(b64)
nJ = struct.unpack("<I", glb[12:16])[0]; J = json.loads(glb[20:20 + nJ]); BIN = glb[20 + nJ + 8:]; V = J["bufferViews"]
nr = next(i for i, x in enumerate(J["images"]) if x.get("name") == "skora_e2czolo"); im = J["images"][nr]
def widok(i): v = V[i]; return BIN[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]
def ak(i):
    a = J["accessors"][i]; n = TYP_N[a["type"]]; dt = np.dtype(KOMP[a["componentType"]]); v = V[a["bufferView"]]; o = v.get("byteOffset", 0) + a.get("byteOffset", 0); st = v.get("byteStride") or dt.itemsize * n
    w = np.stack([np.frombuffer(BIN, dt, a["count"], 0) if False else np.ndarray((a["count"],), dt, BIN, o + k * dt.itemsize, (st,)) for k in range(n)], 1); return w.astype(np.float64) / np.iinfo(dt).max if a.get("normalized") else w.astype(np.float64) if dt.kind == "f" else w
obraz = Image.open(io.BytesIO(widok(im["bufferView"]))).convert("RGB"); W, H = obraz.size; A = np.asarray(obraz).astype(np.float64) / 255
lin = lambda x: np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4); srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-9) ** (1 / 2.4) - 0.055)
L = np.log(np.maximum(lin(A), 1e-3))  # poprawka mnoży barwę (jak światło), więc liczymy w logarytmie
pos, uv, tri, baza = [], [], [], 0
for m in J["meshes"]:
    for p in m["primitives"]:
        n = J["materials"][p["material"]]["name"]
        if n not in CZESCI: continue
        P = ak(p["attributes"]["POSITION"]); U = ak(p["attributes"]["TEXCOORD_0"]); I = ak(p["indices"]).reshape(-1, 3).astype(np.int64)
        Q = P[I]; ok = (np.abs(Q[:, :, 0]) > 0.366).all(1) | ((Q[:, :, 1] > 0.41) & (Q[:, :, 1] < 0.95) & (np.abs(Q[:, :, 0]) < 0.28)).all(1); pos.append(P); uv.append(U); tri.append(I[ok] + baza); baza += len(P)
P, U, T = np.concatenate(pos), np.concatenate(uv), np.concatenate(tri)
# jeden punkt na (położenie, UV); te same położenia z innym UV — szew
kl_p = np.round(P * 1e4).astype(np.int64); kl_u = np.round(U * 4096).astype(np.int64)
_, wsp = np.unique(np.concatenate([kl_p, kl_u], 1), axis=0, return_inverse=True); _, miejsce = np.unique(kl_p, axis=0, return_inverse=True); wsp = wsp.ravel(); miejsce = miejsce.ravel()
T = wsp[T]; n = wsp.max() + 1; UU = np.zeros((n, 2)); UU[wsp] = U; MM = np.zeros(n, np.int64); MM[wsp] = miejsce; uz = np.zeros(n, bool); uz[T.ravel()] = True; PP = np.zeros((n, 3)); PP[wsp] = P
# barwa tuż przy wierzchołku, po stronie jego wyspy: średnia z punktów trójkątów w pobliżu wierzchołka (nie dalej niż 8 px od niego)
c = U[:0]; sum_, waga = np.zeros((n, 3)), np.zeros(n); los = np.random.default_rng(7)
for k in range(3):
    a, b, d = T[:, k], T[:, (k + 1) % 3], T[:, (k + 2) % 3]
    for _ in range(24):
        s, t = los.random(len(T)), los.random(len(T)); zl = s + t > 1; s[zl], t[zl] = 1 - s[zl], 1 - t[zl]; e1, e2 = (UU[b] - UU[a]) * [W, H], (UU[d] - UU[a]) * [W, H]
        r = e1 * s[:, None] + e2 * t[:, None]; dl = np.hypot(r[:, 0], r[:, 1]); r *= np.minimum(1, 8 / np.maximum(dl, 1e-6))[:, None]; q = UU[a] * [W, H] + r
        x = np.clip(q[:, 0].astype(int), 0, W - 1); y = np.clip(q[:, 1].astype(int), 0, H - 1); np.add.at(sum_, a, L[y, x]); np.add.at(waga, a, 1)
barwa = sum_ / np.maximum(waga, 1)[:, None]
kr = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); kr.sort(1); kr = np.unique(kr, axis=0); dlk = np.linalg.norm(PP[kr[:, 0]] - PP[kr[:, 1]], axis=1)
kol = np.argsort(MM); szwy = [(x, y) for x, y in zip(kol[:-1], kol[1:]) if MM[x] == MM[y] and uz[x] and uz[y]]; szwy = np.array(szwy)
# najmniejsze kwadraty: gładka poprawka wewnątrz wyspy, zgodność na szwie, małe ciążenie do zera (szew znika, reszta skóry bez zmian)
wk = 0.010 / np.maximum(dlk, 0.002); st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); zan = np.where(np.abs(PP[:, 0]) > 0.285, st(0.37, 0.43, np.abs(PP[:, 0])), st(0.42, 0.50, PP[:, 1])); WZ = (2.0 - 1.955 * zan)[:, None]  # pod rękawem i pod getrem poprawka wygasa do zera
WS = 60.0 * np.minimum(1, 0.10 / np.maximum(np.abs(barwa[szwy[:, 0]] - barwa[szwy[:, 1]]).max(1), 1e-6))[:, None] ** 2 * np.minimum(zan[szwy[:, 0]], zan[szwy[:, 1]])[:, None] ** 2  # paznokieć obok opuszki to nie szew — duża różnica nie rozlewa się na palec
def mac(g):
    r = WZ * g; d = (g[kr[:, 0]] - g[kr[:, 1]]) * wk[:, None]; np.add.at(r, kr[:, 0], d); np.add.at(r, kr[:, 1], -d); d = (g[szwy[:, 0]] - g[szwy[:, 1]]) * WS; np.add.at(r, szwy[:, 0], d); np.add.at(r, szwy[:, 1], -d); return r
pr = np.zeros((n, 3)); d = (barwa[szwy[:, 1]] - barwa[szwy[:, 0]]) * WS; np.add.at(pr, szwy[:, 0], d); np.add.at(pr, szwy[:, 1], -d)
g = np.zeros((n, 3)); r = pr - mac(g); p = r.copy(); rr = (r * r).sum()
for it in range(3000):
    q = mac(p); al = rr / (p * q).sum(); g += al * p; r -= al * q; r2 = (r * r).sum()
    if r2 < 1e-12: break
    p = r + (r2 / rr) * p; rr = r2
def skok(b, gdzie): s = szwy[gdzie(PP[szwy[:, 0]])]; return np.abs(np.exp(b[s[:, 0]] - b[s[:, 1]]) - 1).mean() * 100 if len(s) else 0
STREFY = {"nadgarstek": lambda q: (np.abs(q[:, 0]) > 0.50) & (np.abs(q[:, 0]) < 0.62) & (q[:, 1] > 1.10), "przedramię": lambda q: (np.abs(q[:, 0]) > 0.38) & (np.abs(q[:, 0]) <= 0.50) & (q[:, 1] > 1.10), "dłoń": lambda q: (np.abs(q[:, 0]) >= 0.5) & (q[:, 1] <= 1.10), "nogi": lambda q: (q[:, 1] < 0.9) & (np.abs(q[:, 0]) < 0.35)}
for nz, f in STREFY.items(): print(f"{nz}: skok na szwie {skok(barwa, f):.1f}% → {skok(barwa + g, f):.1f}%, poprawka najwyżej {100 * np.abs(np.exp(g[f(PP)]) - 1).max() if f(PP).any() else 0:.0f}%")
# poprawka w pikselach: barycentrycznie w trójkątach UV, brzeg wyspy rozciągnięty o 12 px (mipmapy)
# przy samym szwie (pas ok. 1 cm) obraz przechodzi w barwę wygładzoną między wierzchołkami — wspólną dla obu stron: znika resztka linii i ciemne rożki wysp, pory są w mapie wypukłości
gl = barwa + g; szew = np.zeros(n); zgodne = np.abs(gl[szwy[:, 0]] - gl[szwy[:, 1]]).max(1) < 0.03; szew[szwy[zgodne].ravel()] = 1; szew *= zan
for _ in range(2):  # barwa wspólna: średnia z obu stron i z sąsiadów wzdłuż szwu
    S_, Z_ = np.zeros((MM.max() + 1, 3)), np.zeros(MM.max() + 1); m_ = szew > 0; np.add.at(S_, MM[m_], gl[m_]); np.add.at(Z_, MM[m_], 1); gl[m_] = (S_ / np.maximum(Z_, 1)[:, None])[MM[m_]]
    e_ = kr[(szew[kr[:, 0]] > 0) & (szew[kr[:, 1]] > 0) & (dlk < 0.03)]; S_, Z_ = np.zeros((n, 3)), np.zeros(n)
    for a_, b_ in ((0, 1), (1, 0)): np.add.at(S_, e_[:, a_], gl[e_[:, b_]]); np.add.at(Z_, e_[:, a_], 1)
    k_ = Z_ > 0; gl[k_] = gl[k_] * 0.5 + S_[k_] / Z_[k_][:, None] * 0.5
S_, Z_ = np.zeros((MM.max() + 1, 3)), np.zeros(MM.max() + 1); m_ = szew > 0; np.add.at(S_, MM[m_], gl[m_]); np.add.at(Z_, MM[m_], 1); gl[m_] = (S_ / np.maximum(Z_, 1)[:, None])[MM[m_]]
G = np.zeros((H, W, 3)); M = np.zeros((H, W), bool)
for t in T:
    if np.abs(g[t]).max() < 5e-4 and szew[t].max() <= 0: continue
    q = UU[t] * [W, H] - 0.5; x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1; x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W - 1, x1), min(H - 1, y1)
    X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); (ax, ay), (bx, by), (cx, cy) = q; dt = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(dt) < 1e-9: continue
    u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / dt; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / dt; w = 1 - u - v; e = -0.02 - 0.7 / np.sqrt(abs(dt)); ok = (u >= e) & (v >= e) & (w >= e)
    if not ok.any(): continue
    k = np.clip(np.stack([u, v, w], -1), 0, 1); k /= k.sum(-1, keepdims=True); val = k @ g[t]; f_ = np.clip((k @ szew[t] - 0.30) / 0.65, 0, 1); f_ = (f_ * f_ * (3 - 2 * f_))[..., None]; val = val * (1 - f_) + (k @ gl[t] - L[y0:y1 + 1, x0:x1 + 1]) * f_; Gs, Ms = G[y0:y1 + 1, x0:x1 + 1], M[y0:y1 + 1, x0:x1 + 1]; Gs[ok] = val[ok]; Ms |= ok
Lk = L + G
for _ in range(12):  # na zewnątrz wyspy idzie gotowa barwa brzegu, nie poprawka (tło ma inny kolor)
    S, Z = np.zeros_like(G), np.zeros((H, W))
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): m = np.roll(M, (dy, dx), (0, 1)); S += np.roll(Lk, (dy, dx), (0, 1)) * m[..., None]; Z += m
    nw = ~M & (Z > 0); Lk[nw] = S[nw] / Z[nw][:, None]; M |= nw
B = np.clip(srgb(np.exp(Lk)), 0, 1); B = np.where(M[..., None], B, A); nowy = Image.fromarray((B * 255 + 0.5).astype(np.uint8))
if POD: os.makedirs(POD, exist_ok=True); obraz.save(POD + "/przed.png"); nowy.save(POD + "/po.png"); Image.fromarray(np.clip(127.5 + G * 600, 0, 255).astype(np.uint8)).save(POD + "/poprawka.png")
bo = io.BytesIO(); nowy.save(bo, "WEBP", quality=92, method=6); dane = bo.getvalue(); print(f"obraz skóry {W}×{H}: {len(widok(im['bufferView']))} → {len(dane)} B, piksele zmienione {M.mean() * 100:.0f}%")
if not ZAPISZ: sys.exit("podgląd — bez zapisu (dopisz --zapisz)")
if im.get("extras", {}).get("szwy"): sys.exit("szwy skóry są już wyrównane")
im["extras"] = {"szwy": 1}; czesci, poz, miejsca = [], 0, {}
for i, w in enumerate(V):
    klucz = ("skora",) if i == im["bufferView"] else (w.get("byteOffset", 0), w["byteLength"]); d_ = dane if i == im["bufferView"] else widok(i)
    if klucz not in miejsca: miejsca[klucz] = poz; czesci.append(d_ + b"\0" * (-len(d_) % 4)); poz += len(czesci[-1])
    w["_o"], w["_n"] = miejsca[klucz], len(d_)
for w in V: w["byteOffset"] = w.pop("_o"); w["byteLength"] = w.pop("_n")
Bn = b"".join(czesci); J["buffers"][0]["byteLength"] = len(Bn); j = json.dumps(J, separators=(",", ":"), ensure_ascii=False).encode(); j += b" " * (-len(j) % 4)
nowyGlb = struct.pack("<III", 0x46546C67, 2, 28 + len(j) + len(Bn)) + struct.pack("<II", len(j), 0x4E4F534A) + j + struct.pack("<II", len(Bn), 0x004E4942) + Bn
tekst = tekst.replace(b64, base64.b64encode(nowyGlb).decode()); tekst = re.sub(r"\d+\.\d+ MB\.", f"{len(nowyGlb) / 1e6:.2f} MB.", tekst, count=1); open(PLIK, "w", encoding="utf8").write(tekst); print(f"model {len(glb)} → {len(nowyGlb)} B")
