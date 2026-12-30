#!/usr/bin/env python3
# Fałdy i sylwetka stroju postaci 4K rzeźbione wzdłuż linii napięcia tkaniny (grafika 4K, etap 5): koszulka gładka na klatce i łopatkach, drobne ukośne fałdy
# spod pach, pionowe na dole pleców, zagniecenia przy pasie; w talii tkanina zwisa prosto (nie wchodzi w lędźwie). Spodenki: fałdy z kroku, marszczenie pod
# gumką, nogawki rozszerzone ku dołowi. Wejście: gęsta siatka z tkanina_symulacja.py (V0, I). Wyjście: V0, V1, I, H (fałda), D (przesunięcie sylwetki) → faldy_rzut.py.
# Użycie: python -I fald_rzezba.py <stroj.npz> <symulacja.npz> Koszulka|Spodenki <wyjście.npz>
import sys, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, grey_closing, maximum_filter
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
    for s_ in (1, -1): z = np.array(pkt, float) + los.normal(0, 0.007, (len(pkt), 2)); falda(z, przod, A * los.uniform(0.45, 1.25), sz * los.uniform(0.85, 1.25), s_, 1 if los.random() < 0.7 else -1) # strony ciała nigdy takie same
D = np.zeros_like(V0) # przesunięcie sylwetki [m]
if CZ == "Koszulka":
    for k in ((((.172, 1.395), (.140, 1.345), (.095, 1.305)), 2.4, 9), (((.180, 1.375), (.158, 1.300), (.120, 1.235)), 3.0, 10), (((.180, 1.345), (.170, 1.270), (.150, 1.190)), 2.2, 10), (((.165, 1.415), (.110, 1.385), (.045, 1.392)), 1.2, 11), (((.070, 1.540), (.115, 1.475), (.150, 1.430)), 1.2, 12),
              (((.055, .965), (.060, 1.040), (.052, 1.130)), 1.6, 13), (((.125, .965), (.128, 1.030), (.120, 1.100)), 2.0, 13), (((.172, .965), (.170, 1.030), (.160, 1.110)), 1.6, 11), (((.150, 1.155), (.115, 1.125), (.080, 1.110)), 1.3, 9)): para(k[0], True, k[1], k[2] / 1000)
    for k in ((((.168, 1.395), (.130, 1.340), (.080, 1.300)), 2.4, 10), (((.178, 1.370), (.150, 1.290), (.108, 1.215)), 2.8, 11), (((.178, 1.335), (.166, 1.255), (.142, 1.170)), 2.0, 10), (((.150, 1.430), (.100, 1.400), (.040, 1.410)), 1.1, 12),
              (((.020, 1.200), (.026, 1.110), (.021, .975)), 2.2, 11), (((.066, 1.170), (.071, 1.080), (.064, .968)), 2.6, 12), (((.112, 1.140), (.114, 1.060), (.108, .966)), 2.2, 12), (((.155, 1.110), (.158, 1.040), (.154, .966)), 1.8, 11)): para(k[0], False, k[1], k[2] / 1000)
    for pr in (True, False): # rękawy: od barku ku wewnętrznemu brzegowi, zagniecenia pod pachą
        for k in ((((.225, 1.525), (.250, 1.470), (.262, 1.412)), 1.9, 8), (((.262, 1.535), (.292, 1.470), (.303, 1.405)), 1.7, 8), (((.222, 1.425), (.250, 1.405), (.285, 1.385)), 1.8, 6)): para(k[0], pr, k[1], k[2] / 1000)
    # tułów: tkanina zwisa z klatki i łopatek, przechodzi nad pasem, od bioder w dół opada prosto (bez wałka przy brzegu); promień wokół osi ciała w siatce kąt × wysokość
    os_ = np.array([0, 0.022]); q = V0[:, [0, 2]] - os_; ka = np.arctan2(q[:, 0], q[:, 1]); R = np.hypot(q[:, 0], q[:, 1]); rad = q / np.maximum(R, 1e-6)[:, None]; zew = (Nv[:, [0, 2]] * rad).sum(1); tul = ~rek & (np.abs(V0[:, 0]) < 0.235)
    nk, ny = 120, 110; y0, y1 = V0[:, 1].min(), 1.47; dy = (y1 - y0) / (ny - 1); yy = np.linspace(y0, y1, ny); g = tul & (zew > 0.25) & (V0[:, 1] <= y1); G = np.zeros((ny, nk)); L = np.zeros((ny, nk)); a = np.clip(((V0[g, 1] - y0) / dy).round().astype(int), 0, ny - 1); b = ((ka[g] + np.pi) / (2 * np.pi) * nk).astype(int) % nk
    np.add.at(G, (a, b), R[g]); np.add.at(L, (a, b), 1); gl = lambda x, sy, sk: gaussian_filter(x, (sy, sk), mode=("nearest", "wrap")); F = gl(G, 1.2, 1.4) / np.maximum(1e-6, gl(L, 1.2, 1.4))
    mostek = grey_closing(F, size=(1, 17), mode=("nearest", "wrap")); F1 = F + 0.7 * (gl(mostek, 2, 2) - F).clip(0, 0.02) * (1 - sm(1.40, 1.47, yy))[:, None] # tkanina rozpięta między piersiami, nie wklęsła na mostku
    T = F1.copy(); sp = 0.15 * sm(1.06, 1.14, yy)
    for z in range(ny - 2, -1, -1): T[z] = np.maximum(T[z], T[z + 1] - sp[z] * dy)
    for z in range(1, ny): T[z] = np.maximum(T[z], T[z - 1] - 0.22 * dy)
    T = np.maximum(gl(T, 6, 3), F1 - 0.001) + (0.0025 + 0.0035 * sm(1.25, 1.10, yy) + 0.003 * sm(1.03, 0.97, yy))[:, None]; wt = 1 - sm(1.24, 1.37, yy); C = F1 + (T - F1) * wt[:, None]
    fa = np.clip((V0[:, 1] - y0) / dy, 0, ny - 1.001); fb = (ka + np.pi) / (2 * np.pi) * nk - 0.5; ia, ib = fa.astype(int), np.floor(fb).astype(int); u, t = fa - ia, fb - ib; pr = lambda M: (M[ia, ib % nk] * (1 - u) + M[np.minimum(ny - 1, ia + 1), ib % nk] * u) * (1 - t) + (M[ia, (ib + 1) % nk] * (1 - u) + M[np.minimum(ny - 1, ia + 1), (ib + 1) % nk] * u) * t
    gladko = (1 - sm(1.18, 1.32, V0[:, 1])) # w dole promień z gładkiej powierzchni (bez grudek ciała pod tkaniną), wyżej tylko dodatek
    dr = np.where(gladko > 0, gladko * (pr(C) - R) + (1 - gladko) * (pr(C) - pr(F)), pr(C) - pr(F)); dr = np.where(zew > 0.0, dr, dr - 0.003 * (V0[:, 1] < 1.0)); dr *= tul * (1 - sm(1.42, 1.47, V0[:, 1])); D[:, 0] += rad[:, 0] * dr; D[:, 2] += rad[:, 1] * dr
    # barki i rękaw: niższa, opadająca linia barku, smuklejsza główka rękawa (oś ramienia w pozie A: staw barkowy → łokieć)
    zn = np.sign(V0[:, 0]); X = V0.copy(); X[:, 0] = np.abs(X[:, 0]); O = np.array([.236, 1.511, .024]); os_r = np.array([.653, -.757, -.011]); up = np.array([.757, .653, 0]); W_ = X - O; sr = W_ @ os_r; ar = W_ @ up; br_ = W_[:, 2]
    dl = -0.013 * sm(-.10, -.02, sr) * (1 - sm(.06, .135, sr)) * sm(.0, .055, ar) * (X[:, 0] > .16); D[:, 0] += zn * up[0] * dl; D[:, 1] += up[1] * dl; D[:, 2] -= 0.05 * br_ * sm(-.06, 0, sr) * (1 - sm(.08, .14, sr)) * (X[:, 0] > .2)
    D[:, 1] -= 0.009 * sm(.095, .20, X[:, 0]) * (1 - sm(.25, .33, X[:, 0])) * np.clip(Nv[:, 1], 0, 1) * (V0[:, 1] > 1.5)
