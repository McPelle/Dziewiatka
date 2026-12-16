"""Herby z „dziurami”: białe elementy WEWNĄTRZ herbu (pole tarczy, obwódka, tło pod napisem) wycięte razem z białym tłem.

Błąd: wycinanie białego tła progiem jasności (albo zalewaniem, które przeciekło przez białą obwódkę) zrobiło
przezroczyste także białe pola wewnątrz herbu — na ciemnym UI herb wygląda „czarno” (np. Pogoń Lębork).

  python3 -I scripts/herby-dziury/napraw.py [--sucho] [--csv PLIK] [PLIK.png …]
     domyślnie: wszystkie assets/herby/**/*.png; --sucho = tylko raport; --csv = cechy każdej dziury (do oceny progów)
  python3 -I scripts/herby-dziury/napraw.py --sprawdz   → JSON dla scripts/herby-dziury/tester.ts

Zasada (zgodna z „herby bez tła”): przezroczystość zostaje tylko dla tła połączonego z krawędzią obrazka
(zalewanie od krawędzi po pikselach z alfą < 128 + pas 2 px antyaliasingu krawędzi zewnętrznej). Każda wewnętrzna
dziura (składowa alfy < 128 niepołączona z krawędzią) jest oceniana osobno — `decyzja()`:
  - WYPELNIJ — kompozycja na bieli tylko w obrębie dziury i jej 2-pikselowego pasa półprzezroczystości;
  - ZOSTAW   — dziura w literze napisu poza tarczą (cały obwód tuż przy tle zewnętrznym: „A” w „MALTA FA”, „D” w „NAPRZÓD”);
  - PRZEGLAD — prawdziwy otwór / projekt „knockout” (patrz niżej) — do ręcznej oceny, plik nietknięty w tej części.
Dziura była białym polem, jeśli wokół niej NIE ma bieli: próg jasności usunąłby razem z nią każdy przylegający biały
piksel, więc po wycięciu białego pola zostają tylko kolorowe/ciemne brzegi. Gdy brzeg dziury jest w większości biały
(np. RFEF: białe litery i biały pierścień na ciemnym tle, które usunięto) — wypełnienie bielą zatarłoby rysunek → PRZEGLAD.
Bardzo duża dziura (> 35% sylwetki herbu) → PRZEGLAD (herb-pierścień, środek naprawdę jest tłem), chyba że wewnątrz niej
leży rysunek (wyspy kryjące ≥ 2% jej powierzchni: „H” Herculesa, „M” Metty) albo pod przezroczystością zostało jasne RGB,
a brzeg nie jest biały — wtedy to wycięte pole tarczy.
Jasne RGB pod przezroczystymi pikselami dziury (zachowane w pliku) to dodatkowy dowód „było białe” → WYPELNIJ mimo jasnego brzegu.

Wynik zapisywany w trybie źródła (paleta P → kwantyzacja 256 kolorów jak scripts/wojewodztwa/herby.py: zapisz).
Wyjątki ocenione wzrokowo: scripts/herby-dziury/wyjatki.json (ścieżka → uzasadnienie) — tester.ts je pomija.
"""
from __future__ import annotations

import csv, glob, json, os, sys

import numpy as np
from PIL import Image
from scipy import ndimage

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))

PROG_ALFY = 128        # piksel „przezroczysty” (jak audyt)
PAS = 2                # pas antyaliasingu wokół dziury / krawędzi zewnętrznej
MAX_DZIURA = 0.35      # dziura większa niż 35% sylwetki herbu (wszystko poza tłem zewnętrznym) → prawdziwy otwór?
BIALY_BRZEG = 0.70     # udział bieli w brzegu dziury, od którego wypełnienie bielą zatarłoby rysunek
MALA = 0.05            # dziura-litera: < 5% sylwetki,
BLISKO = 0.05          # … cały jej obwód ≤ 5% dłuższego boku od tła zewnętrznego (cienka kreska), bez rysunku w środku
PROG_RAPORTU = 0.02    # suma dziur > 2% — jak tester


