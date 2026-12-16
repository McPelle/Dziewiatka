"""Herby ze złymi krawędziami: jasna „otoczka” (halo) resztek białego tła i schodkowa (binarna) alfa na obrysie.

Błąd (zgłoszony na KP Starogard): herb wycięty z białego tła progiem — piksele brzegu, które w oryginale były
mieszanką koloru obrysu i bieli (antyaliasing na białym tle), zostały w pliku jako kryjące → na ciemnym UI wokół
zielonej obwódki widać jasny pierścień 1–3 px; do tego alfa jest binarna (0/255), więc krawędź koła jest schodkowa.

  python3 -I scripts/herby-krawedzie/napraw.py [--sucho] [--lista PLIK] [PLIK.png …]
     domyślnie: wszystkie assets/herby/**/*.png; --sucho = tylko raport; --lista = zapisz ścieżki naprawionych
  python3 -I scripts/herby-krawedzie/napraw.py --sprawdz [PLIK.png …]   → JSON dla scripts/herby-krawedzie/tester.ts
  python3 -I scripts/herby-krawedzie/napraw.py --samotest

Zasada. Tło zewnętrzne = piksele alfy < 128 połączone z krawędzią obrazka (jak herby-dziury); warstwy brzegu liczone
odległością od tła (warstwa 0 = półprzezroczyste piksele tła tuż przy herbie, 1 = kontur, 2, 3 = głębiej).
1. HALO — piksel warstwy 0–2 jest „resztką tła”, jeśli:
   - jest wyraźnie jaśniejszy (luminancja > PROG_JASN) od najciemniejszego piksela na drodze w głąb herbu
     (kolejne warstwy aż do +4 — to właściwy obrys F),
   - jego kolor leży na odcinku F → biel (mieszanka obrysu z białym tłem: odchyłka od prostej < MAX_ODCHYLKA),
   - F jest naprawdę ciemniejszy od bieli (luminancja F < MAX_JASN_F),
   - jasny pas ma najwyżej 2 px: piksel 2 warstwy głębiej jest już ciemniejszy (szerszy jasny pierścień = projekt),
   - warstwa 2 tylko pod pikselem halo warstwy 1 (halo to pierścień od zewnątrz, nie pole wewnątrz herbu),
   - piksel leży ≤ RDZEN px (po pikselach kryjących) od grubego rdzenia głównego ciała herbu (składowa ≥ 15%
     kryjących): cienkie szare napisy i osobne czarne litery obok tarczy zostają z jasnym obrysem — inaczej znikłyby
     na ciemnym UI.
   Czysta biel (wszystkie kanały ≥ 240) to zwykle ZAMIERZONA biała obwódka herbu (np. Leicester, Newtown) — nie jest
   ruszana, chyba że cały herb ma wyraźne halo mieszanek (≥ PROG_HALO_BIEL konturu), a czystej bieli na konturze jest
   mało (≤ MAX_BIEL_KONTUR) — wtedy to postrzępione resztki tła.
   Naprawa („odmieszanie” od bieli): kolor := F, alfa := alfa · β, gdzie β = udział F w mieszance F/biel.
2. SCHODKI — kontur z binarną alfą: piksele-schodki (kontur z tłem w poziomie i w pionie) z alfą 255 i bez
   półprzezroczystego sąsiada w tle; herb „schodkowy”, gdy to ≥ PROG_SCHODKI schodków (i ≥ MIN_SCHODKI sztuk).
   Naprawa: maska kryjąca → nadpróbkowanie 4×, wygładzenie Gaussem (σ = 0,75 px), próg 0,5, uśrednienie 4×4 → alfa
   z antyaliasingiem, tylko w pasie ±2 px przy tle zewnętrznym; cienkie elementy (< 3 px, opening 3×3) zostają
   kryjące; nowe półprzezroczyste piksele po stronie tła dostają kolor najbliższego piksela herbu.
3. MGŁA — jasne półprzezroczyste piksele tła dalej niż 1 px od herbu (miękko wycięte białe tło, poświata, linia
   ramki tła przy brzegu obrazka; kolor na odcinku obrys → biel, jak przy halo): odmieszanie od bieli względem
   najbliższego piksela obrysu (zwykle alfa → ~0). Ciemne cienie zostają.
4. PYŁ — maleńkie (≤ MAX_PYL px) jasne wysepki kryjące (średnia alfa ≥ 200) w tle obok herbu (resztki białego tła)
   → przezroczyste.
Naprawa „do skutku” (MAX_RUND rund z kwantyzacją jak przy zapisie); jeśli otworzyłaby wewnętrzną dziurę
(scripts/herby-dziury), plik zostaje nietknięty i trzeba go ocenić ręcznie (wyjatki.json).
(Prostokątne resztki tła w rogach: przegląd 41 kandydatów — jasne kryjące rogi przy przezroczystym tle — wykazał
same zamierzone białe narożniki tarcz / litery przy krawędzi, więc nie ma takiej reguły.)
Wnętrze herbu (głębiej niż 2–3 px od tła) nie jest zmieniane, wymiary pliku też nie.
Zapis w trybie źródła (paleta P → kwantyzacja 256 kolorów jak scripts/herby-dziury/napraw.py: zapisz; piksele, którym
dithering „rozproszył” alfę o > 48, dostają najbliższy kolor palety bez ditheringu).
Wyjątki ocenione wzrokowo: scripts/herby-krawedzie/wyjatki.json (ścieżka → uzasadnienie) — naprawa i tester je pomijają.
"""
from __future__ import annotations

