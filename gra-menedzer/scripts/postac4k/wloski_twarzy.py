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
    """łuk brwi: u nasady nosa włoski w górę, dalej dolne ku grzbietowi łuku, górne opadają na nie; ogon wzdłuż osi. Gęstość gaśnie ku brzegom, bez ostrej ramki."""
    w, h = 1024, 256; A = Image.new("L", (w * K, h * K), 0); J = Image.new("L", (w * K, h * K), 128); d, dj = ImageDraw.Draw(A), ImageDraw.Draw(J)
    gest, grub, chaos = [(1500, 0.92, 5), (2100, 1.12, 6), (1450, 0.8, 5), (1000, 0.88, 9)][typ]; px = w / 1.12  # u −0,06 … 1,06
    ob = lambda u: grub * 0.5 * np.interp(u, [-0.03, 0.03, 0.12, 0.3, 0.55, 0.8, 1.0], [0.42, 0.74, 0.95, 1.0, 0.84, 0.52, 0.16]); dziury = [(r.uniform(0.2, 0.8), r.uniform(0.012, 0.03)) for _ in range(3)] if typ == 3 else []
    lista = []
    while len(lista) < gest:
        u, t = r.uniform(-0.03, 0.97), np.clip(r.normal(0, 0.46), -1.15, 1.15)
        if r.random() > np.interp(u, [-0.03, 0.05, 0.16, 0.8, 0.97], [0.12, 0.5, 1, 1, 0.55]): continue
        if any(abs(u - a) < b and r.random() < 0.75 for a, b in dziury): continue
        lista.append((u, t))
    lista.sort(key=lambda q: -q[0] + r.normal(0, 0.05))  # włoski bliżej nosa leżą na dalszych
    for u, t in lista:
        gd = 0.5 + 0.5 * math.tanh(t * 2.2); dolne, gorne = np.interp(u, [0, 0.07, 0.18, 0.4, 0.7, 1.0], [80, 62, 40, 26, 14, 2]), np.interp(u, [0, 0.07, 0.18, 0.4, 0.7, 1.0], [68, 40, 12, -7, -14, -12])
        kat = dolne * (1 - gd) + gorne * gd + r.normal(0, chaos); dl = np.interp(u, [0, 0.15, 0.6, 1.0], [62, 96, 112, 70]) * r.uniform(0.7, 1.12)
        y = h / 2 - t * ob(u) * h * 0.4 + math.sin(math.radians(kat)) * dl * 0.45
        wlosek(d, dj, (u + 0.06) * px, y, math.radians(kat), dl, r.uniform(0.9, 1.6), math.radians(r.normal(-9, 6)), int(np.clip(r.normal(128, 17), 70, 190)), int(r.uniform(95, 190) * np.interp(u, [0, 0.12], [0.7, 1]) * np.interp(abs(t), [0.4, 1.1], [1, 0.62])))
    A, J = A.resize((w, h), Image.LANCZOS), J.resize((w, h), Image.LANCZOS); a = np.asarray(A).astype(float) / 255
    uu = np.arange(w) / px - 0.06; e = np.array([max(1e-3, ob(u)) for u in uu]); yy = (h / 2 - np.arange(h)[:, None]) / (h * 0.4); pod = np.exp(-(np.abs(yy) / (e[None] * 0.8)) ** 2.4) * np.clip((uu + 0.03) / 0.13, 0, 1) ** 1.3 * np.clip((1.0 - uu) / 0.2, 0, 1)
    pod = np.asarray(Image.fromarray((pod * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(11))).astype(float) / 255 * (0.62 if typ == 3 else 1); br = np.clip((h / 2 - np.abs(np.arange(h) - h / 2)) / 14, 0, 1)[:, None]
    return np.stack([a * br, np.asarray(J) / 255.0, pod * br], -1)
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
