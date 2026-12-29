#!/usr/bin/env python3
# Włoski twarzy postaci 4K (grafika 4K, etap 3): brwi i zarost z pojedynczych włosków, rysowane wektorowo — własny generator, bez zdjęć.
# Obraz 1024 × 1536: cztery brwi po 1024 × 256 (0 zwykła, 1 gęsta, 2 wąska, 3 rzadka i nierówna; oś X od nasady nosa do ogona, oś Y od dołu do góry
# odwrócona jak w obrazie), pod nimi dwa kafle 512 × 512: krótki zarost (kilka dni) i broda. R pokrycie, G jasność włoska, B miękki podkład (cień nasad).
# Użycie: python wloski_twarzy.py <plik.png>
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
K = 3; r = np.random.default_rng(11)
def wlosek(d, dj, x, y, kat, dl, gr, zg, j, sila=255, kroki=7):
    """włosek: łuk zwężający się ku czubkowi, malowany od nasady"""
    pts = [(x, y)]; a = kat
    for k in range(kroki): a += zg / kroki; pts.append((pts[-1][0] + math.cos(a) * dl / kroki, pts[-1][1] - math.sin(a) * dl / kroki))
    for k in range(kroki):
        g = max(1, int(round(gr * K * (1 - 0.75 * (k / kroki) ** 1.5)))); s = [(q[0] * K, q[1] * K) for q in pts[k:k + 2]]; d.line(s, fill=int(sila * (1 - 0.35 * k / kroki)), width=g); dj.line(s, fill=j, width=g)
def brew(typ):
    w, h = 1024, 256; A = Image.new("L", (w * K, h * K), 0); J = Image.new("L", (w * K, h * K), 128); d, dj = ImageDraw.Draw(A), ImageDraw.Draw(J)
    gest, grub, chaos = [(900, 1.0, 0.16), (1300, 1.22, 0.2), (640, 0.66, 0.12), (520, 0.95, 0.32)][typ]; px = w / 1.12  # u −0,06 … 1,06
    ob = lambda u: grub * 0.5 * np.interp(u, [-0.02, 0.05, 0.2, 0.5, 0.78, 1.0], [0.52, 0.84, 1.0, 0.86, 0.5, 0.14]); dziury = [(r.uniform(0.2, 0.8), r.uniform(0.015, 0.035)) for _ in range(3)] if typ == 3 else []
    lista = []
    while len(lista) < gest:
        u, t = r.uniform(-0.01, 0.97), r.uniform(-1, 1)
        if any(abs(u - a) < b and r.random() < 0.8 for a, b in dziury): continue
        lista.append((u, t))
    lista.sort(key=lambda q: -q[0] + r.normal(0, 0.05))  # włoski bliżej nosa leżą na dalszych
    for u, t in lista:
        kat = np.interp(u, [0, 0.08, 0.22, 0.45, 0.7, 1.0], [84, 66, 44, 25, 7, -14]) - 24 * max(0, t) * np.interp(u, [0, 0.2], [0.1, 1]) + 12 * max(0, -t) + r.normal(0, 60 * chaos)
        dl = np.interp(u, [0, 0.15, 0.6, 1.0], [58, 98, 104, 66]) * r.uniform(0.7, 1.15) * (0.75 + 0.25 * grub); y = h / 2 - t * ob(u) * h * 0.44 + math.sin(math.radians(kat)) * dl * 0.4
        wlosek(d, dj, (u + 0.06) * px, y, math.radians(kat), dl, r.uniform(1.0, 1.9), math.radians(r.normal(-14, 9)), int(np.clip(r.normal(128, 38), 30, 240)), int(r.uniform(105, 235) * np.interp(u, [0, 0.12], [0.62, 1])))
    A, J = A.resize((w, h), Image.LANCZOS), J.resize((w, h), Image.LANCZOS); a = np.asarray(A).astype(float) / 255
    uu = np.arange(w) / px - 0.06; e = np.array([max(1e-3, ob(u)) for u in uu]); yy = (h / 2 - np.arange(h)[:, None]) / (h * 0.44); pod = np.clip(1.15 - np.abs(yy) / e[None], 0, 1) * np.clip((uu + 0.02) / 0.07, 0, 1) * np.clip((1.0 - uu) / 0.16, 0, 1)
    pod = np.asarray(Image.fromarray((pod * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(float) / 255 * (0.62 if typ == 3 else 1)
    return np.stack([a, np.asarray(J) / 255.0, pod], -1)
def kafel(broda):
    n = 512; A = Image.new("L", (n * K, n * K), 0); J = Image.new("L", (n * K, n * K), 128); d, dj = ImageDraw.Draw(A), ImageDraw.Draw(J); ile = 2600 if broda else 1500  # kafel 18 mm
    for _ in range(ile):
        x, y = r.uniform(0, n), r.uniform(0, n); kat = math.radians(-90 + r.normal(0, 17 if broda else 26)); dl = r.uniform(70, 150) if broda else r.uniform(12, 30); gr = r.uniform(1.8, 3.0) if broda else r.uniform(1.9, 3.2); zg = math.radians(r.normal(0, 26 if broda else 10)); j = int(np.clip(r.normal(128, 40), 30, 240)); s = int(r.uniform(150, 255))
        for ox in (-n, 0, n):
            for oy in (-n, 0, n):
                if -160 < x + ox < n + 160 and -160 < y + oy < n + 160: wlosek(d, dj, x + ox, y + oy, kat, dl, gr, zg, j, s, 6 if broda else 3)
    a = np.asarray(A.resize((n, n), Image.LANCZOS)).astype(float) / 255; b = np.asarray(Image.fromarray((np.tile(a, (3, 3)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float)[n:2 * n, n:2 * n] / 255
    return np.stack([a, np.asarray(J.resize((n, n), Image.LANCZOS)) / 255.0, b], -1)
o = np.concatenate([brew(k) for k in range(4)] + [np.concatenate([kafel(False), kafel(True)], 1)], 0); Image.fromarray((np.clip(o, 0, 1) * 255 + 0.5).astype(np.uint8)).save(sys.argv[1]); print(o.shape, "pokrycie brwi", [round(float(o[k * 256:(k + 1) * 256, :, 0].mean()), 3) for k in range(4)], "zarost", o[1024:, :512, 0].mean().round(3), o[1024:, 512:, 0].mean().round(3))