import glob, json, os, sys

import numpy as np
from PIL import Image
from scipy import ndimage

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))

PROG_ALFY = 128
BIEL = np.array([255.0, 255.0, 255.0])
PROG_JASN = 30.0          # halo: jaśniejsze od obrysu o > 30 (luminancja 0–255)
MAX_ODCHYLKA = 40.0       # odległość koloru od odcinka F → biel
MAX_JASN_F = 190.0        # obrys musi być wyraźnie ciemniejszy od bieli
RDZEN = 5                 # halo tylko ≤ 5 px od „rdzenia” herbu (≥ 5 px od tła)
MAX_BETA = 0.92           # β > 0,92 — piksel praktycznie w kolorze obrysu, nie ruszamy
PROG_HALO_BIEL = 0.30     # „resztki tła” z czystej bieli tylko przy silnym halo mieszanek…
MAX_BIEL_KONTUR = 0.10    # … i rzadkiej bieli na konturze (więcej = zamierzona biała obwódka)
PROG_HALO = 0.12          # tester: halo na > 12% konturu (widoczny pierścień) = błąd
MIN_HALO = 12             # … i co najmniej 12 pikseli
PROG_SCHODKI = 0.30       # tester/naprawa: ≥ 30% schodków konturu twardych (binarna alfa)
MIN_SCHODKI = 15
MIN_MGLA = 8              # mgła: ≥ 8 jasnych półprzezroczystych pikseli tła (alfa ≥ 24) dalej niż 1 px od herbu
MAX_PYL = 4               # wysepki ≤ 4 px …
PYL_PROC = 0.00015        # … albo ≤ 0,015% obrazka (większe obrazki)
K8 = np.ones((3, 3), bool)
MAX_RUND = 8              # naprawa „do skutku”: kolejne warstwy miękkiej otoczki / odsłonięte wysepki pyłu


def lum(c):
    return c[..., 0] * 0.299 + c[..., 1] * 0.587 + c[..., 2] * 0.114


def tlo_zewn(al):
    t = al < PROG_ALFY
    lab, _ = ndimage.label(t)
    b = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return np.isin(lab, b[b > 0])


