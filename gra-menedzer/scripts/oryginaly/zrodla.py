"""Wyszukiwanie ORYGINALNYCH herbów i oficjalnych nazw klubów w publicznych źródłach (wspólny moduł).

Źródła (tak jak dotąd w grze; bez logowania, bez Facebooka, bez obchodzenia blokad, uczciwy User-Agent, pamięć podręczna):
  1. pl.wikipedia — artykuł klubu z kategorii „Kluby piłkarskie w województwie …” (dopasowanie: słowa nazwy + miejscowość,
     jak scripts/wojewodztwa/wiki_dodatkowe.pasuje), infoboks: pole `herb`/`logo` (NIE `grafika` — to zwykle zdjęcie stadionu),
     `nazwa`, `pełna nazwa`, `przydomek`; plik przez Special:FilePath (miniatura 512 px, SVG renderuje serwer Wikimedia),
     licencja ze strony opisu pliku (Commons / pl.wikipedia).
  2. futbolowo.pl — strona klubu (adres z nazwy, identyfikatory z tabel ligowych stron klubów), herb do 500 px
     (moduł scripts/wojewodztwa/futbolowo.py, bez zmian).
  3. regiowyniki.pl — herb z tabeli ligi (flags/<id>.jpg, 100 px) — tylko gdy klub nie ma żadnego herbu.

API:
  kategorie_woj(woj) -> list[str]
  artykuly_woj(woj) -> list[str]                                  — tytuły artykułów z kategorii (głębokość 2)
  artykul_klubu(nazwa, miasto, tytuly, inne=set()) -> (tytuł, tekst) | None
  infoboks(tekst) -> dict  {nazwa, pelna, przydomek, herbPlik}
  herb_wiki(plik) -> {bajty, url, zrodlo, licencja} | None
  herb_futbolowo(nazwa) -> {bajty, url, zrodlo, licencja, nazwaZrodla} | None
  przygotuj(bajty) -> PIL.Image | None                             — ten sam proces co dotąd: scripts/wojewodztwa/herby.wytnij
  zapisz_png(im, sciezka)                                          — paleta 256 kolorów jak herby.zapisz
"""
from __future__ import annotations

import html as _html, os, re, time, urllib.parse

from gra import DANE, WOJ_DIR, norm, rdzen  # noqa: F401
import wspolne
import futbolowo as fb
import herby as herbylib
import wiki_dodatkowe as wd

CACHE = os.path.join(DANE, "cache")
W = "https://pl.wikipedia.org"
wspolne.UA = "DziewiatkaOryginaly/1.0 (kontrola herbow i nazw w grze hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
wspolne.ODSTEP.setdefault("commons.wikimedia.org", 2.5)
wspolne.ODSTEP.setdefault("upload.wikimedia.org", 1.5)

DOPELNIACZ = {"dolnośląskie": "dolnośląskim", "kujawsko-pomorskie": "kujawsko-pomorskim", "lubuskie": "lubuskim", "małopolskie": "małopolskim",
              "opolskie": "opolskim", "podlaskie": "podlaskim", "pomorskie": "pomorskim", "śląskie": "śląskim",
              "warmińsko-mazurskie": "warmińsko-mazurskim", "zachodniopomorskie": "zachodniopomorskim", "łódzkie": "łódzkim",
              "lubelskie": "lubelskim", "mazowieckie": "mazowieckim", "podkarpackie": "podkarpackim", "świętokrzyskie": "świętokrzyskim",
              "wielkopolskie": "wielkopolskim"}


def pobierz(url, binarny=False):
    """wspolne.pobierz + odrzucenie strony błędu Wikimedii (limit ruchu) — wtedy przerwa i ponowienie, bez zapisu do cache."""
    for proba in range(4):
        t = wspolne.pobierz(url, CACHE, binarny=binarny)
        if t is None:
            return None
        tekst = t if isinstance(t, str) else (t[:600].decode("latin-1") if t[:15].lstrip().startswith(b"<") else "")
        if "<title>Wikimedia Error</title>" not in tekst:
            return t
        wspolne.pobierz(url, CACHE, binarny=binarny, odswiez=True, proby=1)  # nadpisz błędny wpis
        time.sleep(15 * (proba + 1))
    return None


