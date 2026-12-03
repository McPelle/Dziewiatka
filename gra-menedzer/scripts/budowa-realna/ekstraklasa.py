#!/usr/bin/env python3
"""Prawdziwy wzrost i waga zawodników kadr Ekstraklasy (poziom 1 w src/data/kluby.ts) → assets/budowa-realna/ekstraklasa.json.

Kolejność źródeł (pierwszeństwo przy sprzecznych danych): oficjalna strona klubu > 90minut.pl > Wikipedia (pl, en).
ekstraklasa.org (profile zawodników) nie podaje wzrostu ani wagi — sprawdzone, pominięte.
Dopasowanie zawsze po dacie urodzenia (DD.MM.RRRR z assets/rostery-pelne.json) + nazwisku — bez daty = brak wpisu.

Uruchomienie (z katalogu gra-menedzer):
  python3 scripts/budowa-realna/ekstraklasa.py            # pobiera brakujące strony (cache), zapisuje JSON i raport
  python3 scripts/budowa-realna/ekstraklasa.py --offline  # tylko z pamięci podręcznej
  python3 scripts/budowa-realna/ekstraklasa.py --bez-wiki # bez Wikipedii
Wyniki dodatkowe: scripts/budowa-realna/wyniki/ekstraklasa-raport.json (pokrycie, braki, sprzeczności, wybór źródła).
"""
from __future__ import annotations

import html as _html, json, os, re, sys, unicodedata, urllib.parse
from datetime import date, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import siec  # noqa: E402

GRA = os.path.dirname(os.path.dirname(siec.KATALOG))
ROSTERY = os.path.join(GRA, "assets", "rostery-pelne.json")
KLUBY_TS = os.path.join(GRA, "src", "data", "kluby.ts")
WYJSCIE = os.path.join(GRA, "assets", "budowa-realna", "ekstraklasa.json")
WYNIKI = os.path.join(siec.KATALOG, "wyniki")
OFFLINE = "--offline" in sys.argv
BEZ_WIKI = "--bez-wiki" in sys.argv

PRIORYTET = {"klub": 0, "90minut": 2, "wiki-pl": 3, "wiki-en": 4}
MIESIACE = {m: i + 1 for i, m in enumerate(["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia",
                                            "września", "października", "listopada", "grudnia"])}


def pobierz(url, post=None, kodowanie="utf-8"):
    if OFFLINE:
        host = urllib.parse.urlsplit(url).hostname or ""
        p = os.path.join(siec.CACHE, host, siec._klucz(url, post) + ".gz")
        if not os.path.exists(p):
            return None
    return siec.pobierz(url, post=post, kodowanie=kodowanie)


def norm(s: str) -> str:
    s = s.lower().replace("ł", "l").replace("ø", "o").replace("đ", "d").replace("ß", "ss").replace("æ", "ae")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z]+", " ", s).strip()


def tekst(h: str) -> str:
    h = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", " ", h, flags=re.S)
    h = re.sub(r"<[^>]+>", " ", h)
    return re.sub(r"\s+", " ", _html.unescape(h)).strip()


def dmy(d: date) -> str:
    return d.strftime("%d.%m.%Y")


def data_z(s: str) -> date | None:
    m = re.match(r"(\d{1,2})\.(\d{1,2})\.(\d{4})$", s.strip())
    if m:
        try:
            return date(int(m[3]), int(m[2]), int(m[1]))
        except ValueError:
            return None
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", s.strip())
    if m:
        return date(int(m[1]), int(m[2]), int(m[3]))
    return None


def ok_w(v):
    return v if v and 155 <= v <= 210 else None


def ok_k(v):
    return v if v and 50 <= v <= 115 else None


# ───────────────────────────── kadry z gry ─────────────────────────────

def kluby_ekstraklasy() -> list[str]:
    src = open(KLUBY_TS, encoding="utf-8").read()
    a = src.index("  1: [")
    return re.findall(r'k\("([^"]+)"', src[a:src.index("],", a)])