def warstwy(zewn, al):
    """Numer warstwy brzegu: 0 = półprzezroczyste tło przy herbie, 1 = kontur, 2, 3 …; -1 = dalekie tło."""
    d = ndimage.distance_transform_edt(~zewn)
    w = np.where(zewn, -1, np.ceil(d - 0.5).astype(np.int32))  # 1 → kontur (także po przekątnej: √2 → 1)
    w = np.where(~zewn, np.maximum(w, 1), w)
    przy = zewn & (al > 0) & ndimage.binary_dilation(~zewn, K8)
    w[przy] = 0
    return w


def halo_maska(a, zewn, w, tryb_biel=None):
    """Zwraca (maska halo, beta, kolor F, statystyki). a: float32 RGBA."""
    rgb, al = a[..., :3], a[..., 3]
    h, wd = al.shape
    L = lum(rgb)
    # najbliższy piksel każdej głębszej warstwy (1..7) — droga „w głąb”
    idx = {}
    for k in range(1, 8):
        s = (w == k) & (al >= 250)
        if s.sum() == 0:
            continue
        _, (iy, ix) = ndimage.distance_transform_edt(~s, return_indices=True)
        idx[k] = (iy, ix)
    halo = np.zeros((h, wd), bool)
    beta = np.ones((h, wd), np.float32)
    F = rgb.copy()
    kontur = w == 1
    nk = max(1, int(kontur.sum()))
    biel_kontur = float(((rgb.min(-1) >= 240) & kontur & (al >= PROG_ALFY)).sum()) / nk

    def ocen(sel, warstwa, pozw_biel):
        ys, xs = np.nonzero(sel)
        if not len(ys):
            return np.zeros(0, bool), ys, xs, None, None
        best_l = np.full(len(ys), 1e9)
        best = np.zeros((len(ys), 3), np.float32)
        for k in range(warstwa + 1, warstwa + 5):
            if k not in idx:
                continue
            iy, ix = idx[k]
            fy, fx = iy[ys, xs], ix[ys, xs]
            # tylko „w głąb” — najbliższy piksel warstwy k nie dalej niż (k - warstwa) + 1,5 px
            ok = np.hypot(fy - ys, fx - xs) <= (k - warstwa) + 1.5
            fl = L[fy, fx]
            lepsze = ok & (fl < best_l)
            best_l = np.where(lepsze, fl, best_l)
            best[lepsze] = rgb[fy[lepsze], fx[lepsze]]
        # pas jasny najwyżej 2 px: piksel 2 warstwy głębiej musi być już wyraźnie ciemniejszy (szersza jasna
        # obwódka — np. 3-pikselowy błękitny pierścień przed granatowym — to projekt herbu, nie otoczka)
        g_l = np.full(len(ys), 1e9)
        if warstwa + 2 in idx:
            iy, ix = idx[warstwa + 2]
            fy, fx = iy[ys, xs], ix[ys, xs]
            g_l = np.where(np.hypot(fy - ys, fx - xs) <= 3.5, L[fy, fx], 1e9)
        C = rgb[ys, xs]
        v = best - BIEL
        nv = (v * v).sum(1) + 1e-6
        b = ((C - BIEL) * v).sum(1) / nv
        odch = np.linalg.norm(C - (BIEL + b[:, None] * v), axis=1)
        czysta = C.min(1) >= 240
        m = (best_l < MAX_JASN_F) & (L[ys, xs] - best_l > PROG_JASN) & (odch < MAX_ODCHYLKA) & (b < MAX_BETA)
        m &= L[ys, xs] - g_l > PROG_JASN / 2
        if not pozw_biel:
            m &= ~czysta
        return m, ys, xs, np.clip(b, 0, 1), best

    # tylko przy grubym ciele herbu: cienkie napisy/kreski poza tarczą (szary napis z antyaliasingiem) to rysunek,
    # nie otoczka — „odmieszanie” zrobiłoby z nich ciemne, niewidoczne na ciemnym UI kreski
    # … i tylko w głównym ciele herbu (składowe ≥ 15% pikseli kryjących): osobne napisy obok tarczy (czarne litery
    # „GKS ORZEŁ” nad tarczą) zostają jak są — bez jasnego obrysu byłyby nieczytelne na ciemnym UI
    lab, n = ndimage.label(al >= PROG_ALFY, K8)
    if n:
        rozm = ndimage.sum(np.ones_like(al), lab, range(1, n + 1))
        cialo = np.isin(lab, 1 + np.nonzero(rozm >= 0.15 * rozm.sum())[0])
    else:
        cialo = np.zeros((h, wd), bool)
    rdzen = (w >= RDZEN) & cialo
    if rdzen.any():  # zasięg „po herbie” (geodezyjnie, przez piksele kryjące) — napis obok tarczy się nie łapie
        przy_rdzeniu = ndimage.binary_dilation(rdzen, K8, iterations=RDZEN, mask=al >= PROG_ALFY)
        przy_rdzeniu |= ndimage.binary_dilation(przy_rdzeniu, K8) & (w == 0)
    else:
        przy_rdzeniu = np.zeros((h, wd), bool)

    def przebieg(pozw_biel):
        hm = np.zeros((h, wd), bool)
        wyn = []
        for warstwa in range(0, 3):
            sel = (w == warstwa) & (al > 0) & przy_rdzeniu
            if warstwa >= 2:  # warstwa 2 tylko pod halo warstwy 1
                sel &= ndimage.binary_dilation(hm & (w == warstwa - 1), K8)
            m, ys, xs, b, best = ocen(sel, warstwa, pozw_biel)
            if len(ys):
                hm[ys[m], xs[m]] = True
                wyn.append((ys[m], xs[m], b[m], best[m]))
        return hm, wyn

    hm, wyn = przebieg(False)
    halo_mix = float((hm & kontur).sum()) / nk
    if tryb_biel is None:
        tryb_biel = halo_mix >= PROG_HALO_BIEL and biel_kontur <= MAX_BIEL_KONTUR
    if tryb_biel:
        hm, wyn = przebieg(True)
    for ys, xs, b, best in wyn:
        halo[ys, xs] = True
        beta[ys, xs] = b
        F[ys, xs] = best
    st = dict(halo=float((halo & kontur).sum()) / nk, halo_px=int((halo & (w <= 1)).sum()),
              biel_kontur=round(biel_kontur, 3), tryb_biel=bool(tryb_biel))
    return halo, beta, F, st


