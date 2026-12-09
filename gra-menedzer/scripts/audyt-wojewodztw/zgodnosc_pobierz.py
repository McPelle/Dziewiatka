#!/usr/bin/env python3
"""Wielki audyt zgodności województw z rzeczywistością 2026/27 — część pobierająca (regiowyniki.pl).

Dla każdego województwa: wszystkie grupy seniorskie IV liga → najniższa klasa (kalendarz 2026/2027), w każdej grupie:
tytuł rozgrywek, drużyny (nazwa + id herbu), liczba drużyn, kolejki z terminami (start jesieni / start wiosny) i notki
(wycofania, wykluczenia, przeniesienia). Wynik: <katalog>/zrodlo.json — czyta go `zgodnosc.ts`.

Użycie:  python3 -I scripts/audyt-wojewodztw/zgodnosc_pobierz.py <katalog_roboczy> [Podlaskie,Opolskie ...]
Moduł pobierania wspólny z generatorem województw (scripts/wojewodztwa/wspolne.py): uczciwy User-Agent, odstępy
między zapytaniami, pamięć podręczna (gzip) w <katalog>/cache; 403/429/captcha nie są obchodzone."""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wojewodztwa"))
from wspolne import pobierz, log  # noqa: E402

BAZA = "https://regiowyniki.pl"
SEZON = os.environ.get("DZ_SEZON_REGIO", "2026/2027")  # hak programu aktualizacja-swiata (tryb sezon)
# Województwa audytu — wszystkie 16 (10 ręcznych + 6 z generatora scripts/wojewodztwa).
WOJ = ["Dolnoslaskie", "Kujawsko-Pomorskie", "Lubuskie", "Malopolskie", "Opolskie", "Podlaskie", "Pomorskie",
       "Slaskie", "Warminsko-Mazurskie", "Zachodniopomorskie",
       "Lodzkie", "Lubelskie", "Mazowieckie", "Podkarpackie", "Swietokrzyskie", "Wielkopolskie"]
SENIOR = re.compile(r"^(Superscore_IV_Liga|4_Liga|5_Liga|Liga_[Oo]kregowa|Klasa_okregowa|Klasa_[ABC])")
RX_DRUZYNA = re.compile(r'/druzyna/Pilka_Nozna/[^"]*"[^>]*>\s*<img src="/static/flags/(\d+)\.jpg" alt="([^"]+)"')
MIES = {"sty": 1, "lut": 2, "mar": 3, "kwi": 4, "maj": 5, "cze": 6, "lip": 7, "sie": 8, "wrz": 9, "paź": 10, "paz": 10, "lis": 11, "gru": 12}


def tekst(h: str) -> str:
    s = re.sub(r"<script.*?</script>|<style.*?</style>", " ", h, flags=re.S)
    s = re.sub(r"<[^>]+>", " ", s)
    return html.unescape(re.sub(r"\s+", " ", s))


def druzyny(h: str):
    out, widziane = [], set()
    for cid, n in RX_DRUZYNA.findall(h):
        n = html.unescape(re.sub(r"\s+", " ", n)).strip()
        if n not in widziane:
            widziane.add(n)
            out.append({"id": cid, "nazwa": n})
    return out


def kolejki(t: str):
    """„1 . kolejka 07 sie - 09 sie” → [(nr, 'MM-DD' pierwszego dnia)] w kolejności strony."""
    out = []
    for nr, d, m in re.findall(r"(\d+) \. kolejka (\d\d) (\w{3})", t):
        mm = MIES.get(m.lower())
        if mm:
            out.append({"nr": int(nr), "od": f"{mm:02d}-{d}"})
    # unikalne po numerze (strona powtarza listę)
    u = {}
    for k in out:
        u.setdefault(k["nr"], k)
    return [u[n] for n in sorted(u)]