def zawodnicy() -> dict[str, list[dict]]:
    ros = json.load(open(ROSTERY, encoding="utf-8"))
    wynik = {}
    for klub in kluby_ekstraklasy():
        lista = []
        for r in ros.get(klub, []):
            d = data_z(r[3]) if r[3] else None
            lista.append({"imie": r[0], "nazwisko": r[1], "data": d, "dataTxt": r[3], "wzrostGra": r[9] or None, "klub": klub,
                          "klucz": f"{r[0]} {r[1]}".strip() + f"|{r[3]}", "kand": []})
        wynik[klub] = lista
    return wynik


def pasuje_nazwisko(z: dict, nazwa: str) -> bool:
    """Czy nazwa ze źródła zawiera któryś człon nazwiska (≥3 litery) zawodnika z gry."""
    n = " " + norm(nazwa) + " "
    tok = [t for t in norm(z["nazwisko"]).split() if len(t) >= 3] or norm(z["nazwisko"]).split()
    if any(" " + t + " " in n for t in tok):
        return True
    # pseudonim w grze (np. „Pedro Rebocho”) — wtedy imię+nazwisko w całości bywa inne; spróbuj imienia z gry
    return False


def przypisz(kadra: list[dict], d: date | None, nazwa: str, w, k, url: str, zrodlo: str, tolerancja_dnia=False) -> dict | None:
    if not d:
        return None
    for z in kadra:
        if not z["data"]:
            continue
        rozn = abs((z["data"] - d).days)
        if (rozn == 0 or (tolerancja_dnia and rozn == 1)) and pasuje_nazwisko(z, nazwa):
            w, k = ok_w(w), ok_k(k)
            if w or k:
                z["kand"].append({"zr": zrodlo, "w": w, "k": k, "url": url, "nazwa": nazwa})
            return z
    return None


# ───────────────────────────── oficjalne strony klubów ─────────────────────────────

def liczba(m):
    return int(m.group(1)) if m else None


def klub_legia(kadra):
    h = pobierz("https://legia.com/druzyny/pierwsza-druzyna-2026-27")
    if not h:
        return
    for slug in sorted(set(re.findall(r'href="(/players/[^"#?]+)"', h))):
        url = "https://legia.com" + slug
        p = pobierz(url)
        if not p:
            continue
        for js in re.findall(r'\{"@context":"https://schema.org","@type":"Person".*?\}', p):
            try:
                o = json.loads(js)
            except ValueError:
                continue
            w = liczba(re.search(r"(\d{3})\s*cm", o.get("height", "")))
            k = liczba(re.search(r"(\d{2,3})\s*kg", o.get("weight", "")))
            przypisz(kadra, data_z(o.get("birthDate", "")), o.get("name", ""), w, k, url, "klub", tolerancja_dnia=True)


def profil_ogolny(kadra, url, nazwa_hint=""):
    """Profil zawodnika z tekstem „Data urodzenia DD.MM.RRRR … Wzrost NNN cm … Waga NN kg” (Górnik, Cracovia, Zagłębie)."""
    p = pobierz(url)
    if not p:
        return
    t = tekst(p)
    tytul = tekst((re.search(r"<title>(.*?)</title>", p, re.S) or [None, ""])[1]) if "<title>" in p else ""
    h1 = " ".join(tekst(x) for x in re.findall(r"<h1[^>]*>(.*?)</h1>", p, re.S))
    d = data_z((re.search(r"Data urodzenia\s*(\d{2}\.\d{2}\.\d{4})", t) or [None, ""])[1])
    m = re.search(r"Wzrost\s*/\s*Waga\s*(\d{3})\s*cm\s*/\s*(\d{2,3})\s*kg", t, re.I)
    if m:
        w, k = int(m[1]), int(m[2])
    else:
        w = liczba(re.search(r"Wzrost\s*(\d{3})\s*cm", t))
        k = liczba(re.search(r"Waga\s*(\d{2,3})\s*kg", t))
    przypisz(kadra, d, f"{nazwa_hint} {tytul} {h1}", w, k, url, "klub")


