# Arkusz porównawczy kompletów (wejście: JSON z arkusz_eksport.ts) — dla każdego klubu barwy, 3 komplety z pola i 3 bramkarskie.
# python3 -I scripts/stroje-audyt/arkusz.py kluby.json arkusz.png
import json, sys
from PIL import Image, ImageDraw, ImageFont
L = json.load(open(sys.argv[1])); WY = sys.argv[2]
try: F = ImageFont.truetype("DejaVuSans.ttf", 13); FB = ImageFont.truetype("DejaVuSans-Bold.ttf", 14); FM = ImageFont.truetype("DejaVuSans.ttf", 10)
except Exception: F = FB = FM = ImageFont.load_default()
HX = 70 if any(c.get("herb") for c in L) else 0  # kolumna oryginalnego herbu
KW, KH = 64, 104; KOL = 2; RW = HX + 160 + 6 * (KW + 8) + 20; RH = KH + 34
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def kit(im, x, y, k, br):
    d = ImageDraw.Draw(im); b, a = rgb(k["baza"]), rgb(k["dodatek"]); w = k.get("wzorSvg") or k["wzor"]
    sp, gt = rgb(k.get("spodenki") or (k["baza"] if br else k["dodatek"])), rgb(k.get("getry") or k["baza"])
    m = Image.new("L", (KW, 62), 0); md = ImageDraw.Draw(m)
    md.polygon([(14, 0), (50, 0), (64, 12), (56, 24), (50, 18), (50, 62), (14, 62), (14, 18), (8, 24), (0, 12)], fill=255)
    t = Image.new("RGB", (KW, 62), b); td = ImageDraw.Draw(t)
    if w == "pasy": [td.rectangle([x0, 0, x0 + 5, 62], fill=a) for x0 in range(17, 50, 10)]
    elif w == "poziome": [td.rectangle([0, y0, 64, y0 + 6], fill=a) for y0 in range(14, 62, 13)]
    elif w == "polowki": td.rectangle([32, 0, 64, 62], fill=a)
    elif w == "szachownica": [td.rectangle([14 + c * 6, r * 6, 20 + c * 6, r * 6 + 6], fill=a) for r in range(11) for c in range(6) if (r + c) % 2]
    elif w == "szarfa": td.polygon([(14, 0), (24, 0), (52, 62), (42, 62)], fill=a)
    elif w == "prazki": [td.line([x0, 0, x0, 62], fill=a) for x0 in range(17, 50, 5)]
    elif w == "gradient": [td.line([0, y0, 64, y0], fill=tuple(int(b[i] + (a[i] - b[i]) * (y0 - 30) / 32) for i in range(3))) for y0 in range(30, 62)]
    elif w == "tonalny": [td.rectangle([x0, 0, x0 + 5, 62], fill=tuple(int(c * 0.9) for c in b)) for x0 in (20, 38)]
    if w == "rekaw" or w == "polowki": td.polygon([(0, 12), (14, 0), (14, 18), (8, 24)], fill=a); td.polygon([(64, 12), (50, 0), (50, 18), (56, 24)], fill=a)
    td.polygon([(24, 0), (32, 7), (40, 0)], fill=a)
    im.paste(t, (x, y), m); d.line([(x + 14, y), (x + 24, y), (x + 32, y + 7), (x + 40, y), (x + 50, y)], fill=(0, 0, 0), width=1)
    d.rectangle([x + 14, y + 63, x + 50, y + 78], fill=sp, outline=(30, 30, 30)); d.rectangle([x + 17, y + 80, x + 28, y + 96], fill=gt, outline=(30, 30, 30)); d.rectangle([x + 36, y + 80, x + 47, y + 96], fill=gt, outline=(30, 30, 30))
    d.text((x + KW / 2, y + KH - 2), k["nazwa"].replace("Bramkarski ", "BR "), fill=(220, 225, 232), font=FM, anchor="mt")
wiersze = (len(L) + KOL - 1) // KOL
im = Image.new("RGB", (KOL * RW, 40 + wiersze * RH), (14, 20, 30)); d = ImageDraw.Draw(im)
TYT = sys.argv[3] if len(sys.argv) > 3 else f"Stroje — {len(L)} losowych klubów"
d.text((12, 12), f"{TYT} (Domowy, Wyjazdowy, Trzeci | Bramkarski 1–3)", fill=(255, 206, 71), font=FB)
for i, c in enumerate(L):
    x, y = (i % KOL) * RW + 10, 40 + (i // KOL) * RH
    if c.get("herb"):
        try:
            h = Image.open(c["herb"]).convert("RGBA"); h.thumbnail((62, 62)); im.paste(h, (x + (62 - h.width) // 2, y + 20), h)
        except Exception: pass
    if HX: x += HX
    d.text((x, y + 4), c["klub"][:22], fill=(240, 240, 240), font=FB); d.text((x, y + 24), (c.get("liga") or "")[:24], fill=(150, 160, 175), font=FM)
    for j, b in enumerate(c["barwy"]): d.rectangle([x + j * 22, y + 42, x + j * 22 + 18, y + 60], fill=rgb(b), outline=(90, 90, 90))
    if c.get("opis"): d.text((x, y + 80), c["opis"].split(";")[0][:28], fill=(120, 200, 150), font=FM)
    d.text((x, y + 66), "barwy: " + {"dane": "z danych", "herb": "z herbu", "stroje": "ze strojów", "inne": "zgadywane"}.get(c.get("zrodlo"), c.get("zrodlo", "")), fill=(150, 160, 175), font=FM)
    for j, k in enumerate(c["pole"] + c["bramkarz"]): kit(im, x + 150 + j * (KW + 8) + (10 if j >= 3 else 0), y + 4, k, j >= 3)
im.save(WY); print("zapisano", WY, im.size)
