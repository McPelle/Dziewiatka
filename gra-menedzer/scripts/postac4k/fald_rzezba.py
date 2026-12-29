#!/usr/bin/env python3
# Fałdy i sylwetka stroju postaci 4K rzeźbione wzdłuż linii napięcia tkaniny (grafika 4K, etap 5): koszulka gładka na klatce i łopatkach, ukośne fałdy
# spod pach, pionowe na dole pleców, zagniecenia przy pasie; w talii tkanina zwisa prosto (nie wchodzi w lędźwie). Spodenki: fałdy z kroku, marszczenie pod
# gumką, nogawki rozszerzone ku dołowi. Wejście: gęsta siatka z tkanina_symulacja.py (V0, I). Wyjście: V0, V1, I, H (fałda), L (luz), K (kierunek odsunięcia) → faldy_rzut.py.
# Użycie: python -I fald_rzezba.py <stroj.npz> <symulacja.npz> Koszulka|Spodenki <wyjście.npz>
import sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, maximum_filter
WE, SY, CZ, WY = sys.argv[1:5]; d = np.load(WE); s = np.load(SY); V0, I = s["V0"], s["I"]; P, N, J, W = (d[f"{CZ}_{k}"] for k in "PNJW"); los = np.random.default_rng(7)
def dziel(V, I): # środek każdego boku: czterokrotnie gęstsza siatka
    e = np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1); u, k = np.unique(e, axis=0, return_inverse=True); a, b, c = (k.reshape(3, -1) + len(V)); return np.concatenate([V, (V[u[:, 0]] + V[u[:, 1]]) / 2]), np.concatenate([np.stack(t, 1) for t in ((I[:, 0], a, c), (a, I[:, 1], b), (c, b, I[:, 2]), (a, b, c))])
while np.median(np.linalg.norm(V0[I[:, 0]] - V0[I[:, 1]], axis=1)) > .0032: V0, I = dziel(V0, I) # fałda szersza niż 3 oczka siatki — bez ząbków
r, i = cKDTree(P).query(V0, k=4); w = 1 / (r + 1e-4); w /= w.sum(1, keepdims=True); Nv = (N[i] * w[..., None]).sum(1); Nv /= np.linalg.norm(Nv, axis=1, keepdims=True)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
rek = (np.abs(V0[:, 0]) > 0.200 + 0.55 * np.clip(1.40 - V0[:, 1], 0, 0.2)) & (V0[:, 1] > 1.355) if CZ == "Koszulka" else np.zeros(len(V0), bool) # rękaw
h = np.zeros(len(V0))
def wierzch(z): # wierzchnia warstwa tkaniny od strony patrzącego (bez podwinięcia i wnętrza drugiej strony nogawki)
    a, b = ((V0[:, 1] - V0[:, 1].min()) / .005).astype(int), ((V0[:, 0] - V0[:, 0].min()) / .005).astype(int); m = np.full((a.max() + 1, b.max() + 1), -9.0); np.maximum.at(m, (a, b), z); return z > maximum_filter(m, 3)[a, b] - 0.02
WARSTWA = {True: wierzch(V0[:, 2]) & (Nv[:, 2] > -0.15), False: wierzch(-V0[:, 2]) & (Nv[:, 2] < 0.15)}
def falda(pkt, przod, A, sz, strona=1, war=1.0):
    """pkt: (x, y) na stronie x > 0; rzut na siatkę, grzbiet z doliną obok, zanik na końcach"""
    global h
    p = np.array(pkt, float); p[:, 0] *= strona; t = np.linspace(0, 1, 36)[:, None]; k = (1 - t) ** 2 * p[0] + 2 * t * (1 - t) * p[1] + t * t * p[2] if len(p) == 3 else p[0] + (p[1] - p[0]) * t
    m = np.nonzero(WARSTWA[przod])[0]; q = m[cKDTree(V0[m][:, :2]).query(k)[1]]; C = V0[q]; C = np.stack([np.convolve(np.pad(C[:, a], 3, mode="edge"), np.ones(7) / 7, "valid") for a in range(3)], 1); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    r, j = cKDTree(C).query(V0, distance_upper_bound=0.06); g = np.nonzero(np.isfinite(r))[0]; g = g[(Nv[g] * Nv[q[j[g]]]).sum(1) > 0.1]; jj = j[g]; bok = (np.cross(T[jj], Nv[g]) * (V0[g] - C[jj])).sum(1) * war; tt = jj / 35; kon = sm(0, 0.28, tt) * (1 - sm(0.55, 1.0, tt)); rr = r[g]
    odl = np.sign(bok) * rr; prof = np.exp(-(odl / sz) ** 2) - 0.5 * np.exp(-((odl - 1.75 * sz) / (1.15 * sz)) ** 2); h[g] += A * prof * kon