def schodki(al, zewn):
    kont = ~zewn & ndimage.binary_dilation(zewn, K8)
    zp = np.pad(zewn, 1)  # bez zawijania: poza ramką obrazka nie ma tła (np.roll łączył lewy brzeg z prawym)
    h, w = zewn.shape
    e = lambda dy, dx: zp[1 + dy:1 + dy + h, 1 + dx:1 + dx + w]
    rog = kont & (e(0, 1) | e(0, -1)) & (e(1, 0) | e(-1, 0))
    rog &= ~cienkie(al >= PROG_ALFY)  # kreski 1–2 px nie da się wygładzić (naprawa ich nie rusza)
    maxzew = ndimage.maximum_filter(np.where(zewn, al, 0), size=3)
    tw = rog & (al >= 247) & (maxzew <= 8)
    nr, nt = int(rog.sum()), int(tw.sum())
    return nt, nr


def pyl(al, rgb, zewn):
    """Maleńkie jasne wysepki kryjące odcięte od reszty herbu."""
    solid = al >= PROG_ALFY
    lab, n = ndimage.label(solid, K8)
    if n < 2:
        return np.zeros(al.shape, bool)
    rozm = ndimage.sum(np.ones_like(al), lab, range(1, n + 1))
    jas = ndimage.mean(rgb.min(-1), lab, range(1, n + 1))
    kryje = ndimage.mean(al, lab, range(1, n + 1))  # ≥ 200: kryjąca resztka, nie kropka ditheringu półprzezroczystej krawędzi
    lim = max(MAX_PYL, int(PYL_PROC * al.size))
    duze = rozm.max()
    zle = [i + 1 for i in range(n) if rozm[i] <= lim and jas[i] >= 200 and kryje[i] >= 200 and rozm[i] < duze]
    if not zle:
        return np.zeros(al.shape, bool)
    m = np.isin(lab, zle)
    # tylko wysepki w tle zewnętrznym (nie np. kropki w wycięciach wewnątrz herbu)
    otocz = ndimage.binary_dilation(m, K8, 2) & ~m
    lab2, _ = ndimage.label(m, K8)
    wyn = np.zeros(al.shape, bool)
    for i in range(1, lab2.max() + 1):
        mi = lab2 == i
        ot = ndimage.binary_dilation(mi, K8, 2) & ~mi
        if zewn[ot].mean() > 0.9:
            wyn |= mi
    return wyn


