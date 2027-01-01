# Jednobarwna ikona Androida (kolor z tapety): płaska „9” z naszego logo — kształt białego lica, nie obrys całej bryły. Bryła ze złotym brzegiem zalewała oczko, a z wcięcia zostawała kreska (wyglądało to jak buźka).
#   from plaska9 import plaska9        plaska9() -> maska L 1024 × 1024 (1024 = 108 dp), znak w kole o promieniu 30 dp (bezpieczne: 33)
import json, os
from math import erf, sqrt
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

KSZTALT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "zrodlo", "ksztalty_4.json")


def plaska9(n=1024, zwez=6, promien=30.0, q=4):
    """zwez — o ile pikseli (z 1024) cofnąć brzeg: oczko i wcięcie są wtedy szersze i czytelne jeszcze w 48 px."""
    wn = next(w for w in json.load(open(KSZTALT))["warstwy"] if w["nazwa"] == "dziewiec")["wielokaty"]; P = [v for p in wn for v in p["zew"]]; x0, x1, y0, y1 = min(v[0] for v in P), max(v[0] for v in P), min(v[1] for v in P), max(v[1] for v in P)
    M = n * q; sk = 0.6 * M / (y1 - y0); f = lambda k: [((x - (x0 + x1) / 2) * sk + M / 2, (y - (y0 + y1) / 2) * sk + M / 2) for x, y in k]; m = Image.new("L", (M, M)); d = ImageDraw.Draw(m)
    for p in wn:
        d.polygon(f(p["zew"]), fill=255)
        for h in p["dziury"]: d.polygon(f(h), fill=0)
    s = zwez * q * 1.25; prog = 0.5 * (1 + erf(zwez * q / s / sqrt(2))); m = m.filter(ImageFilter.GaussianBlur(s)).point(lambda v: 255 if v > 255 * prog else 0).filter(ImageFilter.GaussianBlur(q * 0.8))  # rozmycie i próg cofają brzeg i lekko zaokrąglają rogi
    y, x = np.where(np.asarray(m) > 120); pkt = np.stack([x[::97], y[::97]], 1).astype(float); c = np.array([(x.min() + x.max()) / 2, (y.min() + y.max()) / 2])  # środek najmniejszego koła: znak równo od każdego brzegu maski
    for k in range(4000): o = pkt - c; r = np.hypot(*o.T); i = r.argmax(); c += o[i] * (0.5 / (k + 2))
    z = promien / 108 * M / np.hypot(*(pkt - c).T).max(); return m.transform((M, M), Image.Transform.AFFINE, (1 / z, 0, c[0] - M / 2 / z, 0, 1 / z, c[1] - M / 2 / z), Image.Resampling.BICUBIC).resize((n, n), Image.LANCZOS)