def para(pkt, przod, A, sz):
    for s_ in (1, -1): z = np.array(pkt, float) + los.normal(0, 0.0045, (len(pkt), 2)); falda(z, przod, A * los.uniform(0.75, 1.2), sz * los.uniform(0.9, 1.15), s_, 1 if los.random() < 0.7 else -1)
if CZ == "Koszulka":
    for k in ((((.168, 1.405), (.130, 1.335), (.075, 1.275)), 4.2, 9), (((.178, 1.385), (.150, 1.290), (.105, 1.205)), 5.2, 10), (((.180, 1.360), (.166, 1.260), (.140, 1.150)), 4.6, 10), (((.060, 1.545), (.110, 1.470), (.160, 1.425)), 1.8, 12),
              (((.168, 1.130), (.120, 1.105), (.055, 1.122)), 3.0, 8), (((.176, 1.085), (.125, 1.055), (.060, 1.076)), 3.4, 8), (((.182, 1.045), (.140, 1.020), (.090, 1.030)), 2.8, 8), (((.040, .966), (.046, 1.02), (.044, 1.08)), 3.0, 12), (((.105, .966), (.110, 1.02), (.108, 1.07)), 3.6, 12)): para(k[0], True, k[1], k[2] / 1000)
    for k in ((((.165, 1.400), (.120, 1.320), (.060, 1.250)), 4.4, 10), (((.176, 1.375), (.145, 1.270), (.095, 1.170)), 5.4, 11), (((.178, 1.335), (.163, 1.230), (.135, 1.120)), 4.8, 10), (((.022, 1.250), (.027, 1.15), (.020, 1.00)), 4.4, 10), (((.064, 1.235), (.070, 1.13), (.062, .98)), 5.4, 11), (((.110, 1.190), (.113, 1.10), (.110, .97)), 4.6, 11), (((.02, 1.50), (.06, 1.44), (.12, 1.42)), 1.6, 12)): para(k[0], False, k[1], k[2] / 1000)
    for pr in (True, False): # rękawy: od barku ku wewnętrznemu brzegowi, zagniecenia pod pachą
        for k in ((((.215, 1.535), (.245, 1.475), (.262, 1.412)), 3.4, 8), (((.255, 1.545), (.290, 1.470), (.300, 1.400)), 3.0, 8), (((.222, 1.425), (.250, 1.405), (.285, 1.385)), 3.0, 6), (((.216, 1.447), (.245, 1.428), (.276, 1.408)), 2.4, 6)): para(k[0], pr, k[1], k[2] / 1000)
    # sylwetka: tkanina zwisa z klatki i łopatek, przechodzi nad pasem i biodrami
    os_ = np.array([0, 0.022]); v = V0[~rek]; q = v[:, [0, 2]] - os_; ka = np.arctan2(q[:, 0], q[:, 1]); R = np.hypot(q[:, 0], q[:, 1]); nk, ny = 96, 90; y0, y1 = V0[:, 1].min(), 1.46; G = np.zeros((ny, nk)); L = np.zeros((ny, nk)); a = np.clip(((v[:, 1] - y0) / (y1 - y0) * (ny - 1)).round().astype(int), 0, ny - 1); b = ((ka + np.pi) / (2 * np.pi) * nk).astype(int) % nk; g = v[:, 1] <= y1; np.add.at(G, (a[g], b[g]), R[g]); np.add.at(L, (a[g], b[g]), 1)
    F = gaussian_filter(G, 1.0, mode=("nearest", "wrap")) / np.maximum(1e-6, gaussian_filter(L, 1.0, mode=("nearest", "wrap"))); dy = (y1 - y0) / (ny - 1); Z = F.copy()
    for z in range(ny - 2, -1, -1): Z[z] = np.maximum(Z[z], Z[z + 1] - 0.17 * dy)
    D = F.copy()
    for z in range(1, ny): D[z] = np.maximum(D[z], D[z - 1] - 0.24 * dy)
    luz = gaussian_filter(np.maximum(Z, D) - F, (8, 3), mode=("nearest", "wrap")) + 0.0035 * sm(1.40, 1.15, np.linspace(y0, y1, ny))[:, None]
    fa = np.clip((V0[:, 1] - y0) / (y1 - y0) * (ny - 1), 0, ny - 1.001); q = V0[:, [0, 2]] - os_; fb = (np.arctan2(q[:, 0], q[:, 1]) + np.pi) / (2 * np.pi) * nk - 0.5; ia, ib = fa.astype(int), np.floor(fb).astype(int); u, t = fa - ia, fb - ib; l = (luz[ia, ib % nk] * (1 - u) + luz[np.minimum(ny - 1, ia + 1), ib % nk] * u) * (1 - t) + (luz[ia, (ib + 1) % nk] * (1 - u) + luz[np.minimum(ny - 1, ia + 1), (ib + 1) % nk] * u) * t
    l = np.where(rek, 0, l) * (1 - sm(1.36, 1.45, V0[:, 1])); x = np.abs(V0[:, 0]); l += rek * 0.007 * sm(0.225, 0.30, x) * sm(1.60, 1.40, V0[:, 1])
