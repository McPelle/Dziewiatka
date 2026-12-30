#!/usr/bin/env python3
# Atlas pasm włosów postaci 4K (grafika 4K, etap 4): sześć kolumn jak w wlosy/karty.ts (KOL) — 0 cienkie proste, 1 pasma (kępki zbiegające się ku
# końcom), 2 fale, 3 loki, 4 warkocz, 5 dredy. Pojedyncze włosy ok. 0,1 mm, bez pełnego podkładu — brzeg karty to włosy, nie krawędź wstążki.
# RGBA: R jasność włosa, G głębia w paśmie (0 spód, 1 wierzch), B numer włosa (przesunięcie połysku), A pokrycie. Oś Y: nasada u góry obrazu
# (karty.ts: v = 1 przy nasadzie), końcówka na dole. Własny generator, bez zdjęć. Użycie: python wlosy_atlas.py <plik.png> [bok]
import sys, math
import numpy as np
from PIL import Image, ImageDraw
N = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; SS = 3; W6 = N / 6; r = np.random.default_rng(4242)
R = Image.new("L", (N * SS, N * SS), 120); G = Image.new("L", (N * SS, N * SS), 0); B = Image.new("L", (N * SS, N * SS), 128); A = Image.new("L", (N * SS, N * SS), 0); D = [ImageDraw.Draw(x) for x in (R, G, B, A)]
def wlos(kol, xs, gr, jas, gl, nr, dl=1.0, alfa=255):
    """xs(t) → położenie w kolumnie 0..1; t = 0 nasada; rysowane od nasady"""
    n = 120 if kol == 3 else 46; pop = None
    for i in range(n + 1):
        t = i / n
        if t > dl: break
        x = (kol + xs(t)) * W6 * SS; y = (1 - t) * N * SS
        if pop is not None:
            g = max(1.0, gr * SS * (1 - 0.6 * max(0, (t / dl - 0.55) / 0.45) ** 1.5)); br = min(1.0, min(xs(t), 1 - xs(t)) / 0.05); a = int(alfa * max(0, br))
            if a > 8:
                s = [pop, (x, y)]; w = max(1, int(round(g))); D[0].line(s, fill=jas, width=w); D[1].line(s, fill=gl, width=w); D[2].line(s, fill=nr, width=w); D[3].line(s, fill=a, width=w)
        pop = (x, y)
def losuj(k, ile): return int(np.clip(r.normal(150, 34), 60, 245)), int(60 + 195 * k / ile), int(r.integers(0, 256)), r.uniform(1.0, 1.9)
s6 = 2048 / N
# 0 — cienkie proste
ile = 210
for k in range(ile):
    j, g, n, w = losuj(k, ile); x0, dr, fz, am = r.uniform(0.04, 0.96), r.normal(0, 0.05), r.uniform(0, 6.3), r.uniform(0.002, 0.008); wlos(0, lambda t: x0 + dr * t * t + am * math.sin(t * 5 + fz), w / s6, j, g, n, r.uniform(0.72, 1.0) if r.random() < 0.7 else r.uniform(0.3, 0.8))
# 1 — pasma: kępki zbiegające się ku końcom (tekstura krótkich fryzur)
kep = [(0.12 + 0.105 * i + r.normal(0, 0.015), r.normal(0, 0.05), r.uniform(0.74, 1.0)) for i in range(8)]; ile = 230
for k in range(ile):
    j, g, n, w = losuj(k, ile); c, od, dl = kep[r.integers(0, 8)]; o = r.normal(0, 0.055); zb = r.uniform(0.75, 1.05); fz = r.uniform(0, 6.3); wlos(1, lambda t: c + o * (1 - zb * t ** 1.6) + od * t * t + 0.004 * math.sin(t * 7 + fz), w / s6, j, g, n, dl * r.uniform(0.86, 1.0) if r.random() < 0.85 else r.uniform(0.35, 0.8))
