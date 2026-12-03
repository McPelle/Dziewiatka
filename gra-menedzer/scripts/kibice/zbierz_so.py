#!/usr/bin/env python3
"""Krok 2a: WSZYSTKIE karty ekip stadionowioprawcy.net (mapa strony WordPress → /ekipy/<slug>/) — tylko pola strukturalne
karty: zgody, układy, kosy (z linkami do kart drugiej strony albo tekst, np. „ADO Den Haag (Holandia)”), rok, barwy.

  python3 -I scripts/kibice/zbierz_so.py            # → scripts/kibice/dane/so.json (pamięć podręczna: dane/cache)

Nie bierzemy opisów zdarzeń ani artykułów (zasada gry: incydentów nie przypisujemy grupom). Nazwy grup z karty nie są
tu potrzebne — flagi zbiera już etap województw (kibice_so.py). Uczciwy User-Agent, odstęp 2 s, cache.
"""
import html, os, re, sys, time

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(TU), "wojewodztwa"))
import wspolne  # noqa: E402
from wspolne import log, pobierz, zapisz_json  # noqa: E402

wspolne.ODSTEP["stadionowioprawcy.net"] = 2.0
wspolne.UA = "DziewiatkaKibice/1.0 (dane gry hobbystycznej; relacje kibicowskie z kart ekip; cache i odstepy)"
SO = "https://stadionowioprawcy.net"
CACHE = os.path.join(TU, "dane", "cache")


def _pozycje(seg):
    """Segment HTML pola → [(nazwa, slug karty|None, dopisek z nawiasu|None)]."""
    out = []
    for m in re.finditer(r'<a href="https://stadionowioprawcy\.net/ekipy/([^/"]+)/?"[^>]*>(.*?)</a>|<p>(.*?)</p>|([^<>,]+)', seg, re.S):
        if m.group(1):
            nazwa, sl = html.unescape(re.sub(r"<[^>]+>", "", m.group(2))).strip(), m.group(1)
        else:
            nazwa, sl = html.unescape(re.sub(r"<[^>]+>", "", m.group(3) or m.group(4) or "")).strip(), None
        for kawalek in ([nazwa] if sl else [x for x in nazwa.split(",")]):
            kawalek = kawalek.strip(" ,;\n\t")
            if not kawalek or len(kawalek) < 3:
                continue
            dop = re.search(r"\(([^)]*)\)\s*$", kawalek)
            out.append({"nazwa": re.sub(r"\s*\([^)]*\)\s*$", "", kawalek).strip(), "slug": sl, "dopisek": dop.group(1).strip() if dop else None})
    return out


def karta(url):
    t = pobierz(url, CACHE)
    if not t:
        return None
    i = t.find('single__ekipa__content')
    if i < 0:
        return None
    blok = t[i:t.find("</div>", i) + 6] if t.find("</div>", i) > 0 else t[i:i + 6000]
    nz = re.search(r'single__ekipa__header__club__name">([^<]+)<', t)
    out = {"url": url, "nazwa": html.unescape(nz.group(1)).strip() if nz else ""}
    for pole, etyk in (("zgody", "Zgody"), ("uklady", "Układy"), ("kosy", "Kosy")):
        x = re.search(etyk + r":(.*?)(?=<span class=\"fa[rs] |</div>)", blok, re.S)
        if x:
            p = _pozycje(x.group(1).replace("<br>", ""))
            if p:
                out[pole] = p
    g = re.search(r"Grupy:\s*<span[^>]*>(.*?)</span>", blok, re.S)
    if g:  # nazwy grup NIE trafiają do gry z tego skryptu (flagi/grupy prowadzi osobny etap) — tylko zapis do przekazania
        out["grupy"] = [html.unescape(x).strip() for x in re.split(r",\s*(?![^()]*\))", re.sub(r"<[^>]+>", "", g.group(1))) if x.strip()]
    r = re.search(r"Rok założenia:\s*<span[^>]*>(\d{4})", blok)
    if r:
        out["rok"] = int(r.group(1))
    b = re.search(r"Barwy:\s*<span[^>]*>([^<]+)", blok)
    if b:
        out["barwy"] = html.unescape(b.group(1)).strip()
    return out


def main():
    sm = pobierz(f"{SO}/wp-sitemap-posts-ekipy-1.xml", CACHE) or ""
    adresy = re.findall(r"<loc>(https://stadionowioprawcy\.net/ekipy/[^<]+)</loc>", sm)
    wynik = {}
    for u in adresy:
        k = karta(u)
        if not k:
            log(f"  ! {u}: brak karty"); continue
        sl = u.rstrip("/").rsplit("/", 1)[-1]
        wynik[sl] = k
        log(f"  {k['nazwa']}: zgody {len(k.get('zgody', []))}, układy {len(k.get('uklady', []))}, kosy {len(k.get('kosy', []))}")
    zapisz_json(os.path.join(TU, "dane", "so.json"), {"odczyt": time.strftime("%Y-%m-%d"), "zrodlo": f"{SO}/wp-sitemap-posts-ekipy-1.xml", "karty": wynik})
    log(f"SO: {len(wynik)} kart ekip z {len(adresy)} w mapie strony")


if __name__ == "__main__":
    main()
