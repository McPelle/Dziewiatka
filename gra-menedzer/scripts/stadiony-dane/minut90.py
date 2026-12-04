#!/usr/bin/env python3
"""Braki danych klubów (rok założenia, pojemność, nazwa i adres stadionu) z publicznych kart „Skarb – O klubie” 90minut.pl
— dla WSZYSTKICH 16 województw (etap audytu scripts/audyt-wojewodztw/minut90_audyt.py miał indeksy tylko dla dwóch).

  python3 -I scripts/stadiony-dane/minut90.py <macierz.json> <katalog_roboczy> [--woj małopolskie,łódzkie]

Rdzeń (dobór grupy 90minut, pary nazw, potwierdzenie miejscowością klubu na karcie lub w nazwie 90minut, progi
rok 1880–2026 i pojemność 50–60 000) to minut90_audyt.py — tu tylko import, bez zmian. Pobieranie: scripts/wojewodztwa
(wspolne.pobierz: uczciwy User-Agent, odstęp 2 s na host, pamięć podręczna gzip, 403/429 nie są obchodzone).
Dodatkowo z tej samej, już potwierdzonej karty: nazwa stadionu (tekst przed „pojemność”, gdy jest) i adres —
tylko dla klubów, którym w grze ich brakuje. Wynik: <katalog>/propozycje.json (format scal.py; pola zalozenie,
pojemnosc, barwy, stadion, adres — każde z URL-em karty).
"""
import html, json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "audyt-wojewodztw"))
sys.path.insert(0, os.path.join(TU, "..", "wojewodztwa"))
import minut90_audyt as ma  # noqa: E402
import minut90 as m90  # noqa: E402
from wspolne import norm, log  # noqa: E402

# ligireg-N.html na 90minut.pl (sprawdzone 4.12.2026 nagłówkami „IV liga 2026/2027, grupa: …”)
INDEKS_WSZYSTKIE = {"kujawsko-pomorskie": 1, "lubelskie": 2, "lubuskie": 3, "łódzkie": 4, "małopolskie": 5, "mazowieckie": 6, "opolskie": 7,
                    "podkarpackie": 8, "podlaskie": 9, "pomorskie": 10, "śląskie": 11, "świętokrzyskie": 12, "warmińsko-mazurskie": 13,
                    "wielkopolskie": 14, "zachodniopomorskie": 15, "dolnośląskie": 16}
ma.INDEKS_90.update(INDEKS_WSZYSTKIE)

OGOLNE = re.compile(r"^(stadion|boisko|obiekt)?\s*$", re.I)


def stadion_adres(surowa):
    w = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x))).strip() for x in re.findall(r"<td[^>]*>(.*?)</td>", surowa, re.S)]
    pole = lambda n: next((x[len(n):].strip() for x in w if x.startswith(n)), "")
    st = pole("Stadion:")
    nazwa = re.split(r"\s*pojemność\s*-", st)[0].strip(" ,;/") if st else ""
    if OGOLNE.match(nazwa) or len(nazwa) > 90 or "brak danych" in nazwa.lower():
        nazwa = ""
    adres = pole("Adres:")
    adres = re.split(r"\s*(tel\.|telefon|fax|e-mail|WWW|www\.)", adres)[0].strip(" ,;")
    if not re.search(r"[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]{3}", adres) or len(adres) > 90:
        adres = ""
    return nazwa, adres


def main():
    macierz, wyj = sys.argv[1], sys.argv[2]
    woje = list(INDEKS_WSZYSTKIE)
    if "--woj" in sys.argv:
        woje = sys.argv[sys.argv.index("--woj") + 1].split(",")
    sys.argv = [sys.argv[0], macierz, wyj, "--woj", ",".join(woje)]
    ma.main()  # rok / pojemność / barwy (+ pary w minut90_pary.json, karty w pamięci podręcznej)
    m = json.load(open(macierz, encoding="utf-8"))
    pary = json.load(open(os.path.join(wyj, "minut90_pary.json"), encoding="utf-8"))
    plik = os.path.join(wyj, "propozycje.json")
    prop = json.load(open(plik, encoding="utf-8")) if os.path.exists(plik) else {}
    c = os.path.join(wyj, "cache", "90minut")
    ile = {"stadion": 0, "adres": 0}
    for k in m["klubyBraki"]:
        n, woj = k["nazwa"], k["woj"]
        if woj not in woje or k.get("rezerwa") or ma.REZ.search(n):
            continue
        brak = set(k["braki"]) & {"stadion", "adres"}
        p = pary.get(woj, {}).get(n)
        if not brak or not p or p.get("odrzucone"):
            continue
        kt = p.get("karta") or m90.karta(p["id"], c) or {}
        if not kt:
            continue
        surowa = m90.strona(kt["url"], c)
        miasto = (norm(k["miasto"] or "").split() or [""])[0]
        gdzie = [norm(surowa)] if p["dop"] == "eliminacja" else [norm(p["nazwa90"]), norm(surowa)]
        if not miasto or not any(miasto in g for g in gdzie):
            continue
        st, ad = stadion_adres(surowa)
        ex = {"nazwa90": p["nazwa90"], "grupa90": p["grupa90"]}
        e = prop.setdefault(n, {"woj": woj})
        if "stadion" in brak and st and "stadion" not in e:
            e["stadion"] = {"v": st, "zr": kt["url"], **ex}; ile["stadion"] += 1
        if "adres" in brak and ad and "adres" not in e:
            e["adres"] = {"v": ad, "zr": kt["url"], **ex}; ile["adres"] += 1
    json.dump(prop, open(plik, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    log(f"stadion/adres z kart 90minut: {ile}")


if __name__ == "__main__":
    main()
