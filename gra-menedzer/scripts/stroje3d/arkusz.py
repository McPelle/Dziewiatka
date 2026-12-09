#!/usr/bin/env python3
"""Arkusz zrzutów przed/po (studio strojów 3D): dla każdego scenariusza i kadru para „przed | po” z podpisem.
   python3 scripts/stroje3d/arkusz.py <katalog przed> <katalog po> <wyjście.png> [scenariusz ...] [--kadr piers,caly,rekawL]
Brak pliku „przed” (nowy scenariusz) — pole szare z napisem „brak”."""
import sys, os
from PIL import Image, ImageDraw, ImageFont
a = [x for x in sys.argv[1:] if not x.startswith("--")]
opt = dict(zip(sys.argv[1::1], sys.argv[2::1]))
przed, po, wyj, scen = a[0], a[1], a[2], a[3:]
kadry = (opt.get("--kadr") or "piers,caly").split(",")
if not scen: scen = sorted({f.rsplit("_", 1)[0] for f in os.listdir(po) if f.endswith(".png")})
W = 300
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 16)
except Exception: font = ImageFont.load_default()
wiersze = []
for s in scen:
  for k in kadry:
    pp = os.path.join(po, f"{s}_{k}.png")
    if not os.path.exists(pp): continue
    pare = []
    for kat in (przed, po):
      f = os.path.join(kat, f"{s}_{k}.png")
      if os.path.exists(f):
        im = Image.open(f).convert("RGB"); h = int(im.height * W / im.width); im = im.resize((W, h))
      else:
        im = Image.new("RGB", (W, int(W * 844 / 390)), (60, 60, 60)); ImageDraw.Draw(im).text((10, 10), "brak (nowy scenariusz)", fill="white", font=font)
      pare.append(im)
    h = max(i.height for i in pare) + 26
    r = Image.new("RGB", (2 * W + 10, h), (12, 14, 18)); d = ImageDraw.Draw(r)
    d.text((6, 4), f"{s} — {k}: PRZED | PO", fill=(255, 210, 80), font=font)
    r.paste(pare[0], (0, 26)); r.paste(pare[1], (W + 10, 26)); wiersze.append(r)
if not wiersze: sys.exit("brak zrzutów")
kol = 3; rz = [wiersze[i:i + kol] for i in range(0, len(wiersze), kol)]
Wt = kol * (2 * W + 20); Ht = sum(max(x.height for x in r) + 10 for r in rz)
out = Image.new("RGB", (Wt, Ht), (0, 0, 0)); y = 0
for r in rz:
  x = 0
  for c in r: out.paste(c, (x, y)); x += c.width + 10
  y += max(c.height for c in r) + 10
out.save(wyj); print(wyj, out.size)
