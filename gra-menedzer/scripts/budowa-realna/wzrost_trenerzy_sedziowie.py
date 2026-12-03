#!/usr/bin/env python3
"""Prawdziwy wzrost i waga TRENERÓW (Ekstraklasa → II liga) i SĘDZIÓW z danych gry.

Źródła (wyłącznie publiczne strony, bez logowania i obchodzenia zabezpieczeń):
  • 90minut.pl — profil zawodnika (kariera.php) z polem „Wzrost / waga” (wielu trenerów to byli piłkarze),
  • Wikipedia (pl/en/de) — surowy wikitekst infoboksu (action=raw),
  • Wikidata (SPARQL) — właściwości P2048 (wzrost) i P2067 (masa).
Osoba trafia do wyniku tylko przy jednoznacznej identyfikacji (patrz `pewny_*`). Waga — tylko gdy podana wprost.

Uruchomienie (z katalogu gra-menedzer):
  python3 scripts/budowa-realna/wzrost_trenerzy_sedziowie.py            # trenerzy + sędziowie
  python3 scripts/budowa-realna/wzrost_trenerzy_sedziowie.py trenerzy   # tylko trenerzy
Cache odpowiedzi HTTP: scripts/budowa-realna/.cache/trenerzy-sedziowie (gitignorowany; zmienna DZ_CACHE zmienia katalog).
Wynik: assets/budowa-realna/trenerzy.json, assets/budowa-realna/sedziowie.json (+ dziennik decyzji *.log.json obok cache).
"""
import hashlib, html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

KORZEN = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CACHE = os.environ.get("DZ_CACHE", os.path.join(os.path.dirname(os.path.abspath(__file__)), ".cache", "trenerzy-sedziowie"))
UA = "DziewiatkaDataBot/0.1 (niekomercyjne badanie danych do gry; skrypt wzrost_trenerzy_sedziowie.py)"
ODSTEP = {"www.90minut.pl": 2.5, "pl.wikipedia.org": 1.2, "en.wikipedia.org": 1.2, "de.wikipedia.org": 1.2, "query.wikidata.org": 3.0}
_ostatnio: dict = {}
os.makedirs(CACHE, exist_ok=True)


def pobierz(url: str, dane: dict | None = None, kodowanie: str = "utf-8") -> str | None:
    klucz = hashlib.sha1((url + json.dumps(dane, sort_keys=True) if dane else url).encode()).hexdigest()
    plik = os.path.join(CACHE, klucz)
    if os.path.exists(plik):
        with open(plik, encoding="utf-8") as f:
            t = f.read()
        return None if t == "\x00BRAK" else t
    host = urllib.parse.urlparse(url).netloc
    for proba in range(4):
        czekaj = ODSTEP.get(host, 2.0) - (time.time() - _ostatnio.get(host, 0))
        if czekaj > 0:
            time.sleep(czekaj)
        _ostatnio[host] = time.time()
        body = urllib.parse.urlencode(dane, encoding=kodowanie).encode() if dane else None
        req = urllib.request.Request(url, data=body, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                t = r.read().decode(kodowanie, "replace")
            with open(plik, "w", encoding="utf-8") as f:
                f.write(t)
            return t
        except urllib.error.HTTPError as e:
            if e.code == 404:
                with open(plik, "w", encoding="utf-8") as f:
                    f.write("\x00BRAK")
                return None
            if e.code in (429, 503):
                time.sleep(20 * (proba + 1))
                continue
            print(f"  ! HTTP {e.code} {url}", file=sys.stderr)
            return None
        except Exception as e:  # noqa: BLE001
            print(f"  ! {e} {url}", file=sys.stderr)
            time.sleep(5)
    return None


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("ł", "l").replace("Ł", "L"))
    return re.sub(r"\s+", " ", "".join(c for c in s if not unicodedata.combining(c))).strip().lower()


MIESIACE = {m: i + 1 for i, m in enumerate("stycznia lutego marca kwietnia maja czerwca lipca sierpnia września października listopada grudnia".split())}


