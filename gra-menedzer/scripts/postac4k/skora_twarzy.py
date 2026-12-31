#!/usr/bin/env python3
# Mapy skóry głowy postaci 4K (grafika 4K, etap 3) w układzie kątowym głowy — zamiast plam malowanych wzorami w shaderze.
# Źródło: skóry MakeHuman CC0 (makehuman_system_assets_cc0.zip, skins02_cc0.zip — LICENCJE/MAPA.md), siatka i UV z modelu gry. Z kilku skór powstaje
# ŚREDNI rozkład barwników (nie twarz konkretnej osoby): log-albedo rozłożone na melaninę, krew i światło (Tsumura i in. 1999); osobno skóra
# młoda, starsza i ciemna. Shader (twarzSkora4k.ts) składa z nich skórę osoby: karnacja, wiek, rumieniec, piegi z DNA.
#   twarz-m / twarz-s / twarz-c : R melanina, G krew, B szczegół (pory, zmarszczki, fałdy); 0,5 = średnia skóry, skala SK
#   twarz-n                     : R, G normalna (pory, usta, fałdy przy oczach), B okluzja z geometrii (oczodoły, nos, uszy, pod brodą)
#   twarz-z                     : R, G normalna zmarszczek (skóra starsza), B grubość por / tłusta strefa (połysk)
# Układ: azymut i elewacja od środka czaszki C (współrzędne głowy portretowej p = (P − T)·S), zagęszczony z przodu — te same wzory w shaderze.
# Użycie: python skora_twarzy.py <model.glb.ts> <katalog skory/> <katalog wyjściowy> [ao.npy] [--bok 4096]
# --bok 4096: mapa wypukłości twarz-n w 4096 × 2048 px (0,1 mm na piksel z przodu twarzy): ostre pory i siatka drobnych bruzdek naskórka. Barwniki i zmarszczki nie zyskują powyżej 2048 px (źródłowe skóry mają ok. 0,3 mm na piksel).
import sys, os, glob, re, base64, json, struct
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

MODEL, SK, WY = sys.argv[1:4]; os.makedirs(WY, exist_ok=True); BOK = int(sys.argv[sys.argv.index("--bok") + 1]) if "--bok" in sys.argv else 2048; W, H = BOK, BOK // 2; KP = BOK / 2048  # KP: ile pikseli przypada na piksel mapy 2048 px
if "--bok" in sys.argv: del sys.argv[sys.argv.index("--bok"):sys.argv.index("--bok") + 2]
T0, S0, C = np.array([0, 1.7736, 0.1379]), 0.9, np.array([0.0, -0.005, -0.072])  # DOPAS_T, DOPAS_S (wlosyModelu.ts); środek układu
SKALA = {"M": 0.9, "K": 0.9, "D": 0.8}  # zakres ± zapisany w 0..1

# ——— model gry ———
s = open(MODEL, encoding="utf8").read(); b = base64.b64decode(max(re.findall(r'"([A-Za-z0-9+/=]{1000,})"', s), key=len)); L = struct.unpack("<I", b[12:16])[0]; J = json.loads(b[20:20 + L]); B = b[20 + L + 8:]
CT = {5121: ("u1", 1), 5122: ("<i2", 2), 5123: ("<u2", 2), 5125: ("<u4", 4), 5126: ("<f4", 4), 5120: ("i1", 1)}; NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}
def acc(i):
    a = J["accessors"][i]; v = J["bufferViews"][a["bufferView"]]; t, sz = CT[a["componentType"]]; n = NC[a["type"]]; off = v.get("byteOffset", 0) + a.get("byteOffset", 0); st = v.get("byteStride", 0) or n * sz
    x = np.stack([np.frombuffer(B, t, n, off + k * st) for k in range(a["count"])]) if st != n * sz else np.frombuffer(B, t, a["count"] * n, off).reshape(a["count"], n)
    x = x.astype(float); return x / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}.get(a["componentType"], 1) if a.get("normalized") else x