def kategorie_woj(woj):
    return [f"Kategoria:Kluby piłkarskie w województwie {DOPELNIACZ[woj]}"]


def artykuly_woj(woj):
    import wiki
    out = []
    for k in kategorie_woj(woj):
        out += wiki.czlonkowie_kategorii(k, CACHE, glebokosc=2)
    return sorted(set(out))


def _raw(tytul):
    t = pobierz(f"{W}/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw")
    p = wd.przekierowanie(t)
    if p:
        tytul, t = p, pobierz(f"{W}/w/index.php?title={urllib.parse.quote(p.replace(' ', '_'))}&action=raw")
    return tytul, t or ""


def artykul_klubu(nazwa, miasto, tytuly, inne=frozenset()):
    """Artykuł o klubie z listy tytułów: wszystkie słowa rdzenia nazwy w tytule, potem ścisła kontrola (wd.pasuje:
    słowa tytułu = słowa nazwy (+ miejscowość), infoboks piłkarski, miejscowość w tytule/siedzibie/stadionie)."""
    sl = wd.rdzen(nazwa)
    if not sl or not miasto:
        return None
    kand = [t for t in tytuly if all(w in norm(t).split() for w in sl)]
    for t in kand[:5]:
        t2, tx = _raw(t)
        if norm(re.sub(r"\([^)]*\)", "", t2)) in inne:
            continue
        if wd.pasuje(t2, tx, miasto, sl):
            return t2, tx
    return None


def _czysc(v):
    v = re.sub(r"<ref[^>]*/>|<ref.*?</ref>", "", v, flags=re.S)
    v = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", r"\1", v)
    v = re.sub(r"\{\{[^{}]*\}\}", "", v)
    v = re.sub(r"<br\s*/?>", "; ", v)
    v = re.sub(r"<[^>]+>|'''?", "", v)
    return re.sub(r"\s+", " ", v).strip(" ;,")


def infoboks(tekst):
    m = re.search(r"\{\{\s*(?:Klub sportowy infobox|Klub piłkarski infobox)(.*?)\n\}\}", tekst or "", re.S)
    if not m:
        return {}
    inf = m.group(1)
    pole = lambda n: (re.search(rf"\|[ \t]*{re.escape(n)}[ \t]*=[ \t]*([^\n]*)", inf) or [None, ""])[1].strip()
    out = {k: _czysc(pole(p)) for k, p in (("nazwa", "nazwa"), ("pelna", "pełna nazwa"), ("przydomek", "przydomek"))}
    out = {k: v for k, v in out.items() if v}
    for p in ("herb", "logo", "emblemat"):
        f = pole(p)
        f = re.sub(r"^\[\[(?:Plik|File|Grafika|Image):", "", f, flags=re.I).split("|")[0].strip(" ]")
        f = re.sub(r"^(Plik|File|Grafika|Image):", "", f, flags=re.I).strip()
        if re.search(r"\.(png|svg|jpe?g|gif|webp)$", f, re.I) and not re.search(r"stadion|boisko|trybun|dru[zż]yna|zesp[oó][lł]|mecz", f, re.I):
            out["herbPlik"] = f
            break
    return out