else:
    for k in ((((.012, .905), (.060, .880), (.135, .868)), 5.0, 9), (((.016, .885), (.060, .845), (.120, .815)), 4.6, 9), (((.026, .862), (.052, .800), (.076, .735)), 4.0, 10), (((.176, .985), (.140, .930), (.100, .905)), 3.4, 10), (((.203, .935), (.170, .880), (.140, .850)), 3.2, 10)): para(k[0], True, k[1], k[2] / 1000)
    for k in ((((.014, .900), (.070, .885), (.140, .900)), 4.6, 9), (((.020, .875), (.070, .840), (.130, .830)), 4.4, 10), (((.180, .970), (.140, .925), (.100, .915)), 3.0, 10)): para(k[0], False, k[1], k[2] / 1000)
    for pr in (True, False):
        for x in (.072, .122, .172, .212): para(((x, .672), (x * .995, .735), (x * .985, .805)), pr, 3.1, .0125)
        for x in np.arange(.006, .172, .0135): para(((x, 1.043), (x * 1.01, 1.012), (x * 1.02, .972)), pr, 1.5, .0042)
    x = np.abs(V0[:, 0]); y = V0[:, 1]; wew = sm(0.055, 0.12, x); l = 0.0025 + 0.0115 * sm(0.93, 0.68, y) * (0.35 + 0.65 * wew) + 0.006 * sm(1.00, 0.93, y) * sm(0.10, 0.20, x)
# przy brzegach (dół koszulki, nogawek, rękawa) normalna siatki skręca pod obrębienie — przesunięcie tylko w bok
from scipy.sparse import coo_matrix, diags
e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(V0),) * 2).tocsr(); A.data[:] = 1; S = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A
K = Nv.copy()
for _ in range(70): K = S @ K # gładki kierunek odsunięcia: wklęsłe lędźwie nie składają tkaniny w zakładkę
K /= np.linalg.norm(K, axis=1, keepdims=True) + 1e-9; osr = np.array([np.sin(.68), -np.cos(.68), 0]) # oś ramienia w pozie A
b = 1 - sm(1.00, 1.05, V0[:, 1]) if CZ == "Koszulka" else 1 - sm(0.70, 0.75, V0[:, 1]); H_ = K * np.array([1, 0, 1]); K = K * (1 - b[:, None]) + H_ * b[:, None]
if CZ == "Koszulka": o = osr * np.sign(V0[:, :1]) * np.array([1, 0, 0]) + osr * np.array([0, 1, 0]); br = (rek * sm(0.29, 0.33, np.abs(V0[:, 0])))[:, None]; K = K - o * (K * o).sum(1, keepdims=True) * br
K /= np.linalg.norm(K, axis=1, keepdims=True) + 1e-9; V1 = V0 + K * l[:, None] + Nv * (h / 1000)[:, None]; np.savez(WY, V0=V0, V1=V1, I=I, H=h / 1000, L=l, K=K); print(CZ, "luz [mm]", (np.percentile(l, [5, 50, 95, 99.5]) * 1000).round(1), "fałdy [mm]", h.min().round(1), h.max().round(1))