pr = next(p for m in J["meshes"] for p in m["primitives"] if J["materials"][p["material"]]["name"] == "Skora"); at = pr["attributes"]
P, N, UV, I = acc(at["POSITION"]), acc(at["NORMAL"]), acc(at["TEXCOORD_0"]), acc(pr["indices"]).reshape(-1, 3).astype(int); p = (P - T0) * S0
I = I[(P[:, 1] > 1.52)[I].all(1)]
# wnętrze ust i język: osobne wyspy UV — poza mapą (u < 0,62)
I = I[(UV[:, 0] > 0.62)[I].all(1)]

# ——— układ kątowy ———
def g_az(t): a = np.abs(t); return np.sign(t) * (0.75 * (1 - (1 - a) ** 2) + 0.25 * a)
def g_el(t): a = np.abs(t); return np.sign(t) * (0.55 * (1 - (1 - a) ** 2) + 0.45 * a)
def uklad(q): r = q - C; az = np.arctan2(r[..., 0], r[..., 2]); el = np.arctan2(r[..., 1], np.hypot(r[..., 0], r[..., 2])); return 0.5 + 0.5 * g_az(az / np.pi), 0.5 - 0.5 * g_el(el / (np.pi / 2)), np.linalg.norm(r, axis=-1), az, el
u, v, r, az, el = uklad(p)

def rasteryzuj(X, Y, I, A, R, w, h):
    """trójkąty w układzie docelowym; wygrywa powierzchnia zewnętrzna (największy promień)"""
    out = np.zeros((h, w, A.shape[1]), np.float32); gl = np.full((h, w), -1.0, np.float32)
    for a, b_, c in I:
        x, y = X[[a, b_, c]] * w - 0.5, Y[[a, b_, c]] * h - 0.5
        if x.max() - x.min() > w * 0.5: continue  # szew z tyłu głowy (uzupełnia rozlanie brzegów)
        x0, x1, y0, y1 = int(max(0, np.floor(x.min()))), int(min(w - 1, np.ceil(x.max()))), int(max(0, np.floor(y.min()))), int(min(h - 1, np.ceil(y.max())))
        d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if x1 < x0 or y1 < y0 or abs(d) < 1e-9: continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); l0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d; l1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d; l2 = 1 - l0 - l1
        q = (l0 >= -0.002) & (l1 >= -0.002) & (l2 >= -0.002)
        if not q.any(): continue
        rr = l0 * R[a] + l1 * R[b_] + l2 * R[c]; q &= rr > gl[gy, gx]; gl[gy[q], gx[q]] = rr[q]; out[gy[q], gx[q]] = l0[q, None] * A[a] + l1[q, None] * A[b_] + l2[q, None] * A[c]
    return out, gl >= 0
def rozlej(o, m, n=400):
    """puste miejsca (szew, nadbrzeża) — wartości z najbliższych pikseli"""
    from scipy.ndimage import distance_transform_edt
    _, (iy, ix) = distance_transform_edt(~m, return_indices=True); return o[iy, ix]
A = np.concatenate([UV, P, N], 1); mapa, mm = rasteryzuj(u, v, I, A, r, W, H); mapa = rozlej(mapa, mm); uvm, Pm, Nm = mapa[..., :2], mapa[..., 2:5], mapa[..., 5:8]; Nm /= np.maximum(1e-6, np.linalg.norm(Nm, axis=-1, keepdims=True))
print("pokrycie układu", mm.mean().round(3))
np.savez_compressed(os.path.join(WY, "uklad.npz"), uv=uvm.astype(np.float32), P=Pm.astype(np.float32), N=Nm.astype(np.float32), m=mm)

# ——— rozkład barwników ———
lin = lambda a: np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
vm, vh = np.array([0.4143, 0.3570, 0.8372]), np.array([0.2988, 0.6838, 0.6657]); vm /= np.linalg.norm(vm); vh /= np.linalg.norm(vh); vs = np.ones(3) / np.sqrt(3); MI = np.linalg.inv(np.stack([vm, vh, vs], 1))
def skora(n, wz="*"):
    f = sorted(x for x in glob.glob(f"{SK}/{n}/{wz}") if x.endswith(".png"))[0]; a = lin(np.asarray(Image.open(f).convert("RGB")).astype(np.float64) / 255); c = -np.log(np.clip(a, 2e-3, 1)) @ MI.T
    tw = c[960:1160, 1680:1760].reshape(-1, 3); return c - np.median(tw, 0)  # odniesienie: czoło i nasada nosa