def licencja_pliku(plik):
    """Licencja ze strony opisu pliku (pl.wikipedia pokazuje też opis z Commons)."""
    t = pobierz(f"{W}/wiki/Plik:{urllib.parse.quote(plik.replace(' ', '_'))}") or ""
    kr = re.findall(r'class="licensetpl_short[^"]*"[^>]*>([^<]+)<', t)
    if kr:
        return "; ".join(dict.fromkeys(_html.unescape(x).strip() for x in kr))
    for wz, op in ((r"PD-textlogo|domen(?:ie|a) publiczn|public domain", "domena publiczna (wg strony pliku)"),
                   (r"PD-Polishsymbol|PD-PL-symbol|symbol.*(?:art\. 4|nie (?:jest|stanowi) przedmiotem prawa autorskiego)", "symbol urzędowy — art. 4 ustawy o prawie autorskim"),
                   (r"CC[- ]BY[- ]SA[- ]?(\d\.\d)?", "CC BY-SA"), (r"CC[- ]BY[- ](\d\.\d)", "CC BY")):
        if re.search(wz, t, re.I):
            return op
    return "licencja nieustalona — patrz strona pliku"


def herb_wiki(plik):
    url = f"{W}/wiki/Special:FilePath/{urllib.parse.quote(plik.replace(' ', '_'))}?width=512"
    b = pobierz(url, binarny=True)
    if not b or len(b) < 400:
        return None
    return {"bajty": b, "url": url, "zrodlo": f"pl.wikipedia: Plik:{plik} ({W}/wiki/Plik:{urllib.parse.quote(plik.replace(' ', '_'))})",
            "licencja": licencja_pliku(plik), "typ": "wiki"}


_FB_ZNANE: dict = {}
_FB_SPR: set = set()


def herb_futbolowo(nazwa, miasto=""):
    """Herb ze strony klubu na futbolowo.pl (do 500 px) — tylko przy zgodnej nazwie profilu (fb.zgodne)."""
    k = fb.klucz(nazwa)
    if not k:
        return None
    z = fb.szukaj_klucza(k, _FB_ZNANE)
    if not z:
        for sub in fb.subdomeny(nazwa, miasto):
            if sub in _FB_SPR:
                continue
            _FB_SPR.add(sub)
            tab = fb.tabela(sub, CACHE)
            if tab is None:
                continue
            for cid, nm in tab.items():
                _FB_ZNANE.setdefault(fb.klucz(nm), [cid, sub])
            z = fb.szukaj_klucza(k, _FB_ZNANE)
            if z:
                break
    if not z:
        return None
    pr = fb.profil(z[0], z[1], CACHE) or {}
    if not pr or not fb.zgodne(fb.klucz(pr.get("nazwa", "")), k):
        return None
    if miasto and pr.get("miasto") and norm(miasto) not in norm(pr["miasto"]) and norm(pr["miasto"]) not in norm(nazwa):
        return None  # inny klub o tej samej nazwie (np. „Orzeł” z innej miejscowości)
    for u in pr.get("herb", []):
        b = pobierz(u, binarny=True)
        if b and len(b) > 500:
            return {"bajty": b, "url": u, "zrodlo": f"{pr['url']} (herb {u})", "licencja": "herb klubu ze strony klubu (futbolowo.pl) — jak dotychczas w grze",
                    "typ": "futbolowo", "nazwaZrodla": pr.get("nazwa")}
    return None


def przygotuj(b):
    """Ten sam proces co dotąd (herby.wytnij: białe tło od krawędzi, kadrowanie, premultiplikacja alfy, 256 px).
    SVG: miniatury Wikimedii są już PNG; inne SVG pomijamy."""
    if b[:5] in (b"<?xml", b"<svg ") or b[:4] == b"<svg":
        return None
    try:
        return herbylib.wytnij(b)
    except Exception:
        return None


def zapisz_png(im, sciezka):
    os.makedirs(os.path.dirname(sciezka), exist_ok=True)
    herbylib.zapisz(im, sciezka)


_REGIO_TAB: dict = {}


def tabele_regio(woj):
    """{norm(nazwa drużyny): (nazwa, id, url grupy)} z tabel wszystkich grup województwa (kalendarz 2026/27 regiowyniki.pl)."""
    import regio
    from nazwy import SLUG_REGIO
    if woj not in _REGIO_TAB:
        out = {}
        for g in regio.indeks(SLUG_REGIO[woj], CACHE):
            if g["kat"] == "PP":
                continue
            t = pobierz(g["url"])
            for d in (regio._tabela(t) if t else []):
                out.setdefault(norm(d["nazwa"]), (d["nazwa"], d["id"], g["url"]))
        _REGIO_TAB[woj] = out
    return _REGIO_TAB[woj]