# 2 — fale: wspólny rytm pasm z lekkim rozrzutem fazy
ile = 210
for k in range(ile):
    j, g, n, w = losuj(k, ile); x0 = r.uniform(0.1, 0.9); fz = x0 * 2.2 + r.normal(0, 0.22); am = 0.06 * r.uniform(0.8, 1.2); dr = r.normal(0, 0.03); wlos(2, lambda t: x0 + am * math.sin(t * 11.5 + fz) * (0.3 + 0.7 * min(1, t * 3)) + dr * t, w / s6, j, g, n, r.uniform(0.7, 1.0))
# 3 — loki: sprężynki (kilkanaście włosów w jednej fazie), każda sprężynka z cieniem w skręcie
spr = [(0.09 + 0.082 * i + r.normal(0, 0.012), r.uniform(0, 6.3), r.uniform(36, 58), r.uniform(0.034, 0.05)) for i in range(11)]; ile = 330
for k in range(ile):
    j, g, n, w = losuj(k, ile); c, fz, cz, am = spr[r.integers(0, 11)]; f2 = r.normal(0, 0.3); a2 = am * r.uniform(0.7, 1.1); o = r.normal(0, 0.012); wlos(3, lambda t: c + o + a2 * math.sin(t * cz + fz + f2) + 0.01 * math.sin(t * 7 + fz), w / s6, j, g, n, r.uniform(0.75, 1.0))
# 4 — warkocz: zachodzące ogniwa splotu
for s in range(11):
    yc = (s + 0.5) / 11; st = 1 if s % 2 else -1
    for k in range(60):
        o = r.normal(0, 0.03); j = int(np.clip(r.normal(150, 40), 50, 240)); w = int(max(1, r.uniform(1.0, 1.9) / s6 * SS)); pts = []
        for i in range(13):
            t = i / 12; x = 0.5 - st * 0.36 + st * 0.72 * t + o; y = yc - 0.075 + 0.15 * t * t + 0.03 * math.sin(t * 3.14) + o * 0.7; pts.append(((4 + x) * W6 * SS, y * N * SS))
        D[0].line(pts, fill=j, width=w); D[1].line(pts, fill=int(110 + 145 * k / 60), width=w); D[2].line(pts, fill=int(r.integers(0, 256)), width=w); D[3].line(pts, fill=int(r.uniform(170, 255)), width=w)
# 5 — dredy: zbite, skręcone sznury z odstającymi włoskami
for c in (0.2, 0.5, 0.8):
    for k in range(150):
        fz, am = r.uniform(0, 6.3), r.uniform(0.02, 0.085); j = int(np.clip(r.normal(135, 30), 50, 220)); wlos(5, lambda t: c + am * math.sin(t * 40 + fz) * (0.9 + 0.1 * math.sin(t * 90 + fz)), r.uniform(1.3, 2.4) / s6, j, int(60 + 195 * k / 150), int(r.integers(0, 256)), 1.0)
o = np.stack([np.asarray(x.resize((N, N), Image.LANCZOS)) for x in (R, G, B, A)], -1)
# barwa pod pustym pikselem = średnia sąsiednich włosów (mipmapy bez ciemnej obwódki)
a = o[..., 3:].astype(float) / 255; acc, wag = o[..., :3] * a, a.copy()
from PIL import ImageFilter
b3 = np.stack([np.asarray(Image.fromarray((acc[..., k]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(float) for k in range(3)], -1); bw = np.asarray(Image.fromarray((wag[..., 0] * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(float)[..., None] / 255
tlo = np.where(bw > 0.02, b3 / np.maximum(bw, 0.02), np.array([140.0, 128.0, 128.0])); o = o.astype(float); o[..., :3] = o[..., :3] * np.clip(a * 1.6, 0, 1) + tlo * (1 - np.clip(a * 1.6, 0, 1))
Image.fromarray(np.clip(o[::-1], 0, 255).astype(np.uint8), "RGBA").save(sys.argv[1]); print("atlas", N, "pokrycie kolumn", [round(float(a[:, int(k * W6):int((k + 1) * W6)].mean()), 2) for k in range(6)])
