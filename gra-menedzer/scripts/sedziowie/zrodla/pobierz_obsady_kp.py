#!/usr/bin/env python3
"""Kujawsko-Pomorski ZPN — tygodniowe obsady sędziowskie (publiczne pliki XLS na kpzpn.pl, bez logowania) z sezonu 2026/27.
Obsady podają tylko NAZWISKA. Imiona uzupełniamy wyłącznie z innych publicznych źródeł (90minut — protokoły III ligi,
listy KS PZPN, wpisy kpzpn.pl z pełnym imieniem i nazwiskiem); nazwisko bez potwierdzonego imienia NIE trafia do gry.
Wynik: surowe/kpzpn_obsady_2026_27.tsv (nazwisko, klasa najwyższa jako główny, liczba meczów jako główny/asystent, okręg).
Uruchamiać: python3 -I scripts/sedziowie/zrodla/pobierz_obsady_kp.py <katalog_cache>   (wymaga soffice do konwersji XLS → CSV)."""
import csv, glob, json, os, re, subprocess, sys, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (badanie danych do gry; dane publiczne)"}
CACHE = sys.argv[1] if len(sys.argv) > 1 else "/tmp/kp_cache"
TU = os.path.dirname(os.path.abspath(__file__)); SUR = os.path.join(TU, "surowe")
os.makedirs(CACHE, exist_ok=True)

def get(url):
    req = urllib.request.Request(url, headers=UA)
    return urllib.request.urlopen(req, timeout=60).read()

def lista_xls():
    out = []
    for p in range(1, 6):
        try:
            d = json.loads(get(f"https://kpzpn.pl/?rest_route=/wp/v2/media&mime_type=application/vnd.ms-excel&per_page=100&page={p}"))
        except Exception:
            break
        if not isinstance(d, list) or not d: break
        out += [(x["date"][:10], x["source_url"]) for x in d]
        time.sleep(0.5)
    return sorted(u for u in out if u[0] >= "2026-08-01" and not re.search(r"Oswiadczenie|DGA", u[1], re.I))

KLASY = {"00020": "4liga", "00005": "okregowa", "00006": "A", "00007": "B"}  # kody rozgrywek seniorów w plikach K-PZPN (młodzież, kobiety — pominięte)
RANGA = {"4liga": 0, "okregowa": 1, "A": 2, "B": 3}

def main():
    dane = {}
    for data, url in lista_xls():
        f = os.path.join(CACHE, os.path.basename(url))
        if not os.path.exists(f):
            open(f, "wb").write(get(url)); time.sleep(0.5)
        c = f[:-4] + ".csv"
        if not os.path.exists(c):
            subprocess.run(["soffice", "--headless", "--convert-to", "csv:Text - txt - csv (StarCalc):44,34,76", f, "--outdir", CACHE], capture_output=True, timeout=180)
        if not os.path.exists(c): continue
        for r in csv.reader(open(c, encoding="utf-8", errors="replace")):
            if len(r) < 10 or not r[0].strip().isdigit(): continue
            klasa = KLASY.get(r[1].strip()[:5])
            if not klasa: continue
            okr = r[1].split(":")[0].split(" - ")[-1].strip() if ":" in r[1] else ""
            for i, rola in ((7, "g"), (8, "a"), (9, "a")):
                n = r[i].strip()
                if not n or not re.match(r"^[A-ZŁŚŻŹĆŃÓĘĄ][a-ząćęłńóśźż]+(-[A-ZŁŚŻŹĆŃÓĘĄ][a-ząćęłńóśźż]+)?$", n): continue
                w = dane.setdefault(n, {"g": 0, "a": 0, "kl": "B", "okr": set()})
                w[rola] += 1
                if rola == "g" and RANGA[klasa] < RANGA[w["kl"]]: w["kl"] = klasa
                if okr: w["okr"].add(okr)
    with open(os.path.join(SUR, "kpzpn_obsady_2026_27.tsv"), "w", encoding="utf-8") as f:
        f.write("# K-PZPN — obsady sędziowskie 2026/27 (pliki XLS kpzpn.pl, VIII–XI 2026). nazwisko\tnajwyższa klasa jako główny\tmecze główny\tmecze asystent\tokręgi\n")
        for n, w in sorted(dane.items()):
            f.write(f"{n}\t{w['kl'] if w['g'] else ''}\t{w['g']}\t{w['a']}\t{','.join(sorted(w['okr']))}\n")
    print("nazwisk:", len(dane))

if __name__ == "__main__":
    main()
