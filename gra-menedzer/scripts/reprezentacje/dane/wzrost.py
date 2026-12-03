#!/usr/bin/env python3
"""Generator pobierający: wzrost prawdziwych kadrowiczów (infobox „wzrost” w pl.wikipedii, zapas: en.wikipedia „height”).
Uczciwy User-Agent, pauza 1,2 s między zapytaniami, cache plików w scripts/reprezentacje/dane/cache/ (ponowne uruchomienie nie pobiera).
Wynik: src/engine/generatorReprezentacji/wzrostRealny.ts (imię i nazwisko → cm, URL źródła). Brak danych → pomijany (budowa z DNA).
Użycie: python3 scripts/reprezentacje/dane/wzrost.py"""
import json, os, re, subprocess, time, urllib.parse
TU = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(TU, "cache"); os.makedirs(CACHE, exist_ok=True)
UA = "Dziewiatka-gra-offline/1.0 (gra menedzerska, jednorazowe pobranie danych; kontakt przez repozytorium)"
def pobierz(url):
    plik = os.path.join(CACHE, re.sub(r"[^A-Za-z0-9]+", "_", url)[-150:])
    if os.path.exists(plik): return open(plik, encoding="utf8").read()
    time.sleep(1.2)
    t = subprocess.run(["curl", "-sL", "--max-time", "20", "-A", UA, url], capture_output=True, text=True).stdout
    if t and not t.startswith("You are making too many"): open(plik, "w", encoding="utf8").write(t)
    return t
def raw(jezyk, tytul): return pobierz(f"https://{jezyk}.wikipedia.org/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw")
def wzrost_pl(w):
    m = re.search(r"\|\s*wzrost\s*=\s*(\d{3})", w); return int(m.group(1)) if m else None
def wzrost_en(w):
    m = re.search(r"\|\s*height\s*=\s*\{\{height\|m=(1\.\d+)", w) or re.search(r"\|\s*height\s*=\s*\{\{convert\|(1\.\d+)\|m", w)
    if m: return round(float(m.group(1)) * 100)
    m = re.search(r"\|\s*height\s*=\s*\{\{(?:height|convert)\|(?:cm=)?(\d{3})", w); return int(m.group(1)) if m else None
dane = json.load(open(os.path.join(TU, "kadrowicze.json"), encoding="utf8"))
wynik, brak = {}, []
for wiersz in dane:
    nazwa = wiersz[2]
    if nazwa in wynik: continue
    cm = url = None
    for kand in [nazwa, nazwa + " (piłkarz)", f"{nazwa} (piłkarz ur. {wiersz[3][-4:]})"]:
        w = raw("pl", kand)
        if w and "piłk" in w[:4000] and not w.startswith("<"):
            if w.lstrip().upper().startswith("#PATRZ") or w.lstrip().upper().startswith("#REDIRECT"):
                m = re.search(r"\[\[([^\]]+)\]\]", w); kand = m.group(1) if m else kand; w = raw("pl", kand)
            cm = wzrost_pl(w)
            if cm: url = "https://pl.wikipedia.org/wiki/" + urllib.parse.quote(kand.replace(" ", "_")); break
    if not cm:
        for kand in [nazwa, nazwa + " (footballer)", f"{nazwa} (footballer, born {wiersz[3][-4:]})"]:
            w = raw("en", kand)
            if w and "football" in w[:4000]:
                cm = wzrost_en(w)
                if cm: url = "https://en.wikipedia.org/wiki/" + urllib.parse.quote(kand.replace(" ", "_")); break
    if cm and 155 <= cm <= 205: wynik[nazwa] = (cm, url)
    else: brak.append(nazwa)
wyj = os.path.join(TU, "../../../src/engine/generatorReprezentacji/wzrostRealny.ts")
with open(wyj, "w", encoding="utf8") as f:
    f.write("// WYGENEROWANE: scripts/reprezentacje/dane/wzrost.py — wzrost prawdziwych kadrowiczów z infoboksów Wikipedii (pl, zapas en).\n")
    f.write(f"// {len(wynik)} z {len(wynik) + len(brak)} zawodników; brakujący — budowa z DNA (engine/budowa.ts). Nie edytować ręcznie.\n")
    f.write("export const WZROST_REALNY: Record<string, [number, string]> = {\n")
    for n, (cm, u) in sorted(wynik.items()): f.write(f'  "{n}": [{cm}, "{u}"],\n')
    f.write("};\n")
print(f"wzrost: {len(wynik)} znalezionych, {len(brak)} bez danych: {', '.join(brak[:20])}")
