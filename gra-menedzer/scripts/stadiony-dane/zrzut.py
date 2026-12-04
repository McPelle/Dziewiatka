#!/usr/bin/env python3
"""Podgląd danych obiektu klubu z lotu ptaka (PNG) — to, z czego gra rysuje stadion 2D i 3D: otoczenie z pamięci .cache/raw
(budynki, drogi, tory, drzewa, lasy, wody, boiska obok), boisko i trybuny z dane/obiekty.json (te same boki i dachy, które
trafiają do src/data/stadionyOsm.ts). Służy do porównań „przed/po” bez budowania gry.

  python3 scripts/stadiony-dane/zrzut.py <katalog_wyjścia> "Klub A" "Klub B" … [--obiekty plik.json] [--raw katalog] [--sufiks _przed]
"""
import argparse, hashlib, json, os, sys
from PIL import Image, ImageDraw, ImageFont

TU = os.path.dirname(os.path.abspath(__file__))
ST = os.path.join(TU, "..", "stadiony")
S = 1.6  # px/m; obraz 900×700 ≈ 560×440 m
WI, HI = 900, 700
KOL_B = {"house": (205, 187, 165), "detached": (205, 187, 165), "apartments": (185, 189, 198), "church": (221, 208, 173), "roof": (150, 156, 164),
         "grandstand": (90, 96, 110), "stadium": (90, 96, 110)}


def rysuj(nazwa, ob, raw_dir, wyj, sufiks):
    o = ob.get(nazwa)
    p = os.path.join(raw_dir, hashlib.md5(nazwa.encode()).hexdigest()[:12] + ".json")
    d = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None
    im = Image.new("RGB", (WI, HI), (46, 94, 51)); g = ImageDraw.Draw(im)
    P = lambda x, z: (WI / 2 + x * S, HI / 2 + z * S)
    try: f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    except OSError: f = ImageFont.load_default()
    if d:
        for u in d["uz"]: g.polygon([P(*q) for q in u["p"]], fill=(120, 160, 95) if u["u"] in ("meadow", "grass", "farmland") else (150, 150, 140))
        for l in d["las"]: g.polygon([P(*q) for q in l["p"]], fill=(36, 80, 42))
        for w in d["woda"]: g.polygon([P(*q) for q in w["p"]], fill=(63, 127, 182))
        for r in d["rzeka"]: g.line([P(*q) for q in r["p"]], fill=(63, 127, 182), width=3)
        for pk in d["park"]: g.polygon([P(*q) for q in pk["p"]], fill=(85, 89, 95))
        for dr in d["dr"]: g.line([P(*q) for q in dr["p"]], fill=(74, 78, 84) if dr["h"] not in ("footway", "path", "track") else (200, 192, 170), width=7 if dr["h"] in ("primary", "secondary", "tertiary") else 4)
        for t in d["tor"]: g.line([P(*q) for q in t["p"]], fill=(91, 79, 69), width=4)
        for b in d["bo"]: g.polygon([P(*q) for q in b["p"]], fill=(47, 154, 76) if b["l"] == "pitch" else (181, 72, 60), outline=(230, 245, 230))
        for b in d["b"]: g.polygon([P(*q) for q in b["p"]], fill=KOL_B.get(b["t"], (180, 182, 188)), outline=(50, 50, 50))
        for t in d["drz"]:
            if "p" in t: x, y = P(*t["p"]); g.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(28, 70, 34))
    opis = [nazwa + sufiks]
    if o and o.get("boisko"):
        L, W = o["boisko"]["dl"], o["boisko"]["sz"]
        g.rectangle([P(-L / 2, -W / 2), P(L / 2, W / 2)], fill=(47, 154, 76), outline=(240, 250, 240), width=2)
        g.line([P(0, -W / 2), P(0, W / 2)], fill=(240, 250, 240), width=1)
        for t in o.get("trybuny") or []:
            dd = max(0.15, min(1, t["d"])); gl = 14
            kol = (200, 40, 40) if not t.get("dach") else (230, 236, 240)
            if t["bok"] in ("S", "N"):
                z0 = W / 2 + 2 if t["bok"] == "S" else -W / 2 - 2 - gl
                g.rectangle([P(-L * dd / 2, z0), P(L * dd / 2, z0 + gl)], fill=kol, outline=(20, 20, 20))
            else:
                x0 = -L / 2 - 2 - gl if t["bok"] == "W" else L / 2 + 2
                g.rectangle([P(x0, -W * dd / 2), P(x0 + gl, W * dd / 2)], fill=kol, outline=(20, 20, 20))
        opis.append(f"boisko {L}×{W} m · typ: {o.get('typ')} · trybuny: {', '.join(t['bok'] + (' (dach)' if t.get('dach') else '') for t in o.get('trybuny') or []) or 'brak w OSM'}")
    else:
        opis.append("brak obiektu w danych" if not o else "obiekt z profilu (boiska brak na mapie)")
    if not d: opis.append("brak otoczenia OSM — gra rysuje otoczenie z DNA stadionu")
    g.rectangle([0, 0, WI, 26 + 20 * len(opis)], fill=(0, 0, 0))
    for i, t in enumerate(opis): g.text((10, 6 + 20 * i), t, fill=(255, 255, 255), font=f)
    os.makedirs(wyj, exist_ok=True)
    plik = os.path.join(wyj, f"{nazwa.replace(' ', '_').replace('/', '_')}{sufiks}.png")
    im.save(plik); print(plik)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("wyj"); ap.add_argument("kluby", nargs="+")
    ap.add_argument("--obiekty", default=os.path.join(ST, "dane", "obiekty.json")); ap.add_argument("--raw", default=os.path.join(ST, ".cache", "raw"))
    ap.add_argument("--sufiks", default="")
    a = ap.parse_args(); ob = json.load(open(a.obiekty, encoding="utf-8"))
    for n in a.kluby: rysuj(n, ob, a.raw, a.wyj, a.sufiks)


if __name__ == "__main__":
    main()
