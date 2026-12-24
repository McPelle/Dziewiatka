#!/usr/bin/env python3
"""Kadry klubów pucharów UEFA 2026/27 — dopełnienie z aktualnych zgłoszeń UEFA (oficjalne listy zawodników z uefa.com).

  python3 -I kadry_uefa.py [--puchar LM|LE|LK] [--data RRRR-MM-DD] [--sucho]   # z katalogu scripts/kluby-europejskie

Źródło: publiczne API comp.uefa.com/v2/players (z niego uefa.com buduje strony „Squad” klubów w danej edycji; zwykłe zapytania
GET bez logowania, bez obchodzenia czegokolwiek, odstęp ≥ 1 s). Migawka zapisywana w KE_DANE/uefa_zawodnicy_<data>.json;
kolejny przebieg z tą samą datą nie pobiera nic z sieci.

Wynik: dopelnienia_kadry.json (w repo, obok skryptu) — dla id klubu z udziałem w LM/LE/LK 2026/27:
  zr     — URL źródła (lista UEFA danego pucharu + clubId), data — dzień pobrania;
  dopisz — zawodnicy zgłoszeni do UEFA, których nie ma w kadry.ts (wiersz WierszKadryEuro);
  uzupelnij — „nazwisko|data ur.” istniejącego wiersza → puste pola wypełnione z UEFA (data ur., kraj, poz. szczeg., numer,
           wzrost, waga); niczego nie nadpisuje;
  usun   — „nazwisko|data ur.” wierszy błędnie przypisanych (tylko KOREKTA: zła mapa klub ↔ clubId UEFA w pierwszej budowie);
  doSprawdzenia — wiersze, których UEFA w listach 2026/27 prowadzi WYŁĄCZNIE pod innym clubId (klucz → clubId). NIE usuwane:
           przy wypożyczeniach rekord UEFA podaje klub macierzysty (np. Bushchan w Dynamie Kijów — „on loan from Polissya”,
           clubId Polissya), więc sam rekord nie mówi, który klub jest aktualny — luka do sprawdzenia na stronach klubów.
Zastosowanie: dopelnij.py (kadry.ts + źródło w uzupelnienia.ts). Nic nie zgadujemy: pole, którego UEFA nie podaje, zostaje puste.
`--puchar` ogranicza wynik do klubów, których pierwszy udział (LM > LE > LK) to dany puchar — partie; wpisy innych pucharów
w dopelnienia_kadry.json zostają bez zmian.
"""
import collections, datetime, json, os, re, sys, time, unicodedata, urllib.request

TU = os.path.dirname(os.path.abspath(__file__))
B = os.environ.get("KE_DANE") or os.path.join(TU, ".dane")
G = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D = os.path.join(G, "src", "data", "kluby-europejskie")
UA = "DziewiatkaDataBot/1.0 (football data research; low rate)"
PUCHARY = [("LM", 1), ("LE", 14), ("LK", 2019)]
API = "https://comp.uefa.com/v2/players?competitionId={c}&seasonYear=2027"
# błędna mapa klub ↔ clubId z pierwszej budowy (dopasuj_uefa.py RECZ poprawiał tylko herb): Inter dostał listę AC Milan (50058)
KOREKTA = {"ITA-internazionale": {"clubId": "50138", "bledny": "50058"}}
POZ = {"GOALKEEPER": "BR", "DEFENDER": "OBR", "MIDFIELDER": "POM", "FORWARD": "NAP"}
POZS = {"CENTRE_BACK": "SO", "STRIKER": "NAP", "CENTRAL_MIDFIELDER": "SP", "GOALKEEPER": "BR", "ATTACKING_MIDFIELDER": "OP", "DEFENSIVE_MIDFIELDER": "DP"}
KRAJ = dict(re.findall(r'\{ kod: "([A-Z]{3})", nazwa: "([^"]+)"', open(os.path.join(D, "kraje.ts"), encoding="utf-8").read()))


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())


def podziel(nazwa):  # jak buduj.py
    cz = nazwa.split()
    if not cz:
        return "", ""
    if len(cz) == 1:
        return "", cz[0]
    for i, c in enumerate(cz[1:], 1):
        if c.lower() in ("van", "de", "da", "dos", "das", "del", "della", "di", "le", "el", "ter", "von", "ben", "al", "mac"):
            return " ".join(cz[:i]), " ".join(cz[i:])
    return " ".join(cz[:-1]), cz[-1]


