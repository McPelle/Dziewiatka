"""Audyt 2026: przywraca polskie znaki w nazwiskach prawdziwych zawodników (assets/rostery-pelne.json).

Kadry z Transfermarkt bywają bez ogonków („Michal Nalepa”, „Dominik Hladun”). Źródło poprawnej pisowni: artykuły
klubów w polskiej Wikipedii (API MediaWiki, uczciwy User-Agent, pamięć podręczna, odstęp 1 s). Zmiana tylko gdy
pełne imię i nazwisko po zdjęciu znaków jest IDENTYCZNE z nazwą z artykułu klubu (albo imię z listy polskich imion).
Użycie: python3 scripts/audyt-2026/polskie_znaki.py [--zapisz]   (bez --zapisz: tylko raport)
"""
import json, os, re, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request

GRA = os.path.join(os.path.dirname(__file__), "..", "..")
PLIK = os.path.join(GRA, "assets", "rostery-pelne.json")
CACHE = os.environ.get("AUDYT_CACHE", "/tmp/dziewiatka-audyt-wiki")  # pamięć podręczna poza repozytorium
UA = "Dziewiatka-gra-audyt/1.0 (polski menedzer pilkarski; skrypt danych)"
os.makedirs(CACHE, exist_ok=True)

def fold(t):
    t = t.replace("ł", "l").replace("Ł", "L")
    return "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn").lower()

def api(params):
    q = urllib.parse.urlencode({**params, "format": "json", "formatversion": 2})
    plik = os.path.join(CACHE, re.sub(r"[^\w]+", "_", q)[:180] + ".json")
    if os.path.exists(plik):
        return json.load(open(plik, encoding="utf-8"))
    req = urllib.request.Request("https://pl.wikipedia.org/w/api.php?" + q, headers={"User-Agent": UA})
    for proba in range(6):
        time.sleep(3.0 * (proba + 1))
        try:
            d = json.load(urllib.request.urlopen(req, timeout=30)); break
        except urllib.error.HTTPError as e:
            if e.code != 429 or proba == 5: raise
            time.sleep(int(e.headers.get("Retry-After") or 30))
    json.dump(d, open(plik, "w", encoding="utf-8"), ensure_ascii=False)
    return d

def artykul(klub):
    for zap in (f"{klub} piłka nożna", f"{klub} klub piłkarski", klub):
        wyn = api({"action": "query", "list": "search", "srsearch": zap, "srlimit": 5}).get("query", {}).get("search", [])
        for w in wyn:
            tyt = w["title"]
            if fold(klub.split()[0]) in fold(tyt) and "sezon" not in fold(tyt):
                d = api({"action": "parse", "page": tyt, "prop": "wikitext", "redirects": 1})
                if "parse" in d:
                    return tyt, d["parse"]["wikitext"]
    return None, ""

IMIONA = {"Michal": "Michał", "Przemyslaw": "Przemysław", "Rafal": "Rafał", "Pawel": "Paweł", "Milosz": "Miłosz", "Bartlomiej": "Bartłomiej",
          "Lukasz": "Łukasz", "Slawomir": "Sławomir", "Jedrzej": "Jędrzej", "Stanislaw": "Stanisław", "Jaroslaw": "Jarosław", "Miroslaw": "Mirosław",
          "Radoslaw": "Radosław", "Wladyslaw": "Władysław", "Boleslaw": "Bolesław", "Zdzislaw": "Zdzisław", "Wieslaw": "Wiesław", "Mikolaj": "Mikołaj",
          "Lucjan": "Lucjan", "Zbigniew": "Zbigniew", "Maciej": "Maciej", "Grzegorz": "Grzegorz", "Witold": "Witold", "Bogdan": "Bogdan"}

def main():
    zapisz = "--zapisz" in sys.argv
    d = json.load(open(PLIK, encoding="utf-8"))
    zmiany = []
    for klub, kadra in d.items():
        tyt, tekst = artykul(klub)
        # nazwy osób z linków i tabel: dwa-trzy słowa z wielkiej litery
        nazwy = set(re.findall(r"[A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźżÀ-ÿ'-]+(?: [A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźżÀ-ÿ'-]+){1,2}", tekst))
        po_fold = {}
        for n in nazwy:
            po_fold.setdefault(fold(n), set()).add(n)
        for z in kadra:
            if z[5] not in ("", "Polska"):
                continue
            stare = f"{z[0]} {z[1]}"
            nowe = None
            kand = po_fold.get(fold(stare), set()) - {stare}
            kand = {k for k in kand if fold(k) == fold(stare) and k != stare and len(k.split()) == len(stare.split())}
            if len(kand) == 1:
                nowe = kand.pop()
            elif z[0] in IMIONA and IMIONA[z[0]] != z[0]:
                nowe = f"{IMIONA[z[0]]} {z[1]}"
            if nowe and nowe != stare:
                im, _, naz = nowe.partition(" ")
                zmiany.append((klub, stare, nowe, tyt))
                if zapisz:
                    z[0], z[1] = im, naz
    for k, s, n, t in zmiany:
        print(f"{k}: {s} → {n}   [{t}]")
    print(f"zmian: {len(zmiany)}")
    if zapisz:
        json.dump(d, open(PLIK, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))

if __name__ == "__main__":
    main()