def data_pl(t: str) -> str | None:
    m = re.search(r"(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})", t)
    if m and m.group(2) in MIESIACE:
        return f"{int(m.group(1)):02d}.{MIESIACE[m.group(2)]:02d}.{m.group(3)}"
    return None


# ───────────────────────── dane gry ─────────────────────────
def trenerzy_z_gry() -> list[dict]:
    src = open(os.path.join(KORZEN, "src/data/trenerzy.ts"), encoding="utf-8").read()
    wynik, aktywna = [], False
    for linia in src.splitlines():
        if "// ===" in linia:
            aktywna = ("EKSTRAKLASA" in linia or "I LIGA" in linia or "II LIGA" in linia or "uzupełnienia E–II" in linia) and "III LIGA" not in linia and "IV liga" not in linia
            continue
        if linia.startswith("};") and wynik:
            break
        m = re.match(r'\s*"([^"]+)": \{ ?imie: +"([^"]+)", nazwisko: +"([^"]+)"', linia)
        if aktywna and m:
            wynik.append({"klub": m.group(1), "imie": m.group(2), "nazwisko": m.group(3)})
    return wynik


def sedziowie_z_gry() -> list[dict]:
    w, wid = [], set()
    ks = open(os.path.join(KORZEN, "src/data/sedziowieKs.ts"), encoding="utf-8").read()
    for m in re.finditer(r'imie: "([^"]+)", nazwisko: "([^"]+)"(?:, zpn: "([^"]*)")?(?:, miasto: "([^"]*)")?', ks):
        k = m.group(1) + " " + m.group(2)
        if k not in wid:
            wid.add(k); w.append({"imie": m.group(1), "nazwisko": m.group(2), "kraj": "Polska", "miasto": m.group(4)})
    sd = open(os.path.join(KORZEN, "src/data/sedziowie.ts"), encoding="utf-8").read()
    for m in re.finditer(r'imie: "([^"]+)", nazwisko: "([^"]+)", kraj: "([^"]+)"', sd):
        k = m.group(1) + " " + m.group(2)
        if k not in wid:
            wid.add(k); w.append({"imie": m.group(1), "nazwisko": m.group(2), "kraj": m.group(3)})
    return w


# ───────────────────────── 90minut.pl ─────────────────────────
def m90_szukaj(nazwa: str, rodzaj: str) -> list[tuple[str, str]]:
    t = pobierz("http://www.90minut.pl/szukaj.php", {"tekst": nazwa.split(" ", 1)[1] if " " in nazwa else nazwa, "submit": rodzaj}, "iso-8859-2")
    if not t:
        return []
    return [(h, html.unescape(n).strip()) for h, n in re.findall(r'href="(/(?:kariera|sedzia)\.php\?id=\d+)"[^>]*>([^<]+)', t)]


def m90_profil(sciezka: str) -> dict:
    url = "http://www.90minut.pl" + sciezka
    t = pobierz(url, kodowanie="iso-8859-2") or ""
    tekst = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t)))
    p = {"url": url.replace("http://", "https://"), "tekst": tekst}
    m = re.search(r"Data urodzenia (.{0,40})", tekst)
    if m:
        p["dob"] = data_pl(m.group(1))
    m = re.search(r"Wzrost / waga\s*(\d{3})?\s*(?:cm)?\s*/?\s*(\d{2,3})?\s*(?:kg)?", tekst)
    if m:
        if m.group(1) and 150 <= int(m.group(1)) <= 210:
            p["w"] = int(m.group(1))
        if m.group(2) and 50 <= int(m.group(2)) <= 130:
            p["k"] = int(m.group(2))
    return p


# ───────────────────────── Wikipedia ─────────────────────────
def wiki_raw(jezyk: str, tytul: str, glebokosc: int = 0) -> tuple[str, str] | None:
    url = f"https://{jezyk}.wikipedia.org/w/index.php?title={urllib.parse.quote(tytul.replace(' ', '_'))}&action=raw"
    t = pobierz(url)
    if not t:
        return None
    m = re.match(r"#(?:PATRZ|PRZEKIERUJ|TAM|REDIRECT|WEITERLEITUNG)\s*\[\[([^\]|#]+)", t, re.I)
    if m and glebokosc < 2:
        return wiki_raw(jezyk, m.group(1).strip(), glebokosc + 1)
    return f"https://{jezyk}.wikipedia.org/wiki/{urllib.parse.quote(tytul.replace(' ', '_'))}", t


