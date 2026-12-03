"""Szukanie lepszych/brakujących ORYGINALNYCH herbów i wprowadzanie ich do gry (10 województw z danych ręcznych).

Przebieg: audyt → cele (generowany, pusty, tło niewycięte, niska rozdzielczość, zdublowany) → kandydaci (Wikipedia, futbolowo,
regiowyniki dla klubów bez herbu) → ten sam proces obróbki co dotąd (herby.wytnij, 256 px, paleta) → ocena jakości i
podobieństwa do obecnego herbu → propozycje (auto / do przeglądu) + arkusz kontrolny „stary | nowy” → zastosowanie.

Zastosowanie (--napraw): herb klubu, którego plik należy tylko do tego klubu (z rezerwami) → podmiana pliku w miejscu
(te same klucze w herby.ts, nic się nie przepina); herb nowy albo wspólny z innym klubem → nowy plik
assets/herby/oryginaly/<slug>.png i wpis w src/data/herbyOryginaly.ts. Źródło i licencja KAŻDEGO wprowadzonego herbu:
komentarz przy wpisie w src/data/herbyOryginaly.ts (konwencja gry jak w herbyNazwy.ts: `"Nazwa": "klucz", // źródło`)
oraz dane/herby_zrodla.json.
"""
from __future__ import annotations

import json, os, re
from collections import defaultdict

import herby_jakosc as hj
import zrodla
from gra import DANE, GRA, WYNIK, WOJ_STARE, norm, tozsamosc, pierwsza
from wspolne import slug, wczytaj_json, zapisz_json

PROPOZYCJE = os.path.join(DANE, "propozycje_herbow.json")
DECYZJE = os.path.join(DANE, "decyzje_herbow.json")       # {tożsamość: "tak"|"nie"} — po obejrzeniu arkusza
ZRODLA = os.path.join(DANE, "herby_zrodla.json")           # klucz herbu → {klub, zrodlo, licencja, typ, data, tryb}
KANDYDACI = os.path.join(DANE, "kandydaci")
TS = os.path.join(GRA, "src/data/herbyOryginaly.ts")
TS_NAZWY = os.path.join(GRA, "src/data/herbyOryginalyNazwy.ts")
WERSJA = 5  # zmiana logiki szukania → ponowne przejście (sieć z pamięci podręcznej)
KRYTYCZNE = ("generowany", "pusty", "tło", "niska", "zdublowany")


def cele(kluby, woj=None):
    """Tożsamość klubu → {nazwa (1. drużyna), miasto, woj, drużyny, plik, klucz, uwagi}."""
    out = {}
    for k in kluby:
        if k["woj"] not in WOJ_STARE or (woj and k["woj"] != woj):
            continue
        u = [x for x in k["uwagi"] if x.startswith(KRYTYCZNE)] + (["generowany"] if k["status"] == "generowany" else [])
        t = f'{k["woj"]}|{tozsamosc(k["nazwa"])}'  # ten sam klub = ta sama nazwa W TYM SAMYM województwie
        c = out.setdefault(t, {"nazwa": k.get("pierwsza") or k["nazwa"], "miasto": k["miasto"], "woj": k["woj"], "druzyny": [], "plik": k.get("plik"),
                               "klucz": k.get("herb"), "uwagi": set()})
        c["druzyny"].append(k["nazwa"])
        if not k.get("pierwsza"):
            c["nazwa"], c["miasto"] = k["nazwa"], k["miasto"]
            c["plik"], c["klucz"] = k.get("plik") or c["plik"], k.get("herb") or c["klucz"]
        c["uwagi"] |= set(u)
    return {t: {**c, "uwagi": sorted(c["uwagi"])} for t, c in out.items() if c["uwagi"]}


def _kand(b, zr):
    im = zrodla.przygotuj(b)
    if im is None:
        return None
    o = hj.ocena(im)
    if [x for x in hj.slaby(o) if x.startswith(("pusty", "tło"))]:
        return None
    return {**{k: v for k, v in zr.items() if k != "bajty"}, "im": im, "ocena": o}