def probkuj(a, uv, rzad=3):
    h, w = a.shape[:2]; k = [uv[..., 1] * h - 0.5, uv[..., 0] * w - 0.5]; return np.stack([map_coordinates(a[..., c], k, order=rzad, mode="nearest") for c in range(a.shape[-1])], -1)
def grupa(nazwy, det):
    s = [skora(*n) if isinstance(n, tuple) else skora(n) for n in nazwy]; sr = np.mean(s, 0); d = skora(*det) if isinstance(det, tuple) else skora(det)
    # barwniki: rozkład średni (bez szumu), szczegół: jedna skóra (średnia rozmyłaby pory i zmarszczki); światło niskiej częstotliwości usunięte (to nie pigment)
    M, K, D = gaussian_filter(sr[..., 0], 2.2), gaussian_filter(sr[..., 1], 1.8), d[..., 2] * 0.55 + (d[..., 0] + d[..., 1]) * 0.45
    nis = gaussian_filter(D, 26); sz = D - nis; return np.stack([M, K, sz], -1)
G = {"m": grupa(["young_caucasian_male", "young_caucasian_male2", "young_asian_male"], "young_caucasian_male2"),
     "s": grupa(["old_caucasian_male", "old_asian_male", "middleage_caucasian_male"], "old_caucasian_male"),
     "c": grupa(["young_african_male", "middleage_african_male", ("mindfront_skin_male_african_middleage", "*middleage.png")], ("mindfront_skin_male_african_middleage", "*middleage.png"))}

# ——— maska skalpu: włosy maluje shader, więc pod nimi czysta skóra (barwa czoła, drobna faktura) ———
azm, elm = np.degrees(uklad((Pm - T0) * S0)[3]), np.degrees(uklad((Pm - T0) * S0)[4]); a_ = np.abs(azm)
linia = np.interp(a_, [0, 25, 45, 58, 66, 72, 110, 150, 180], [27, 26, 21, 10, -10, -28, -26, -42, -48]); ucho = np.exp(-(((a_ - 92) / 16) ** 2 + ((elm + 4) / 20) ** 2) ** 2)
skalp = np.clip((elm - linia + 5) / 9, 0, 1) * (1 - ucho); skalp = gaussian_filter(skalp, 5 * KP)
wyn = {}
rng = np.random.default_rng(5)
for k, g in G.items():
    o = probkuj(g, uvm); czolo = (a_ < 25) & (elm > 8) & (elm < 20); sr = np.array([np.median(o[..., c][czolo]) for c in range(3)]); sr[2] = 0
    o = o * (1 - skalp[..., None]) + sr * skalp[..., None] + np.stack([np.zeros((H, W)), np.zeros((H, W)), o[..., 2] * 0.18], -1) * skalp[..., None]
    # wartości poza zakresem barwników (rzęsy, wnętrze nosa namalowane w źródle) ściśnięte
    tw = (a_ < 60) & (elm > -40) & (elm < 25); o[..., 0] -= np.median(o[..., 0][tw]); o[..., 1] -= np.median(o[..., 1][tw])
    wyn[k] = o; print(k, "odch.", o[tw].std(0).round(3), "zakres 1–99%", np.percentile(o[tw], [1, 99], axis=0).round(2).tolist())
def zapisz(n, a): Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(WY, n + ".png"))
for k, o in wyn.items(): zapisz("twarz-" + k, np.stack([0.5 + o[..., 0] / (2 * SKALA["M"]), 0.5 + o[..., 1] / (2 * SKALA["K"]), 0.5 + o[..., 2] / (2 * SKALA["D"])], -1))

# ——— normalne: skala metryczna układu docelowego ———
def poch(a): return np.gradient(a, axis=1), np.gradient(a, axis=0)
Px = np.stack([poch(gaussian_filter(Pm[..., c], 2 * KP))[0] for c in range(3)], -1); Py = np.stack([poch(gaussian_filter(Pm[..., c], 2 * KP))[1] for c in range(3)], -1); mx = np.maximum(3e-5, np.linalg.norm(Px, axis=-1)); my = np.maximum(3e-5, np.linalg.norm(Py, axis=-1))  # metry na piksel
Tt, Bt = Px / mx[..., None], Py / my[..., None]
def z_wysokosci(h):  # wysokość [m] → pochylenie wzdłuż osi mapy
    hx, hy = poch(h); return np.stack([np.clip(-hx / mx, -1.2, 1.2), np.clip(-hy / my, -1.2, 1.2)], -1)