def mgla(a, zewn, w):
    """Jasna „mgła”: półprzezroczyste jasne piksele tła dalej niż 1 px od herbu (miękko wycięte białe tło, poświata,
    linia ramki tła przy krawędzi obrazka). Odmieszanie od bieli względem najbliższego piksela obrysu."""
    rgb, al = a[..., :3], a[..., 3]
    d = ndimage.distance_transform_edt(zewn)
    kand = zewn & (al > 0) & (d > 1.5)
    ref = (w >= 1) & (w <= 4) & (al >= 250)
    if not kand.any() or not ref.any():
        return np.zeros(al.shape, bool), None, None
    _, (iy, ix) = ndimage.distance_transform_edt(~ref, return_indices=True)
    F = rgb[iy, ix]
    v = F - BIEL
    b = np.clip(((rgb - BIEL) * v).sum(-1) / ((v * v).sum(-1) + 1e-6), 0, 1)
    odch = np.linalg.norm(rgb - (BIEL + b[..., None] * v), axis=-1)
    m = kand & (rgb.min(-1) >= 150) & (lum(rgb) - lum(F) > PROG_JASN) & (odch < MAX_ODCHYLKA)
    return m, b, F


def cienkie(m):
    """Elementy węższe niż 3 px (opening 3×3); herb ucięty ramką obrazka nie jest „cienki”."""
    return m & ~ndimage.binary_opening(np.pad(m, 2, mode="edge"), K8)[2:-2, 2:-2]


def wygladz(al, zewn, chron):
    """Alfa z antyaliasingiem z maski kryjącej (nadpróbkowanie 4×). Zwraca float 0..1."""
    h, w = al.shape
    m = al >= PROG_ALFY
    up = np.kron(m.astype(np.float32), np.ones((4, 4), np.float32))
    g = ndimage.gaussian_filter(up, 3.0, mode="nearest") > 0.5
    geo = g.reshape(h, 4, w, 4).mean((1, 3))
    geo = np.maximum(geo, (cienkie(m) | chron).astype(np.float32))
    return geo


