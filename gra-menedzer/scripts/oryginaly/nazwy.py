"""Nazwy klubów: weryfikacja ze źródłem, pełna nazwa (forma prawna), nazwa krótka, przydomek, duplikaty i rozbieżne pisownie.

Źródła (publiczne, bez logowania):
  • regiowyniki.pl — tabele WSZYSTKICH grup województwa w sezonie 2026/27 (te same, z których zbudowano dane gry;
    nazwy drużyn jak w systemie rozgrywek ZPN, z formą prawną tam, gdzie klub jej używa: „LZS Starowice”, „KS Krasiejów”),
  • pl.wikipedia — infoboks artykułu klubu: `nazwa` (z formą prawną), `pełna nazwa`, `przydomek` (CC BY-SA).
Wynik dla drużyny: zweryfikowana (nazwa w grze = nazwa w tabeli ZPN/regiowyniki), wariant (ten sam klub, inna pisownia
w źródle), brak w źródle; pełna nazwa i przydomek z Wikipedii (tylko przy pewnym dopasowaniu artykułu).

API: etap(kluby, dane, woj=None, napraw=False) -> dict; zrodla_tabel(woj) -> {grupa_url: [nazwy]}
--napraw: src/data/nazwyKlubowOficjalne.ts (pełna nazwa, nazwa krótka, przydomek — każda pozycja ze źródłem) dla 10 województw.
"""
from __future__ import annotations

import os, re
from collections import defaultdict

import regio
import zrodla
from gra import DANE, GRA, WOJ_STARE, WOJ_PIPELINE, FORMY, norm, pierwsza, rdzen, tozsamosc
from wspolne import bez_ogonkow, wczytaj_json, zapisz_json

SLUG_REGIO = {"dolnośląskie": "Dolnoslaskie", "kujawsko-pomorskie": "Kujawsko-Pomorskie", "lubuskie": "Lubuskie", "małopolskie": "Malopolskie",
              "opolskie": "Opolskie", "podlaskie": "Podlaskie", "pomorskie": "Pomorskie", "śląskie": "Slaskie",
              "warmińsko-mazurskie": "Warminsko-Mazurskie", "zachodniopomorskie": "Zachodniopomorskie", "łódzkie": "Lodzkie",
              "lubelskie": "Lubelskie", "mazowieckie": "Mazowieckie", "podkarpackie": "Podkarpackie", "świętokrzyskie": "Swietokrzyskie",
              "wielkopolskie": "Wielkopolskie"}
WIKI = os.path.join(DANE, "nazwy_wiki.json")
TS = os.path.join(GRA, "src/data/nazwyKlubowOficjalne.ts")
FORMA = re.compile(r"^(?:" + "|".join(sorted((f.upper() for f in FORMY if len(f) <= 5), key=len, reverse=True)) + r")\s+", re.I)


def zrodla_tabel(woj):
    """{url grupy: [nazwy drużyn]} — tabele wszystkich grup województwa (kalendarz 2026/27 regiowyniki.pl)."""
    out = {}
    for g in regio.indeks(SLUG_REGIO[woj], zrodla.CACHE):
        if g["kat"] == "PP":
            continue
        t = zrodla.pobierz(g["url"])
        if t:
            out[g["url"]] = [d["nazwa"] for d in regio._tabela(t) if d["nazwa"] != "?"]
    return out


def krotka(nazwa):
    """Nazwa krótka: bez formy prawnej na początku („LZS Starowice” → „Starowice”, „KS Krasiejów” → „Krasiejów”)."""
    n = pierwsza(nazwa) or nazwa
    k = FORMA.sub("", n).strip()
    return k if len(k.split()) >= 1 and k else n


