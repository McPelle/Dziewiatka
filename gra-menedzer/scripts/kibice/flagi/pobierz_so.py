#!/usr/bin/env python3
"""Flagi kibiców — krok 2a: pobranie stron stadionowioprawcy.net (publiczne, bez logowania) do pamięci podręcznej.

  python3 -I scripts/kibice/flagi/pobierz_so.py [--limit N] [--galerie]

Kolejność: karty ekip (sekcja „Ekipy”), zestawienia opraw (sekcja „Oprawy”), raporty meczowe (wpisy z datą meczu
w adresie); z --galerie także strony galerii (tylko tekst: tytuł + podpisy). Adresy z map strony WordPress
(wp-sitemap-*.xml, wskazanej w robots.txt). Uczciwy User-Agent, odstęp ≥ 1,2 s, cache gzip w dane/cache/flagi_so/
(przerwanie niczego nie psuje). Zdjęć nie pobieramy.
"""
import gzip, hashlib, os, re, sys, time, urllib.request

TU = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(TU, "..", "dane", "cache", "flagi_so")
UA = "DziewiatkaFlagi/1.0 (hobbystyczna gra pilkarska; odczyt opisow flag; cache i odstepy)"
SO = "https://stadionowioprawcy.net"
ODSTEP = 1.2
_ost = [0.0]


def pobierz(url):
    os.makedirs(CACHE, exist_ok=True)
    p = os.path.join(CACHE, hashlib.sha1(url.encode()).hexdigest() + ".html.gz")
    if os.path.exists(p):
        with gzip.open(p, "rt", encoding="utf-8", errors="replace") as f:
            return f.read()
    for proba in range(3):
        czekaj = ODSTEP - (time.time() - _ost[0])
        if czekaj > 0:
            time.sleep(czekaj)
        _ost[0] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "pl"})
            with urllib.request.urlopen(req, timeout=40) as r:
                t = r.read().decode("utf-8", errors="replace")
            with gzip.open(p, "wt", encoding="utf-8") as f:
                f.write(t)
            return t
        except urllib.error.HTTPError as e:
            if e.code in (404, 410, 403):
                with gzip.open(p, "wt", encoding="utf-8") as f:
                    f.write("")
                return ""
            time.sleep(10 * (proba + 1))
        except Exception:
            time.sleep(10 * (proba + 1))
    return None


def mapa(nazwa):
    t = pobierz(f"{SO}/wp-sitemap-{nazwa}.xml") or ""
    return re.findall(r"<loc>([^<]+)</loc>", t)


def adresy(galerie=False):
    ekipy = mapa("posts-ekipy-1")
    oprawy = mapa("posts-oprawy-1")
    posty = [u for i in range(1, 6) for u in mapa(f"posts-post-{i}")]
    # raporty meczowe (data w adresie) i wpisy o flagach/oprawach; pomijamy wpisy o kradzieżach flag i zajściach
    zle = re.compile(r"skroj|stracon|zadym|bojk|ustawk|zatrzym|policj|areszt|wyrok|zakaz|atak|napad|pobi|zgin|smierc|zmarl")
    raporty = [u for u in posty if (re.search(r"-\d{2}-\d{2}-\d{4}(-\d+)?/$", u) or re.search(r"flag|opraw|transparent", u[len(SO):])) and not zle.search(u[len(SO):])]
    raporty = raporty[::-1]  # najnowsze raporty najpierw (aktualne flagi)
    if "--nizsze" in sys.argv:  # najpierw raporty z udziałem klubów III liga i niżej (miasto klubu w adresie)
        sys.path.insert(0, TU)
        from wspolne_flagi import kluby_gry
        import unicodedata
        slug = lambda t: unicodedata.normalize("NFKD", t.lower().replace("ł", "l")).encode("ascii", "ignore").decode().replace(" ", "-")
        kl = kluby_gry()
        wyzsze = {slug(n) for n, v in kl.items() if v.get("poziom", 9) <= 3}
        nazwy = {slug(n) for n, v in kl.items() if v.get("poziom", 9) >= 4 and len(n) > 5} - wyzsze  # pełna nazwa klubu, np. pogon-lebork
        nizsze = lambda u: any(f"/{m}-" in u or f"-{m}-" in u for m in nazwy)
        raporty = [u for u in raporty if nizsze(u)] + [u for u in raporty if not nizsze(u)]
    out = ekipy + oprawy + raporty
    if galerie:
        out += [u for i in range(1, 5) for u in mapa(f"posts-galeria-{i}")]
    return out


if __name__ == "__main__":
    limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
    lista = adresy("--galerie" in sys.argv)[:limit]
    print(f"adresów: {len(lista)}", flush=True)
    for i, u in enumerate(lista):
        pobierz(u)
        if i % 50 == 0:
            print(i, time.strftime("%H:%M:%S"), u, flush=True)
    print("koniec", flush=True)