def napraw_obraz(a8: np.ndarray, tryb_biel=None):
    """a8: RGBA uint8. Zwraca (nowe RGBA uint8 albo None, cechy)."""
    a = a8.astype(np.float32)
    al = a[..., 3]
    zewn = tlo_zewn(al)
    c = dict(halo=0.0, halo_px=0, schodki=0.0, twarde=0, pyl=0, mgla=0)
    if zewn.sum() == 0 or (~zewn).sum() < 50:
        return None, c
    w = warstwy(zewn, al)
    halo, beta, F, st = halo_maska(a, zewn, w, tryb_biel)
    c.update(st)
    nt, nr = schodki(al, zewn)
    c["twarde"], c["schodki"] = nt, nt / max(1, nr)
    p = pyl(al, a[..., :3], zewn)
    c["pyl"] = int(p.sum())
    mg, mb, mF = mgla(a, zewn, w)
    c["mgla"] = int((mg & (al >= 24)).sum())
    zmiana = False
    b = a.copy()
    if mg.any() and c["mgla"] >= MIN_MGLA:
        b[..., :3] = np.where(mg[..., None], mF, b[..., :3])
        b[..., 3] = np.where(mg, al * mb, b[..., 3])
        zmiana = True
    if c["halo"] > 0 and c["halo_px"] >= 3:
        b[..., :3] = np.where(halo[..., None], F, b[..., :3])
        b[..., 3] = np.where(halo, al * beta, b[..., 3])
        zmiana = True
    if p.any():
        b[..., 3][p] = 0
        zmiana = True
    if c["schodki"] >= PROG_SCHODKI and nt >= MIN_SCHODKI:
        al2 = b[..., 3]
        zewn2 = tlo_zewn(al2)
        pas = ndimage.distance_transform_edt(~zewn2) <= 2.5
        pas &= ndimage.distance_transform_edt(zewn2) <= 2.5
        chron = ~pas & ~zewn2
        geo = wygladz(al2, zewn2, chron) * 255.0
        wewn = al2 >= PROG_ALFY
        nowa = np.where(wewn, np.minimum(al2, geo), np.maximum(al2, geo))
        nowa = np.where(pas, nowa, al2)
        # nowe piksele po stronie tła: kolor najbliższego piksela herbu
        dodane = (nowa > 0) & (al2 < PROG_ALFY) & pas
        if dodane.any():
            _, (iy, ix) = ndimage.distance_transform_edt(~wewn, return_indices=True)
            b[..., :3] = np.where(dodane[..., None], b[iy, ix, :3], b[..., :3])
        b[..., 3] = nowa
        zmiana = True
    if not zmiana:
        return None, c
    b[..., :3] = np.where((b[..., 3] < 0.5)[..., None], 0, b[..., :3])
    return np.clip(np.rint(b), 0, 255).astype(np.uint8), c


def zle(c) -> list[str]:
    """Błędy krawędzi wg progów testera."""
    z = []
    if c["halo"] > PROG_HALO and c["halo_px"] >= MIN_HALO:
        z.append(f"halo {c['halo']*100:.0f}% konturu")
    if c["schodki"] >= PROG_SCHODKI and c["twarde"] >= MIN_SCHODKI:
        z.append(f"schodkowa alfa ({c['twarde']} twardych schodków, {c['schodki']*100:.0f}%)")
    if c["mgla"] >= MIN_MGLA:
        z.append(f"jasna mgła tła ({c['mgla']} px)")
    if c["pyl"] > 0:
        z.append(f"pył tła ({c['pyl']} px)")
    return z


_DZIURY = None


def dziury(a: np.ndarray) -> float:
    """Suma wewnętrznych dziur wg scripts/herby-dziury/napraw.py (bez liter napisów) — naprawa krawędzi nie może ich
    otworzyć (np. przerwana cienka ramka rombu łączy tło z wnętrzem)."""
    global _DZIURY
    if _DZIURY is None:
        import importlib.util
        sp = importlib.util.spec_from_file_location("herby_dziury_napraw", os.path.join(KAT, "../herby-dziury/napraw.py"))
        _DZIURY = importlib.util.module_from_spec(sp); sp.loader.exec_module(_DZIURY)
    _, sk, _ = _DZIURY.analiza(a)
    return sum(c["frac"] for _, _, c in sk if _DZIURY.decyzja(c) != "ZOSTAW")