def etap(kluby, dane, woj=None, napraw=False, log=print):
    wojs = [woj] if woj else list(dict.fromkeys(WOJ_STARE + list(WOJ_PIPELINE)))
    wiki = wczytaj_json(WIKI, {}) or {}
    wynik = {"kluby": {}, "duplikaty": [], "pisownie": [], "podsumowanie": {}}
    for w in wojs:
        tab = zrodla_tabel(w)
        zr_norm, zr_toz = {}, defaultdict(set)
        for url, nazwy in tab.items():
            for n in nazwy:
                zr_norm.setdefault(norm(n), (n, url))
                zr_toz[tozsamosc(n)].add((n, url))
        dr = [k for k in kluby if k["woj"] == w]
        tytuly = zrodla.artykuly_woj(w) if w in WOJ_STARE else []
        ok = 0
        for k in dr:
            n = k["nazwa"]
            r = {"woj": w, "liga": k["liga"], "krotka": krotka(n), "skrot": k.get("skrot")}
            if norm(n) in zr_norm:
                r["status"], r["zrodlo"] = "zweryfikowana", zr_norm[norm(n)][1]
                ok += 1
            elif zr_toz.get(tozsamosc(n)):
                warianty = sorted(zr_toz[tozsamosc(n)])
                r["status"], r["wariant"], r["zrodlo"] = "wariant", warianty[0][0], warianty[0][1]
                ok += 1  # ten sam klub w źródle (inna forma prawna/pisownia) — nazwa zweryfikowana, pisownia do decyzji
            else:
                r["status"] = "brak w źródle"
            # Wikipedia: pełna nazwa i przydomek (pierwsza drużyna; rezerwy dziedziczą)
            p1 = k.get("pierwsza") or n
            if w in WOJ_STARE:
                if p1 not in wiki:
                    art = zrodla.artykul_klubu(p1, k["miasto"], tytuly)
                    wiki[p1] = {"artykul": art[0], **zrodla.infoboks(art[1])} if art else {}
                    if len(wiki) % 20 == 0:
                        zapisz_json(WIKI, wiki)
                iw = wiki.get(p1) or {}
                if iw.get("pelna"):
                    r["pelna"] = iw["pelna"]
                if iw.get("nazwa"):
                    r["nazwaWiki"] = iw["nazwa"]
                if iw.get("przydomek"):
                    r["przydomekWiki"] = iw["przydomek"]
                if iw.get("artykul"):
                    r["artykul"] = "https://pl.wikipedia.org/wiki/" + iw["artykul"].replace(" ", "_")
            r["przydomek"] = k.get("przydomek")
            wynik["kluby"][f"{w}|{n}"] = r
        wynik["podsumowanie"][w] = {"druzyny": len(dr), "zweryfikowane": ok, "tabel": len(tab)}
        log(f"nazwy [{w}]: {ok}/{len(dr)} zweryfikowanych w tabelach ZPN/regiowyniki ({len(tab)} grup)")
    zapisz_json(WIKI, wiki)
    # duplikaty: ten sam klub (tożsamość + miejscowość) pod różnymi nazwami w grze (bez rezerw)
    po = defaultdict(set)
    for k in kluby:
        if not k.get("pierwsza"):
            po[(tozsamosc(k["nazwa"]), norm(k["miasto"] or ""))].add((k["nazwa"], k["woj"]))
    for (t, m), s in po.items():
        if len({x[0] for x in s}) > 1:
            wynik["duplikaty"].append(sorted(s))
    # rozbieżne pisownie w słownikach gry: klucz słownika, którego nie ma wśród nazw drużyn, ale jest ten sam klub
    nazwy_gry = {k["nazwa"] for k in kluby}
    toz_gry = defaultdict(set)
    for n in nazwy_gry:
        toz_gry[tozsamosc(n)].add(n)
    for slown, klucze in (dane.get("slowniki") or {}).items():
        for kl in klucze:
            if kl in nazwy_gry:
                continue
            t = tozsamosc(kl)
            w_grze = sorted(n for n in toz_gry.get(t, ()) if not pierwsza(n))  # rezerwy dziedziczą po 1. drużynie — to nie wariant
            if t and w_grze and len(t.split()) >= 2 and not pierwsza(kl):
                wynik["pisownie"].append({"plik": slown, "klucz": kl, "wGrze": w_grze})
    if napraw:
        generuj_ts(wynik, log)
    return wynik


def _s(x):
    return x.replace("\\", "\\\\").replace('"', '\\"')


def generuj_ts(wynik, log=print):
    """Pełne nazwy/nazwy krótkie/przydomki ze źródłem — 10 województw z danych ręcznych (tylko pozycje z Wikipedii)."""
    lin = ["// WYGENEROWANE przez scripts/oryginaly/sprawdz.py (--etap nazwy --napraw) — nie edytuj ręcznie.",
           "// Oficjalne pełne nazwy klubów (z formą prawną) i przydomki z infoboksów pl.wikipedia (CC BY-SA); nazwa krótka = nazwa",
           "// w tabeli rozgrywek bez formy prawnej. Nazwy w grze (klucze) zweryfikowane z tabelami 2026/27 (regiowyniki.pl / ZPN).",
           "export interface NazwaKlubuOficjalna { pelna: string; krotka: string; przydomek?: string; zrodlo: string }",
           "export const NAZWY_KLUBOW_OFICJALNE: Record<string, NazwaKlubuOficjalna> = {"]
    n = 0
    for kl, r in sorted(wynik["kluby"].items()):
        w, nazwa = kl.split("|", 1)
        if w not in WOJ_STARE or not r.get("pelna") or pierwsza(nazwa):
            continue
        pz = f', przydomek: "{_s(r["przydomekWiki"])}"' if r.get("przydomekWiki") else ""
        lin.append(f'  "{_s(nazwa)}": {{ pelna: "{_s(r["pelna"])}", krotka: "{_s(r["krotka"])}"{pz}, zrodlo: "{_s(r["artykul"])}" }},')
        n += 1
    lin += ["};", ""]
    open(TS, "w", encoding="utf-8").write("\n".join(lin))
    log(f"nazwy: {n} pełnych nazw ze źródłem → {os.path.relpath(TS, GRA)}")
