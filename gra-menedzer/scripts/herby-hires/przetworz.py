"""Herby HD (2.1.25): surowe oryginały (.dane/surowe, z pobierz.py) → warianty PNG RGBA (bez kwantyzacji palety):
assets/herby/hd/<rozmiar>/<klucz>.png dla rozmiarów 64/128/256/512/1024 — KAŻDY tylko wtedy, gdy treść źródła ma co
najmniej tyle pikseli (dłuższy bok); nic nie jest powiększane ponad źródło. Tło: ta sama obróbka co dotąd
(scripts/herby-obce/wytnij.py: bez_tla, bez_dziur, kadr). Wynik: src/data/herbyHd.ts (moduł ładowany LENIWIE)
i dane/hd.json (rozdzielczość źródła każdego herbu; herby < 1024 px → dane/hd_ponizej_1024.tsv — luki).
  nice -n 19 python3 -I scripts/herby-hires/przetworz.py"""
import json, os, sys
import numpy as np
from PIL import Image
KAT = os.path.dirname(os.path.abspath(__file__)); GRA = os.path.abspath(os.path.join(KAT, "../.."))
sys.path.insert(0, os.path.join(GRA, "scripts/herby-obce"))
import wytnij as W  # noqa: E402
SUR = os.path.join(KAT, ".dane/surowe"); HD = os.path.join(GRA, "assets/herby/hd"); DANE = os.path.join(KAT, "dane"); os.makedirs(DANE, exist_ok=True)
ROZM = (64, 128, 256, 512, 1024); MARG = 1 / 48
INFO = json.load(open(os.path.join(KAT, ".dane/info.json"))) if os.path.exists(os.path.join(KAT, ".dane/info.json")) else {}
ZR = json.load(open(os.path.join(GRA, "scripts/herby-obce/dane/zrodla.json")))
wynik = {}; odrzucone = {}
for f in sorted(os.listdir(SUR)) if os.path.isdir(SUR) else []:
    k = os.path.splitext(f)[0]
    im = W.wczytaj_obraz(open(os.path.join(SUR, f), "rb").read(), f.endswith(".svg"))
    if im is None or min(im.size) < 24: odrzucone[k] = "nieczytelny"; continue
    im2, jak = W.bez_tla(im)
    if im2 is None: odrzucone[k] = jak; continue
    a = W.kadr(np.array(W.bez_dziur(im2)))
    if a is None: odrzucone[k] = "pusty"; continue
    tresc = Image.fromarray(a, "RGBA"); L = max(tresc.size)
    pliki = {}
    for r in ROZM:
        if r > L + round(2 * r * MARG): break  # wariant większy niż źródło — pomijamy (bez sztucznej ostrości)
        bok = r - 2 * max(1, round(r * MARG)); s = bok / L
        out = W._premul_resize(tresc, (max(1, round(tresc.width * s)), max(1, round(tresc.height * s)))) if s < 1 else tresc
        c = Image.new("RGBA", (r, r), (0, 0, 0, 0)); c.paste(out, ((r - out.width) // 2, (r - out.height) // 2))
        os.makedirs(os.path.join(HD, str(r)), exist_ok=True); c.save(os.path.join(HD, str(r), k + ".png"), optimize=True)
        pliki[r] = f"assets/herby/hd/{r}/{k}.png"
    if not pliki: odrzucone[k] = f"za mały ({L} px)"; continue
    i = INFO.get(k) or {}
    wynik[k] = {"zrodlo_px": L, "warianty": sorted(pliki), "plik": ZR.get(k, {}).get("opis") or ZR.get(k, {}).get("plik"), "pobrany": i.get("pobrany"), "tlo": jak}
json.dump({"herby": wynik, "odrzucone": odrzucone}, open(os.path.join(DANE, "hd.json"), "w"), ensure_ascii=False, indent=0)
with open(os.path.join(DANE, "hd_ponizej_1024.tsv"), "w") as f:
    f.write("klucz\tźródło_px\tplik źródłowy\n")
    for k, v in sorted(wynik.items()):
        if v["zrodlo_px"] < 1024: f.write(f"{k}\t{v['zrodlo_px']}\t{v['plik']}\n")
with open(os.path.join(GRA, "src/data/herbyHd.ts"), "w") as f:
    f.write("// WYGENEROWANE przez scripts/herby-hires/przetworz.py — nie edytuj ręcznie (README tamże).\n"
            "// Herby w wysokiej rozdzielczości: klucz herbu → warianty PNG RGBA (bok w px → plik). Wariant istnieje tylko, gdy źródło\n"
            "// ma co najmniej tyle pikseli (bez powiększania). Moduł ładowany LENIWIE (ui/herbHd.ts) — nie powiększa startowej paczki.\n"
            "import type { ImageSourcePropType } from \"react-native\";\n\n"
            "export const HERBY_HD: Record<string, Partial<Record<64 | 128 | 256 | 512 | 1024, ImageSourcePropType>>> = {\n")
    for k, v in sorted(wynik.items()):
        f.write(f"  {json.dumps(k)}: {{ " + ", ".join(f"{r}: require(\"../../{p}\")" for r, p in ((r, f'assets/herby/hd/{r}/{k}.png') for r in v["warianty"])) + " },\n")
    f.write("};\n")
print(f"HD: {len(wynik)} herbów, odrzucone {len(odrzucone)}; ≥1024 px: {sum(1 for v in wynik.values() if v['zrodlo_px'] >= 1024)}")
