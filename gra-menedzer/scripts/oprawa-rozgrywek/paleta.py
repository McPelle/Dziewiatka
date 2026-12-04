#!/usr/bin/env python3
# Paleta barw z ORYGINALNYCH emblematów rozgrywek (assets/ligi/*.png) → src/data/paletyLogoLig.ts.
# Uruchom: python3 -I scripts/oprawa-rozgrywek/paleta.py  (z katalogu gra-menedzer)
# Liczymy dominujące barwy nieprzezroczystych pikseli (kwantyzacja 4-bitowa + scalanie bliskich), osobno „barwne”
# (nasycone) i „neutralne” (biel/czerń/szarość). Oprawa transmisji (engine/realizmMeczu/oprawaRozgrywek.ts) buduje z nich
# barwy belki — tak, żeby klimat grafiki wynikał z identyfikacji danej ligi, a nie ze stałej palety gry.
import colorsys, os, sys
from PIL import Image

KAT = os.path.join(os.getcwd(), "assets", "ligi")
WYJ = os.path.join(os.getcwd(), "src", "data", "paletyLogoLig.ts")

def hexc(c): return "#%02x%02x%02x" % c

def analiza(sciezka):
    im = Image.open(sciezka).convert("RGBA")
    im.thumbnail((160, 160))
    licz = {}
    px = im.load(); W, H = im.size
    for r, g, b, a in (px[x, y] for y in range(H) for x in range(W)):
        if a < 160: continue
        k = (r >> 3, g >> 3, b >> 3)
        licz[k] = licz.get(k, 0) + 1
    if not licz: return None
    tot = sum(licz.values())
    kub = sorted(licz.items(), key=lambda x: -x[1])
    grupy = []  # [rgb_sum, n]
    for (r, g, b), n in kub:
        c = (r * 8 + 4, g * 8 + 4, b * 8 + 4)
        for gr in grupy:
            m = tuple(v / gr[1] for v in gr[0])
            if sum((m[i] - c[i]) ** 2 for i in range(3)) < 48 ** 2:
                gr[0] = [gr[0][i] + c[i] * n for i in range(3)]; gr[1] += n; break
        else:
            grupy.append([[c[i] * n for i in range(3)], n])
    wyn = []
    for s, n in sorted(grupy, key=lambda x: -x[1]):
        c = tuple(int(round(v / n)) for v in s)
        h, l, sat = colorsys.rgb_to_hls(*(v / 255 for v in c))
        wyn.append((c, n / tot, sat, l))
    barwne = [w for w in wyn if w[2] > 0.28 and 0.12 < w[3] < 0.88 and w[1] > 0.015]
    neutr = [w for w in wyn if w not in barwne and w[1] > 0.02]
    return {"barwne": [hexc(w[0]) for w in barwne[:3]], "udzialy": [round(w[1], 3) for w in barwne[:3]],
            "neutralne": [hexc(w[0]) for w in neutr[:2]], "jasnosc": round(sum(w[3] * w[1] for w in wyn), 3)}

def main():
    out = {}
    for f in sorted(os.listdir(KAT)):
        if not f.endswith(".png"): continue
        a = analiza(os.path.join(KAT, f))
        if a: out[f[:-4]] = a
    w = ["// WYGENEROWANE przez scripts/oprawa-rozgrywek/paleta.py — NIE EDYTOWAĆ RĘCZNIE (python3 -I scripts/oprawa-rozgrywek/paleta.py).",
         "// Dominujące barwy oryginalnych emblematów rozgrywek (assets/ligi/<klucz>.png): barwne (nasycone, wg udziału) i neutralne.",
         "export interface PaletaLogo { barwne: string[]; udzialy: number[]; neutralne: string[]; jasnosc: number }",
         "export const PALETY_LOGO_LIG: Record<string, PaletaLogo> = {"]
    for k, a in out.items():
        w.append(f'  "{k}": {{ barwne: {a["barwne"]!r}, udzialy: {a["udzialy"]!r}, neutralne: {a["neutralne"]!r}, jasnosc: {a["jasnosc"]} }},'.replace("'", '"'))
    w.append("};")
    open(WYJ, "w", encoding="utf-8").write("\n".join(w) + "\n")
    print(f"zapisano {len(out)} palet → {WYJ}")

if __name__ == "__main__": main()
