#!/usr/bin/env python3
"""Kontrola kompletności danych gry: przegląd grup 90minut.pl 2026/27 (wszystkie województwa) vs kluby gry.
Każda grupa 2026/27 ze źródła → liczba drużyn i ile z nich jest w grze (zrzut.ts). Grupa, której klubów w grze nie ma = brakująca.
Użycie: python3 -I scripts/przynaleznosc/przeglad_90minut.py <zrzut.json> <katalog roboczy>
Uczciwy User-Agent, odstępy między zapytaniami, pamięć podręczna."""
import json, os, re, sys, time, html, urllib.request, unicodedata
W = sys.argv[2]  # katalog roboczy (pamięć podręczna stron + wynik)
H = os.path.join(W, "m90"); os.makedirs(H, exist_ok=True)
B = "http://www.90minut.pl"; UA = "Mozilla/5.0 (compatible; gra-menedzer-dane/1.0)"
WOJ = {1: "kujawsko-pomorskie", 2: "lubelskie", 3: "lubuskie", 4: "łódzkie", 5: "małopolskie", 6: "mazowieckie", 7: "opolskie", 8: "podkarpackie",
       9: "podlaskie", 10: "pomorskie", 11: "śląskie", 12: "świętokrzyskie", 13: "warmińsko-mazurskie", 14: "wielkopolskie", 15: "zachodniopomorskie", 16: "dolnośląskie"}
KAT = [("IV liga", "IV"), ("V liga", "V"), ("Klasa okręgowa", "OKR"), ("Liga okręgowa", "OKR"), ("Klasa A", "A"), ("Klasa B", "B"), ("Klasa C", "C")]
def get(path):
    f = os.path.join(H, re.sub(r"[^\w.-]", "_", path.strip("/")) + ".html")
    if os.path.exists(f) and os.path.getsize(f) > 500: return open(f, "rb").read().decode("iso-8859-2", "replace")
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(B + path, headers={"User-Agent": UA}), timeout=40) as r: b = r.read()
            open(f, "wb").write(b); time.sleep(2); return b.decode("iso-8859-2", "replace")
        except Exception: time.sleep(6)
    return ""
def linki(t): return [(html.unescape(re.sub(r"<[^>]+>", "", tx)).strip(), h) for h, tx in re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', t, re.S)]
def norm(s): return re.sub(r"[^a-z0-9 ]", " ", unicodedata.normalize("NFKD", s.lower()).encode("ascii", "ignore").decode())
PREF = set("ks lks gks mks uks luks gls lzs kp fc sks ts rks mlks glks ap zks oks pks wks cks kks ulks mgks klub sportowy ogks mgls gminny ludowy aks kts gkp sp ksp umks gluks mluks".split())
def tok(n): return frozenset(t for t in norm(re.sub(r"\b(18|19|20)\d\d\b", " ", n)).split() if t not in PREF and len(t) > 1)
zr = json.load(open(sys.argv[1]))
gra = [(tok(k["nazwa"]), k) for k in zr["kluby"]]
def znajdz(n, woj):
    t = tok(n); best = None
    for tg, k in gra:
        if not tg or not t: continue
        s = len(t & tg) / len(t | tg)
        if s > (best[0] if best else 0.49): best = (s, k)
    return best[1] if best else None
wynik = []
for nr, woj in WOJ.items():
    for tx, h in linki(get(f"/ligireg-{nr}.html")):
        if "2026/2027" not in tx or "/liga/" not in h: continue
        kat = next((k for p, k in KAT if re.search(r"(^|\s)" + re.escape(p) + r"\b", tx, re.I)), None)
        if not kat: continue
        t = get(h)
        dr = []
        for n, hh in linki(t):
            if re.search(r"skarb\.php\?id_klub=\d+", hh) and n and n not in dr: dr.append(n)
        jest = [n for n in dr if znajdz(n, woj)]
        ligi = {}
        for n in jest:
            for l in znajdz(n, woj)["ligi"]: ligi[l["liga"]] = ligi.get(l["liga"], 0) + 1
        wynik.append({"woj": woj, "kat": kat, "etykieta": tx, "url": B + h, "n": len(dr), "w_grze": len(jest), "druzyny": dr, "ligi": ligi})
        print(f"{woj:20} {kat:4} {tx[:60]:60} {len(dr):3} w grze {len(jest):3}", flush=True)
json.dump(wynik, open(os.path.join(W, "m90.json"), "w"), ensure_ascii=False, indent=0)