def klub_gornik(kadra):
    baza = "https://www.gornikzabrze.pl"
    h = pobierz(baza + "/druzyny/druzyna-i/zawodnicy-i-sztab")
    if not h:
        return
    for slug in sorted(set(re.findall(r'href="(/druzyny/druzyna-i/zawodnicy-i-sztab/[^"#?]+)"', h))):
        profil_ogolny(kadra, baza + slug, slug.rsplit("/", 1)[-1].replace("-", " "))


def klub_zaglebie(kadra):
    baza = "https://www.zaglebie.com"
    linki = set()
    for u in (baza + "/", baza + "/Druzyna"):
        h = pobierz(u) or ""
        linki |= set(re.findall(r'(?:https://www\.zaglebie\.com)?(/Druzyna/[a-z0-9-]+_t\d+)', h))
    for slug in sorted(linki):
        profil_ogolny(kadra, baza + slug, slug.split("/")[-1].rsplit("_", 1)[0].replace("-", " "))


def klub_cracovia(kadra):
    h = pobierz("https://cracovia.pl/players")
    if not h:
        return
    nazw = {t for z in kadra for t in norm(z["nazwisko"]).split() if len(t) >= 3}
    for url in sorted(set(re.findall(r'href="(https://cracovia\.pl/players/[a-z0-9-]+/\d+)"', h))):
        slug = url.split("/")[-2]
        if not (set(slug.split("-")) & nazw):
            continue  # inne drużyny Cracovii (kobiety, akademia)
        profil_ogolny(kadra, url, slug.replace("-", " "))


def klub_wieczysta(kadra):
    url = "https://kswieczysta.com/kadra"
    h = pobierz(url)
    if not h:
        return
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
        t = tekst(tr)
        m = re.search(r"^(?:\d+\s+)?(.+?)\s+(\d{2}\.\d{2}\.\d{4})\s+(?:(\d{3})\s*cm)?\s*/?\s*(?:(\d{2,3})\s*kg)?", t)
        if m:
            przypisz(kadra, data_z(m[2]), m[1], int(m[3]) if m[3] else None, int(m[4]) if m[4] else None, url, "klub")


KLUBY_ZRODLA = {
    "Legia Warszawa": klub_legia,
    "Górnik Zabrze": klub_gornik,
    "Zagłębie Lubin": klub_zaglebie,
    "Cracovia": klub_cracovia,
    "Wieczysta Kraków": klub_wieczysta,
}
# Sprawdzone i pominięte (stan 12.2026): lechpoznan.pl, gkskatowice.eu, wisla-plock.pl — profile bez wzrostu/wagi;
# jagiellonia.pl, piast-gliwice.eu, wislakrakow.com, radomiak.eu — kadra ładowana skryptem (bez danych w HTML);
# rakow.com, pogonszczecin.pl, korona-kielce.pl, motorlublin.eu, widzew.com, slaskwroclaw.pl — 403 dla uczciwego
# User-Agenta (blokada — nie obchodzimy).

# ───────────────────────────── 90minut.pl ─────────────────────────────

M90 = "http://www.90minut.pl"


def _latin2(s: str) -> bytes:
    try:
        return s.encode("iso-8859-2")
    except UnicodeEncodeError:
        return norm(s).encode("ascii")


def szukaj_90(fraza: str) -> list[tuple[int, str]] | None:
    body = b"tekst=" + urllib.parse.quote_from_bytes(_latin2(fraza)).encode() + b"&submit=zawodnik"
    h = pobierz(M90 + "/szukaj.php", post=body, kodowanie="iso-8859-2")
    if not h:
        return []
    if "więcej niż 100 rezultatów" in h:
        return None  # za dużo wyników — trzeba podać imię i nazwisko
    return [(int(i), tekst(n)) for i, n in re.findall(r'kariera\.php\?id=(\d+)"[^>]*>(.*?)</a>', h, re.S)]