# normalne ze skóry CC0 (usta, fałdy powiek, faktura) — z układu UV MakeHuman przez przestrzeń modelu
nr = np.asarray(Image.open(glob.glob(f"{SK}/mindfront_skin_male_african_middleage/*NRM.png")[0]).convert("RGB")).astype(np.float64) / 255 * 2 - 1; ns = probkuj(nr, uvm, 1)
e1, e2, d1, d2 = P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]], UV[I[:, 1]] - UV[I[:, 0]], UV[I[:, 2]] - UV[I[:, 0]]; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)
Tu = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / det[:, None]; Tv = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / det[:, None]; Vu, Vv = np.zeros_like(P), np.zeros_like(P)
for k in range(3): np.add.at(Vu, I[:, k], Tu); np.add.at(Vv, I[:, k], Tv)
Vu /= np.maximum(1e-9, np.linalg.norm(Vu, axis=1, keepdims=True)); Vv /= np.maximum(1e-9, np.linalg.norm(Vv, axis=1, keepdims=True)); fr, m2 = rasteryzuj(u, v, I, np.concatenate([Vu, Vv], 1), r, W, H); fr = rozlej(fr, m2)
nw = ns[..., 0:1] * fr[..., :3] - ns[..., 1:2] * fr[..., 3:6]  # zielony kanał: OpenGL, v UV w dół obrazu
n0 = np.stack([(nw * Tt).sum(-1), (nw * Bt).sum(-1)], -1) * (1 - skalp[..., None] * 0.8)
# pory: komórki co ~0,55 mm (policzki, nos większe), bruzdki skóry; usta: pionowe zmarszczki czerwieni wargowej
pk = (Pm - T0) * S0; ax = np.abs(pk[..., 0]); py = pk[..., 1]; przod = np.clip((pk[..., 2] + 0.03) / 0.04, 0, 1)
def komorki(q, ziarno):  # odległość do najbliższego punktu komórki 3D (Worley)
    g = np.floor(q).astype(np.int64); f = q - g; best = np.full(q.shape[:2], 9.0, np.float32); los = None
    def h(ii, s): z = (ii[..., 0] * 73856093 ^ ii[..., 1] * 19349663 ^ ii[..., 2] * 83492791 ^ (s * 2654435761)) & 0xFFFFFFFF; z = ((z ^ (z >> 13)) * 1274126177) & 0xFFFFFFFF; return ((z ^ (z >> 16)) & 0xFFFF) / 65535.0
    los = np.zeros(q.shape[:2], np.float32)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                ii = g + np.array([dx, dy, dz]); pt = np.stack([h(ii, ziarno + k) for k in range(3)], -1) + np.array([dx, dy, dz]); d = np.sqrt(((pt - f) ** 2).sum(-1)); q_ = d < best; best = np.where(q_, d, best); los = np.where(q_, h(ii, ziarno + 9), los)
    return best, los