def herb_regiowyniki(nazwa, woj):
    """Herb z tabeli ligi regiowyniki.pl (flags/<id>.jpg, 100 px) — dla klubów bez żadnego herbu; zaślepki odrzucane."""
    import regio
    from collections import Counter
    z = tabele_regio(woj).get(norm(nazwa))
    if not z:
        return None
    u = regio.herb_url(z[1])
    b = pobierz(u, binarny=True)
    if not b or herbylib.jest_zaslepka(b, Counter()):
        return None
    return {"bajty": b, "url": u, "zrodlo": f"{u} (tabela {z[2]})", "licencja": "herb z tabeli regiowyniki.pl — jak dotychczas w grze", "typ": "regiowyniki"}


ABCEO = "https://futbolowe.abceo.pl"
wspolne.ODSTEP.setdefault("futbolowe.abceo.pl", 1.0)
_ABCEO_SLUGI: list = []


def _slug(s):
    from wspolne import slug
    return slug(s)


def herb_abceo(nazwa, miasto=""):
    """Herb z katalogu klubów futbolowe.abceo.pl (publiczny, sitemap; źródło używane już wcześniej w grze — herbyNazwy.ts).
    Dopasowanie: adres karty z nazwy klubu, potwierdzone nazwą (ten sam klub: te same słowa bez form prawnych) i miejscowością."""
    import json as _j
    from gra import tozsamosc
    if not _ABCEO_SLUGI:
        sm = pobierz(ABCEO + "/sitemap.xml") or ""
        _ABCEO_SLUGI.extend(re.findall(r"<loc>https://futbolowe\.abceo\.pl/klub/([^<]+)</loc>", sm))
    znane = set(_ABCEO_SLUGI)
    baza = re.sub(r"\([^)]*\)", " ", nazwa)
    kand = [_slug(baza), _slug(" ".join(w for w in baza.split() if norm(w) not in FORMY_ABC))]
    kand += [s for s in _ABCEO_SLUGI if s.endswith("-" + kand[-1]) and len(s) - len(kand[-1]) <= 6]
    for s in dict.fromkeys(kand):
        if s not in znane:
            continue
        t = pobierz(f"{ABCEO}/klub/{s}") or ""
        d = {}
        for blok in re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S):
            try:
                x = _j.loads(blok)
            except Exception:
                continue
            if isinstance(x, dict) and x.get("@type") == "SportsTeam":
                d = x; break
        if not d or tozsamosc(d.get("name", "")) != tozsamosc(nazwa):
            continue
        loc = norm((d.get("address") or {}).get("addressLocality") or "")
        if miasto and loc and norm(miasto) != loc and norm(miasto) not in norm(nazwa):
            continue
        img = re.search(r'src="(/images/kluby/(?:thumb/)?[^"]+\.(?:png|jpg|jpeg|webp))"', t)
        if not img:
            continue
        for u in (ABCEO + img.group(1).replace("/thumb/", "/"), ABCEO + img.group(1)):
            b = pobierz(u, binarny=True)
            if b and len(b) > 400:
                return {"bajty": b, "url": u, "zrodlo": f"{ABCEO}/klub/{s} (herb {u})", "licencja": "herb klubu z katalogu futbolowe.abceo.pl — jak dotychczas w grze",
                        "typ": "abceo", "nazwaZrodla": d.get("name")}
    return None


FORMY_ABC = {"ks", "lks", "gks", "mks", "uks", "luks", "lzs", "glks", "mlks", "kp", "sks", "rks", "gls", "ulks", "kks", "zks", "oks", "pks", "wks", "klub", "sportowy"}