def wiki_pole(t: str, nazwy: list[str]) -> str | None:
    for n in nazwy:
        m = re.search(r"^\s*\|\s*" + n + r"\s*=\s*(.*)$", t, re.M | re.I)
        if m and m.group(1).strip():
            return m.group(1).strip()
    return None


def wiki_wzrost(v: str | None) -> int | None:
    if not v:
        return None
    v = re.sub(r"<ref.*?(</ref>|/>)", "", v)
    m = re.search(r"\{\{\s*(?:height|convert)\s*\|\s*m\s*=\s*(\d[.,]\d{1,2})", v, re.I) or re.search(r"\{\{\s*convert\s*\|\s*(\d[.,]\d{1,2})\s*\|\s*m", v, re.I)
    if m:
        return round(float(m.group(1).replace(",", ".")) * 100)
    m = re.search(r"\{\{\s*(?:height|convert)\s*\|\s*(?:cm\s*=\s*)?(\d{3})", v, re.I) or re.search(r"(?<![\d.,])(\d{3})\s*(?:cm)?(?![\d.,])", v)
    if m and 150 <= int(m.group(1)) <= 210:
        return int(m.group(1))
    m = re.search(r"(?<![\d])(1[.,]\d{2})\s*m", v)
    if m:
        return round(float(m.group(1).replace(",", ".")) * 100)
    return None


def wiki_waga(v: str | None) -> int | None:
    if not v:
        return None
    m = re.search(r"(?<![\d])(\d{2,3})\s*kg", re.sub(r"<ref.*?(</ref>|/>)", "", v))
    return int(m.group(1)) if m and 50 <= int(m.group(1)) <= 130 else None


def wiki_dob(t: str) -> str | None:
    m = re.search(r"\{\{\s*(?:birth date(?: and age)?|Data urodzenia i wiek|dts)\s*\|(?:\s*df=\w+\s*\|)?\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})", t, re.I)
    if m:
        return f"{int(m.group(3)):02d}.{int(m.group(2)):02d}.{m.group(1)}"
    v = wiki_pole(t, ["data urodzenia", "geburtsdatum"])
    if v:
        d = data_pl(re.sub(r"[\[\]]", "", v))
        if d:
            return d
        m = re.search(r"(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})", v)
        if m:
            return f"{int(m.group(1)):02d}.{int(m.group(2)):02d}.{m.group(3)}"
    return None


def wiki_osoba(nazwa: str, rodzaj: str, slowa: list[str]) -> list[dict]:
    """Strony Wikipedii o osobie: tytuł wprost i z dopiskiem. `slowa` — znormalizowane fragmenty, z których co najmniej jeden musi wystąpić."""
    if rodzaj == "trener":
        dopiski = {"pl": ["", " (piłkarz)", " (trener)"], "en": ["", " (footballer)", " (football manager)"], "de": ["", " (Fußballspieler)", " (Fußballtrainer)"]}
    else:  # sędziowie: mniej zapytań (ponad 250 osób) — dopiski tylko na plwiki
        dopiski = {"pl": ["", " (sędzia piłkarski)"], "en": [""], "de": [""]}
    znak_zaw = {"trener": ["pilk", "football", "fussball"], "sedzia": ["sedzia", "referee", "schiedsrichter"]}[rodzaj]
    wynik = []
    for jez, lista in dopiski.items():
        for d in lista:
            r = wiki_raw(jez, nazwa + d)
            if not r:
                continue
            url, t = r
            n = norm(t[:20000])
            if re.search(r"\{\{\s*(ujednoznacznienie|disambiguation|hndis|begriffsklärung)", t, re.I):
                continue
            if not any(z in n for z in znak_zaw) or not any(s in n for s in slowa):
                continue
            wynik.append({"url": url, "jez": jez,
                          "w": wiki_wzrost(wiki_pole(t, ["wzrost", "height", "größe", "groesse"])),
                          "k": wiki_waga(wiki_pole(t, ["waga", "weight", "gewicht"])),
                          "dob": wiki_dob(t)})
            break
    return wynik