def _krzyz(n=1):
    return ndimage.iterate_structure(ndimage.generate_binary_structure(2, 1), n)


def analiza(a: np.ndarray):
    """a: RGBA uint8. Zwraca (zewn, skladowe[(maska, cechy)], kryjace)."""
    alfa = a[..., 3]
    t = alfa < PROG_ALFY
    lab, n = ndimage.label(t)  # 4-spójność: przekątna szczelina w obrysie nie łączy wnętrza z tłem
    brzeg = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    zewn = np.isin(lab, brzeg[brzeg > 0])
    kryjace = max(1, int((alfa >= PROG_ALFY).sum()))
    sylwetka = max(1, int((~zewn).sum()))
    h, w = alfa.shape
    odl = ndimage.distance_transform_edt(~zewn) if zewn.any() else np.full(alfa.shape, 1e9)
    jasne = a[..., :3].min(-1) >= 200
    wyn = []
    if n == 0:
        return zewn, wyn, kryjace
    rozm = ndimage.sum(np.ones_like(t), lab, index=np.arange(1, n + 1))
    obiekty = ndimage.find_objects(lab)
    zb = set(int(x) for x in brzeg)
    for i in range(1, n + 1):
        if i in zb:
            continue
        sl = obiekty[i - 1]
        y0, y1 = max(0, sl[0].start - PAS - 1), min(h, sl[0].stop + PAS + 1)
        x0, x1 = max(0, sl[1].start - PAS - 1), min(w, sl[1].stop + PAS + 1)
        m = np.zeros(t.shape, bool)
        m[y0:y1, x0:x1] = lab[y0:y1, x0:x1] == i
        okolica = np.zeros_like(m)
        okolica[y0:y1, x0:x1] = ndimage.binary_dilation(m[y0:y1, x0:x1], _krzyz(PAS))
        brzeg_d = okolica & ~m & (alfa >= 200)
        nb = int(brzeg_d.sum())
        bialy = float(jasne[brzeg_d].mean()) if nb else 0.0
        rgb_jasne = float((a[..., :3][m].min(-1) >= 200).mean())
        # cały obwód dziury tuż przy tle zewnętrznym (cienka kreska dookoła) = wnętrze litery „D”, „O” w napisie poza tarczą
        kraw = m & ~ndimage.binary_erosion(m, _krzyz(1))
        dk = odl[kraw]
        max_odl = float(dk.max()) / max(h, w) if dk.size else 0.0  # najdalszy punkt obwodu od tła zewnętrznego
        # rysunek wewnątrz dziury (wyspy kryjące otoczone dziurą: litera „H”, piłka, godło) — pole tarczy, nie otwór
        wn = m[y0:y1, x0:x1]
        wyspy = ndimage.binary_fill_holes(wn) & ~wn & (alfa[y0:y1, x0:x1] >= PROG_ALFY)
        wyn.append((m, okolica, dict(
            frac=float(rozm[i - 1]) / kryjace,  # jak audyt/tester: względem pikseli kryjących
            syl=float(rozm[i - 1]) / sylwetka,  # względem całej sylwetki herbu
            bialy_brzeg=bialy,
            rgb_jasne=rgb_jasne,
            odl=float(odl[m].min()) / max(h, w),
            max_odl=max_odl,
            wyspy=float(wyspy.sum()) / max(1, float(rozm[i - 1])),
        )))
    return zewn, wyn, kryjace


def decyzja(c: dict) -> str:
    if c["syl"] > MAX_DZIURA and ((c["wyspy"] < 0.02 and c["rgb_jasne"] < 0.5) or c["bialy_brzeg"] >= 0.1):
        return "PRZEGLAD"  # pusty środek pierścienia albo niepewny brzeg — prawdziwy otwór?
    if c["syl"] < MALA and c["max_odl"] <= BLISKO and c["wyspy"] < 0.02:
        return "ZOSTAW"
    if c["bialy_brzeg"] >= BIALY_BRZEG and c["rgb_jasne"] < 0.5:
        return "PRZEGLAD" if c["syl"] >= 0.002 else "ZOSTAW"
    return "WYPELNIJ"


