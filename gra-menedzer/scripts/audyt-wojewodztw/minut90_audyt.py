"""Etap „90minut” audytu województw — braki klubów województw wpisanych ręcznie (opolskie, dolnośląskie, …) z publicznych
kart „Skarb – O klubie” serwisu 90minut.pl. Wynik w tym samym formacie co uzupelnij.py (propozycje.json → scal.py).

python3 -I scripts/audyt-wojewodztw/minut90_audyt.py <macierz.json> <katalog_roboczy> --woj opolskie,dolnośląskie

Moduł pobierania i parsowania kart (karta, linki, podob, strona) jest wspólny z generatorem województw
(scripts/wojewodztwa/minut90.py — tylko import, bez zmian): zwykłe HTTP (ISO-8859-2), uczciwy User-Agent, odstęp 2 s,
pamięć podręczna. Karty redagują użytkownicy serwisu, więc bez zgadywania: rok 1880–2026, pojemność 50–60 000,
barwy tylko gdy opis daje ≥ 2 kolory. Uzupełniamy tylko pierwsze drużyny (rezerwy dziedziczą w grze barwy i rok).

Dopasowanie: grupa gry → grupa 90minut tego samego szczebla o największej liczbie wspólnych nazw; w niej pary po
podobieństwie nazw (próg 0,55, rezerwy osobno) i miejscowość klubu w nazwie 90minut albo na karcie (adres/stadion),
a gdy po parowaniu zostaje dokładnie po jednej drużynie — para „z eliminacji” (tylko gdy liczności grup są równe).
"""
import json, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
import minut90 as m90  # noqa: E402
from generuj import barwy_z_opisu  # noqa: E402
from wspolne import log, norm  # noqa: E402

INDEKS_90 = {"opolskie": 7, "dolnośląskie": 16}
KAT_GRY = [(r"^IV liga", "IV"), (r"^V liga", "V"), (r"okręgow", "OKR"), (r"^Klasa A", "A"), (r"^Klasa B", "B"), (r"^Klasa C", "C")]
REZ = re.compile(r"\s+(II|III|IV)$")


def kat_gry(liga):
    return next((k for w, k in KAT_GRY if re.search(w, liga, re.I)), None)


