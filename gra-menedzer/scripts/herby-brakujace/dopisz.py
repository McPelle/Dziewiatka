#!/usr/bin/env python3
"""Wpięcie znalezionych ORYGINALNYCH herbów klubów, które gra rysowała jako herb generowany (HerbGen: tarcza z inicjałami).

Dane: scripts/herby-brakujace/dane/znalezione.json — lista wpisów (każdy sprawdzony ręcznie, ze źródłem):
  {"nazwa": "Sokół Kaszewice",            # nazwa drużyny pierwszej (jak w danych gry); rezerwy dziedziczą herb (ui/Herb.tsx)
   "woj": "lodzkie",                      # slug województwa (do nazwy pliku hb-<woj>-<slug>.png)
   "plik": "https://…/herb.png",          # plik herbu ze źródła publicznego
   "strona": "https://…",                 # strona, na której klub/związek/serwis publikuje ten plik jako herb klubu
   "weryfikacja": "…",                    # dlaczego to herb TEGO klubu (nazwa/miejscowość na herbie, kontekst strony)
   "obrobka": "biel" | "grabcut" | "kolor" | "nasycenie" | "gotowy",   # domyślnie "biel" (ten sam proces co gra: herby.wytnij)
   "ramka": [x0, y0, x1, y1],             # opcjonalnie: wycinek obrazu źródłowego (ułamki) przed obróbką
   "kolor": [r, g, b], "tol": 60,         # dla "kolor": jednolite tło w tym kolorze połączone z brzegiem
   "klucz": "hb-…",                       # opcjonalnie: istniejący klucz herbu (np. ten sam znak u innej drużyny klubu)
   "aliasy": ["…"]}                        # opcjonalnie: inne nazwy tej drużyny w danych gry

Obróbka: tło usuwane, ciasny kadr, 2% marginesu, skalowanie z premultiplikacją alfy do 256 px, PNG z paletą 256 kolorów
(scripts/wojewodztwa/herby.py: wytnij + zapisz; dla tła niebiałego scripts/oryginaly/wytnij_tlo.py). Wynik:
assets/herby/hb-<woj>-<slug>.png, wpis require() w src/data/herby.ts i nazwa → klucz w src/data/herbyNazwy.ts — w bloku
oznaczonym „herby-brakujace/dopisz.py” (przebudowywanym w całości przy każdym uruchomieniu; źródło w komentarzu, nigdy w UI).

  python3 scripts/herby-brakujace/dopisz.py [--sucho] [--podglad KATALOG] [--tylko "Nazwa"]

Zasady źródeł: publiczne strony bez logowania, uczciwy User-Agent, odstępy, pamięć podręczna (dane/cache); bez Facebooka,
Instagrama i wyszukiwarki Google; bez obchodzenia captchy/Cloudflare/logowania. Niepewny herb = brak wpisu.
"""
import argparse, hashlib, io, json, os, re, sys, time, unicodedata, urllib.error, urllib.request
from urllib.parse import urlparse

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(TU, "..", ".."))
sys.path.insert(0, os.path.join(GRA, "scripts", "wojewodztwa"))
sys.path.insert(0, os.path.join(GRA, "scripts", "oryginaly"))
import herby as herbylib  # noqa: E402  (scripts/wojewodztwa/herby.py — ten sam proces co gra)
from PIL import Image  # noqa: E402
import numpy as np  # noqa: E402

UA = "DziewiatkaHerby/1.0 (gra hobbystyczna; uzupelnianie herbow klubow; zapytania z opoznieniem i pamiecia podreczna)"
CACHE = os.path.join(TU, "dane", "cache")
DANE = os.path.join(TU, "dane", "znalezione.json")
HERBY_TS = os.path.join(GRA, "src", "data", "herby.ts")
NAZWY_TS = os.path.join(GRA, "src", "data", "herbyNazwy.ts")
POCZ = "  // ── herby-brakujace/dopisz.py — początek (blok przebudowywany automatycznie; źródła: scripts/herby-brakujace/dane/znalezione.json)"
KON = "  // ── herby-brakujace/dopisz.py — koniec"
_ost: dict = {}


