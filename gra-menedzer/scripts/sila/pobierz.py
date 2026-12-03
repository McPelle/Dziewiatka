#!/usr/bin/env python3
"""Pobiera PRAWDZIWE tabele ligowe (Ekstraklasa → klasa C, wszystkie 16 województw) z publicznych stron regiowyniki.pl
dla kalibratora siły klubów (scripts/sila/kalibruj.ts).

  python3 scripts/sila/pobierz.py                         # sezony 2024/25, 2025/26, 2026/27 → scripts/sila/dane/tabele.json
  python3 scripts/sila/pobierz.py --sezony 2025/2026,2026/2027
  python3 scripts/sila/pobierz.py --odswiez-biezacy       # bieżący sezon pobierz na nowo (tabele zmieniają się co tydzień)

Zasady (jak scripts/wojewodztwa): tylko publiczne strony bez logowania, uczciwy User-Agent, odstęp między zapytaniami,
pamięć podręczna (scripts/sila/dane/cache — przerwanie niczego nie psuje), blokad (403/429) nie obchodzimy.
Identyfikator drużyny regiowyniki (liczba w `tablegroupteam<id>`) jest stały między sezonami i ligami — po nim
kalibrator śledzi awanse i spadki.
"""
import argparse, html, json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
from wspolne import pobierz, zapisz_json, log  # noqa: E402  (grzeczne pobieranie z pamięcią podręczną)

BAZA = "https://regiowyniki.pl"
WOJ = ["Dolnoslaskie", "Kujawsko-Pomorskie", "Lodzkie", "Lubelskie", "Lubuskie", "Malopolskie", "Mazowieckie", "Opolskie",
       "Podkarpackie", "Podlaskie", "Pomorskie", "Slaskie", "Swietokrzyskie", "Warminsko-Mazurskie", "Wielkopolskie",
       "Zachodniopomorskie"]
CENTRALNE = [("Ekstraklasa", "E"), ("1_Liga", "1L"), ("2_Liga", "2L"), ("3_Liga", "3L")]
KATEGORIE = {"4_Liga": "IV", "5_Liga": "V", "Klasa_okregowa": "OKR", "Liga_okregowa": "OKR",
             "Klasa_A": "A", "Klasa_B": "B", "Klasa_C": "C"}
CACHE = os.path.join(TU, "dane", "cache")


def tekst(s):
    return html.unescape(re.sub(r"<[^>]+>", "", s)).strip()


def tabela(t):
    i = t.find('id="tabletotal"')
    if i < 0:
        return []
    j = t.find('role="tabpanel"', i + 20)
    seg = t[i:j if j > 0 else None]
    out = []
    for m in re.finditer(r'tablegroupteam(\d+)">(.*?)</li>', seg, re.S):
        blok = m.group(2)
        nm = re.search(r'<a href="(/druzyna/[^"]+)"\s+class="xhidden-xs">([^<]+)</a>', blok)
        poz = re.search(r'class="label[^"]*nr"[^>]*>(\d+)<', blok)
        liczby = re.findall(r'<div class="col-xs-1[^"]*">(?:<strong>)?(-?\d+)', blok)
        br = re.search(r'<div class="col-xs-3 col-sm-1 col-lg-1">\s*(\d+):(\d+)', blok)
        if not nm or len(liczby) < 5:
            continue
        pkt, mecze, w, r, p = (int(x) for x in liczby[:5])
        out.append({"id": m.group(1), "nazwa": tekst(nm.group(2)), "poz": int(poz.group(1)) if poz else None,
                    "pkt": pkt, "m": mecze, "w": w, "r": r, "p": p,
                    "bz": int(br.group(1)) if br else None, "bs": int(br.group(2)) if br else None})
    return out


def liga(url, odswiez=False):
    t = pobierz(url, CACHE, odswiez=odswiez)
    if not t:
        return None
    tyt = re.search(r'<div class="text-center text-muted" style="padding:5px;">([^<]+)</div>', t)
    return {"tytul": tekst(tyt.group(1)) if tyt else "", "druzyny": tabela(t)}


def grupy_woj(sezon, woj, odswiez):
    t = pobierz(f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/{woj}/", CACHE, odswiez=odswiez)
    if not t:
        return []
    out, widziane = [], set()
    for kat, grupa in re.findall(rf'href="/kalendarz/Pilka_Nozna/{re.escape(sezon)}/{re.escape(woj)}/([^/"]+)/([^/"]+)/"', t):
        if (kat, grupa) in widziane:
            continue
        widziane.add((kat, grupa))
        if kat in KATEGORIE:
            out.append((KATEGORIE[kat], grupa, f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/{woj}/{kat}/{grupa}/"))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sezony", default="2024/2025,2025/2026,2026/2027")
    ap.add_argument("--wyjscie", default=os.path.join(TU, "dane", "tabele.json"))
    ap.add_argument("--odswiez-biezacy", action="store_true")
    a = ap.parse_args()
    sezony = a.sezony.split(",")
    biezacy = max(sezony)
    ligi = []
    for sezon in sezony:
        ods = a.odswiez_biezacy and sezon == biezacy
        idx = pobierz(f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/", CACHE, odswiez=ods) or ""
        for kat, tier in CENTRALNE:
            for grupa in sorted(set(re.findall(rf'/kalendarz/Pilka_Nozna/{re.escape(sezon)}/Polska/{kat}/([^/"]+)/', idx))):
                url = f"{BAZA}/kalendarz/Pilka_Nozna/{sezon}/Polska/{kat}/{grupa}/"
                d = liga(url, ods)
                if d and d["druzyny"]:
                    ligi.append({"sezon": sezon, "woj": "Polska", "tier": tier, "grupa": grupa, "url": url, **d})
        for woj in WOJ:
            gr = grupy_woj(sezon, woj, ods)
            n = 0
            for tier, grupa, url in gr:
                d = liga(url, ods)
                if d and d["druzyny"]:
                    ligi.append({"sezon": sezon, "woj": woj, "tier": tier, "grupa": grupa, "url": url, **d})
                    n += 1
            log(f"{sezon} {woj}: {n}/{len(gr)} grup")
        zapisz_json(a.wyjscie, {"zrodlo": "regiowyniki.pl (publiczne tabele)", "sezony": sezony, "ligi": ligi})
    log(f"zapisano {len(ligi)} tabel → {a.wyjscie}")


if __name__ == "__main__":
    main()