else:
    for k in ((((.012, .905), (.060, .880), (.135, .868)), 3.0, 9), (((.016, .885), (.060, .845), (.120, .815)), 2.7, 9), (((.026, .862), (.052, .800), (.076, .735)), 2.3, 10), (((.176, .985), (.140, .930), (.100, .905)), 2.0, 10), (((.203, .935), (.170, .880), (.140, .850)), 1.8, 10)): para(k[0], True, k[1], k[2] / 1000)
    for k in ((((.014, .900), (.070, .885), (.140, .900)), 2.8, 9), (((.020, .875), (.070, .840), (.130, .830)), 2.6, 10), (((.180, .970), (.140, .925), (.100, .915)), 1.8, 10)): para(k[0], False, k[1], k[2] / 1000)
    for pr in (True, False):
        for x, g_ in ((.066, .79), (.104, .755), (.151, .80), (.186, .765), (.214, .79)): para(((x, .672), (x * .995, .67 + (g_ - .67) * .5), (x * .985, g_)), pr, 1.7, .0135)
        for x in np.arange(.006, .172, .0135): para(((x, 1.043), (x * 1.01, 1.012), (x * 1.02, .972)), pr, 1.4, .0042)
    x = np.abs(V0[:, 0]); y = V0[:, 1]; wew = sm(0.055, 0.12, x); luz = 0.0025 + 0.0115 * sm(0.93, 0.68, y) * (0.35 + 0.65 * wew) + 0.003 * sm(1.00, 0.93, y) * sm(0.10, 0.20, x)
if CZ == "Spodenki": # luz w bok i do przodu od wygładzonego kierunku (przy brzegu nogawki normalna siatki skręca pod obrębienie — tylko w bok)
    from scipy.sparse import coo_matrix, diags
    e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (len(V0),) * 2).tocsr(); A.data[:] = 1; S = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A; K = Nv.copy()
    for _ in range(90): K = S @ K
    K /= np.linalg.norm(K, axis=1, keepdims=True) + 1e-9; b = 1 - sm(0.70, 0.75, V0[:, 1]); K = K * (1 - b[:, None]) + K * np.array([1, 0, 1]) * b[:, None]; K /= np.linalg.norm(K, axis=1, keepdims=True) + 1e-9; D = K * luz[:, None]
V1 = V0 + D + Nv * (h / 1000)[:, None]; np.savez(WY, V0=V0, V1=V1, I=I, H=h / 1000, D=D); l = np.linalg.norm(D, axis=1); print(CZ, "przesunięcie [mm]", (np.percentile(l, [5, 50, 95, 99.5]) * 1000).round(1), "fałdy [mm]", h.min().round(1), h.max().round(1))
