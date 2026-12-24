#!/usr/bin/env python3
"""Znaki rozgrywek do odznak na rękaw (src/data/znakiRozgrywek.ts): kształty z plików Wikimedia Commons (pobierz_commons.py),
bez wymyślania elementów, których nie da się pewnie odtworzyć.

  • STARBALL (Liga Mistrzów) — ścieżka wprost z „UEFA Champions League logo no text.svg” (viewBox 32×32, kolor #30316E);
  • PUCHAR_LK (Liga Konferencji, logo 2024) — trofeum i zielone łuki: render ×2000 px górnego bloku logo → kontury (wektoryzuj.kontury);
  • PUCHAR_LE (Liga Europy, logo 2024) — jak wyżej, gdy plik jest w pamięci podręcznej (inaczej pomijany: odznaka LE bez trofeum z pliku).
Użycie: python3 -I scripts/naszywki-wektor/znaki_rozgrywek.py
"""
import json, os, re, subprocess, sys
import numpy as np, cv2
from PIL import Image

K = os.environ.get("COMMONS_KAT", os.environ.get("DZ_SCRATCH", "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad") + "/naszywki_puchary/commons")
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))


def kontury(maska, eps=1.2):
    b = (cv2.GaussianBlur(maska.astype(np.float32), (0, 0), 0.8) > 0.5).astype(np.uint8)
    cs, _ = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    out = []
    for c in cs:
        if cv2.contourArea(c) < 30: continue
        ap = cv2.approxPolyDP(c, eps, True)
        if len(ap) >= 3: out.append(ap[:, 0, :].astype(float))
    return out


def d_sciezki(cs, s, dx=0, dy=0):
    return "".join("M" + " L".join(f"{x * s + dx:.1f} {y * s + dy:.1f}" for x, y in c) + "Z" for c in cs)


def trofeum(plik, kolory, y_do=None):
    """Górny blok logo (trofeum; bez napisów) → warstwy [(kolor, d)] w viewBox 100 × h."""
    png = plik.replace(".svg", "_2000.png")
    if not os.path.exists(png): subprocess.run(["inkscape", plik, "--export-type=png", f"--export-filename={png}", "-w", "2000"], capture_output=True)
    a = np.array(Image.open(png).convert("RGBA")).astype(int); al = a[..., 3] > 20
    emp = ~al.any(1); y1 = y_do or next(y for y in range(len(emp)) if emp[y] and al[:y].any())
    a = a[:y1]; al = al[:y1]
    xs = np.where(al.any(0))[0]; ys = np.where(al.any(1))[0]; x0, x1, y0 = xs.min(), xs.max(), ys.min()
    s = 100 / (x1 - x0); warstwy = []
    for nazwa, (kol, test) in kolory.items():
        m = al & test(a)
        cs = kontury(m)
        if cs: warstwy.append([kol, d_sciezki(cs, s, -x0 * s, -y0 * s)])
    return {"w": 100, "h": round((y1 - y0) * s, 1), "warstwy": warstwy}


wynik = {}
sb = open(os.path.join(K, "UEFA_Champions_League_logo_no_text.svg")).read()
wynik["STARBALL"] = {"w": 32, "h": 32, "d": re.search(r'<path[^>]*\sd="([^"]+)"', sb).group(1), "kolor": "#30316e"}
lk = os.path.join(K, "UEFA_Conference_League_full_logo_(2024_version).svg")
if os.path.exists(lk):
    wynik["PUCHAR_LK"] = trofeum(lk, {"zielen": ("#01b223", lambda a: (a[..., 1] > a[..., 0] + 60)), "czern": ("#000000", lambda a: (a[..., :3].max(-1) < 90))})
le = os.path.join(K, "UEFA_Europa_League_logo_(2024_version).svg")
if os.path.exists(le) and open(le, "rb").read(5) != b"<!DOC":
    wynik["PUCHAR_LE"] = trofeum(le, {"czern": ("#000000", lambda a: (a[..., :3].max(-1) < 90)), "pomarancz": ("#ff6900", lambda a: (a[..., 0] > 200) & (a[..., 2] < 90))})

out = os.path.join(REPO, "src/data/znakiRozgrywek.ts")
with open(out, "w", encoding="utf-8") as f:
    f.write("// WYGENEROWANY: python3 -I scripts/naszywki-wektor/znaki_rozgrywek.py — NIE edytować ręcznie.\n")
    f.write("// Kształty znaków rozgrywek z plików Wikimedia Commons (starball LM, trofeum LK/LE) — odznaki: src/ui/odznakiOficjalne.ts.\n")
    f.write("export interface ZnakWarstw { w: number; h: number; warstwy: [string, string][] }\n")
    f.write(f"export const STARBALL = {json.dumps(wynik['STARBALL'])} as const;\n")
    for k in ("PUCHAR_LK", "PUCHAR_LE"):
        f.write(f"export const {k}: ZnakWarstw | null = {json.dumps(wynik[k]) if k in wynik else 'null'};\n")
print("zapisano", out, os.path.getsize(out) // 1024, "kB;", ", ".join(k for k in wynik), file=sys.stderr)