def napraw_obraz(a: np.ndarray):
    """Zwraca (nowe RGBA albo None, lista cech z decyzjami, suma dziur przed, suma dziur PRZEGLAD po) — sumy względem
    pikseli kryjących; dziury-litery (ZOSTAW) to zwykłe tło między znakami napisu, nie liczą się."""
    zewn, sk, kryjace = analiza(a)
    if not sk:
        return None, [], 0.0, 0.0
    # pas antyaliasingu krawędzi zewnętrznej nigdy nie jest wypełniany
    zewn_pas = ndimage.binary_dilation(zewn, _krzyz(PAS))
    wypelnij = np.zeros(zewn.shape, bool)
    cechy = []
    suma = suma_po = 0.0
    for m, okolica, c in sk:
        c["decyzja"] = decyzja(c)
        cechy.append(c)
        suma += c["frac"]
        if c["decyzja"] == "WYPELNIJ":
            wypelnij |= m | (okolica & (a[..., 3] < 255) & ~zewn_pas)
        elif c["decyzja"] == "PRZEGLAD":
            suma_po += c["frac"]
    if not wypelnij.any():
        return None, cechy, suma, suma_po
    b = a.astype(np.float32)
    al = b[..., 3:4] / 255.0
    nowe = b[..., :3] * al + 255.0 * (1 - al)  # kompozycja na bieli
    b[..., :3] = np.where(wypelnij[..., None], nowe, b[..., :3])
    b[..., 3] = np.where(wypelnij, 255, b[..., 3])
    return np.clip(np.rint(b), 0, 255).astype(np.uint8), cechy, suma, suma_po


def bez_dziur(im: Image.Image) -> Image.Image:
    """API dla skryptów wycinania tła (wojewodztwa/herby.py: wytnij, oryginaly/wytnij_tlo.py: wykoncz, herby-obce/wytnij.py):
    po wycięciu tła od krawędzi wewnętrzne dziury z decyzją WYPELNIJ wracają jako biel. RGBA → RGBA."""
    nowe, _, _, _ = napraw_obraz(np.array(im.convert("RGBA")))
    return im if nowe is None else Image.fromarray(nowe, "RGBA")


def zapisz(im_src: Image.Image, a: np.ndarray, plik: str):
    out = Image.fromarray(a, "RGBA")
    if im_src.mode == "P":
        out = out.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    out.save(plik, optimize=True)


def sprawdz(pliki) -> list[dict]:
    """Dla testera: herby, w których dziury wewnętrzne (poza literami napisów) przekraczają 2% pikseli kryjących."""
    zle = []
    for p in pliki:
        a = np.array(Image.open(p).convert("RGBA"))
        _, sk, _ = analiza(a)
        suma = sum(c["frac"] for _, _, c in sk if decyzja(c) != "ZOSTAW")
        if suma > PROG_RAPORTU:
            zle.append({"plik": os.path.relpath(p, GRA), "dziury": round(suma, 4)})
    return zle