# ───────────────────────── Wikidata ─────────────────────────
ZAWODY = {"trener": "wd:Q937857 wd:Q628099", "sedzia": "wd:Q202648"}


def wikidata(nazwy: list[str], rodzaj: str) -> dict[str, list[dict]]:
    wynik: dict[str, list[dict]] = {}
    for i in range(0, len(nazwy), 40):
        paczka = nazwy[i:i + 40]
        vals = " ".join(f'"{n}"@{j}' for n in paczka for j in ("pl", "en", "de"))
        q = f"""SELECT ?p ?nazwa ?dob ?h ?hu ?m ?mu WHERE {{
          VALUES ?nazwa {{ {vals} }} VALUES ?zaw {{ {ZAWODY[rodzaj]} }}
          ?p rdfs:label ?nazwa; wdt:P106 ?zaw.
          OPTIONAL {{ ?p wdt:P569 ?dob }}
          OPTIONAL {{ ?p p:P2048/psv:P2048 [wikibase:quantityAmount ?h; wikibase:quantityUnit ?hu] }}
          OPTIONAL {{ ?p p:P2067/psv:P2067 [wikibase:quantityAmount ?m; wikibase:quantityUnit ?mu] }} }}"""
        t = pobierz("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q))
        if not t:
            continue
        for b in json.loads(t)["results"]["bindings"]:
            n = b["nazwa"]["value"]
            o = {"url": b["p"]["value"].replace("http://", "https://"), "dob": None, "w": None, "k": None}
            if "dob" in b:
                d = b["dob"]["value"][:10]
                o["dob"] = f"{d[8:10]}.{d[5:7]}.{d[0:4]}"
            if "h" in b:
                h, u = float(b["h"]["value"]), b["hu"]["value"].rsplit("/", 1)[-1]
                h = h * 100 if u == "Q11573" else h if u == "Q174728" else None
                if h and 150 <= h <= 210:
                    o["w"] = round(h)
            if "m" in b and b["mu"]["value"].endswith("/Q11570") and 50 <= float(b["m"]["value"]) <= 130:
                o["k"] = round(float(b["m"]["value"]))
            lst = wynik.setdefault(n, [])
            stary = next((x for x in lst if x["url"] == o["url"]), None)
            if stary:
                for k in ("dob", "w", "k"):
                    stary[k] = stary[k] or o[k]
            else:
                lst.append(o)
    return wynik


def rozstrzygnij(log: dict, wybrane: dict, dob: str | None) -> None:
    """Sprzeczne wzrosty (różnica > 2 cm) między źródłami tej samej osoby: wygrywa wartość z wyraźną większością
    (co najmniej 2 źródła i więcej niż każda inna); bez większości — wzrost odrzucony jako niepewny."""
    kand = [c for c in log["kandydaci"] if c["w"] and c.get("trenerski", True) is not False and (not dob or not c["dob"] or c["dob"] == dob)]
    wz = sorted({c["w"] for c in kand})
    if not wz or wz[-1] - wz[0] <= 1:
        return
    log["konflikt"] = wz
    glosy = {w: sum(1 for c in kand if abs(c["w"] - w) <= 1) for w in wz}
    naj = max(glosy.values()); zwyciezcy = [w for w, g in glosy.items() if g == naj]
    if naj >= 2 and len(zwyciezcy) == 1 and all(g < naj for w, g in glosy.items() if abs(w - zwyciezcy[0]) > 1):
        w = zwyciezcy[0]
        zr = next(c["zrodlo"] for c in kand if c["w"] == w and "90minut" in c["zrodlo"]) if any(c["w"] == w and "90minut" in c["zrodlo"] for c in kand) else next(c["zrodlo"] for c in kand if c["w"] == w)
        wybrane["w"], wybrane["zw"] = w, zr
        log["rozstrzygniete"] = w
    else:
        wybrane.pop("w", None); wybrane.pop("zw", None)


# ───────────────────────── trenerzy ─────────────────────────
def slowa_klubu(klub: str) -> list[str]:
    pomin = {"ks", "fc", "gks", "mks", "ii", "kraków", "warszawa", "łódź", "poznań"}
    s = [norm(x)[:5] for x in re.split(r"[\s\-]+", klub) if len(x) > 3 and x.lower() not in pomin]
    return s or [norm(klub)[:5]]


def trenerzy() -> tuple[dict, list]:
    lista, wynik, dziennik = trenerzy_z_gry(), {}, []
    wd = wikidata([f"{t['imie']} {t['nazwisko']}" for t in lista], "trener")
    for t in lista:
        nazwa = f"{t['imie']} {t['nazwisko']}"
        print(f"• {nazwa} ({t['klub']})", file=sys.stderr)
        log = {"osoba": nazwa, "klub": t["klub"], "kandydaci": []}
        # 90minut: tylko profil, który sam wiąże osobę z pracą trenerską (wiadomość „<Nazwa> trenerem …”).
        m90 = None
        for sc, n in m90_szukaj(nazwa, "zawodnik"):
            if norm(re.sub(r"\s*\(.*\)$|\s+(?:I{1,3}|IV)$", "", n)) != norm(nazwa) or not sc.startswith("/kariera"):
                continue
            p = m90_profil(sc)
            trenerski = bool(re.search(re.escape(nazwa) + r"\s+(?:\w+\s+)?(?:trenerem|szkoleniowcem|nowym trenerem|zostanie trenerem|pierwszym trenerem)", p["tekst"]))
            log["kandydaci"].append({"zrodlo": p["url"], "dob": p.get("dob"), "w": p.get("w"), "k": p.get("k"), "trenerski": trenerski})
            if trenerski:
                m90 = p if m90 is None else "WIELE"
        wiki = wiki_osoba(nazwa, "trener", slowa_klubu(t["klub"]) + ["trener", "coach", "manager"])
        for x in wiki:
            log["kandydaci"].append({"zrodlo": x["url"], "dob": x["dob"], "w": x["w"], "k": x["k"]})
        wdl = wd.get(nazwa, [])
        for x in wdl:
            log["kandydaci"].append({"zrodlo": x["url"], "dob": x["dob"], "w": x["w"], "k": x["k"]})
        # DOB referencyjna: 90minut (profil trenerski) albo Wikipedia (strona wspomina klub/trenera).
        dob = (m90 or {}).get("dob") if isinstance(m90, dict) else None
        dob = dob or next((x["dob"] for x in wiki if x["dob"]), None)
        wybrane = {}
        if isinstance(m90, dict):
            if m90.get("w"):
                wybrane["w"], wybrane["zw"] = m90["w"], m90["url"]
            if m90.get("k"):
                wybrane["k"], wybrane["zk"] = m90["k"], m90["url"]
        for x in wiki:
            if dob and x["dob"] and x["dob"] != dob:
                continue
            if x["w"] and "w" not in wybrane:
                wybrane["w"], wybrane["zw"] = x["w"], x["url"]
            if x["k"] and "k" not in wybrane:
                wybrane["k"], wybrane["zk"] = x["k"], x["url"]
        # Wikidata — tylko przy jednym kandydacie o zgodnej dacie urodzenia (inne źródło musi ją potwierdzić).
        zgodne = [x for x in wdl if dob and x["dob"] == dob]
        if len(zgodne) == 1:
            x = zgodne[0]
            if x["w"] and "w" not in wybrane:
                wybrane["w"], wybrane["zw"] = x["w"], x["url"]
            if x["k"] and "k" not in wybrane:
                wybrane["k"], wybrane["zk"] = x["k"], x["url"]
        # sprzeczności wzrostu między źródłami > 2 cm → odrzuć (niepewne)
        rozstrzygnij(log, wybrane, dob)
        log["wybrane"] = wybrane; log["dob"] = dob
        dziennik.append(log)
        if wybrane:
            klucz = f"{nazwa}|{dob}" if dob else f"{nazwa}|klub:{t['klub']}"
            wynik[klucz] = wybrane
    return wynik, dziennik


# ───────────────────────── sędziowie ─────────────────────────
def sedziowie() -> tuple[dict, list]:
    lista, wynik, dziennik = sedziowie_z_gry(), {}, []
    wd = wikidata([f"{s['imie']} {s['nazwisko']}" for s in lista], "sedzia")
    for s in lista:
        nazwa = f"{s['imie']} {s['nazwisko']}"
        print(f"• {nazwa} ({s['kraj']})", file=sys.stderr)
        log = {"osoba": nazwa, "kraj": s["kraj"], "kandydaci": []}
        # 90minut (sędziowie polscy): data urodzenia do weryfikacji — profil arbitra wskazany po mieście/okręgu.
        dob90 = None
        if s["kraj"] == "Polska":
            traf = [(sc, n) for sc, n in m90_szukaj(nazwa, "arbiter") if sc.startswith("/sedzia") and norm(re.sub(r"\s*\(.*", "", n)) == norm(nazwa)]
            if len(traf) > 1 and s.get("miasto"):
                traf = [(sc, n) for sc, n in traf if norm(s["miasto"]) in norm(n)]
            traf = [sc for sc, _ in traf]
            if len(traf) == 1:
                p = m90_profil(traf[0]); dob90 = p.get("dob"); log["m90"] = {"url": p["url"], "dob": dob90}
        slowa = [norm(s["kraj"])[:5], "pzpn", "polsk", "fifa", "uefa"] if s["kraj"] == "Polska" else ["fifa", "uefa"]
        wiki = wiki_osoba(nazwa, "sedzia", slowa)
        wdl = wd.get(nazwa, [])
        for x in wiki + wdl:
            log["kandydaci"].append({"zrodlo": x["url"], "dob": x["dob"], "w": x["w"], "k": x["k"]})
        dob = dob90 or next((x["dob"] for x in wiki if x["dob"]), None)
        wybrane = {}
        for x in wiki:
            if dob and x["dob"] and x["dob"] != dob:
                continue
            if x["w"] and "w" not in wybrane:
                wybrane["w"], wybrane["zw"] = x["w"], x["url"]
            if x["k"] and "k" not in wybrane:
                wybrane["k"], wybrane["zk"] = x["k"], x["url"]
        zgodne = [x for x in wdl if (dob and x["dob"] == dob) or (not dob and len(wdl) == 1 and wiki)]
        if len(zgodne) == 1:
            x = zgodne[0]
            if x["w"] and "w" not in wybrane:
                wybrane["w"], wybrane["zw"] = x["w"], x["url"]
            if x["k"] and "k" not in wybrane:
                wybrane["k"], wybrane["zk"] = x["k"], x["url"]
        rozstrzygnij(log, wybrane, dob)
        log["wybrane"] = wybrane; log["dob"] = dob
        dziennik.append(log)
        if wybrane:
            wynik[f"{nazwa}|sedzia"] = wybrane
    return wynik, dziennik


def zapisz(nazwa: str, dane: dict, dziennik: list) -> None:
    cel = os.path.join(KORZEN, "assets/budowa-realna", nazwa + ".json")
    istn = {}
    if os.path.exists(cel):  # ręczne wpisy (pole "r": true) zostają
        istn = {k: v for k, v in json.load(open(cel, encoding="utf-8")).items() if v.get("r")}
    istn.update({k: v for k, v in dane.items() if k not in istn})
    with open(cel, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(istn.items())), f, ensure_ascii=False, indent=1)
        f.write("\n")
    with open(os.path.join(CACHE, nazwa + ".log.json"), "w", encoding="utf-8") as f:
        json.dump(dziennik, f, ensure_ascii=False, indent=1)
    print(f"{nazwa}: {len(istn)} osób z danymi → {cel}", file=sys.stderr)


if __name__ == "__main__":
    co = sys.argv[1:] or ["trenerzy", "sedziowie"]
    if "trenerzy" in co:
        zapisz("trenerzy", *trenerzy())
    if "sedziowie" in co:
        zapisz("sedziowie", *sedziowie())