def main():
    macierz, wyj = sys.argv[1], sys.argv[2]
    args = sys.argv[3:]
    woje = list(INDEKS_90)
    if "--woj" in args:
        woje = args[args.index("--woj") + 1].split(",")
    m = json.load(open(macierz, encoding="utf-8"))
    os.makedirs(wyj, exist_ok=True)
    plik_prop = os.path.join(wyj, "propozycje.json")
    prop = json.load(open(plik_prop, encoding="utf-8")) if os.path.exists(plik_prop) else {}
    plik_pary = os.path.join(wyj, "minut90_pary.json")
    pary_wsz = json.load(open(plik_pary, encoding="utf-8")) if os.path.exists(plik_pary) else {}

    def daj(nazwa, woj, pole, wartosc, zrodlo, extra=None):
        p = prop.setdefault(nazwa, {"woj": woj})
        if pole not in p:
            p[pole] = {"v": wartosc, "zr": zrodlo, **(extra or {})}

    for woj in woje:
        c = os.path.join(wyj, "cache", "90minut")
        ind = m90.strona(f"{m90.B}/ligireg-{INDEKS_90[woj]}.html", c)
        ligi90 = []
        for tx, h in m90.linki(ind):
            if os.environ.get("DZ_SEZON_REGIO", "2026/2027") in tx and "/liga/" in h:  # hak aktualizacja-swiata (sezon)
                kat = next((k for p, k in m90.KAT if re.search(r"(^|\s)" + re.escape(p) + r"\b", tx, re.I)), None)
                if kat:
                    ligi90.append({"etykieta": tx, "kat": kat, "url": m90.B + h, "druzyny": []})
        for l in ligi90:
            for tx, h in m90.linki(m90.strona(l["url"], c)):
                mm = re.search(r"skarb\.php\?id_klub=(\d+)&(?:amp;)?id_sezon=" + str(m90.SEZON), h)
                if mm and tx and (tx, mm.group(1)) not in l["druzyny"]:
                    l["druzyny"].append((tx, mm.group(1)))
        log(f"=== {woj}: 90minut {len(ligi90)} grup, {sum(len(l['druzyny']) for l in ligi90)} drużyn")
        kluby = [k for k in m["klubyBraki"] if k["woj"] == woj]
        po_lidze = {}
        for k in kluby:
            po_lidze.setdefault(k["liga"], []).append(k)
        pary = {}
        uzyte_grupy = set()
        for liga, kl in po_lidze.items():
            kat = kat_gry(liga)
            kand = [l for l in ligi90 if l["kat"] == kat]
            if not kand:
                continue
            nasze = {k["nazwa"]: k for k in kl}
            best = max(kand, key=lambda l: sum(1 for n in nasze if any(m90.podob(n, x) >= 0.6 for x, _ in l["druzyny"])))
            wsp = sum(1 for n in nasze if any(m90.podob(n, x) >= 0.6 for x, _ in best["druzyny"]))
            if wsp < max(2, len(nasze) // 3):
                log(f"  {liga}: brak pewnej grupy 90minut (wspólnych {wsp})")
                continue
            uzyte_grupy.add(best["etykieta"])
            wolne = dict(best["druzyny"])
            oceny = sorted(((m90.podob(n, x), n, x) for n in nasze for x in wolne), reverse=True)
            uz_n, uz_x = set(), set()
            for sc, n, x in oceny:
                if sc < 0.55 or n in uz_n or x in uz_x:
                    continue
                pary[n] = {"id": wolne[x], "nazwa90": x, "grupa90": best["etykieta"], "dop": round(sc, 2)}
                uz_n.add(n); uz_x.add(x)
            rn = [n for n in nasze if n not in uz_n]; rx = [x for x in wolne if x not in uz_x]
            rz = lambda n: bool(re.search(r"\b(II|III|IV)\b", n))
            if len(rn) == 1 and len(rx) == 1 and len(wolne) == len(nasze) and rz(rn[0]) == rz(rx[0]):
                pary[rn[0]] = {"id": wolne[rx[0]], "nazwa90": rx[0], "grupa90": best["etykieta"], "dop": "eliminacja"}
        log(f"  pary: {len(pary)}/{len(kluby)}")
        ile = {"zalozenie": 0, "pojemnosc": 0, "barwy": 0, "odrzucone_miasto": 0}
        for k in kluby:
            n = k["nazwa"]
            p = pary.get(n)
            if not p or k["rezerwa"] or REZ.search(n):
                continue
            brak = set(k["braki"]) & {"zalozenie", "pojemnosc", "barwyReal"}
            if not brak:
                continue
            kt = m90.karta(p["id"], c) or {}
            p["karta"] = kt
            if not kt:
                continue
            # potwierdzenie: miejscowość klubu w nazwie 90minut, w nazwie z gry albo na karcie (adres, stadion)
            surowa = m90.strona(kt["url"], c)
            miasto = (norm(k["miasto"] or "").split() or [""])[0]
            gdzie = [norm(surowa)] if p["dop"] == "eliminacja" else [norm(p["nazwa90"]), norm(surowa)]
            if not miasto or not any(miasto in g for g in gdzie):
                ile["odrzucone_miasto"] += 1
                p["odrzucone"] = "miejscowość nie potwierdzona"
                continue
            u = kt["url"]
            ex = {"nazwa90": p["nazwa90"], "grupa90": p["grupa90"]}
            if "zalozenie" in brak and kt.get("rok"):
                daj(n, woj, "zalozenie", kt["rok"], u, {**ex, "opis": kt.get("zalozenie", "")}); ile["zalozenie"] += 1
            if "pojemnosc" in brak and kt.get("pojemnosc"):
                daj(n, woj, "pojemnosc", kt["pojemnosc"], u, ex); ile["pojemnosc"] += 1
            if "barwyReal" in brak and kt.get("barwy"):
                b = barwy_z_opisu(kt["barwy"])
                if b:
                    daj(n, woj, "barwy", b, u, {**ex, "opis": kt["barwy"]}); ile["barwy"] += 1
            json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        pary_wsz[woj] = pary
        json.dump(pary_wsz, open(plik_pary, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        log(f"  propozycje 90minut: {ile}")
    json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    log("propozycje:", plik_prop)


if __name__ == "__main__":
    main()