def kariera_90(id_: int):
    url = f"{M90}/kariera.php?id={id_}"
    h = pobierz(url, kodowanie="iso-8859-2")
    if not h:
        return None
    t = tekst(h)
    m = re.search(r"Data urodzenia\s+(\d{1,2}) (\w+) (\d{4})", t)
    d = None
    if m and m[2] in MIESIACE:
        try:
            d = date(int(m[3]), MIESIACE[m[2]], int(m[1]))
        except ValueError:
            d = None
    w = k = None
    m = re.search(r"Wzrost / waga\s+(?:(\d{3}) cm)?\s*(?:/\s*)?(?:(\d{2,3}) kg)?", t)
    if m:
        w = int(m[1]) if m[1] else None
        k = int(m[2]) if m[2] else None
    else:
        w = liczba(re.search(r"Wzrost\s+(\d{3}) cm", t))
        k = liczba(re.search(r"[Ww]aga\s+(\d{2,3}) kg", t))
    imie = (re.search(r"Imię\s+(.+?)\s+Nazwisko", t) or [None, ""])[1]
    nazw = (re.search(r"Nazwisko\s+(.+?)\s+(?:Przydomek|Kraj|Data)", t) or [None, ""])[1]
    przyd = (re.search(r"Przydomek\s+(.+?)\s+(?:Kraj|Data)", t) or [None, ""])[1]
    return {"url": url, "data": d, "w": w, "k": k, "nazwa": f"{imie} {nazw} {przyd}"}


def zrodlo_90minut(z: dict):
    if not z["data"]:
        return
    pelne = f'{z["imie"]} {z["nazwisko"]}'.strip()
    frazy = [z["nazwisko"].strip() or z["imie"].strip()]
    ost = frazy[0].split()[-1] if frazy[0] else ""
    if ost and ost != frazy[0]:
        frazy.append(ost)
    if pelne not in frazy:
        frazy.append(pelne)
    widziane = set()
    for fr in frazy:
        wyniki = szukaj_90(fr)
        if wyniki is None:
            continue  # >100 wyników — następna fraza (pełne imię i nazwisko)
        # najpierw wyniki z pasującym imieniem, potem reszta (max 6 profili na frazę)
        im = norm(z["imie"]).split()[:1]
        wyniki.sort(key=lambda x: 0 if im and im[0] in norm(x[1]).split() else 1)
        for id_, nazwa in wyniki[:8]:
            if id_ in widziane:
                continue
            widziane.add(id_)
            kar = kariera_90(id_)
            if kar and kar["data"] == z["data"]:
                if przypisz([z], kar["data"], kar["nazwa"] + " " + nazwa, kar["w"], kar["k"], kar["url"], "90minut"):
                    return


# ───────────────────────────── Wikipedia ─────────────────────────────

def wiki_api(jez: str, params: dict):
    url = f"https://{jez}.wikipedia.org/w/api.php?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})
    t = pobierz(url)
    try:
        return json.loads(t) if t else None
    except ValueError:
        return None


def _wiki_data(tx: str, jez: str) -> date | None:
    if jez == "pl":
        m = re.search(r"data urodzenia\s*=\s*\{\{[^|}]*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})", tx, re.I)
        if m:
            return date(int(m[1]), int(m[2]), int(m[3]))
        m = re.search(r"data urodzenia\s*=\s*\[?\[?(\d{1,2}) (\w+)\]?\]? \[?\[?(\d{4})", tx, re.I)
        if m and m[2] in MIESIACE:
            return date(int(m[3]), MIESIACE[m[2]], int(m[1]))
        return None
    m = re.search(r"birth_date\s*=\s*\{\{[^|}]*\|(?:\s*df=\w+\s*\|)?\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})", tx, re.I)
    return date(int(m[1]), int(m[2]), int(m[3])) if m else None