def szukaj(cel_map, log=print):
    prop = wczytaj_json(PROPOZYCJE, {}) or {}
    os.makedirs(KANDYDACI, exist_ok=True)
    tytuly_woj = {}
    for i, (t, c) in enumerate(sorted(cel_map.items(), key=lambda x: (x[1]["woj"], x[0]))):
        if t in prop and prop[t].get("wersja") == WERSJA and prop[t].get("uwagi") == c["uwagi"]:
            continue
        w = c["woj"]
        if w not in tytuly_woj:
            tytuly_woj[w] = zrodla.artykuly_woj(w)
        kand = []
        inne = set()
        art = zrodla.artykul_klubu(c["nazwa"], c["miasto"], tytuly_woj[w], inne)
        inf = zrodla.infoboks(art[1]) if art else {}
        if inf.get("herbPlik"):
            z = zrodla.herb_wiki(inf["herbPlik"])
            if z:
                z["artykul"] = art[0]
                k = _kand(z["bajty"], z)
                if k:
                    kand.append(k)
        for fun in (zrodla.herb_abceo, zrodla.herb_futbolowo):
            if fun is zrodla.herb_futbolowo and kand:
                break  # futbolowo (zgadywanie adresów stron, wolne) tylko gdy nic lepszego
            z = fun(c["nazwa"], c["miasto"])
            if z:
                k = _kand(z["bajty"], z)
                if k:
                    kand.append(k)
        if not kand and any(x.startswith(("generowany", "pusty")) for x in c["uwagi"]):
            for n in [c["nazwa"]] + c["druzyny"]:
                z = zrodla.herb_regiowyniki(n, w)
                if z:
                    k = _kand(z["bajty"], z)
                    if k:
                        kand.append(k); break
        wpis = {**{x: c[x] for x in ("nazwa", "miasto", "woj", "druzyny", "klucz", "uwagi")}, "plik": c["plik"], "artykul": art[0] if art else None, "wersja": WERSJA,
                "kandydat": None}
        if kand:
            obecny = hj.ocena(c["plik"]) if c.get("plik") and os.path.exists(c["plik"]) else None
            odc_ob = hj.odcisk(c["plik"]) if obecny else None
            for k in kand:
                k["odleglosc"] = hj.hamming(hj.odcisk(k["im"]), odc_ob) if odc_ob is not None else None
            # najpierw najbardziej podobny do obecnego (ten sam herb), potem rozdzielczość
            kand.sort(key=lambda k: ((k["odleglosc"] if k["odleglosc"] is not None else 0) > 60, -k["ocena"]["efektywna"], k["typ"] != "wiki"))
            b = kand[0]
            sciezka = os.path.join(KANDYDACI, slug(c["nazwa"]) + ".png")
            zrodla.zapisz_png(b["im"], sciezka)
            lepszy = (obecny is None or any(x.startswith(("pusty", "tło", "generowany")) for x in c["uwagi"])
                      or b["ocena"]["efektywna"] > obecny["efektywna"])
            auto = (lepszy and b["odleglosc"] is not None and b["odleglosc"] <= 40 and "zdublowany" not in " ".join(c["uwagi"]))
            wpis["kandydat"] = {"plik": sciezka, "zrodlo": b["zrodlo"], "licencja": b["licencja"], "typ": b["typ"], "url": b["url"],
                                "efektywna": b["ocena"]["efektywna"], "obecnaEfektywna": obecny["efektywna"] if obecny else None,
                                "odleglosc": b["odleglosc"], "lepszy": lepszy, "decyzja": "auto" if auto else ("przeglad" if lepszy else "gorszy")}
            log(f"  [{w}] {c['nazwa']}: {b['typ']} {b['ocena']['efektywna']} px (obecny {obecny['efektywna'] if obecny else '—'}), "
                f"odl. {b['odleglosc']} → {wpis['kandydat']['decyzja']}")
        else:
            wpis["kandydat"] = {}
        prop[t] = wpis
        if i % 10 == 0:
            zapisz_json(PROPOZYCJE, prop)
    zapisz_json(PROPOZYCJE, prop)
    return prop


def arkusz_przegladu(prop, wyj):
    import arkusz
    from PIL import Image
    pary = []
    for t, p in sorted(prop.items()):
        k = p.get("kandydat") or {}
        if k.get("decyzja") not in ("przeglad", "auto"):
            continue
        stary = p["plik"] if p.get("plik") and os.path.exists(p["plik"]) else Image.new("RGBA", (8, 8), (0, 0, 0, 0))
        pary.append((stary, f"STARY {p['nazwa']}"))
        pary.append((k["plik"], f"NOWY {k['typ']} {k['decyzja']} d={k['odleglosc']}"))
    if pary:
        arkusz.arkusz(pary, wyj, kolumny=6)
    return len(pary) // 2


def _ts_napis(s):
    return s.replace("\\", "\\\\").replace('"', '\\"')


