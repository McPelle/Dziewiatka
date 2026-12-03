#!/usr/bin/env python3
"""Flagi kibiców — krok 3: scalenie źródeł → scripts/kibice/flagi_zrodla.json (każdy wpis z URL i datą)
i plik gry src/data/flagiKibicow.ts (same dane: napis, typ, kolory, układ, kształt, symbol).

  python3 -I scripts/kibice/flagi/zapisz.py

Kolejność ważności (ten sam napis = jedna flaga):
1. odczyt.json — flagi odczytane ze zdjęć raportów meczowych (napis, kolory, układ, kształt, symbol — wygląd z obrazu),
2. opisy flag w raportach (napis w cudzysłowie; kolory z opisu, inaczej barwy z karty/klubu),
3. karty ekip stadionowioprawcy.net (nazwy grup u/h/fc jako napisy flag; barwy z karty).
Filtr treści (wspolne_flagi.dozwolony): bez polityki, rasizmu, antysemityzmu, homofobii, wulgaryzmów, symboli zakazanych,
wezwań do przemocy, upamiętnień osób; grupy nieaktywne i „anty-…” pomijane. Rezerwy nie mają wpisów — dziedziczą w grze.
"""
import datetime, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne_flagi import DANE, GRA, TU, barwy, dozwolony, kluby_gry, kolor, norm  # noqa: E402

ZRODLA = os.path.join(os.path.dirname(TU), "flagi_zrodla.json")
PLIK_TS = os.path.join(GRA, "src", "data", "flagiKibicow.ts")
DZIS = datetime.date.today().isoformat()
TYP_GRUPY = {"u": "grupa", "h": "ekipa", "fc": "fanklub", "u/h": "grupa", "h/u": "grupa"}
UKLADY = {"gladka", "pasy_poziom", "pasy_pion", "obszycie", "ramka", "pol_pion", "ukos", "krzyz", "szachownica"}
KSZTALTY = {"plot", "sektorowka", "transparent", "kij"}


def klucz(t):
    return re.sub(r"[^0-9a-z]", "", norm(t))


def z_karty(k):
    out = []
    kol = barwy(k.get("barwy"))
    for g in k.get("grupy", []):
        if re.search(r"nieaktywn|rozwiązan|rozwiazan|była|dawn", g, re.I):
            continue
        m = re.match(r"(.*?)((?:\s*\([uhfc&/ ]+\))+)\s*$", g.strip())
        typy = set(re.findall(r"fc|u|h", m.group(2))) if m else set()
        nazwa = m.group(1).strip() if m else g.strip()
        typ = "fanklub" if typy == {"fc"} else "ekipa" if typy == {"h"} else "grupa"
        nazwa = re.sub(r"\s*\[.*?\]\s*", " ", nazwa).strip()
        if re.match(r"(?i)(fc|fan ?club|fanklub)\s", nazwa) and not typy:  # „FC Ruchu Chorzów” na karcie innego klubu — fanklub obcego klubu
            continue
        if not nazwa or re.match(r"(?i)anty", nazwa) or not dozwolony(nazwa):
            continue
        w = {"t": nazwa, "typ": typ, "zrodlo": k["url"], "data_zrodla": "karta ekipy (stan na dzień odczytu)", "odczyt": DZIS}
        if kol:
            w["k"] = ["#111111", kol[0]] if typ == "ekipa" else kol
            w["u"] = "obszycie" if typ == "ekipa" or len(kol) < 3 else "pasy_poziom"
            w["wyglad"] = f"napis = nazwa grupy z karty ekipy; kolory = barwy z karty („{k.get('barwy')}”); układ pól i krój pisma nieodczytane ze zdjęcia"
        else:
            w["wyglad"] = "napis = nazwa grupy z karty ekipy; kolory = barwy klubu w grze; wygląd nieodczytany"
        out.append(w)
    return out


def z_opisu(o, kart_kol):
    zd = o["zdanie"]
    # kolory z opisu: przymiotniki barw tuż przed „flag…”, np. „biało-zielona flaga”
    m = re.search(r"((?:[a-ząćęłńóśźż]+o-)*[a-ząćęłńóśźż]+[aeyą])\s+(?:flag|sektorówk)", zd, re.I)
    kol = barwy(m.group(1)) if m and all(kolor(x) for x in m.group(1).split("-")) else []
    w = {"t": o["t"], "typ": "haslo", "zrodlo": o["url"], "data_zrodla": o["data"], "odczyt": DZIS, "cytat": zd[:300]}
    if re.search(r"sektorówk", zd, re.I):
        w["ks"] = "sektorowka"
    if kol:
        w["k"], w["u"] = kol, ("pasy_poziom" if len(kol) >= 3 else "obszycie" if len(kol) == 2 else "gladka")
        w["wyglad"] = "napis i kolory z opisu w raporcie meczowym"
    else:
        if kart_kol:
            w["k"] = kart_kol
        w["wyglad"] = "napis z opisu w raporcie meczowym; kolory = barwy klubu (w opisie brak)"
    return w


