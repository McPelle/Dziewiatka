"""Etap „europlan” audytu województw — pojemność i nazwa obiektu z publicznych kart europlan-online.de
(„Kapazität” = pojemność podawana przez związek). Wynik w formacie uzupelnij.py (propozycje.json → scal.py):
pole `pojemnosc`, a dla klubów z ogólną nazwą stadionu („Stadion Miejski”, „Stadion OSiR”, „Boisko Sportowe”) —
pole `stadionNazwa` (do ręcznego przeglądu; scal.py go nie scala).

python3 -I scripts/audyt-wojewodztw/europlan_audyt.py <macierz.json> <katalog_roboczy> --woj opolskie,dolnośląskie

Moduł pobierania i parsowania kart wspólny z generatorem województw (scripts/wojewodztwa/europlan.py — tylko import):
uczciwy User-Agent, odstęp, pamięć podręczna. Dopasowanie jak w etapie „europlan” generatora: wyszukiwarka po
miejscowości klubu, nazwa klubu na europlan musi zawierać miejscowość i wszystkie wyróżniki naszej nazwy (słowa inne
niż miejscowość i forma prawna). Dodatkowo, gdy znamy adres stadionu w grze, ulica z karty musi się z nim zgadzać.
Pojemność 30–60 000; tylko pierwsze drużyny (rezerwy grają na obiekcie pierwszej drużyny lub na innym — bez zgadywania).
"""
import json, os, re, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
import europlan as ep  # noqa: E402
import futbolowo as fb  # noqa: E402
from wspolne import log, norm  # noqa: E402

GRA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
OGOLNY = re.compile(r"^(Stadion( Miejski| Gminny| MOSiR| OSiR)?|Boisko( Gminne| Sportowe| Szkolne| przy Szkole Podstawowej)?)$", re.I)  # jak macierz.ts
PLIK = {"opolskie": "opolskie.ts", "dolnośląskie": "dolnoslaskie.ts"}
REZ = re.compile(r"\s(II|III|IV)(?=\s|$)")


def adresy(woj):
    """nazwa klubu → adres z pliku województwa (k("Nazwa", "Miasto", "SKR", "Stadion", "Adres"))."""
    p = PLIK.get(woj)
    if not p:
        return {}
    t = open(os.path.join(GRA, "src/data", p), encoding="utf-8").read()
    return {m.group(1): m.group(2) for m in re.finditer(r'k\("([^"]+)", "[^"]+", "[^"]*", "[^"]*", "([^"]*)"\)', t)}


def ulica(a):
    s = norm(re.split(r",", a or "")[0])
    s = re.sub(r"\b(ul|al|pl|os)\b\.?", " ", s)
    s = re.sub(r"\d.*$", "", s).strip()
    return s


def main():
    macierz, wyj = sys.argv[1], sys.argv[2]
    args = sys.argv[3:]
    woje = list(PLIK)
    if "--woj" in args:
        woje = args[args.index("--woj") + 1].split(",")
    m = json.load(open(macierz, encoding="utf-8"))
    os.makedirs(wyj, exist_ok=True)
    plik_prop = os.path.join(wyj, "propozycje.json")
    prop = json.load(open(plik_prop, encoding="utf-8")) if os.path.exists(plik_prop) else {}
    c = os.path.join(wyj, "cache", "europlan")
    pre = lambda s: {w[:5] for w in s}  # „Ożarów” ~ „w Ożarowie” (odmiana)
    for woj in woje:
        adr = adresy(woj)
        ile = {"pojemnosc": 0, "stadionNazwa": 0, "bez_pary": 0, "inna_ulica": 0}
        for k in m["klubyBraki"]:
            if k["woj"] != woj or k["rezerwa"] or REZ.search(k["nazwa"]):
                continue
            n = k["nazwa"]
            chce_poj = "pojemnosc" in k["braki"] and "pojemnosc" not in prop.get(n, {})
            chce_nazwe = bool(k.get("stadion")) and bool(OGOLNY.match(k["stadion"].strip()))
            if not (chce_poj or chce_nazwe) or not k.get("miasto"):
                continue
            miasto = k["miasto"]
            mt = set(fb.klucz(miasto).split())
            nasz = set(fb.klucz(n).split()) - mt
            traf = None
            for r in ep.szukaj(miasto, c):
                ich = set(fb.klucz(r["klub"]).split())
                if not (mt and pre(mt) <= pre(ich)):
                    continue
                reszta = {w for w in ich if w[:5] not in pre(mt)}
                if (nasz and pre(nasz) <= pre(reszta)) or (not nasz and not reszta):
                    traf = r
                    break
            if not traf:
                ile["bez_pary"] += 1
                continue
            st = ep.stadion(traf["url"], c) or {}
            a_gry, a_ep = ulica(adr.get(n, "")), ulica(st.get("adres", ""))
            if a_gry and a_ep and not (pre(set(a_gry.split())) & pre(set(a_ep.split()))):
                ile["inna_ulica"] += 1
                log(f"  {n}: inna ulica (gra: {adr.get(n)}; europlan: {st.get('adres')}) — pomijam")
                continue
            p = prop.setdefault(n, {"woj": woj})
            ex = {"europlanKlub": traf["klub"], "obiekt": st.get("obiekt", ""), "adresEuroplan": st.get("adres", "")}
            if chce_poj and st.get("pojemnosc") and 30 <= st["pojemnosc"] <= 60000:
                p["pojemnosc"] = {"v": st["pojemnosc"], "zr": traf["url"], **ex}
                ile["pojemnosc"] += 1
            ob = (st.get("obiekt") or "").strip()
            if chce_nazwe and ob and not OGOLNY.match(ob) and "stadionNazwa" not in p:
                p["stadionNazwa"] = {"v": ob, "zr": traf["url"], "gra": k["stadion"], **ex}
                ile["stadionNazwa"] += 1
            json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        log(f"=== {woj}: europlan {ile}")
    json.dump(prop, open(plik_prop, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
