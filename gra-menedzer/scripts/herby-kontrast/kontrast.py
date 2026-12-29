#!/usr/bin/env python3
"""Z17 (2.1.26): poświata herbów klubów, które zlewają się z ciemnym tłem interfejsu — ta sama reguła co pomiar
emblematów lig w src/ui/kontrastLogo.ts (dobierzZPikseli: piksele sylwetki z kontrastem WCAG >= 3:1 względem granatu UI
#0f1a2e; udział < 0,85 → poświata, < 0,5 mocniejsza; grubość 1–3 wg udziału).

  python3 -I scripts/herby-kontrast/kontrast.py            # zapis src/data/kontrastHerbow.ts (bez zmian = bez zapisu)
  python3 -I scripts/herby-kontrast/kontrast.py --raport   # dodatkowo liczby: herbów, z poświatą, rozkład
  python3 -I scripts/herby-kontrast/kontrast.py --sprawdz  # bez zapisu; kod 1, gdy plik danych nie odpowiada herbom

Klucz = klucz herbu z src/data/herby.ts (HERBY, uzupełnione HERBY_GEN, nadpisane HERBY_ORYG — jak w herby.ts).
"""
import os, re, sys
from PIL import Image

TU = os.path.dirname(os.path.abspath(__file__)); GRA = os.path.dirname(os.path.dirname(TU))
CEL = os.path.join(GRA, "src", "data", "kontrastHerbow.ts")

def mapa(plik, nazwa):
    t = open(os.path.join(GRA, "src", "data", plik), encoding="utf8").read()
    blok = t[t.index(f"export const {nazwa}"):]
    return {m.group(1): os.path.normpath(os.path.join(GRA, "src", "data", m.group(2)))
            for m in re.finditer(r'^\s*"([^"]+)":\s*require\("([^"]+\.png)"\)', blok, re.M)}

def lin(c):
    v = c / 255
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def lum(r, g, b): return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
def kontrast(a, b): return (max(a, b) + 0.05) / (min(a, b) + 0.05)
L_CIEMNE = lum(15, 26, 46)

def udzial(p):
    im = Image.open(p).convert("RGBA")
    s = min(1, 96 / max(1, *im.size))
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BILINEAR)
    w, h = im.size; d = im.load()
    wid = lambda x, y: 0 <= x < w and 0 <= y < h and d[x, y][3] >= 128
    kr = ok = 0
    for y in range(h):
        for x in range(w):
            if d[x, y][3] < 128: continue
            if wid(x - 2, y) and wid(x + 2, y) and wid(x, y - 2) and wid(x, y + 2): continue
            kr += 1
            if kontrast(lum(*d[x, y][:3]), L_CIEMNE) >= 3: ok += 1
    return ok / kr if kr else 1.0

def main():
    herby = mapa("herby.ts", "HERBY")
    for k, v in mapa("herbyGen.ts", "HERBY_GEN").items(): herby.setdefault(k, v)
    herby.update(mapa("herbyOryginaly.ts", "HERBY_ORYG"))
    wyn = {}; pamiec = {}
    for k in sorted(herby):
        p = herby[k]
        if not os.path.exists(p): continue
        if p not in pamiec: pamiec[p] = udzial(p)
        pk = pamiec[p]
        if pk < 0.85: wyn[k] = (0.9 if pk < 0.5 else 0.75, 3 if pk < 0.3 else 2 if pk < 0.6 else 1)
    assert all("|" not in k for k in wyn)
    grupy = {}
    for k, v in wyn.items(): grupy.setdefault(v, []).append(k)
    linie = ["// WYGENEROWANE przez scripts/herby-kontrast/kontrast.py — nie edytuj ręcznie.",
             "// Z17 (2.1.26): herby, których sylwetka zlewa się z ciemnym tłem UI (< 85% pikseli krawędzi z kontrastem WCAG ≥ 3:1",
             "// względem #0f1a2e — reguła src/ui/kontrastLogo.ts dobierzZPikseli). Grupa „krycie,grubość” → klucze herbów (src/data/herby.ts) rozdzielone „|”.",
             "export const HALO_HERBOW_GRUPY: Record<string, string> = {"]
    linie += [f'  "{a},{h}": "{"|".join(ks)}",' for (a, h), ks in sorted(grupy.items())]
    linie += ["};", ""]
    tekst = "\n".join(linie)
    stary = open(CEL, encoding="utf8").read() if os.path.exists(CEL) else None
    if "--sprawdz" in sys.argv:
        print(f"herbów: {len(herby)}, z poświatą: {len(wyn)}, plik {'aktualny' if stary == tekst else 'NIEAKTUALNY'}")
        sys.exit(0 if stary == tekst else 1)
    if stary != tekst:
        tmp = CEL + ".tmp"; open(tmp, "w", encoding="utf8").write(tekst); os.replace(tmp, CEL)
    if "--raport" in sys.argv:
        n = len(herby); r = [sum(1 for v in wyn.values() if v[1] == g) for g in (1, 2, 3)]
        print(f"herbów: {n}, plików: {len(pamiec)}, z poświatą: {len(wyn)} (grubość 1/2/3: {r[0]}/{r[1]}/{r[2]})")

main()