def main():
    kl = kluby_gry()
    wyc = json.load(open(os.path.join(DANE, "wyciag.json"), encoding="utf-8"))["kluby"]
    odczyt_p = os.path.join(DANE, "odczyt.json")
    odczyt = json.load(open(odczyt_p, encoding="utf-8")) if os.path.exists(odczyt_p) else {}
    wynik, pomin = {}, []
    for n in sorted(set(wyc) | set(k for k in odczyt if not k.startswith("_"))):
        if n not in kl:
            pomin.append(f"{n}: brak klubu w grze")
            continue
        v = wyc.get(n, {"karta": None, "opisy": []})
        kart_kol = barwy((v.get("karta") or {}).get("barwy"))
        lista, juz = [], set()

        def dodaj(w):
            if not dozwolony(w["t"]):
                pomin.append(f"{n}: „{w['t']}” — filtr treści")
                return
            x = klucz(w["t"])
            if x and x not in juz:
                juz.add(x)
                lista.append(w)
        for w in odczyt.get(n, {}).get("flagi", []):
            w = dict(w)
            assert w.get("u", "obszycie") in UKLADY and w.get("ks", "plot") in KSZTALTY and w.get("font", "gotyk") in ("gotyk", "pedzel", "skrypt"), (n, w)
            w.setdefault("zrodlo", odczyt[n].get("raport"))
            w.setdefault("data_zrodla", odczyt[n].get("data"))
            w.setdefault("obraz", odczyt[n].get("zdjecia"))
            w.setdefault("odczyt", odczyt[n].get("odczyt", DZIS))
            w.setdefault("wyglad", "odczyt ze zdjęcia w raporcie meczowym: napis, kolory, układ, kształt")
            dodaj(w)
        for o in v.get("opisy", []):
            dodaj(z_opisu(o, kart_kol))
        if v.get("karta"):
            for w in z_karty(v["karta"]):
                dodaj(w)
        if lista:
            wynik[n] = lista
    with open(ZRODLA, "w", encoding="utf-8") as f:
        json.dump({"opis": "Prawdziwe flagi kibiców (napisy, kolory, układ) — źródła publiczne, bez logowania. Każdy wpis: zrodlo (URL), data_zrodla "
                           "(data meczu/stan karty), odczyt (data odczytu), wyglad (z czego odczytano wygląd). Gra używa tylko danych (src/data/flagiKibicow.ts); "
                           "zdjęć nie kopiujemy — flagi rysuje generator.", "odczyt": DZIS, "kluby": wynik, "pominiete": pomin}, f, ensure_ascii=False, indent=1)
    POLA = ("t", "typ", "k", "n", "u", "ks", "sym", "font")
    wiersze = []
    for n in sorted(wynik):
        fl = [{p: w[p] for p in POLA if w.get(p)} for w in wynik[n]]
        wiersze.append(f" {json.dumps(n, ensure_ascii=False)}: {json.dumps(fl, ensure_ascii=False, separators=(',', ':'))},")
    with open(PLIK_TS, "w", encoding="utf-8") as f:
        f.write("// Prawdziwe flagi kibiców wywieszane na stadionach (plik generowany: scripts/kibice/flagi/zapisz.py — nie edytować ręcznie).\n"
                "// Tylko dane: napis (dokładna pisownia), kolory i układ pól odczytane ze źródła; flaga rysowana generatorem (żadnych zdjęć).\n"
                "// Źródła (URL, data odczytu, z czego odczytano wygląd): scripts/kibice/flagi_zrodla.json. Ładowany leniwie (engine/flagiRealne.ts).\n"
                "import type { FlagaRealna } from \"./flagiKibicowTypy\";\n"
                "export const FLAGI_KIBICOW: Record<string, FlagaRealna[]> = {\n" + "\n".join(wiersze) + "\n};\n")
    print(f"kluby z flagami: {len(wynik)}, flag: {sum(len(x) for x in wynik.values())}, z wyglądem ze zdjęć: "
          f"{sum(1 for x in wynik.values() for w in x if w['wyglad'].startswith('odczyt ze zdj'))}, pominięte: {len(pomin)}")


if __name__ == "__main__":
    main()