gest = 1500.0; d1_, l1_ = komorki(pk * gest, 1); d2_, l2_ = komorki(pk * gest * 0.55 + 7.7, 21)
nos = np.exp(-(ax / 0.022) ** 2 - ((py + 0.035) / 0.03) ** 2) * przod; pol = np.exp(-((ax - 0.04) / 0.022) ** 2 - ((py + 0.04) / 0.028) ** 2) * przod; czo = np.clip((py - 0.02) / 0.02, 0, 1) * przod
usta = np.clip(1.25 - np.hypot(ax / 0.030, (py + 0.0725) / 0.0125), 0, 0.35) / 0.35 * przod
glad = (1 - usta) * (1 - skalp * 0.7); pory = np.clip(1 - d1_ / 0.42, 0, 1) ** 1.5 * (l1_ > 0.35) * 0.000028 * (0.45 + 0.8 * nos + 0.6 * pol + 0.35 * czo) + np.clip(1 - d2_ / 0.36, 0, 1) ** 1.6 * (l2_ > 0.55) * 0.00005 * (0.2 + 1.2 * nos + 0.7 * pol)
bruz = gaussian_filter(rng.normal(0, 1, (H, W)), [1.1 * KP, 1.6 * KP]) * KP * 0.000012 / 0.25
if BOK > 2048:  # tyle widać dopiero przy 0,1 mm na piksel: najdrobniejsze pory i wielokątna siatka bruzdek naskórka (oczko ok. 0,45 mm)
    def krawedzie(q, ziarno):  # różnica odległości do dwóch najbliższych punktów: 0 na granicy oczek
        g = np.floor(q).astype(np.int64); f = (q - g).astype(np.float32); b1 = np.full(q.shape[:2], 9.0, np.float32); b2 = b1.copy()
        def h(ii, s): z = (ii[..., 0] * 73856093 ^ ii[..., 1] * 19349663 ^ ii[..., 2] * 83492791 ^ (s * 2654435761)) & 0xFFFFFFFF; z = ((z ^ (z >> 13)) * 1274126177) & 0xFFFFFFFF; return (((z ^ (z >> 16)) & 0xFFFF) / 65535.0).astype(np.float32)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    ii = g + np.array([dx, dy, dz]); d = np.sqrt(sum((h(ii, ziarno + k) + v_ - f[..., k]) ** 2 for k, v_ in enumerate((dx, dy, dz)))); b2 = np.where(d < b1, b1, np.minimum(b2, d)); b1 = np.minimum(b1, d)
        return b2 - b1
    siat = krawedzie(pk * 2000.0 + gaussian_filter(rng.normal(0, 1, (H, W)), 9)[..., None] * 4, 51); d3_, l3_ = komorki(pk * 2500.0 + 3.1, 71)
    bruz -= np.exp(-(siat / 0.10) ** 2) * 0.0000062 * (1 - 0.45 * nos); pory += np.clip(1 - d3_ / 0.40, 0, 1) ** 1.4 * (l3_ > 0.40) * 0.0000095 * (0.7 + 0.5 * nos + 0.4 * pol)
wargi = np.sin(pk[..., 0] * 3300 + 5.5 * gaussian_filter(rng.normal(0, 1, (H, W)), [26 * KP, 5 * KP]) * KP / 0.03 * 0.33) * 0.000045 * usta * np.clip(1 - np.abs(py + 0.0722) / 0.012, 0, 1)
hp = (-pory + bruz) * glad + wargi; n1 = z_wysokosci(hp)
# zmarszczki skóry starszej: szczegół ze skóry „s” jako wysokość (ciemna bruzda = głębiej)
hz = gaussian_filter(np.clip(-wyn["s"][..., 2], -0.5, 0.35), 0.8 * KP) * 0.00055 * (1 - skalp); n2 = z_wysokosci(hz)
AO = np.ones((H, W))
if len(sys.argv) > 4:
    ao = probkuj(np.load(sys.argv[4]).astype(np.float64), uvm, 1); dr, sz = ao[..., 0], ao[..., 1]; otw = np.percentile(sz[(a_ < 30) & (elm > 5) & (elm < 25)], 60)  # czoło = pełne niebo
    AO = np.clip(np.clip(dr, 0, 1) ** 0.9 * np.clip(0.3 + 0.7 * sz / otw, 0, 1), 0.08, 1)
norm = np.clip(n0 * 0.9 + n1, -0.95, 0.95); zapisz("twarz-n", np.stack([norm[..., 0] * 0.5 + 0.5, norm[..., 1] * 0.5 + 0.5, AO], -1))
tlusta = np.clip(0.9 * nos + 0.55 * czo * np.exp(-(ax / 0.045) ** 2) + 0.35 * pol + 0.5 * np.exp(-(ax / 0.012) ** 2 - ((py + 0.1) / 0.012) ** 2) * przod, 0, 1)
zapisz("twarz-z", np.stack([np.clip(n2[..., 0], -0.95, 0.95) * 0.5 + 0.5, np.clip(n2[..., 1], -0.95, 0.95) * 0.5 + 0.5, tlusta], -1)); print("normalne odch.", norm[mm].std(0).round(3), "zmarszczki", n2[mm].std(0).round(3), "AO", AO[mm].mean().round(3))