def notki(t: str):
    # tylko komunikaty pod tabelą („X wycofał się z rozgrywek po 11. kolejce”), bez wierszy terminarza z „(walkower)”
    zd = [re.sub(r"^.*?Tabela obejmuje statystyki ligowe\s*", "", z) for z in
          re.findall(r"Tabela obejmuje statystyki ligowe[^|]{3,90}?(?:wycofał|wycofan|wykluczon|skreślon|przeniesion)[^|]{0,60}?(?:kolej\w*|\d+\.|zawodów\.)", t)]
    out = []
    for z in zd:
        z = z.strip()
        if z and z not in out and "Udostępnij" not in z:
            out.append(z[:220])
    return out[:8]


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    kat = sys.argv[1]
    cache = os.path.join(kat, "cache")
    os.makedirs(cache, exist_ok=True)
    woje = sys.argv[2].split(",") if len(sys.argv) > 2 else WOJ
    wynik_p = os.path.join(kat, "zrodlo.json")
    wynik = json.load(open(wynik_p)) if os.path.exists(wynik_p) else {}
    for w in woje:
        idx = pobierz(f"{BAZA}/kalendarz/Pilka_Nozna/{SEZON}/{w}/", cache) or ""
        kategorie = sorted(set(re.findall(rf'href="(/kalendarz/Pilka_Nozna/{re.escape(SEZON)}/{re.escape(w)}/[^"/]+/)"', idx)))
        grupy_w = []
        for k in kategorie:
            nk = k.rstrip("/").split("/")[-1]
            if not SENIOR.match(nk) or "Puchar" in nk:
                continue
            hk = pobierz(BAZA + k, cache) or ""
            grupy = sorted(set(re.findall(rf'href="({re.escape(k)}[^"/]+/)"', hk))) or [k]
            for g in grupy:
                h = pobierz(BAZA + g, cache) or ""
                d = druzyny(h)
                if not d:
                    continue
                t = tekst(h)
                tyt = re.search(r"<title>([^<]*)</title>", h)
                kol = kolejki(t)
                jesien = [x for x in kol if int(x["od"][:2]) >= 7]
                # 1. kolejka bywa przełożona (np. na środę 12.08) — start rundy = min(1. kolejka, 2. kolejka − 7 dni)
                j2 = next((x for x in jesien if x["nr"] == 2), None)
                if j2 and jesien and jesien[0]["nr"] == 1:
                    import datetime as _dt
                    d1 = _dt.date(2026, int(jesien[0]["od"][:2]), int(jesien[0]["od"][3:]))
                    d2 = _dt.date(2026, int(j2["od"][:2]), int(j2["od"][3:])) - _dt.timedelta(days=7)
                    if d2 < d1:
                        jesien = [{"nr": 1, "od": d2.strftime("%m-%d")}] + jesien[1:]
                # drużyny bez żadnego meczu w tabeli (wpis techniczny / pauza / wycofana przed startem)
                for x in d:
                    if re.search(re.escape(x["nazwa"]) + r" 0 0 0 0 0 0:0", t) and not re.search(re.escape(x["nazwa"]) + r" \d+ [1-9]\d* ", t):
                        x["bezMeczow"] = True
                wiosna = [x for x in kol if int(x["od"][:2]) <= 6]
                grupy_w.append({
                    "kat": nk, "grupa": g.rstrip("/").split("/")[-1], "url": BAZA + g,
                    "tytul": html.unescape(tyt.group(1)).strip() if tyt else "",
                    "n": len(d), "druzyny": d, "kolejek": len(kol),
                    "startJesien": jesien[0]["od"] if jesien else None,
                    "startWiosna": wiosna[0]["od"] if wiosna else None,
                    "notki": notki(t),
                })
                log(f"{w:20} {nk:18} {grupy_w[-1]['grupa']:32} {len(d):3} drużyn, kolejek {len(kol)}, "
                    f"start {grupy_w[-1]['startJesien']} / {grupy_w[-1]['startWiosna']}")
        wynik[w] = grupy_w
        json.dump(wynik, open(wynik_p, "w"), ensure_ascii=False, indent=1)
    log(f"zapisano {wynik_p}")


if __name__ == "__main__":
    main()