def samotest() -> list[str]:
    """Przypadki syntetyczne — tester.ts wymaga, by wszystkie przeszły (inaczej skaner zepsuty)."""
    bledy = []
    yy, xx = np.mgrid[0:96, 0:96]
    tarcza = (xx - 48) ** 2 + (yy - 48) ** 2 < 44 ** 2

    def herb(pole_przezr: bool, napis=False):
        a = np.zeros((96, 96, 4), np.uint8)
        a[tarcza] = (20, 60, 170, 255)  # niebieska tarcza
        pole = (xx - 48) ** 2 + (yy - 48) ** 2 < 36 ** 2
        a[pole] = (255, 255, 255, 0 if pole_przezr else 255)  # białe pole wewnątrz
        a[(abs(xx - 48) < 6) & (abs(yy - 48) < 20)] = (200, 20, 20, 255)  # godło w środku pola
        if napis:  # litera „O” poza tarczą (w rogu obrazka): jej środek to zwykłe tło
            o = ((xx - 8) ** 2 + (yy - 8) ** 2 < 7 ** 2) & ((xx - 8) ** 2 + (yy - 8) ** 2 >= 3 ** 2)
            a[o] = (20, 60, 170, 255)
        return a

    def dziury(a):
        _, sk, _ = analiza(a)
        return sum(c["frac"] for _, _, c in sk if decyzja(c) != "ZOSTAW")

    if dziury(herb(True)) <= PROG_RAPORTU:
        bledy.append("nie wykryto wyciętego białego pola tarczy")
    if dziury(herb(False, napis=True)) > PROG_RAPORTU:
        bledy.append("środek litery „O” poza tarczą uznany za dziurę")
    nowe, _, _, _ = napraw_obraz(herb(True))
    if nowe is None or dziury(nowe) > 0 or nowe[48, 20, 3] != 255 or tuple(nowe[48, 20, :3]) != (255, 255, 255):
        bledy.append("naprawa nie przywróciła białego pola")
    elif nowe[0, 0, 3] != 0 or nowe[48, 1, 3] != 0:
        bledy.append("naprawa zamalowała tło zewnętrzne")
    a = herb(True)
    a[tarcza & ~((xx - 48) ** 2 + (yy - 48) ** 2 < 36 ** 2)] = (255, 255, 255, 255)  # biały pierścień, środek ciemny → nie bielić
    a[(abs(xx - 48) < 6) & (abs(yy - 48) < 20)] = (255, 255, 255, 255)
    n2, c2, _, _ = napraw_obraz(a)
    if n2 is not None or not any(c["decyzja"] == "PRZEGLAD" for c in c2):
        bledy.append("logo konturowe (biały brzeg dziury) wypełnione bielą zamiast przeglądu")
    return bledy


def main(argv):
    if "--samotest" in argv:
        print(json.dumps({"przypadki": 4, "bledy": samotest()}, ensure_ascii=False))
        return 0
    if "--sprawdz" in argv:  # tryb testera: JSON na stdout, nic nie zapisuje
        pliki = [p for p in argv if p.endswith(".png")] or sorted(glob.glob(os.path.join(GRA, "assets/herby/**/*.png"), recursive=True))
        print(json.dumps({"sprawdzone": len(pliki), "dziury": sprawdz(pliki)}, ensure_ascii=False))
        return 0
    sucho = "--sucho" in argv
    plik_csv = argv[argv.index("--csv") + 1] if "--csv" in argv else None
    pliki = [p for p in argv if p.endswith(".png")]
    if not pliki:
        pliki = sorted(glob.glob(os.path.join(GRA, "assets/herby/**/*.png"), recursive=True))
    wyjatki = json.load(open(os.path.join(KAT, "wyjatki.json"))) if os.path.exists(os.path.join(KAT, "wyjatki.json")) else {}
    wiersze = []
    naprawione, przeglad = [], []
    for p in pliki:
        rel = os.path.relpath(p, GRA)
        if rel in wyjatki:
            continue
        im = Image.open(p)
        im.load()
        a = np.array(im.convert("RGBA"))
        nowe, cechy, suma, suma_po = napraw_obraz(a)
        if suma <= PROG_RAPORTU and nowe is None:
            continue
        for c in cechy:
            if c["frac"] >= 0.002:
                wiersze.append(dict(plik=rel, **{k: (round(v, 4) if isinstance(v, float) else v) for k, v in c.items()}))
        if nowe is not None:
            naprawione.append((rel, suma, suma_po))
            if not sucho:
                zapisz(im, nowe, p)
        if suma_po > PROG_RAPORTU:
            przeglad.append((rel, suma_po))
    if plik_csv and wiersze:
        with open(plik_csv, "w", newline="") as f:
            wr = csv.DictWriter(f, fieldnames=list(wiersze[0].keys()))
            wr.writeheader(); wr.writerows(wiersze)
    print(f"{'(sucho) ' if sucho else ''}naprawione: {len(naprawione)}; do przeglądu (niewypełnione dziury > 2%): {len(przeglad)}")
    for rel, s in sorted(przeglad, key=lambda x: -x[1]):
        print(f"  PRZEGLAD {s:.3f} {rel}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