def _wiki_budowa(tx: str, jez: str):
    w = k = None
    if jez == "pl":
        m = re.search(r"\|\s*wzrost\s*=\s*(\d{3})", tx)
        w = int(m[1]) if m else None
        m = re.search(r"\|\s*waga\s*=\s*(\d{2,3})", tx)
        k = int(m[1]) if m else None
    else:
        m = re.search(r"\|\s*height\s*=\s*\{\{\s*(?:height|convert)\s*\|\s*m\s*=\s*(\d\.\d{1,2})", tx, re.I)
        if m:
            w = round(float(m[1]) * 100)
        else:
            m = re.search(r"\|\s*height\s*=\s*\{\{\s*convert\s*\|\s*(\d{3})\s*\|\s*cm", tx, re.I) or \
                re.search(r"\|\s*height\s*=\s*(\d\.\d{2})\s*m", tx) or re.search(r"\|\s*height\s*=\s*(\d{3})\s*cm", tx)
            if m:
                w = round(float(m[1]) * 100) if "." in m[1] else int(m[1])
        m = re.search(r"\|\s*weight\s*=\s*\{\{\s*convert\s*\|\s*(\d{2,3})\s*\|\s*kg", tx, re.I) or \
            re.search(r"\|\s*weight\s*=\s*(\d{2,3})\s*kg", tx)
        k = int(m[1]) if m else None
    return w, k


