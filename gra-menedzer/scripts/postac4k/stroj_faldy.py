#!/usr/bin/env python3
# Fałdy stroju z symulacji (tkanina_symulacja.py) → mapa w układzie UV stroju i luźniejsza sylwetka siatki gry (grafika 4K, etap 5).
# Mapa: R, G nachylenie fałdy wzdłuż osi UV (0,5 = zero, zakres ±1), B zasłonięcie w bruzdach (0,5 = płasko). Sylwetka: przesunięcie każdego
# wierzchołka siatki gry wzdłuż normalnej [m] (gładka część opadnięcia tkaniny), zapisane w npz. Brzegi (obszycie) wygładzone.
# Użycie: python stroj_faldy.py <stroj.npz> <symulacja.npz> Koszulka|Spodenki <wyjście bez rozszerzenia> <szer> <wys> <u0,v0,u1,v1>
import sys, numpy as np
from PIL import Image
from scipy.sparse import coo_matrix, diags
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, distance_transform_edt
WE, SY, CZ, WY = sys.argv[1:5]; W, H = int(sys.argv[5]), int(sys.argv[6]); okno = [float(x) for x in sys.argv[7].split(",")]; d = np.load(WE); s = np.load(SY); V0, V1, I = s["V0"], s["V1"], s["I"]; n = len(V0)
e = np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A.data[:] = 1; S = diags(1 / np.maximum(1, np.asarray(A.sum(1)).ravel())) @ A; S = S * 0.6 + diags(np.full(n, 0.4))
def gladz(X, k):
    for _ in range(k): X = S @ X
    return X
def normalne(P):
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); N = np.zeros_like(P); [np.add.at(N, I[:, k], f) for k in range(3)]; return N / np.maximum(1e-9, np.linalg.norm(N, axis=1, keepdims=True))
# brzeg siatki: krawędzie z jednym trójkątem
k = np.sort(np.concatenate([I[:, [0, 1]], I[:, [1, 2]], I[:, [2, 0]]]), 1); u, c = np.unique(k[:, 0] * n + k[:, 1], return_counts=True); br = np.zeros(n, bool); b = u[c == 1]; br[b // n] = br[b % n] = True; od = cKDTree(V0[br]).query(V0)[0]
D = V1 - V0; Dl = gladz(D, 90); bw = np.clip((od - 0.006) / 0.03, 0, 1)[:, None]; bw = bw * bw * (3 - 2 * bw); D1 = Dl + (gladz(D, 4) - Dl) * bw; N0 = normalne(V0)
if (N0 * (V0 - V0.mean(0)))[:, [0, 2]].sum() < 0: N0 = -N0; zn = -1
else: zn = 1
B, Sf = V0 + Dl, V0 + D1; Nb, Ns = zn * normalne(gladz(B, 6)), zn * normalne(Sf); wk = ((gladz(Sf, 5) - Sf) * Nb).sum(1); print("przesunięcie gładkie wzdłuż normalnej [mm]: min/śr/maks", (np.percentile((Dl * N0).sum(1), [1, 50, 99]) * 1000).round(1), "wklęsłość", np.percentile(wk * 1000, [1, 99]).round(2))
# układ UV stroju: położenie spoczynkowe każdego piksela
P, T, Ig, Ng = d[CZ + "_P"], d[CZ + "_T"], d[CZ + "_I"], d[CZ + "_N"]; X, Y = (T[:, 0] - okno[0]) / (okno[2] - okno[0]) * W - 0.5, (T[:, 1] - okno[1]) / (okno[3] - okno[1]) * H - 0.5; Pm = np.zeros((H, W, 3), np.float32); m = np.zeros((H, W), bool)
# trójkąty rozciągnięte między wyspami UV (błędne szwy modelu) — poza mapą
kr = lambda Q, i, j: np.linalg.norm(Q[Ig[:, i]] - Q[Ig[:, j]], axis=1); st3 = np.max([kr(T, i, j) / np.maximum(1e-5, kr(P, i, j)) for i, j in ((0, 1), (1, 2), (2, 0))], 0); Ig = Ig[st3 < 3.5 * np.median(st3)]
for a, b_, c_ in Ig:
    x, y = X[[a, b_, c_]], Y[[a, b_, c_]]; x0, x1, y0, y1 = int(max(0, np.floor(x.min()))), int(min(W - 1, np.ceil(x.max()))), int(max(0, np.floor(y.min()))), int(min(H - 1, np.ceil(y.max()))); dd = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
    if x1 < x0 or y1 < y0 or abs(dd) < 1e-9: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); l0 = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / dd; l1 = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / dd; l2 = 1 - l0 - l1; q = (l0 > -0.01) & (l1 > -0.01) & (l2 > -0.01); Pm[gy[q], gx[q]] = l0[q, None] * P[a] + l1[q, None] * P[b_] + l2[q, None] * P[c_]; m[gy[q], gx[q]] = True
print("zajęte w oknie", m.mean().round(3)); _, (iy, ix) = distance_transform_edt(~m, return_indices=True); Pf = Pm[iy, ix]
# przeniesienie z siatki symulacji na piksele: 6 najbliższych wierzchołków
t = cKDTree(V0); r_, id_ = t.query(Pf.reshape(-1, 3), k=6, workers=-1); w = np.exp(-(r_ / 0.0028) ** 2) + 1e-9; w /= w.sum(1, keepdims=True); pz = lambda a: (a[id_] * (w[..., None] if a.ndim == 2 else w)).sum(1).reshape(H, W, *a.shape[1:])
ns, nb, ao = pz(Ns), pz(Nb), pz(wk); ns -= nb * ((ns * nb).sum(-1, keepdims=True) - 1)  # składowa styczna + 1·Nb
gl = lambda a: np.stack([gaussian_filter(a[..., k], 3) for k in range(3)], -1); Pg = gl(Pf); Tx, Ty = np.gradient(Pg, axis=1), np.gradient(Pg, axis=0); Tx /= np.maximum(1e-7, np.linalg.norm(Tx, axis=-1, keepdims=True)); Ty /= np.maximum(1e-7, np.linalg.norm(Ty, axis=-1, keepdims=True)); st = ns - nb * (ns * nb).sum(-1, keepdims=True)
nx, ny = (st * Tx).sum(-1), (st * Ty).sum(-1); o = np.stack([np.clip(nx, -1, 1) * 0.5 + 0.5, np.clip(ny, -1, 1) * 0.5 + 0.5, np.clip(0.5 - ao / 0.0016 * 0.5, 0, 1)], -1); o[..., 2] = gaussian_filter(o[..., 2], 1.5); print("nachylenie odch.", nx[m].std().round(3), ny[m].std().round(3))
Image.fromarray((np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8)).save(WY + ".png")
r2, i2 = t.query(P, k=8); w2 = np.exp(-(r2 / 0.006) ** 2) + 1e-9; w2 /= w2.sum(1, keepdims=True); pr = ((Dl * N0).sum(1)[i2] * w2).sum(1); np.savez(WY + ".npz", przes=pr.astype(np.float32)); print("siatka gry: przesunięcie [mm]", np.percentile(pr * 1000, [1, 50, 99]).round(1))
