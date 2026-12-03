"""Tester flag 211 reprezentacji: każda flaga z gry (src/data/reprezentacje-zagraniczne/flagi.ts) renderowana TAK JAK W GRZE
(SvgXml: korzeń dostaje stały width/height wiersza — tu 60 px wys.) i porównana ze wzorcem (oryginalny plik Commons
renderowany w całości do tego samego rozmiaru). Wykrywa:
  * jednolity prostokąt (≤ 1 znaczący kolor, a wzorzec ma ich więcej) — dawny błąd „flaga bez viewBox”,
  * niezgodność renderu z wzorcem (średnia różnica pikseli > progu) — zniekształcenia, zgubione style CSS,
  * brak viewBox, pozostały <style>/class, zła proporcja.
Arkusz „przed | po | wzorzec”: $S/flagi_kraje/arkusz_flag.png (S = katalog roboczy, argument --arkusz KATALOG).
Uruchomienie: python3 -I tester_flag.py [--arkusz KATALOG] [--przed PLIK_flagi.ts_sprzed_poprawki]"""
import json, os, re, subprocess, sys, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, GRA
from flaga_norm import proporcja
import numpy as np
from PIL import Image, ImageDraw

H = 60
args = sys.argv[1:]
ARK = args[args.index("--arkusz") + 1] if "--arkusz" in args else None
PRZED = args[args.index("--przed") + 1] if "--przed" in args else None


def wczytaj_ts(p):
    t = open(p, encoding="utf-8").read()
    return {json.loads(k): json.loads(v) for k, v in re.findall(r'^\s*("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*"),$', t, flags=re.M)}


def render(svg, w, h, tmp, nazwa):
    s, p = os.path.join(tmp, nazwa + ".svg"), os.path.join(tmp, nazwa + ".png")
    open(s, "w", encoding="utf-8").write(svg)
    subprocess.run(["inkscape", s, "-w", str(w), "-h", str(h), "-b", "#808080", "-y", "1", "-o", p], capture_output=True, timeout=120)
    return Image.open(p).convert("RGB") if os.path.exists(p) else None


def jak_w_grze(svg, w, h):
    """Jak SvgXml width/height: stały rozmiar na korzeniu (viewBox zostaje, jeśli jest)."""
    return re.sub(r"<svg\b", f'<svg width="{w}" height="{h}" preserveAspectRatio="xMidYMid meet"', re.sub(r'(<svg\b[^>]*?)\s(?:width|height)="[^"]*"', r"\1", re.sub(r'(<svg\b[^>]*?)\s(?:width|height)="[^"]*"', r"\1", svg, count=1), count=1), count=1)


def kolory(im):
    a = (np.asarray(im) // 24).reshape(-1, 3)
    u, c = np.unique(a, axis=0, return_counts=True)
    return int((c > a.shape[0] * 0.02).sum())


def main():
    flagi = wczytaj_ts(os.path.join(GRA, "src/data/reprezentacje-zagraniczne/flagi.ts"))
    przed = wczytaj_ts(PRZED) if PRZED else {}
    kody = dict(re.findall(r'"([A-Z]{3})":"([^"]+)"', open(os.path.join(GRA, "src/data/reprezentacje-zagraniczne/flagi.ts"), encoding="utf-8").read().split("FLAGI_KOD", 1)[-1]))
    kod_kraju = {v: k for k, v in kody.items()}
    bledy, wiersze = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for kraj, svg in sorted(flagi.items()):
            kod = kod_kraju.get(kraj, "?")
            if "viewBox" not in svg[:400]:
                bledy.append(f"{kraj}: brak viewBox")
            if "<style" in svg or ' class="' in svg:
                bledy.append(f"{kraj}: pozostał CSS (<style>/class)")
            p = proporcja(svg)
            w = max(1, round(H * p))
            gra = render(jak_w_grze(svg, w, H), w, H, tmp, "g")
            oryg_p = os.path.join(B, "flagi", f"{kod}.svg")
            wz = render(open(oryg_p, encoding="utf-8").read(), w, H, tmp, "o") if os.path.exists(oryg_p) else None
            if gra is None:
                bledy.append(f"{kraj}: nie renderuje się"); continue
            kg = kolory(gra)
            if wz is not None:
                kw = kolory(wz)
                roz = float(np.abs(np.asarray(gra, dtype=np.int16) - np.asarray(wz, dtype=np.int16)).mean())
                if kg <= 1 < kw:
                    bledy.append(f"{kraj}: JEDNOLITY PROSTOKĄT (wzorzec ma {kw} kolory)")
                elif roz > 6:
                    bledy.append(f"{kraj}: render różni się od wzorca (śr. różnica {roz:.1f})")
            elif kg <= 1:
                bledy.append(f"{kraj}: jednolity prostokąt")
            pr = render(jak_w_grze(przed[kraj], w, H), w, H, tmp, "p") if kraj in przed else None
            wiersze.append((kraj, pr, gra, wz))
    if ARK and wiersze:
        os.makedirs(ARK, exist_ok=True)
        kol, sz = 4, 3 * 130 + 140
        rows = (len(wiersze) + kol - 1) // kol
        ark = Image.new("RGB", (kol * sz, rows * 70 + 20), "#20242c")
        d = ImageDraw.Draw(ark)
        d.text((4, 4), "kraj | PRZED (jak w grze) | PO (jak w grze) | wzorzec Commons", fill="#ffffff")
        for i, (kraj, pr, gra, wz) in enumerate(wiersze):
            x0, y0 = (i % kol) * sz, 20 + (i // kol) * 70
            d.text((x0 + 4, y0 + 25), kraj[:20], fill="#e0e0e0")
            for j, im in enumerate((pr, gra, wz)):
                if im is not None:
                    t = im.copy(); t.thumbnail((124, 60)); ark.paste(t, (x0 + 140 + j * 130, y0 + 2))
        ark.save(os.path.join(ARK, "arkusz_flag.png"))
        print("arkusz:", os.path.join(ARK, "arkusz_flag.png"))
    print(f"flagi: {len(flagi)} · błędy: {len(bledy)}")
    for b in bledy[:80]:
        print("  " + b)
    sys.exit(1 if bledy else 0)


if __name__ == "__main__":
    main()
