"""Barwy klubów bez barw w Wikidanych — z koloru domowego stroju w infoboksie artykułu en.wikipedia (CC BY-SA):
parametry {{Infobox football club}}: body1 (koszulka), shorts1 (spodenki), leftarm1/socks1 (zapas na barwę dodatkową).
Tylko kody kolorów (fakt), bez kopiowania grafik.

  python3 -I scripts/herby-transferow/pobierz_kity.py     → dopisuje "barwy" (i "zrodloBarw": "enwiki") w dane/wikidane.json

Zasady: jeden artykuł na zapytanie (sekcja 0, index.php?action=raw), uczciwy User-Agent, odstęp ≥ 2 s, pamięć podręczna .dane/cache, przy 429
czekamy (Retry-After / 60 s) i ponawiamy; po 5 kolejnych odmowach kończymy (dane częściowe zostają zapisane).
"""
from __future__ import annotations

import gzip, hashlib, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

KAT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(KAT, ".dane", "cache_wiki")
PLIK = os.path.join(KAT, "dane", "wikidane.json")
UA = "DziewiatkaHerbyTransferow/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = float(os.environ.get("ODSTEP", "2"))
_ost = [0.0]


def log(*a):
    print(*a, file=sys.stderr, flush=True)


def wikitekst(tytul: str, glebokosc: int = 0) -> str | None:
    """Sekcja 0 artykułu (wikitekst) przez index.php?action=raw — zwykły odczyt źródła strony (API bywa ograniczane
    dla wspólnego adresu IP); przekierowania „#REDIRECT [[X]]” śledzimy raz."""
    url = "https://en.wikipedia.org/w/index.php?" + urllib.parse.urlencode({"title": tytul.replace(" ", "_"), "action": "raw", "section": "0"})
    plik = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest() + ".gz")
    if os.path.exists(plik):
        with gzip.open(plik, "rb") as f:
            b = f.read().decode()
    else:
        b = None
        odmowy = 0
        while odmowy < 5 and b is None:
            dt = time.time() - _ost[0]
            if dt < ODSTEP:
                time.sleep(ODSTEP - dt)
            _ost[0] = time.time()
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                    b = r.read().decode()
                if b.startswith("You are making too many"):
                    b = None
                    raise urllib.error.HTTPError(url, 429, "limit", {}, None)  # type: ignore[arg-type]
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    b = ""; break
                if e.code in (429, 503):
                    odmowy += 1
                    ra = e.headers.get("Retry-After", "") if getattr(e, "headers", None) else ""
                    cz = max(int(ra) if str(ra).isdigit() else 0, 5 * 2 ** (odmowy - 1))  # wspólny adres IP — czekamy coraz dłużej
                    log(f"[limit] {e.code} — czekam {min(cz, 300)} s ({odmowy}/5)"); time.sleep(min(cz, 300)); continue
                log(f"[błąd] {e.code} {tytul}"); return None
            except Exception as e:  # noqa
                odmowy += 1; log(f"[błąd] {e}"); time.sleep(15)
        if b is None:
            raise SystemExit("limit Wikipedii — przerwano (dane częściowe zapisane)")
        os.makedirs(CACHE, exist_ok=True)
        with gzip.open(plik, "wb") as f:
            f.write(b.encode())
    m = re.match(r"\s*#REDIRECT\s*\[\[([^\]|#]+)", b, re.I)
    if m and glebokosc == 0:
        return wikitekst(m.group(1).strip(), 1)
    return b


def kolor(w: str, p: str) -> str | None:
    m = re.search(r"\|\s*" + p + r"\s*=\s*#?([0-9A-Fa-f]{6})\b", w)
    return "#" + m.group(1).lower() if m else None


def main():
    d = json.load(open(PLIK))
    do = [(n, v["enwiki"]) for n, v in d.items() if v.get("q") and not v.get("barwy") and v.get("enwiki") and not v.get("bezKitu")]
    if len(sys.argv) > 1:  # tylko nazwy z pliku (np. braki rejestru transferów — najpierw to, co blokuje bramkę)
        tylko = set(json.load(open(sys.argv[1])))
        do = [x for x in do if x[0] in tylko]
    log(f"do sprawdzenia {len(do)} artykułów")
    try:
        for i, (n, t) in enumerate(do):
            r = wikitekst(t)
            if r is None:
                continue
            w = r
            b = kolor(w, "body1"); s = kolor(w, "shorts1"); a = kolor(w, "leftarm1"); so = kolor(w, "socks1")
            if b:
                drugi = next((x for x in (s, a, so) if x and x != b), None)
                d[n]["barwy"] = [b] + ([drugi] if drugi else []); d[n]["zrodloBarw"] = "enwiki"
            else:
                d[n]["bezKitu"] = True
            if i % 50 == 49:
                json.dump(d, open(PLIK, "w"), ensure_ascii=False, indent=0, sort_keys=True)
                log(f"  {i + 1}/{len(do)} · z barwami {sum(1 for v in d.values() if v.get('barwy'))}")
    finally:
        json.dump(d, open(PLIK, "w"), ensure_ascii=False, indent=0, sort_keys=True)
    log(f"zapisano: z barwami {sum(1 for v in d.values() if v.get('barwy'))}")


if __name__ == "__main__":
    main()