def pobierz_wszystko(data):
    p = os.path.join(B, f"uefa_zawodnicy_{data.replace('-', '')}.json")
    if os.path.exists(p):
        return json.load(open(p, encoding="utf-8"))
    os.makedirs(B, exist_ok=True)
    wyn, ost = {}, 0.0
    for P, c in PUCHARY:
        o = 0
        while True:
            time.sleep(max(0, ost + 1.05 - time.time())); ost = time.time()
            req = urllib.request.Request(API.format(c=c) + f"&offset={o}&limit=100", headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:  # błąd HTTP (403/429…) = przerwanie, bez ponawiania na siłę
                d = json.loads(r.read())
            if not isinstance(d, list) or not d:
                break
            for z in d:
                w = wyn.setdefault(f"{z['id']}|{z.get('clubId')}", z); w.setdefault("_puchary", [])
                if P not in w["_puchary"]:
                    w["_puchary"].append(P)
            o += 100
            if len(d) < 100:
                break
        print(P, sum(1 for z in wyn.values() if P in z["_puchary"]), flush=True)
    wyn = list(wyn.values())
    json.dump(wyn, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    return wyn


def wiersz_uefa(z):
    t = z.get("translations", {})
    im, nz = (t.get("firstName", {}).get("EN") or "").strip(), (t.get("lastName", {}).get("EN") or "").strip()
    if not nz:
        im, nz = podziel(z.get("internationalName", ""))
    elif not im and " " in nz:
        im, nz = podziel(nz)
    h, m = z.get("height") or 0, z.get("weight") or 0
    nr = str(z.get("clubJerseyNumber") or "")
    return [im, nz, z.get("birthDate") or "", KRAJ.get(z.get("countryCode") or "", ""), POZ.get(z.get("fieldPosition"), "POM"),
            POZS.get(z.get("detailedFieldPosition"), ""), int(nr) if nr.isdigit() else 0,
            int(h) if 150 <= h <= 210 else 0, int(m) if 50 <= m <= 110 else 0]


def pasuje(r, u):
    """Ten sam zawodnik: nazwisko + data ur., albo (gdy w kadrze brak daty) imię + nazwisko."""
    if r[2] and u[2]:
        return r[2] == u[2] and (n(r[1]) == n(u[1]) or n(r[0] + r[1]) == n(u[0] + u[1]) or n(r[1]) in n(u[0] + u[1]) or n(u[1]) in n(r[0] + r[1]))
    return n(r[0] + r[1]) == n(u[0] + u[1])


def main():
    a = sys.argv[1:]
    sucho = "--sucho" in a
    data = a[a.index("--data") + 1] if "--data" in a else datetime.date.today().isoformat()
    tylko = a[a.index("--puchar") + 1] if "--puchar" in a else None
    Z = pobierz_wszystko(data)
    poklubie = collections.defaultdict(list)
    for z in Z:
        poklubie[z.get("clubId")].append(z)
    uz = {}
    for l in open(os.path.join(D, "uzupelnienia.ts"), encoding="utf-8"):
        if l.strip().startswith('{"id"'):
            r = json.loads(l.strip().rstrip(",")); uz[r["id"]] = r
    kadry = {json.loads(k): json.loads(v) for k, v in re.findall(r'^\s*("[^"]+"): (\[.*\]),?$', open(os.path.join(D, "kadry.ts"), encoding="utf-8").read(), re.M)}
    szcz = {}
    for l in open(os.path.join(D, "szczegoly.ts"), encoding="utf-8"):
        m = re.match(r'\s*("[^"]+"): (\{.*\}),?$', l)
        if m:
            szcz[json.loads(m.group(1))] = json.loads(m.group(2))
    hist_klucze = set(re.findall(r'^\s*"([^"]+)":', open(os.path.join(D, "historia.ts"), encoding="utf-8").read(), re.M))
    gdzie = collections.defaultdict(set)  # (nazwisko, data ur.) → clubId wszystkich rekordów UEFA
    for z in Z:
        w = wiersz_uefa(z)
        if w[2]:
            gdzie[(n(w[1]), w[2])].add(z.get("clubId"))
    cid_kid = {}
    for k, r in uz.items():
        for c in re.findall(r"clubId=(\d+)", " ".join(r.get("zrodla", []))):
            cid_kid.setdefault(c, k)
    for k, kor in KOREKTA.items():
        cid_kid[kor["clubId"]] = k
    pd = os.path.join(TU, "dopelnienia_kadry.json")
    wyn = json.load(open(pd, encoding="utf-8")) if os.path.exists(pd) else {}
    licz = collections.Counter()
    for kid, s in szcz.items():
        udz = [u["puchar"] for u in s.get("udzial", [])]
        if not udz:
            continue
        glowny = next(p for p, _ in PUCHARY if p in udz)
        if tylko and glowny != tylko:
            continue
        kor = KOREKTA.get(kid, {})
        cid = kor.get("clubId") or (re.findall(r"clubId=(\d+)", " ".join(uz.get(kid, {}).get("zrodla", []))) or [None])[0]
        lista = poklubie.get(cid, [])
        if not cid or not lista:
            licz["bez listy UEFA"] += 1
            wyn.pop(kid, None)
            print("  luka (brak zgłoszeń UEFA):", kid, cid)
            continue
        stare = kadry.get(kid, [])
        nowe_u = []
        for z in lista:
            w = wiersz_uefa(z)
            if w[1] and not any(pasuje(x, w) for x in nowe_u):
                nowe_u.append(w)
        usun = []
        if kor.get("bledny"):
            obce = [wiersz_uefa(z) for z in poklubie.get(kor["bledny"], [])]
            usun = [f"{r[1]}|{r[2]}" for r in stare if any(pasuje(r, o) for o in obce) and not any(pasuje(r, u) for u in nowe_u)]
        przen = {}
        for r in stare:
            inne = gdzie.get((n(r[1]), r[2])) if r[2] else None
            if inne and cid not in inne and not any(pasuje(r, u) for u in nowe_u) and f"{r[1]}|{r[2]}" not in usun:
                c = sorted(inne)[0]
                przen[f"{r[1]}|{r[2]}"] = f"clubId={c}" + (f" ({cid_kid[c]})" if c in cid_kid else "")
        zostaja = [r for r in stare if f"{r[1]}|{r[2]}" not in usun]
        dopisz, uzup = [], {}
        numery = {r[6] for r in zostaja if r[6]}
        for u in nowe_u:
            r = next((x for x in zostaja if pasuje(x, u)), None)
            if r is None:
                if u[6] and u[6] in numery:
                    u = u[:6] + [0] + u[7:]  # numer zajęty w kadrze ligowej (lista B / zmiana numeru) — bez numeru
                numery.add(u[6]); dopisz.append(u)
                continue
            pola = {}
            for i, nazwa in ((2, "dataUr"), (3, "kraj"), (5, "pozS"), (6, "numer"), (7, "wzrost"), (8, "waga")):
                if not r[i] and u[i] and not (i == 6 and u[i] in numery):
                    pola[nazwa] = u[i]
            if "dataUr" in pola and (f"{kid}|{r[1]}|" in hist_klucze or f"{r[1]}|" in s.get("uwagiKadry", {})):
                pola.pop("dataUr")  # klucz kariery / uwag z pustą datą — nie zmieniamy tożsamości
            if pola.get("numer"):
                numery.add(pola["numer"])
            if pola:
                uzup[f"{r[1]}|{r[2]}"] = pola
        puch = sorted({p for z in lista for p in z.get("_puchary", [])}, key=[p for p, _ in PUCHARY].index)
        zr = "; ".join(API.format(c=dict(PUCHARY)[p]) for p in puch) + f" (zgłoszenia UEFA 2026/27, clubId={cid}; uefa.com — skład klubu w edycji)"
        wpis = {"puchar": glowny, "zr": zr, "data": data, "clubId": cid, "uefa": len(nowe_u)}
        # kadry.ts mogą już mieć zastosowane wcześniejsze dopełnienia (dopelnij.py) — zachowujemy je, by przebudowa od zera
        # (buduj.py → dopelnij.py) dała ten sam wynik; nowe zmiany dokładamy
        st = wyn.get(kid, {})
        st_usun = [u for u in st.get("usun", []) if u not in st.get("przeniesieni", {})]  # reguła „przeniesieni” wycofana
        dopisz = [r for r in st.get("dopisz", []) if f"{r[1]}|{r[2]}" not in usun] + [r for r in dopisz if all((x[1], x[2]) != (r[1], r[2]) for x in st.get("dopisz", []))]
        uzup = {k: dict(st.get("uzupelnij", {}).get(k, {}), **uzup.get(k, {})) for k in {**st.get("uzupelnij", {}), **uzup}}
        usun = list(dict.fromkeys(st_usun + usun))
        if dopisz: wpis["dopisz"] = dopisz
        if uzup: wpis["uzupelnij"] = uzup
        if usun: wpis["usun"] = usun
        if przen: wpis["doSprawdzenia"] = przen
        licz["klubów"] += 1; licz["dopisz"] += len(dopisz); licz["uzupelnij"] += len(uzup); licz["usun"] += len(usun); licz["do sprawdzenia"] += len(przen)
        licz["zgłoszonych UEFA"] += len(nowe_u)
        if dopisz or uzup or usun:
            licz["klubów ze zmianą"] += 1
        wyn[kid] = wpis
    print(dict(licz), "(sucho)" if sucho else "")
    if not sucho:
        with open(pd, "w", encoding="utf-8") as f:
            f.write("{\n" + ",\n".join(f" {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False, separators=(',', ':'))}" for k, v in sorted(wyn.items())) + "\n}\n")


if __name__ == "__main__":
    main()