def pobierz(url):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest() + ".bin")
    if os.path.exists(p):
        return open(p, "rb").read()
    host = urlparse(url).hostname
    t = time.time() - _ost.get(host, 0)
    if t < 1.5:
        time.sleep(1.5 - t)
    for proba in range(3):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40).read()
            _ost[host] = time.time()
            open(p, "wb").write(b)
            return b
        except urllib.error.HTTPError as e:
            _ost[host] = time.time()
            if e.code in (429, 503):
                time.sleep(30 * (proba + 1)); continue
            raise
    raise RuntimeError(f"nie udało się pobrać {url}")


def slug(s):
    s = unicodedata.normalize("NFKD", s.replace("ł", "l").replace("Ł", "L")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def obrob(b, w):
    """Bajty źródła → herb bez tła, 256 px (PIL RGBA)."""
    if b[:5] in (b"<?xml", b"<svg ") or b[:4] == b"<svg":
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as d:
            s, o = os.path.join(d, "h.svg"), os.path.join(d, "h.png")
            open(s, "wb").write(b)
            subprocess.run(["inkscape", s, "--export-type=png", f"--export-filename={o}", "--export-width=1024"], check=True, capture_output=True)
            b = open(o, "rb").read()
    if b[:4] == b"%PDF":  # znak z bazy herbów związku w PDF (wektor) — pierwsza strona, 400 dpi
        import subprocess, tempfile
        with tempfile.TemporaryDirectory() as d:
            s = os.path.join(d, "h.pdf"); open(s, "wb").write(b)
            subprocess.run(["pdftoppm", "-r", str(w.get("dpi", 400)), "-png", "-f", "1", "-l", "1", "-singlefile", s, os.path.join(d, "h")], check=True, capture_output=True)
            b = open(os.path.join(d, "h.png"), "rb").read()
    im = Image.open(io.BytesIO(b))
    im = im.convert("RGBA")
    if max(im.size) > 1400 and not w.get("ramka"):  # bardzo duże źródło (A4) — kadr do treści przed obróbką
        a = np.asarray(im.convert("RGB")).astype(np.int32)
        maska = (a.min(-1) < 235)
        ys, xs = np.where(maska)
        if len(ys):
            m = 8
            im = im.crop((max(0, xs.min() - m), max(0, ys.min() - m), min(im.width, xs.max() + m + 1), min(im.height, ys.max() + m + 1)))
    if w.get("ramka"):
        x0, y0, x1, y1 = w["ramka"]
        im = im.crop((round(x0 * im.width), round(y0 * im.height), round(x1 * im.width), round(y1 * im.height)))
    ob = w.get("obrobka", "biel")
    if ob in ("grabcut", "kolor", "nasycenie"):
        import wytnij_tlo as wt
        if ob == "grabcut":
            m = wt.grabcut(im, ramka=w.get("ramkaGc"))
        elif ob == "nasycenie":  # tło szare/czarno-białe (zdjęcie w odcieniach szarości), herb kolorowy z kolorowym obrysem
            hsv = np.asarray(im.convert("RGB").convert("HSV")).astype(np.int32)
            m = (hsv[..., 1] >= w.get("smin", 90)) & (hsv[..., 2] >= w.get("vmin", 60))
        else:
            m = _kolor_maska(im, tuple(w["kolor"]), w.get("tol", 60))
        im = wt.wykoncz(im, m, piorko=w.get("piorko", 0.8))
        bufor = io.BytesIO(); im.save(bufor, "PNG"); b = bufor.getvalue()
    elif ob == "gotowy":  # plik już przezroczysty — tylko kadr i skala (wytnij nie znajdzie bieli przy krawędzi)
        bufor = io.BytesIO(); im.save(bufor, "PNG"); b = bufor.getvalue()
    else:
        bufor = io.BytesIO(); im.save(bufor, "PNG"); b = bufor.getvalue()
    out = herbylib.wytnij(b)
    if out is None:
        raise RuntimeError("wytnij(): prawie nic nie zostało — to nie herb albo tło niewycięte")
    a = np.asarray(out)
    if (a[..., 3] < 8).mean() < 0.02:
        raise RuntimeError("wynik bez przezroczystości (tło niewycięte)")
    return out


def _kolor_maska(im, rgb, tol):
    """Maska HERBU: wszystko poza tłem w kolorze rgb połączonym z brzegiem obrazu."""
    from collections import deque
    a = np.asarray(im.convert("RGB")).astype(np.int32)
    h, wd = a.shape[:2]
    blisko = (np.abs(a - np.array(rgb)).sum(-1) <= tol)
    tlo = np.zeros((h, wd), bool); dq = deque()
    for x in range(wd):
        for y in (0, h - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    for y in range(h):
        for x in (0, wd - 1):
            if blisko[y, x] and not tlo[y, x]: tlo[y, x] = True; dq.append((y, x))
    while dq:
        y, x = dq.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < wd and blisko[ny, nx] and not tlo[ny, nx]:
                tlo[ny, nx] = True; dq.append((ny, nx))
    return ~tlo


def blok_ts(linie):
    return [POCZ] + linie + [KON]


def wstaw_blok(plik, linie, kotwica):
    """Podmienia blok POCZ…KON (albo wstawia go przed `kotwica` — końcem literału obiektu)."""
    s = open(plik, encoding="utf-8").read()  # świeży odczyt tuż przed zapisem (inni agenci mogą dopisywać)
    nowy = "\n".join(blok_ts(linie)) + "\n"
    if POCZ in s:
        i = s.index(POCZ); j = s.index(KON, i) + len(KON) + 1
        s = s[:i] + nowy + s[j:]
    else:
        i = s.index(kotwica) + 1  # po znaku nowej linii, przed „};”
        s = s[:i] + nowy + s[i:]
    open(plik, "w", encoding="utf-8").write(s)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sucho", action="store_true", help="tylko obróbka do katalogu podglądu, bez zmian w grze")
    ap.add_argument("--podglad", help="katalog na wycięte herby (kontrola wzrokowa)")
    ap.add_argument("--tylko", help="tylko wpis o tej nazwie")
    a = ap.parse_args()
    wpisy = json.load(open(DANE, encoding="utf-8"))
    l_herby, l_nazwy, bledy = [], [], []
    istn_nazwy = open(NAZWY_TS, encoding="utf-8").read()
    if POCZ in istn_nazwy:
        i = istn_nazwy.index(POCZ); j = istn_nazwy.index(KON, i)
        istn_nazwy = istn_nazwy[:i] + istn_nazwy[j:]
    for w in wpisy:
        klucz = w.get("klucz")
        if not klucz:
            klucz = f"hb-{w['woj']}-{slug(w['nazwa'])}"
            plik = os.path.join(GRA, "assets", "herby", f"{klucz}.png")
            if not a.tylko or a.tylko == w["nazwa"]:
                try:
                    im = obrob(pobierz(w["plik"]), w)
                except Exception as e:  # noqa: BLE001
                    bledy.append(f"{w['nazwa']}: {e}"); continue
                if a.podglad:
                    os.makedirs(a.podglad, exist_ok=True); herbylib.zapisz(im, os.path.join(a.podglad, f"{klucz}.png"))
                if not a.sucho:
                    herbylib.zapisz(im, plik)
            if not os.path.exists(plik) and not a.sucho:
                bledy.append(f"{w['nazwa']}: brak pliku {plik}"); continue
            l_herby.append(f'  "{klucz}": require("../../assets/herby/{klucz}.png"), // {w["nazwa"]} — {w["plik"]}')
        zr = f'{w.get("strona") or w.get("plik")} — {w.get("weryfikacja", "")}'.replace("\n", " ")
        for n in [w["nazwa"], *w.get("aliasy", [])]:
            if re.search(r'^\s*"' + re.escape(n) + r'":', istn_nazwy, re.M):
                bledy.append(f"{n}: nazwa już jest w herbyNazwy.ts poza blokiem — pomijam (sprawdź ręcznie)"); continue
            l_nazwy.append(f'  "{n}": "{klucz}", // {zr}')
    if not a.sucho:
        wstaw_blok(HERBY_TS, l_herby, "\n};\nfor (const k in HERBY_GEN)")
        wstaw_blok(NAZWY_TS, l_nazwy, "\n};\nuzupelnij(HERB_PO_NAZWIE")
    print(f"herbów: {len(l_herby)}, nazw: {len(l_nazwy)}, błędów: {len(bledy)}")
    for b in bledy:
        print("  !", b)


if __name__ == "__main__":
    main()
