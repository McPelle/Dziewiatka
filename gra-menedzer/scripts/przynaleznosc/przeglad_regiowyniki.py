#!/usr/bin/env python3
"""Kontrola kompletności danych gry: przegląd grup regiowyniki 2026/27 we wszystkich województwach vs kluby gry.
Każda grupa 2026/27 ze źródła → liczba drużyn i ile z nich jest w grze (zrzut.ts). Grupa, której klubów w grze nie ma = brakująca.
Użycie: python3 -I scripts/przynaleznosc/przeglad_regiowyniki.py <zrzut.json> <katalog roboczy>
Uczciwy User-Agent, odstępy między zapytaniami, pamięć podręczna."""
import json, os, re, sys, time, html, urllib.request, unicodedata
W = sys.argv[2]  # katalog roboczy (pamięć podręczna stron + wynik)
H = os.path.join(W, "html"); os.makedirs(H, exist_ok=True)
BASE = "https://regiowyniki.pl"
UA = "Mozilla/5.0 (compatible; gra-menedzer-dane/1.0)"
WOJ = ["Dolnoslaskie","Kujawsko-Pomorskie","Lodzkie","Lubelskie","Lubuskie","Malopolskie","Mazowieckie","Opolskie","Podkarpackie","Podlaskie","Pomorskie","Slaskie","Swietokrzyskie","Warminsko-Mazurskie","Wielkopolskie","Zachodniopomorskie"]
def get(path):
    f = os.path.join(H, path.strip("/").replace("/", "_") + ".html")
    if os.path.exists(f) and os.path.getsize(f) > 1000: return open(f, encoding="utf-8", errors="replace").read()
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(BASE + path, headers={"User-Agent": UA}), timeout=40) as r: b = r.read()
            open(f, "wb").write(b); time.sleep(0.7); return b.decode("utf-8", "replace")
        except Exception as e: time.sleep(4)
    return ""
RX = re.compile(r'/druzyna/Pilka_Nozna/[^"]*"[^>]*>\s*<img src="/static/flags/(\d+)\.jpg" alt="([^"]+)"')
def druzyny(h):
    out, seen = [], set()
    for cid, n in RX.findall(h):
        n = html.unescape(re.sub(r"\s+", " ", n)).strip()
        if n not in seen: seen.add(n); out.append((cid, n))
    return out
def norm(s): return re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode())
zr = json.load(open(sys.argv[1]))
gra = {norm(k["nazwa"]): k for k in zr["kluby"]}
wynik = []
for w in WOJ:
    idx = get(f"/kalendarz/Pilka_Nozna/2026/2027/{w}/")
    kat = sorted(set(re.findall(rf'href="(/kalendarz/Pilka_Nozna/2026/2027/{w}/[^"/]+/)"', idx)))
    for k in kat:
        nk = k.rstrip("/").split("/")[-1]
        if not re.match(r"(Klasa|Liga_[Oo]kregowa|5_Liga|4_Liga|Superscore_IV_Liga)", nk) or "Puchar" in nk: continue
        hk = get(k)
        grupy = sorted(set(re.findall(rf'href="({re.escape(k)}[^"/]+/)"', hk))) or [k]
        for g in grupy:
            d = druzyny(get(g))
            if not d: continue
            jest = [n for _, n in d if norm(n) in gra]
            ligi = {}
            for n in jest:
                for l in gra[norm(n)]["ligi"]: ligi[l["liga"]] = ligi.get(l["liga"], 0) + 1
            wynik.append({"woj": w, "kat": nk, "url": BASE + g, "grupa": g.rstrip("/").split("/")[-1], "n": len(d), "w_grze": len(jest), "ligi": ligi, "druzyny": d})
            print(f"{w:20} {nk:16} {g.rstrip('/').split('/')[-1]:34} {len(d):3} w grze {len(jest):3}", flush=True)
json.dump(wynik, open(os.path.join(W, "przeglad.json"), "w"), ensure_ascii=False, indent=0)