def zastosuj(prop, kluby, log=print):
    """Wprowadza herby z decyzją auto/„tak” (decyzje_herbow.json może też odrzucić auto: „nie”)."""
    from PIL import Image
    dec = wczytaj_json(DECYZJE, {}) or {}
    zr = wczytaj_json(ZRODLA, {}) or {}
    uzycie = defaultdict(set)  # plik → tożsamości
    for k in kluby:
        if k.get("plik"):
            uzycie[k["plik"]].add(f'{k["woj"]}|{tozsamosc(k["nazwa"])}')
    ile = 0
    for t, p in prop.items():
        k = p.get("kandydat") or {}
        d = dec.get(t)
        if not k or d == "nie" or not (k.get("decyzja") == "auto" or d == "tak"):
            continue
        im = Image.open(k["plik"]).convert("RGBA")
        wlasny = p.get("plik") and uzycie.get(p["plik"]) == {t} and p.get("klucz") and "zdublowany" not in " ".join(p["uwagi"])
        if wlasny:
            klucz, cel, tryb = p["klucz"], p["plik"], "podmiana pliku w miejscu"
        else:
            klucz = "or-" + slug(p["nazwa"])
            cel, tryb = os.path.join(GRA, "assets/herby/oryginaly", slug(p["nazwa"]) + ".png"), "nowy plik"
        if zr.get(klucz, {}).get("url") == k["url"] and os.path.exists(cel):
            continue
        zrodla.zapisz_png(im, cel)
        zr[klucz] = {"klub": p["nazwa"], "druzyny": p["druzyny"], "woj": p["woj"], "zrodlo": k["zrodlo"], "url": k["url"], "licencja": k["licencja"],
                     "typ": k["typ"], "tryb": tryb, "poprzedni": p.get("klucz"), "powod": p["uwagi"], "plik": os.path.relpath(cel, GRA)}
        ile += 1
        log(f"  ✓ {p['nazwa']} ({p['woj']}) ← {k['typ']} [{tryb}]")
    zapisz_json(ZRODLA, zr)
    generuj_ts(zr)
    return ile


def generuj_ts(zr):
    linie = [
        "// WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap herby --napraw) — nie edytuj ręcznie.",
        "// Oryginalne herby klubów znalezione w publicznych źródłach (pl.wikipedia/Wikimedia Commons z licencją, strony klubów na",
        "// futbolowo.pl, tabele regiowyniki.pl), wycięte tym samym procesem co dotąd (scripts/wojewodztwa/herby.wytnij, 256 px).",
        "// Źródło i licencja każdego herbu — komentarz przy nazwie klubu (jak w herbyNazwy.ts); szczegóły: scripts/oryginaly/dane/herby_zrodla.json.",
        'import type { ImageSourcePropType } from "react-native";',
        "",
        "/** Nowe pliki herbów (klucz → plik). Herby podmienione w miejscu zachowują swoje dotychczasowe klucze z herby.ts. */",
        "export const HERBY_ORYG: Record<string, ImageSourcePropType> = {",
    ]
    for kl, z in sorted(zr.items()):
        if z.get("tryb") == "nowy plik":
            linie.append(f'  "{_ts_napis(kl)}": require("../../{z["plik"]}"),')
    linie += ["};", ""]
    open(TS, "w", encoding="utf-8").write("\n".join(linie))
    # mapa nazw osobno (bez require PNG) — importuje ją herbyNazwy.ts, czytany też przez skrypty Node (npx tsx)
    linie = [
        "// WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap herby --napraw) — nie edytuj ręcznie. Pliki: herbyOryginaly.ts.",
        "// Źródło i licencja każdego herbu — komentarz przy nazwie klubu; szczegóły: scripts/oryginaly/dane/herby_zrodla.json.",
        "/** Nazwa drużyny (jak w danych gry) → klucz herbu; rezerwy dziedziczą herb pierwszej drużyny (ui/Herb.tsx). */",
        "export const HERB_NAZWY_ORYG: Record<string, string> = {"]
    for kl, z in sorted(((k, v) for k, v in zr.items() if v.get("klub") and v.get("tryb") != "podmiana pliku w miejscu (tło usunięte)"), key=lambda x: x[1]["klub"]):
        lic = re.sub(r"\s+", " ", z["licencja"])
        linie.append(f'  "{_ts_napis(z["klub"])}": "{_ts_napis(kl)}", // {z["url"]} — {lic}')
    linie += ["};", ""]
    open(TS_NAZWY, "w", encoding="utf-8").write("\n".join(linie))
