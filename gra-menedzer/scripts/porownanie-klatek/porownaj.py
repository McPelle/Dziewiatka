#!/usr/bin/env python3
"""Porównanie zrzutów gry z klatkami wzorca (arkusze „Gry B”) albo dwóch naszych zrzutów (przed/po).

Wymaga tylko Pillow i numpy (licencje HPND / BSD). Klatek wzorca NIE trzymamy w repo:
katalog podaje się argumentem --katalog-wzorca albo zmienną DZIEWIATKA_WZORZEC.

Tryby:
  wzorzec:  porownaj.py nasz.png --wzorzec 7:12 [--wycinek x,y,w,h] [--wycinek-wzorca x,y,w,h]
  przed/po: porownaj.py --przed a.png --po b.png [--wzorzec 7:12]

Kod wyjścia: 0 = nic gorzej, 1 = co najmniej jedna metryka „gorzej”, 2 = błąd wywołania.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sys
from pathlib import Path

import numpy as np
from PIL import Image

KATALOG = Path(__file__).resolve().parent
DOMYSLNE_PROGI = KATALOG / "progi.json"


def blad(tekst: str):
    """Błąd wywołania/danych: komunikat na stderr i kod 2 (odróżnialny od „gorzej” = 1)."""
    print(f"porownaj.py: {tekst}", file=sys.stderr)
    raise SystemExit(2)

# --------------------------------------------------------------------------- wczytywanie


def wczytaj_rgb(sciezka: str | Path) -> np.ndarray:
    with Image.open(sciezka) as im:
        return np.asarray(im.convert("RGB"), dtype=np.float64) / 255.0


def parsuj_prostokat(tekst: str | None, w: int, h: int):
    """„x,y,w,h” w pikselach albo ułamkach (wszystkie ≤ 1 z kropką → ułamki rozmiaru)."""
    if not tekst:
        return None
    czesci = [float(c) for c in tekst.split(",")]
    if len(czesci) != 4:
        blad(f"Prostokąt musi mieć 4 liczby x,y,w,h: {tekst!r}")
    if all(c <= 1.0 for c in czesci) and "." in tekst:
        czesci = [czesci[0] * w, czesci[1] * h, czesci[2] * w, czesci[3] * h]
    x, y, ww, hh = (int(round(c)) for c in czesci)
    x, y = max(0, x), max(0, y)
    ww, hh = min(ww, w - x), min(hh, h - y)
    if ww < 16 or hh < 16:
        blad(f"Wycinek {tekst!r} jest za mały (min. 16×16 px) albo poza obrazem {w}×{h}")
    return x, y, ww, hh


def wytnij(img: np.ndarray, prostokat):
    if prostokat is None:
        return img
    x, y, w, h = prostokat
    return img[y:y + h, x:x + w]


def katalog_wzorca(arg: str | None) -> Path:
    k = arg or os.environ.get("DZIEWIATKA_WZORZEC")
    if not k:
        blad("Podaj katalog klatek wzorca: --katalog-wzorca DIR albo DZIEWIATKA_WZORZEC=DIR")
    p = Path(k)
    if not p.is_dir():
        blad(f"Brak katalogu wzorca: {p}")
    return p


def wczytaj_wzorzec(spec: str, katalog: Path, progi: dict):
    """spec = „N” (cały arkusz) albo „N:K” (kafel K, numerowany wierszami od 1)."""
    arkusz = progi.get("arkusz", {})
    if ":" in spec:
        n, k = spec.split(":", 1)
        n, k = int(n), int(k)
    else:
        n, k = int(spec), None
    plik = None
    for rozszerzenie in (".jpg", ".png", ".jpeg", ".webp"):
        kandydat = katalog / f"N{n}{rozszerzenie}"
        if kandydat.exists():
            plik = kandydat
            break
    if plik is None:
        blad(f"Brak klatki N{n} w {katalog}")
    img = wczytaj_rgb(plik)
    opis = f"N{n}"
    if k is not None:
        kol, wier = int(arkusz.get("kolumny", 3)), int(arkusz.get("wiersze", 4))
        if not 1 <= k <= kol * wier:
            blad(f"Kafel {k} poza zakresem 1..{kol * wier}")
        h, w = img.shape[:2]
        kw, kh = w // kol, h // wier
        r, c = divmod(k - 1, kol)
        img = img[r * kh:(r + 1) * kh, c * kw:(c + 1) * kw]
        gora = int(arkusz.get("obetnij_gore_kafla_px", 0))  # pasek ze znacznikiem czasu
        if gora:
            img = img[gora:]
        opis += f":{k}"
    return img, opis


# --------------------------------------------------------------------------- narzędzia obrazu


def luminancja(rgb: np.ndarray) -> np.ndarray:
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def do_rozmiaru(rgb: np.ndarray, w: int, h: int) -> np.ndarray:
    if rgb.shape[1] == w and rgb.shape[0] == h:
        return rgb
    im = Image.fromarray(np.clip(rgb * 255.0 + 0.5, 0, 255).astype(np.uint8))
    return np.asarray(im.resize((w, h), Image.LANCZOS), dtype=np.float64) / 255.0


def kadruj_do_proporcji(rgb: np.ndarray, proporcja: float) -> np.ndarray:
    """Środkowy wycinek o proporcji w/h (bez rozciągania)."""
    h, w = rgb.shape[:2]
    if w / h > proporcja:
        nw = max(16, int(round(h * proporcja)))
        x = (w - nw) // 2
        return rgb[:, x:x + nw]
    nh = max(16, int(round(w / proporcja)))
    y = (h - nh) // 2
    return rgb[y:y + nh]


def splot_1d(a: np.ndarray, jadro: np.ndarray, os_: int) -> np.ndarray:
    r = len(jadro) // 2
    pad = [(0, 0)] * a.ndim
    pad[os_] = (r, r)
    p = np.pad(a, pad, mode="reflect")
    wynik = np.zeros_like(a)
    n = a.shape[os_]
    for i, wsp in enumerate(jadro):
        wynik += wsp * np.take(p, np.arange(i, i + n), axis=os_)
    return wynik


def gauss(a: np.ndarray, sigma: float) -> np.ndarray:
    r = int(math.ceil(3 * sigma))
    x = np.arange(-r, r + 1, dtype=np.float64)
    j = np.exp(-(x ** 2) / (2 * sigma ** 2))
    j /= j.sum()
    return splot_1d(splot_1d(a, j, 0), j, 1)


def pudelko(a: np.ndarray, r: int) -> np.ndarray:
    j = np.full(2 * r + 1, 1.0 / (2 * r + 1))
    return splot_1d(splot_1d(a, j, 0), j, 1)


def sobel(y: np.ndarray):
    p = np.pad(y, 1, mode="reflect")
    gx = (p[:-2, 2:] + 2 * p[1:-1, 2:] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[1:-1, :-2] + p[2:, :-2])
    gy = (p[2:, :-2] + 2 * p[2:, 1:-1] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[:-2, 1:-1] + p[:-2, 2:])
    return gx / 4.0, gy / 4.0


# --------------------------------------------------------------------------- metryki


def ssim(a: np.ndarray, b: np.ndarray) -> float:
    """SSIM (Wang i in. 2004) na luminancji 0..1, okno gaussowskie σ=1.5."""
    c1, c2 = (0.01) ** 2, (0.03) ** 2
    mu_a, mu_b = gauss(a, 1.5), gauss(b, 1.5)
    saa = gauss(a * a, 1.5) - mu_a ** 2
    sbb = gauss(b * b, 1.5) - mu_b ** 2
    sab = gauss(a * b, 1.5) - mu_a * mu_b
    mapa = ((2 * mu_a * mu_b + c1) * (2 * sab + c2)) / ((mu_a ** 2 + mu_b ** 2 + c1) * (saa + sbb + c2))
    return float(mapa[5:-5, 5:-5].mean()) if min(a.shape) > 20 else float(mapa.mean())


def jasnosc(y: np.ndarray) -> dict:
    v = y * 255.0
    p5, p50, p95 = np.percentile(v, [5, 50, 95])
    return {"srednia": float(v.mean()), "odchylenie": float(v.std()),
            "p5": float(p5), "p50": float(p50), "p95": float(p95)}


def kolor(rgb: np.ndarray) -> dict:
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60.0
    # średni odcień kołowo, ważony nasyceniem (szarości nie mają odcienia)
    wagi = s * (d > 1e-3)
    if wagi.sum() > 1e-6:
        kat = np.deg2rad(h)
        odcien = float(np.rad2deg(math.atan2((np.sin(kat) * wagi).sum(), (np.cos(kat) * wagi).sum())) % 360)
    else:
        odcien = 0.0
    y = luminancja(rgb)
    return {"odcien": odcien, "nasycenie": float(s.mean() * 100), "wartosc": float(mx.mean() * 100),
            # balans: średnie (R−Y) i (B−Y) w jednostkach 0..255 (dodatnie = cieplej / chłodniej)
            "balans_czerwony": float((r - y).mean() * 255), "balans_niebieski": float((b - y).mean() * 255)}


def ostrosc(y: np.ndarray) -> float:
    """Wariancja Laplasjanu (jasność 0..255), liczona na obrazie we wspólnym rozmiarze."""
    v = y * 255.0
    p = np.pad(v, 1, mode="reflect")
    lap = p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] - 4 * v
    return float(lap.var())


def schodkowatosc(y: np.ndarray, udzial_krawedzi: float = 0.04) -> dict:
    """Miara aliasingu na mocnych krawędziach (w natywnej rozdzielczości).

    Dla najsilniejszych `udzial_krawedzi` pikseli krawędzi:
    - skok: jaka część rozpiętości jasności w profilu wzdłuż gradientu (±2 px) przypada na jeden krok
      piksela (krawędź/linia bez wygładzania → ~1, wygładzona → ~0.5 i mniej);
    - niespojnosc: 1 − spójność kierunku gradientu w oknie 5×5 (schodki na skośnych liniach
      przeskakują między poziomem a pionem).
    Wynik `wartosc` = średnia obu × 100 (0 = gładko, 100 = same schodki).
    """
    gx, gy = sobel(y)
    mag = np.hypot(gx, gy)
    if mag.max() < 1e-6:
        return {"wartosc": 0.0, "skok": 0.0, "niespojnosc": 0.0, "piksele": 0}
    prog = np.quantile(mag, 1.0 - udzial_krawedzi)
    maska = mag >= max(prog, 0.04)
    maska[:3, :] = maska[-3:, :] = False
    maska[:, :3] = maska[:, -3:] = False
    ys, xs = np.nonzero(maska)
    if len(ys) < 20:
        return {"wartosc": 0.0, "skok": 0.0, "niespojnosc": 0.0, "piksele": int(len(ys))}
    if len(ys) > 60000:  # dla dużych zrzutów próbka deterministyczna
        idx = np.linspace(0, len(ys) - 1, 60000).astype(int)
        ys, xs = ys[idx], xs[idx]
    nx, ny = gx[ys, xs] / mag[ys, xs], gy[ys, xs] / mag[ys, xs]
    h, w = y.shape

    def probka(t):
        xx = np.clip(np.rint(xs + nx * t).astype(int), 0, w - 1)
        yy = np.clip(np.rint(ys + ny * t).astype(int), 0, h - 1)
        return y[yy, xx]

    profil = np.stack([probka(t) for t in (-2, -1, 0, 1, 2)], axis=1)
    kroki = np.abs(np.diff(profil, axis=1))
    calosc = profil.max(axis=1) - profil.min(axis=1)  # rozpiętość (działa też dla cienkich linii)
    wazne = calosc > 0.03
    skok = float(np.mean(kroki.max(axis=1)[wazne] / np.maximum(calosc[wazne], 1e-6))) if wazne.any() else 0.0
    skok = min(skok, 1.0)

    # spójność struktury (podwojony kąt) w oknie 5×5
    jxx, jyy, jxy = pudelko(gx * gx, 2), pudelko(gy * gy, 2), pudelko(gx * gy, 2)
    spojnosc = np.sqrt((jxx - jyy) ** 2 + 4 * jxy ** 2) / np.maximum(jxx + jyy, 1e-9)
    niesp = float(1.0 - spojnosc[ys, xs].mean())
    # skok 0.5 to już „pół-wygładzona” krawędź — skalujemy tak, by 0.5→0, 1→1
    skok_n = max(0.0, (skok - 0.5) / 0.5)
    return {"wartosc": float((skok_n + niesp) / 2 * 100), "skok": skok, "niespojnosc": niesp,
            "piksele": int(maska.sum())}


def kontrast_lokalny(y: np.ndarray, r: int = 4) -> float:
    """Średnie lokalne odchylenie jasności (okno (2r+1)², jasność 0..255)."""
    v = y * 255.0
    m = pudelko(v, r)
    var = np.maximum(pudelko(v * v, r) - m * m, 0)
    return float(np.sqrt(var).mean())


def zmierz(rgb_wspolny: np.ndarray, rgb_natywny: np.ndarray, progi: dict) -> dict:
    yw = luminancja(rgb_wspolny)
    yn = luminancja(rgb_natywny)
    j = jasnosc(yw)
    k = kolor(rgb_wspolny)
    sch = schodkowatosc(yn, float(progi.get("schodkowatosc_udzial_krawedzi", 0.04)))
    return {
        "jasnosc_srednia": j["srednia"], "jasnosc_odchylenie": j["odchylenie"],
        "jasnosc_p5": j["p5"], "jasnosc_p50": j["p50"], "jasnosc_p95": j["p95"],
        "nasycenie": k["nasycenie"], "wartosc_hsv": k["wartosc"], "odcien": k["odcien"],
        "balans_czerwony": k["balans_czerwony"], "balans_niebieski": k["balans_niebieski"],
        "ostrosc": ostrosc(yw), "schodkowatosc": sch["wartosc"],
        "schodkowatosc_skok": sch["skok"], "schodkowatosc_niespojnosc": sch["niespojnosc"],
        "kontrast_lokalny": kontrast_lokalny(yw),
    }


# --------------------------------------------------------------------------- werdykty


def roznica(metryka: str, a: float, b: float) -> float:
    if metryka == "odcien":  # różnica kołowa
        return ((a - b + 180) % 360) - 180
    return a - b


def odleglosc(metryka: str, a: float, b: float, opis: dict) -> float:
    d = abs(roznica(metryka, a, b))
    if opis.get("wzgledna"):
        return d / max(abs(b), 1e-6) * 100.0  # w procentach wartości odniesienia
    return d


def werdykt_do_wzorca(m: str, nasz: float, wz: float, opis: dict) -> str:
    """Tryb wzorca: „tak samo” = w tolerancji, „lepiej”/„gorzej” zależnie od kierunku metryki."""
    tol = float(opis["tolerancja_wzorzec"])
    kier = opis.get("kierunek", "blizej")
    d = roznica(m, nasz, wz)
    if opis.get("wzgledna"):
        d = d / max(abs(wz), 1e-6) * 100.0
    if kier == "mniej":  # np. schodkowatość: mniej niż wzorzec = lepiej
        return "lepiej" if d < -tol else ("gorzej" if d > tol else "tak samo")
    if kier == "wiecej":
        return "lepiej" if d > tol else ("gorzej" if d < -tol else "tak samo")
    return "tak samo" if abs(d) <= tol else "gorzej"


def werdykt_przed_po(m: str, przed: float, po: float, wz: float | None, opis: dict) -> str:
    tol = float(opis["tolerancja_zmiana"])
    if wz is not None:  # z wzorcem: lepiej = bliżej wzorca (o więcej niż tolerancja)
        dp, dpo = odleglosc(m, przed, wz, opis), odleglosc(m, po, wz, opis)
        if opis.get("kierunek") in ("mniej", "wiecej"):
            # jeśli przekroczyliśmy wzorzec we właściwą stronę, liczy się kierunek
            znak = -1 if opis["kierunek"] == "mniej" else 1
            if znak * roznica(m, po, wz) > 0 and znak * roznica(m, przed, wz) > 0:
                dp, dpo = -znak * roznica(m, przed, wz), -znak * roznica(m, po, wz)
                if opis.get("wzgledna"):
                    dp, dpo = dp / max(abs(wz), 1e-6) * 100, dpo / max(abs(wz), 1e-6) * 100
        return "lepiej" if dpo < dp - tol else ("gorzej" if dpo > dp + tol else "tak samo")
    d = roznica(m, po, przed)
    if opis.get("wzgledna"):
        d = d / max(abs(przed), 1e-6) * 100.0
    kier = opis.get("kierunek", "blizej")
    if kier == "mniej":
        return "lepiej" if d < -tol else ("gorzej" if d > tol else "tak samo")
    if kier == "wiecej":
        return "lepiej" if d > tol else ("gorzej" if d < -tol else "tak samo")
    # metryka bez kierunku i bez wzorca: zmiana nie jest z definicji gorsza
    return "tak samo" if abs(d) <= tol else "zmiana"


def werdykt_ssim(wartosc: float, opis: dict) -> str:
    if wartosc >= float(opis["lepiej_od"]):
        return "lepiej"
    if wartosc < float(opis["gorzej_ponizej"]):
        return "gorzej"
    return "tak samo"


# --------------------------------------------------------------------------- przygotowanie par


def wspolny_rozmiar(a: np.ndarray, b: np.ndarray, progi: dict, tryb: str):
    """Kadruje `a` (nasze) do proporcji `b` (odniesienie) i skaluje oba do wspólnego rozmiaru."""
    if tryb == "kadruj":
        pb = b.shape[1] / b.shape[0]
        a = kadruj_do_proporcji(a, pb)
    szer = int(progi.get("wspolna_szerokosc", 480))
    ha, wa = b.shape[:2]
    szer = min(szer, wa, a.shape[1]) if progi.get("nie_powiekszaj", True) else szer
    wys = max(16, int(round(szer * ha / wa)))
    return do_rozmiaru(a, szer, wys), do_rozmiaru(b, szer, wys), a


def zaokr(d: dict) -> dict:
    return {k: (round(v, 3) if isinstance(v, float) else v) for k, v in d.items()}


GLOWNE = ["jasnosc_srednia", "jasnosc_odchylenie", "jasnosc_p5", "jasnosc_p50", "jasnosc_p95",
          "nasycenie", "wartosc_hsv", "odcien", "balans_czerwony", "balans_niebieski",
          "ostrosc", "schodkowatosc", "kontrast_lokalny"]

SKROTY = {"jasnosc_srednia": "jasn", "jasnosc_odchylenie": "odch", "jasnosc_p5": "p5", "jasnosc_p50": "p50",
          "jasnosc_p95": "p95", "nasycenie": "nas", "wartosc_hsv": "V", "odcien": "H",
          "balans_czerwony": "R-Y", "balans_niebieski": "B-Y", "ostrosc": "ostr", "schodkowatosc": "schodki",
          "kontrast_lokalny": "kontr", "ssim": "SSIM"}
ZNAK = {"lepiej": "+", "tak samo": "=", "gorzej": "!", "zmiana": "~", "info": "·"}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Porównanie zrzutów z klatkami wzorca lub przed/po.")
    ap.add_argument("zrzut", nargs="?", help="nasz zrzut (tryb wzorca)")
    ap.add_argument("--wzorzec", help="klatka wzorca: N albo N:K (kafel K arkusza, 1..12)")
    ap.add_argument("--katalog-wzorca", help="katalog z N1.jpg… (domyślnie $DZIEWIATKA_WZORZEC)")
    ap.add_argument("--przed", help="zrzut przed zmianą (tryb przed/po)")
    ap.add_argument("--po", help="zrzut po zmianie (tryb przed/po)")
    ap.add_argument("--wycinek", help="x,y,w,h na naszym zrzucie (piksele albo ułamki 0..1)")
    ap.add_argument("--wycinek-wzorca", help="x,y,w,h na kaflu wzorca (piksele albo ułamki 0..1)")
    ap.add_argument("--dopasowanie", choices=["kadruj", "rozciagnij"], default="kadruj",
                    help="jak wyrównać proporcje do odniesienia (domyślnie środkowy wycinek)")
    ap.add_argument("--progi", default=str(DOMYSLNE_PROGI), help="plik progów JSON")
    ap.add_argument("--json", help="zapisz wynik JSON do pliku (zawsze też drukowany na stdout)")
    ap.add_argument("--cicho", action="store_true", help="bez JSON na stdout, tylko linia tekstu")
    a = ap.parse_args(argv)

    progi = json.loads(Path(a.progi).read_text(encoding="utf-8"))
    metr_opisy = progi["metryki"]

    wz_img = wz_opis = None
    if a.wzorzec:
        wz_img, wz_opis = wczytaj_wzorzec(a.wzorzec, katalog_wzorca(a.katalog_wzorca), progi)
        wz_img = wytnij(wz_img, parsuj_prostokat(a.wycinek_wzorca, wz_img.shape[1], wz_img.shape[0]))

    def przygotuj(sciezka):
        img = wczytaj_rgb(sciezka)
        return wytnij(img, parsuj_prostokat(a.wycinek, img.shape[1], img.shape[0]))

    wynik: dict = {"progi": str(a.progi)}
    werdykty: dict = {}

    if a.przed or a.po:
        if not (a.przed and a.po):
            ap.error("tryb przed/po wymaga --przed i --po")
        przed, po = przygotuj(a.przed), przygotuj(a.po)
        odniesienie = wz_img if wz_img is not None else przed
        po_w, odn_w, po_nat = wspolny_rozmiar(po, odniesienie, progi, a.dopasowanie)
        przed_w2, _, przed_nat = wspolny_rozmiar(przed, odniesienie, progi, a.dopasowanie)
        przed_w2 = do_rozmiaru(przed_w2, po_w.shape[1], po_w.shape[0])
        m_przed, m_po = zmierz(przed_w2, przed_nat, progi), zmierz(po_w, po_nat, progi)
        m_wz = zmierz(odn_w, wz_img, progi) if wz_img is not None else None
        wynik.update({"tryb": "przed_po", "przed": a.przed, "po": a.po, "wzorzec": wz_opis,
                      "rozmiar_wspolny": [po_w.shape[1], po_w.shape[0]],
                      "metryki_przed": zaokr(m_przed), "metryki_po": zaokr(m_po)})
        if m_wz:
            wynik["metryki_wzorca"] = zaokr(m_wz)
        ss = ssim(luminancja(przed_w2), luminancja(po_w))
        wynik["ssim_przed_po"] = round(ss, 4)
        werdykty["ssim"] = "tak samo" if ss >= float(progi["ssim_przed_po"]["tak_samo_od"]) else "zmiana"
        if m_wz:
            s1, s2 = ssim(luminancja(przed_w2), luminancja(odn_w)), ssim(luminancja(po_w), luminancja(odn_w))
            wynik["ssim_do_wzorca"] = {"przed": round(s1, 4), "po": round(s2, 4)}
            tol = float(progi["ssim_wzorzec"]["tolerancja_zmiana"])
            werdykty["ssim"] = "lepiej" if s2 > s1 + tol else ("gorzej" if s2 < s1 - tol else "tak samo")
        roznice = {}
        for m in GLOWNE:
            roznice[m] = round(roznica(m, m_po[m], m_przed[m]), 3)
            werdykty[m] = werdykt_przed_po(m, m_przed[m], m_po[m], m_wz[m] if m_wz else None, metr_opisy[m])
        wynik["roznica_po_minus_przed"] = roznice
    else:
        if not a.zrzut or wz_img is None:
            ap.error("tryb wzorca wymaga zrzutu i --wzorzec N[:K] (albo użyj --przed/--po)")
        nasz = przygotuj(a.zrzut)
        nasz_w, wz_w, nasz_nat = wspolny_rozmiar(nasz, wz_img, progi, a.dopasowanie)
        m_n, m_w = zmierz(nasz_w, nasz_nat, progi), zmierz(wz_w, wz_img, progi)
        ss = ssim(luminancja(nasz_w), luminancja(wz_w))
        wynik.update({"tryb": "wzorzec", "zrzut": a.zrzut, "wzorzec": wz_opis,
                      "rozmiar_wspolny": [nasz_w.shape[1], nasz_w.shape[0]],
                      "rozmiar_natywny": {"nasz": [nasz_nat.shape[1], nasz_nat.shape[0]],
                                          "wzorzec": [wz_img.shape[1], wz_img.shape[0]]},
                      "ssim": round(ss, 4), "metryki": zaokr(m_n), "metryki_wzorca": zaokr(m_w)})
        werdykty["ssim"] = werdykt_ssim(ss, progi["ssim_wzorzec"])
        roznice = {}
        for m in GLOWNE:
            roznice[m] = round(roznica(m, m_n[m], m_w[m]), 3)
            werdykty[m] = werdykt_do_wzorca(m, m_n[m], m_w[m], metr_opisy[m])
        wynik["roznica_nasz_minus_wzorzec"] = roznice

    gorzej = [m for m, w in werdykty.items() if w == "gorzej"]
    wynik["werdykty"] = werdykty
    wynik["gorzej"] = gorzej
    wynik["kod_wyjscia"] = 1 if gorzej else 0

    tekst = json.dumps(wynik, ensure_ascii=False, indent=2)
    if a.json:
        Path(a.json).write_text(tekst + "\n", encoding="utf-8")
    if not a.cicho:
        print(tekst)
    # czytelna linia
    if wynik["tryb"] == "wzorzec":
        glowa = f"[wzorzec {wz_opis}] {Path(a.zrzut).name} SSIM={wynik['ssim']:.3f}{ZNAK[werdykty['ssim']]}"
        rz = wynik["roznica_nasz_minus_wzorzec"]
    else:
        glowa = f"[przed/po{' vs ' + wz_opis if wz_opis else ''}] {Path(a.po).name} SSIM={wynik['ssim_przed_po']:.3f}{ZNAK[werdykty['ssim']]}"
        rz = wynik["roznica_po_minus_przed"]
    pola = " ".join(f"{SKROTY[m]}{rz[m]:+.1f}{ZNAK[werdykty[m]]}" for m in GLOWNE
                    if m not in ("jasnosc_p5", "jasnosc_p50", "wartosc_hsv"))
    stan = "GORZEJ: " + ",".join(gorzej) if gorzej else "OK"
    print(f"{glowa} | {pola} | {stan}", file=sys.stderr if not a.cicho else sys.stdout)
    return wynik["kod_wyjscia"]


if __name__ == "__main__":
    sys.exit(main())