def zrodlo_wiki(z: dict, jez: str):
    if not z["data"]:
        return
    q = f'{z["imie"]} {z["nazwisko"]}'
    r = wiki_api(jez, {"action": "query", "list": "search", "srsearch": q + (" piłkarz" if jez == "pl" else " footballer"), "srlimit": "4"})
    tytuly = [x["title"] for x in (r or {}).get("query", {}).get("search", [])]
    for tyt in tytuly:
        if not pasuje_nazwisko(z, tyt):
            continue
        r = wiki_api(jez, {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main", "titles": tyt, "redirects": "1"})
        try:
            tx = r["query"]["pages"][0]["revisions"][0]["slots"]["main"]["content"]
        except (KeyError, IndexError, TypeError):
            continue
        if _wiki_data(tx, jez) != z["data"]:
            continue
        w, k = _wiki_budowa(tx, jez)
        url = f"https://{jez}.wikipedia.org/wiki/" + urllib.parse.quote(tyt.replace(" ", "_"))
        przypisz([z], z["data"], tyt, w, k, url, "wiki-" + jez)
        return


# ───────────────────────────── scalanie ─────────────────────────────

def wybierz(z: dict, pole: str):
    kand = sorted([c for c in z["kand"] if c[pole]], key=lambda c: PRIORYTET[c["zr"]])
    if not kand:
        return None, None, None
    wyb = kand[0]
    wart = {c[pole] for c in kand}
    sprzecz = None
    if len(wart) > 1:
        sprzecz = {"pole": "wzrost" if pole == "w" else "waga", "wybrano": wyb[pole], "zrodlo": wyb["url"],
                   "inne": [{"wartosc": c[pole], "url": c["url"]} for c in kand[1:] if c[pole] != wyb[pole]]}
    return wyb[pole], wyb["url"], sprzecz


def main():
    os.makedirs(WYNIKI, exist_ok=True)
    kadry = zawodnicy()
    for klub, fn in KLUBY_ZRODLA.items():
        siec.log(f"[klub] {klub}")
        fn(kadry[klub])
    for klub, kadra in (kadry.items() if "--tylko-kluby" not in sys.argv else []):
        siec.log(f"[90minut] {klub}")
        for z in kadra:
            zrodlo_90minut(z)  # także dla zawodników z danymi klubowymi — kontrola zgodności
    if not BEZ_WIKI and "--tylko-kluby" not in sys.argv:
        for klub, kadra in kadry.items():
            siec.log(f"[wiki] {klub}")
            for z in kadra:
                for jez in ("pl", "en"):
                    if any(c["w"] for c in z["kand"]) and any(c["k"] for c in z["kand"]):
                        break
                    zrodlo_wiki(z, jez)

    wynik, raport = {}, {"kluby": {}, "braki": {}, "sprzecznosci": [], "roznice_z_rosterem": [], "odrzucone": [], "zablokowane": sorted(siec.ZABLOKOWANE),
                         "zrodla_klubowe": sorted(KLUBY_ZRODLA)}
    for klub, kadra in kadry.items():
        n = len(kadra)
        nw = nk = 0
        zr = {}
        for z in kadra:
            w, zw, s1 = wybierz(z, "w")
            k, zk, s2 = wybierz(z, "k")
            for s in (s1, s2):
                if s:
                    raport["sprzecznosci"].append({"zawodnik": z["klucz"], "klub": klub, **s})
            if w and z["wzrostGra"] and abs(w - z["wzrostGra"]) >= 2:
                raport["roznice_z_rosterem"].append({"zawodnik": z["klucz"], "klub": klub, "roster": z["wzrostGra"], "zrodlo": w, "url": zw})
            # Niepewne: karta spoza strony klubu różni się od wzrostu w rosterze gry o ≥5 cm (często nieaktualna karta
            # juniora) — odrzucamy wzrost i wagę z tej karty (to samo źródło).
            if w and zw and not any(c["zr"] == "klub" and c["url"] == zw for c in z["kand"]) and z["wzrostGra"] and abs(w - z["wzrostGra"]) >= 5:
                raport["odrzucone"].append({"zawodnik": z["klucz"], "klub": klub, "powod": f"wzrost {w} cm ze źródła spoza klubu vs {z['wzrostGra']} cm w rosterze gry",
                                            "url": zw})
                if zk == zw:
                    k = zk = None
                w = zw = None
            # Niepewne: źródła różnią się o ≥10 kg, a wybrana waga daje BMI spoza 19–27,5.
            if k and w:
                wagi = [c["k"] for c in z["kand"] if c["k"]]
                bmi = k / (w / 100) ** 2
                if max(wagi) - min(wagi) >= 10 and not 19 <= bmi <= 27.5:
                    raport["odrzucone"].append({"zawodnik": z["klucz"], "klub": klub, "powod": f"waga {k} kg (BMI {bmi:.1f}), inne źródła: {sorted(set(wagi))}", "url": zk})
                    k = zk = None
            if not (w or k):
                raport["braki"].setdefault(klub, []).append(z["klucz"] + " (brak wzrostu i wagi)")
                continue
            e = {}
            if w:
                e["w"], e["zw"] = w, zw
                nw += 1
            if k:
                e["k"], e["zk"] = k, zk
                nk += 1
            if not k:
                raport["braki"].setdefault(klub, []).append(z["klucz"] + " (brak wagi)")
            if not w:
                raport["braki"].setdefault(klub, []).append(z["klucz"] + " (brak wzrostu)")
            for c in z["kand"]:
                zr[c["zr"]] = zr.get(c["zr"], 0) + 1
            wynik[z["klucz"]] = e
        raport["kluby"][klub] = {"zawodnikow": n, "wzrost": nw, "waga": nk, "wzrostRosterGry": sum(1 for z in kadra if z["wzrostGra"]),
                                 "trafienZrodel": zr}
    with open(WYJSCIE + ".tmp", "w", encoding="utf-8") as f:
        json.dump(dict(sorted(wynik.items())), f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(WYJSCIE + ".tmp", WYJSCIE)
    with open(os.path.join(WYNIKI, "ekstraklasa-raport.json"), "w", encoding="utf-8") as f:
        json.dump(raport, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"{'klub':28} {'zaw':>4} {'wzr':>4} {'waga':>4}")
    for klub, r in raport["kluby"].items():
        print(f"{klub:28} {r['zawodnikow']:4} {r['wzrost']:4} {r['waga']:4}  {r['trafienZrodel']}")
    tw = sum(r["wzrost"] for r in raport["kluby"].values())
    tk = sum(r["waga"] for r in raport["kluby"].values())
    tn = sum(r["zawodnikow"] for r in raport["kluby"].values())
    print(f"RAZEM {tn} zawodników: wzrost {tw}, waga {tk}; wpisów {len(wynik)}; sprzeczności {len(raport['sprzecznosci'])}; "
          f"różnice z rosterem ≥2 cm: {len(raport['roznice_z_rosterem'])}; odrzucone: {len(raport['odrzucone'])}; zablokowane: {raport['zablokowane']}; sieć {siec.STAT}")


if __name__ == "__main__":
    main()