def bez_halo(im: Image.Image) -> Image.Image:
    """API dla skryptów wycinania tła (wojewodztwa/herby.py: bez_dziur → wytnij, oryginaly/wytnij_tlo.py,
    herby-obce/wytnij.py): zdejmuje otoczkę, pył i schodki z już wyciętego herbu. RGBA → RGBA."""
    a = np.array(im.convert("RGBA"))
    zm = False
    for _ in range(MAX_RUND):
        nowe, c = napraw_obraz(a)
        if nowe is None:
            break
        a, zm = nowe, True
        if not zle(napraw_obraz(a)[1]):
            break
    if zm and dziury(a) > dziury(np.array(im.convert("RGBA"))) + 0.005:
        return im
    return Image.fromarray(a, "RGBA") if zm else im


def wynik(im_src: Image.Image, a: np.ndarray) -> Image.Image:
    out = Image.fromarray(a, "RGBA")
    if im_src.mode == "P":
        out = out.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
        # dithering rozprasza też alfę: w pasie półprzezroczystej krawędzi robi kryjące jasne kropki co kilka px
        # („pył”) — piksele, którym alfa uciekła o > 48, dostają najbliższy kolor palety bez ditheringu
        idx = np.array(out)
        q = np.array(out.convert("RGBA")).astype(np.int32)
        zle_a = np.abs(q[..., 3] - a[..., 3].astype(np.int32)) > 48
        if zle_a.any():
            pal = np.array(out.getpalette(rawmode="RGBA"), np.int32).reshape(-1, 4)
            src = a[zle_a].astype(np.int32)
            d = ((src[:, None, :] - pal[None, :, :]) ** 2 * np.array([1, 1, 1, 4])).sum(-1)
            idx[zle_a] = d.argmin(1)
            nowy = Image.fromarray(idx.astype(np.uint8), "P")
            nowy.putpalette(out.getpalette(rawmode="RGBA"), rawmode="RGBA")
            out = nowy
    return out



def napraw_plik(im: Image.Image):
    """Naprawa do skutku: zdjęcie jednej warstwy halo odsłania następną (miękki, kilkupikselowy przejściowy brzeg),
    a wysepki pyłu mogą się odsłonić po zdjęciu halo — powtarzamy (z kwantyzacją jak przy zapisie), aż tester będzie
    czysty albo nic się nie zmienia. Zwraca (obraz do zapisu albo None, błędy przed, błędy po)."""
    a = np.array(im.convert("RGBA"))
    _, c = napraw_obraz(a)
    przed = zle(c)
    if not przed:
        return None, przed, przed
    out, po = None, przed
    for _ in range(MAX_RUND):
        nowe, c = napraw_obraz(a)
        if nowe is None:
            break
        out = wynik(im, nowe)
        a = np.array(out.convert("RGBA"))
        _, c = napraw_obraz(a)
        po = zle(c)
        if not po:
            break
    for _ in range(3):  # zostały same pojedyncze wysepki (zdjęcie halo odsłania je po kawałku) — tylko pył
        if not po or any(not z.startswith("pył") for z in po):
            break
        f = a.astype(np.float32)
        a = a.copy()
        a[pyl(f[..., 3], f[..., :3], tlo_zewn(f[..., 3])), 3] = 0
        out = wynik(im, a)
        a = np.array(out.convert("RGBA"))
        _, c = napraw_obraz(a)
        po = zle(c)
    if out is not None and dziury(np.array(out.convert("RGBA"))) > dziury(np.array(im.convert("RGBA"))) + 0.005:
        return None, przed, przed + ["naprawa otwiera dziury wewnątrz herbu — oceń ręcznie (wyjatki.json)"]
    return out, przed, po


def wszystkie():
    return sorted(glob.glob(os.path.join(GRA, "assets/herby/**/*.png"), recursive=True))


def wczytaj_wyjatki():
    p = os.path.join(KAT, "wyjatki.json")
    return json.load(open(p)) if os.path.exists(p) else {}


