#!/usr/bin/env python3
"""Arkusz porównawczy twarzy w meczu: każda emocja przed | po (kadr twarzy ze zrzutu iPhone 390x844 @2x),
portrety z gry obok modelu meczowego, plan ogólny i średni (LOD). Wejście: <scratch>/twarze_mecz/wyniki.json.
    python3 scripts/twarze-mecz/arkusz.py [katalog]
Wynik: <katalog>/arkusz_emocje.png, arkusz_osoby.png, arkusz_lod.png."""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

SCR = os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad")
K = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("TWARZE_MECZ_TMP", os.path.join(SCR, "twarze_mecz"))
W = json.load(open(os.path.join(K, "wyniki.json")))
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
fnt, fntB = ImageFont.truetype(F, 22), ImageFont.truetype(F.replace("Sans.ttf", "Sans-Bold.ttf"), 26)

GLOWY = {}  # plik zrzutu → położenie głowy na ekranie (z podglądu: x, y, h — ułamki kadru)
for _w in W.get("wyniki", {}).values():
    for _z in _w.get("zrzuty", []):
        if _z.get("glowa"): GLOWY[_z["plik"]] = _z["glowa"]

def kadr(plik, w=520, h=600):
    """Wycinek wokół twarzy (głowa i barki) ze zrzutu 780x1688 px — pozycja głowy z podglądu (kadr jak w meczu)."""
    if not os.path.exists(plik): return Image.new("RGB", (w, h), "#222")
    im = Image.open(plik).convert("RGB"); X, Y = im.size
    g = GLOWY.get(plik)
    if g:
        ch = int(g["h"] * Y * 2.4); cw = int(ch * w / h)  # wysokość kadru: ok. 2,4 wysokości głowy (głowa, szyja, barki); h — 0,25 m w ułamku ekranu (NDC/2·2)
        x0, y0 = int(g["x"] * X - cw / 2), int(g["y"] * Y - ch * 0.42)
    else:
        cw, ch = int(X * 0.86), int(X * 0.86 * h / w); x0, y0 = (X - cw) // 2, int(Y * 0.5 - ch * 0.62)
    return im.crop((x0, y0, x0 + cw, y0 + ch)).resize((w, h), Image.LANCZOS)

def emocje():
    em = W["emocje"]; cw, ch, pad, hd = 520, 600, 16, 70
    cols = 2; iw = pad + (cw * 2 + pad) * cols + pad * (cols - 1)
    rows = (len(em) + cols - 1) // cols
    A = Image.new("RGB", (iw + pad, 90 + rows * (ch + hd + pad)), "#0c1118"); d = ImageDraw.Draw(A)
    d.text((pad, 24), "Twarze w meczu — zbliżenia TV (iPhone 390×844 @2x): PRZED | PO", fill="#e8eef6", font=fntB)
    for n, e in enumerate(em):
        c, r = n % cols, n // cols
        x = pad + c * (cw * 2 + pad * 2); y = 90 + r * (ch + hd + pad)
        d.text((x, y + 6), e["opis"], fill="#ffd400", font=fnt)
        d.text((x, y + 36), f"przed: {e['przed']}   po: {e['po']}", fill="#9fb0c4", font=fnt)
        for k, war in enumerate(["przed", "po"]):
            A.paste(kadr(os.path.join(K, war, e["plik"] + ".png"), cw, ch), (x + k * cw, y + hd))
            d.text((x + k * cw + 10, y + hd + 8), war.upper(), fill="#ffffff" if war == "po" else "#ff8a80", font=fntB)
    A.save(os.path.join(K, "arkusz_emocje.png")); print(os.path.join(K, "arkusz_emocje.png"))

def osoby():
    os_ = W["wyniki"].get("po", {}).get("osoby") or []
    if not os_: return
    # portret z gry (góra) | model meczowy w ujęciu neutralnym w kadrze meczu: przed | po — to samo DNA
    neu = {w: {e["osoba"]: e["plik"] for e in W["wyniki"].get(w, {}).get("neutralne", [])} for w in ("przed", "po")}
    for w in neu:
        for e in W["wyniki"].get(w, {}).get("neutralne", []):
            if e.get("glowa"): GLOWY[e["plik"]] = e["glowa"]
    cw, ch, pad = 360, 420, 16
    rz = [("portret w grze", None), ("PRZED — model meczowy", "przed"), ("PO — model meczowy", "po")]
    A = Image.new("RGB", (pad + len(os_) * (cw + pad), 90 + len(rz) * (ch + 44) + 30), "#0c1118"); d = ImageDraw.Draw(A)
    d.text((pad, 24), "Spójność: portret w grze ↔ model meczowy w kadrze zbliżenia (ujęcie neutralne) — to samo DNA", fill="#e8eef6", font=fntB)
    for r, (opis, w) in enumerate(rz):
        y = 90 + r * (ch + 44)
        d.text((pad, y), opis, fill="#ff8a80" if w == "przed" else "#ffffff", font=fnt)
        for i, n in enumerate(os_):
            x = pad + i * (cw + pad)
            if w is None:
                pp = os.path.join(K, "po", f"portret_{i}.jpg")
                if os.path.exists(pp): A.paste(Image.open(pp).convert("RGB").resize((cw, ch)), (x, y + 32))
            elif i in neu[w]: A.paste(kadr(neu[w][i], cw, ch), (x, y + 32))
    for i, n in enumerate(os_): d.text((pad + i * (cw + pad), 90 + len(rz) * (ch + 44)), n, fill="#ffd400", font=fnt)
    A.save(os.path.join(K, "arkusz_osoby.png")); print(os.path.join(K, "arkusz_osoby.png"))

def lod():
    pad = 16; th = 844
    pl = [(w, n) for w in ["przed", "po"] for n in ["lod_plan_ogolny", "lod_plan_sredni"]]
    A = Image.new("RGB", (pad + len(pl) * (390 + pad), 90 + th + 150), "#0c1118"); d = ImageDraw.Draw(A)
    d.text((pad, 24), "LOD: plan ogólny i średni (22 zawodników) — koszt klatki", fill="#e8eef6", font=fntB)
    for i, (w, n) in enumerate(pl):
        x = pad + i * (390 + pad); f = os.path.join(K, w, n + ".png")
        if os.path.exists(f): A.paste(Image.open(f).convert("RGB").resize((390, th)), (x, 90))
        r = W["wyniki"].get(w, {}).get("ogolna" if "ogolny" in n else "srednia") or {}
        d.text((x, 90 + th + 8), f"{w} — {'ogólny' if 'ogolny' in n else 'średni'}", fill="#ffd400", font=fnt)
        d.text((x, 90 + th + 38), f"p50 {r.get('p50', 0):.1f} ms, śr. {r.get('sr', 0):.1f} ms", fill="#dfe8f2", font=fnt)
        d.text((x, 90 + th + 68), f"LOD {r.get('lod')}  twarze {r.get('msTwarzyNaKlatke', 0):.2f} ms", fill="#9fb0c4", font=fnt)
        d.text((x, 90 + th + 98), f"trójkąty {r.get('trojkaty', 0)}", fill="#9fb0c4", font=fnt)
    A.save(os.path.join(K, "arkusz_lod.png")); print(os.path.join(K, "arkusz_lod.png"))

emocje(); osoby(); lod()
