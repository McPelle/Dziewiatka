#!/usr/bin/env python3
"""Barwy flag krajów (do logo edycji turniejów i motywu gospodarza): flaga SVG z danych gry → raster 160 px (cairosvg) →
kolory dominujące wg powierzchni (łączenie bliskich odcieni, maks. 4) → src/engine/naszywkiReprezentacji/barwyFlag.ts.
Użycie: npx tsx scripts/naszywki-reprezentacji/flagi_eksport.ts F.json && python3 -I scripts/naszywki-reprezentacji/barwy_flag.py F.json
"""
import io, json, os, sys
import numpy as np, cairosvg
from PIL import Image

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
# kraje bez pliku flagi w danych gry — barwy flag (symbole państwowe / terytorialne)
RECZNE = {"COD": ["#007fff", "#ce1021", "#f7d618"], "TPE": ["#ffffff", "#0b2a78", "#d40000"], "MTQ": ["#ce1126", "#00a650", "#000000"],
          "GLP": ["#d21034", "#009e49", "#fcd116"], "GUF": ["#3a9d23", "#fcdd09", "#ce1126"], "SMA": ["#dc171d", "#ffffff", "#012169"],
          "SMN": ["#002395", "#ffffff", "#ed2939"], "BOE": ["#ffd200", "#ffffff", "#012a87"]}

def barwy(svg):
    png = cairosvg.svg2png(bytestring=svg.encode("utf-8"), output_width=160)
    a = np.array(Image.open(io.BytesIO(png)).convert("RGBA")).reshape(-1, 4)
    a = a[a[:, 3] > 200][:, :3].astype(int)
    q = (a // 24) * 24 + 12
    kol, ile = np.unique(q, axis=0, return_counts=True)
    por = sorted(zip(ile.tolist(), kol.tolist()), reverse=True)
    out = []
    for n, c in por:
        if n < len(a) * 0.04: break
        # średni kolor oryginalnych pikseli w tym koszu (wierniejszy niż środek kosza)
        m = np.all(q == c, axis=1); sr = a[m].mean(0)
        if any(np.abs(np.array(o) - sr).sum() < 90 for o, _ in out): continue
        out.append((sr.tolist(), n))
        if len(out) >= 4: break
    return ["#%02x%02x%02x" % tuple(int(round(x)) for x in c) for c, _ in out]

wynik = {}
for kod, svg in json.load(open(sys.argv[1])).items():
    try: wynik[kod] = barwy(svg)
    except Exception as e: print("błąd", kod, e, file=sys.stderr)
wynik.update({k: v for k, v in RECZNE.items() if k not in wynik})
plik = os.path.join(REPO, "src/engine/naszywkiReprezentacji/barwyFlag.ts")
with open(plik, "w", encoding="utf-8") as f:
    f.write("// WYGENEROWANY: scripts/naszywki-reprezentacji/barwy_flag.py — NIE edytować ręcznie.\n")
    f.write("// Barwy dominujące flag (kod FIFA → kolory wg powierzchni) — motyw kraju-gospodarza w logo i naszywkach edycji turniejów.\n")
    f.write("export const BARWY_FLAG: Record<string, string[]> = {\n")
    for k in sorted(wynik): f.write(f'  {k}: {json.dumps(wynik[k])},\n')
    f.write("};\n")
print("zapisano", plik, len(wynik), "krajów")