def samotest() -> list[str]:
    bledy = []
    yy, xx = np.mgrid[0:120, 0:120]
    r2 = (xx - 60) ** 2 + (yy - 60) ** 2
    zielony = np.array([40, 140, 70])

    def kolo(halo: bool, biala_obw: bool = False):
        a = np.zeros((120, 120, 4), np.uint8)
        a[r2 < 52 ** 2] = (*zielony, 255)
        a[r2 < 44 ** 2] = (250, 250, 250, 255)
        if biala_obw:
            a[(r2 < 52 ** 2) & (r2 >= 50 ** 2)] = (255, 255, 255, 255)
        if halo:  # pierścień 2 px mieszanki zieleni z bielą poza obrysem (binarna alfa)
            m = (r2 >= 52 ** 2) & (r2 < 54 ** 2)
            a[m] = (*(0.4 * zielony + 0.6 * 255).astype(np.uint8), 255)
        return a

    _, c = napraw_obraz(kolo(True))
    if not zle(c):
        bledy.append("nie wykryto halo/schodków na kole z jasną otoczką")
    nowe, _ = napraw_obraz(kolo(True))
    if nowe is None:
        bledy.append("brak naprawy koła z otoczką")
    else:
        _, c2 = napraw_obraz(nowe)
        if zle(c2):
            bledy.append(f"po naprawie nadal błędy: {zle(c2)}")
        kraw = nowe[(r2 >= 51 ** 2) & (r2 < 54 ** 2)]
        if ((kraw[:, 3] > 0) & (kraw[:, 3] < 255)).mean() < 0.2:
            bledy.append("po naprawie krawędź bez antyaliasingu")
        if tuple(nowe[60, 60, :3]) != (250, 250, 250):
            bledy.append("naprawa zmieniła wnętrze")
    # zamierzona biała obwódka (2 px czystej bieli, z antyaliasingiem) — nie ruszać
    a = kolo(False, biala_obw=True)
    rr = np.sqrt(r2)
    aa = np.clip(52 - rr + 0.5, 0, 1)
    a[..., :3] = np.where(((aa > 0) & (rr >= 50))[..., None], 255, a[..., :3])
    a[..., 3] = (aa * 255).astype(np.uint8)
    _, c = napraw_obraz(a)
    if zle(c) or c["halo_px"] > 0:
        bledy.append(f"zamierzona biała obwódka uznana za błąd: {zle(c)} halo_px={c['halo_px']}")
    return bledy


def main(argv):
    if "--samotest" in argv:
        print(json.dumps({"przypadki": 5, "bledy": samotest()}, ensure_ascii=False))
        return 0
    pliki = [p for p in argv if p.endswith(".png")] or wszystkie()
    if "--sprawdz" in argv:
        wyn = []
        for p in pliki:
            _, c = napraw_obraz(np.array(Image.open(p).convert("RGBA")))
            z = zle(c)
            if z:
                wyn.append({"plik": os.path.relpath(p, GRA), "bledy": z})
        print(json.dumps({"sprawdzone": len(pliki), "zle": wyn}, ensure_ascii=False))
        return 0
    sucho = "--sucho" in argv
    lista = argv[argv.index("--lista") + 1] if "--lista" in argv else None
    wyjatki = wczytaj_wyjatki()
    naprawione = []
    for p in pliki:
        rel = os.path.relpath(p, GRA)
        if rel in wyjatki:
            continue
        im = Image.open(p)
        im.load()
        out, z, po = napraw_plik(im)
        if out is None:
            if z:
                print(f"  POMINIETY {rel}: {'; '.join(po)}")
            continue
        naprawione.append((rel, z))
        if po:
            print(f"  NADAL {rel}: {'; '.join(po)}")
        if not sucho:
            out.save(p, optimize=True)
    print(f"{'(sucho) ' if sucho else ''}sprawdzone: {len(pliki)}; naprawione: {len(naprawione)}")
    if lista:
        with open(lista, "w") as f:
            for rel, z in naprawione:
                f.write(f"{rel}\t{'; '.join(z)}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
