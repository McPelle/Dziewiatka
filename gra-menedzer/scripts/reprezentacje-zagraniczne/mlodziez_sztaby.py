"""Trenerzy, sztaby i kadry reprezentacji MŁODZIEŻOWYCH (U-21 … U-15) z oficjalnych, publicznych źródeł (łatka 1.4).

Źródła (uczciwy User-Agent, pamięć podręczna i odstęp — wiki.py; przy 429 czekamy, limitów nie obchodzimy):
  1. UEFA — składy meczowe (match.uefa.com/v5/matches/{id}/lineups, te same dane co strona meczu na uefa.com):
     trener prowadzący kadrę U-21 / U-19 / U-17 w meczach eliminacji ME 2027 i turniejów finałowych ME 2026 (ostatni mecz = aktualny trener),
     zawodnicy z datą urodzenia (wyjściowa jedenastka i ławka); zgłoszenia do rozgrywek (comp.uefa.com/v2/players) — odświeżone.
  2. FIFA — kadry turniejów (api.fifa.com/api/v3/teams/{id}/squad, te same dane co fifa.com): MŚ U-17 Katar 2026 i 2025, MŚ U-20 Chile 2025
     (i MŚ U-20 2027, gdy kadry są już zgłoszone): zawodnicy (data ur., pozycja, wzrost) oraz oficjele (trener, asystenci, trener bramkarzy…).
  3. Wikidane (query.wikidata.org, SPARQL): drużyny młodzieżowe (artykuł en.wikipedii „… national under-NN … team”); aktualny trener P286
     (bez daty końca P582), dane osoby: imię P735, nazwisko P734, data ur. P569, obywatelstwo P27.
  4. Inne wersje językowe Wikipedii (API, partie po 40 tytułów) — pole trenera infoboksu, tylko dla luk (mlodziez_trenerzy_iw.py).
Wynik: .dane/mlodziez_sztaby.json → mlodziez_nakladka.py (wołane z buduj.py) — nic nie zgadujemy: brak w źródłach = zostaje generator gry."""
import json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, wiki
from kraje_rz import UEFA, MS2026, RESZTA

wiki.ODSTEP = 0.6
U_KOD = {"KOS": "KVX"}
U_TYP = {"NATIONAL_MEN_TEAM_A": "A", "NATIONAL_MEN_U21": "U21", "NATIONAL_MEN_U19": "U19", "NATIONAL_MEN_U17": "U17", "NATIONAL_MEN_U18": "U18", "NATIONAL_MEN_U20": "U20", "NATIONAL_MEN_U16": "U16"}
U_ROZ = [("U21", 13, 2027, "el. ME U-21 2027"), ("U19", 24, 2027, "el. ME U-19 2027"), ("U19", 24, 2026, "ME U-19 2026"),
         ("U17", 23, 2027, "el. ME U-17 2027"), ("U17", 23, 2026, "ME U-17 2026")]
U_ROLA = {"COACH": "Selekcjoner", "HEAD_COACH": "Selekcjoner", "ASSISTANT_COACH": "Asystent selekcjonera"}
WYN = {"uefa_trenerzy": {}, "uefa_zawodnicy": {}, "fifa": {}, "wd": {}}


def uefa():
    """Trenerzy z protokołów meczowych UEFA: (kod, kat) → najnowszy wpis; zawodnicy z protokołów (z datą ur.)."""
    WYN["uefa_trenerzy"], WYN["uefa_zawodnicy"] = {}, {}
    # kadra A (Liga Narodów 2026/27) — tylko trener, i tylko do uzupełnienia luk (selekcjoner „Vacant” w infoboksie)
    for kat, comp, rok, nazwa in U_ROZ + [("A", 2014, 2027, "Liga Narodów UEFA 2026/27")]:
        o, mecze = 0, []
        while True:
            d = wiki.pobierz(f"https://match.uefa.com/v5/matches?competitionId={comp}&seasonYear={rok}&limit=100&offset={o}&order=ASC")
            if not isinstance(d, list) or not d:
                break
            mecze += [m for m in d if m.get("status") == "FINISHED"]
            o += 100
            if len(d) < 100:
                break
        for m in mecze:
            data = (m.get("kickOffTime") or {}).get("date") or ""
            lu = wiki.pobierz(f"https://match.uefa.com/v5/matches/{m['id']}/lineups")
            if not isinstance(lu, dict):
                continue
            for strona in ("homeTeam", "awayTeam"):
                t = lu.get(strona) or {}
                tm = t.get("team") or {}
                k_ = U_TYP.get(tm.get("teamTypeDetail") or "", kat)
                kod = U_KOD.get(tm.get("countryCode") or tm.get("teamCode") or "", tm.get("countryCode") or tm.get("teamCode") or "")
                if not kod:
                    continue
                url = f"https://www.uefa.com (mecz {m['id']}: {nazwa}, {data}) ; https://match.uefa.com/v5/matches/{m['id']}/lineups"
                tr = []
                for c in t.get("coaches") or []:
                    p = c.get("person") or {}
                    tl = p.get("translations") or {}
                    im, nz = (tl.get("firstName") or {}).get("EN") or "", (tl.get("lastName") or {}).get("EN") or ""
                    if nz:
                        tr.append({"rola": U_ROLA.get(c.get("role") or "COACH", "Selekcjoner") if c.get("role") else "Selekcjoner", "imie": im, "nazwisko": nz,
                                   "krajKod": U_KOD.get(p.get("countryCode") or "", p.get("countryCode") or ""), "uefaId": p.get("id"), "rolaZr": c.get("role")})
                if tr:
                    st = WYN["uefa_trenerzy"].setdefault(f"{kod}|{k_}", [])
                    st.append({"data": data, "roz": nazwa, "url": url, "osoby": tr})
                for gr in (("field", "bench") if k_ != "A" else ()):
                    for z in t.get(gr) or []:
                        p = z.get("player") or {}
                        if not p.get("birthDate") or not p.get("internationalName"):
                            continue
                        w = WYN["uefa_zawodnicy"].setdefault(p["id"], {k: p.get(k) for k in ("internationalName", "nationalShirtName", "clubShirtName", "birthDate",
                                                                                             "nationalFieldPosition", "fieldPosition", "nationalJerseyNumber", "countryCode")})
                        w.setdefault("_kat", [])
                        if [kod, k_, data] not in w["_kat"]:
                            w["_kat"].append([kod, k_, data])
        print("UEFA", nazwa, "mecze", len(mecze), "trenerzy", len(WYN["uefa_trenerzy"]), "zawodnicy", len(WYN["uefa_zawodnicy"]), flush=True)


FIFA_ROZ = [("U17", "102", "292937", "MŚ U-17 Katar 2026", "2026-11"), ("U17", "102", "290184", "MŚ U-17 Katar 2025", "2025-11"),
            ("U20", "104", "290025", "MŚ U-20 Chile 2025", "2025-09"), ("U20", "104", "293631", "MŚ U-20 Azerbejdżan i Uzbekistan 2027", "2027-09")]
# role oficjeli w kadrach FIFA (api.fifa.com: Role) — tylko te, których znaczenie potwierdza kolejność listy (0 = trener główny, 1 = asystent)
FIFA_ROLA = {0: "Selekcjoner", 1: "Asystent selekcjonera", 2: "Trener bramkarzy", 3: "Trener przygotowania fizycznego"}


def fifa():
    WYN["fifa"] = {}
    for kat, comp, sez, nazwa, kiedy in FIFA_ROZ:
        d = wiki.pobierz(f"https://api.fifa.com/api/v3/calendar/matches?idCompetition={comp}&idSeason={sez}&count=500&language=en")
        druz = {}
        for m in (d or {}).get("Results") or []:
            for s in ("Home", "Away"):
                x = m.get(s)
                if x and x.get("IdTeam") and x.get("IdCountry"):
                    druz[x["IdTeam"]] = x["IdCountry"]
        for idt, kod in sorted(druz.items()):
            sq = wiki.pobierz(f"https://api.fifa.com/api/v3/teams/{idt}/squad?idCompetition={comp}&idSeason={sez}&language=en")
            if not sq:
                continue
            nm = lambda l: (l or [{}])[0].get("Description") or ""
            WYN["fifa"].setdefault(f"{kod}|{kat}", []).append({
                "roz": nazwa, "kiedy": kiedy, "url": f"https://api.fifa.com/api/v3/teams/{idt}/squad?idCompetition={comp}&idSeason={sez}",
                "zawodnicy": [{"nazwa": nm(p.get("PlayerName")), "dataUr": (p.get("BirthDate") or "")[:10], "poz": p.get("Position"), "nr": p.get("JerseyNum"),
                               "wzrost": p.get("Height"), "waga": p.get("Weight")} for p in sq.get("Players") or []],
                "oficjele": [{"nazwa": nm(o.get("Name")), "dataUr": (o.get("BirthDate") or "")[:10], "rola": o.get("Role"), "krajKod": o.get("IdCountry")}
                             for o in sq.get("Officials") or []]})
        print("FIFA", nazwa, "drużyn", len(druz), flush=True)


# ——— Wikidane: drużyny młodzieżowe po tytułach en.wikipedii ———
KRAJE = [(k[0], k[1], k[2]) for k in UEFA] + [(k[0], k[1], k[2]) for k in MS2026] + [(k[0], k[1], k[2]) for k in RESZTA]
NUM = {"U21": "21", "U20": "20", "U19": "19", "U18": "18", "U17": "17", "U16": "16", "U15": "15"}


def sparql(zap):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
    return d["results"]["bindings"] if d else []


def wikidane():
    """Drużyny młodzieżowe (klasa: reprezentacja narodowa w piłce nożnej Q6979593 i podklasy) z artykułem en.wikipedii
    „<Kraj> national under-NN football/soccer team” → trenerzy P286 (z kwalifikatorami P580/P582) i dane osób — 2 zapytania SPARQL."""
    WYN["wd"] = {}
    en_kod = {en: kod for pl, en, kod in KRAJE}
    v = lambda r, k: (r.get(k) or {}).get("value")
    q_ = lambda u: u.rsplit("/", 1)[1] if u else None
    druz = {}
    for r in sparql("""SELECT DISTINCT ?item ?t WHERE { ?item wdt:P31 ?c . ?c wdt:P279* wd:Q6979593 .
          ?sl schema:about ?item; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?t . FILTER(CONTAINS(?t, "under-")) }"""):
        m = re.match(r"(.+?) (?:men's )?national under-(\d\d) (?:football|soccer|association football) team$", v(r, "t") or "")
        if m and m.group(1) in en_kod and "U" + m.group(2) in NUM:
            druz[q_(v(r, "item"))] = (en_kod[m.group(1)], "U" + m.group(2), v(r, "t"))
    WYN["wd"]["druzyny"] = {f"{k[0]}|{k[1]}": q for q, k in druz.items()}
    qs = sorted(druz)
    tr = {}
    for i in range(0, len(qs), 200):
        for r in sparql("""SELECT ?team ?p ?pLabel ?od ?do ?rank ?ur ?prec ?imL ?nzL ?iso WHERE { VALUES ?team { %s }
              ?team p:P286 ?st . ?st ps:P286 ?p ; wikibase:rank ?rank . OPTIONAL { ?st pq:P580 ?od } OPTIONAL { ?st pq:P582 ?do }
              OPTIONAL { ?p p:P569/psv:P569 [ wikibase:timeValue ?ur ; wikibase:timePrecision ?prec ] }
              OPTIONAL { ?p wdt:P735 ?im . ?im rdfs:label ?imL FILTER(lang(?imL) IN ("en","mul")) }
              OPTIONAL { ?p wdt:P734 ?nz . ?nz rdfs:label ?nzL FILTER(lang(?nzL) IN ("en","mul")) }
              OPTIONAL { ?p wdt:P27/wdt:P298 ?iso }
              SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul". } }""" % " ".join("wd:" + q for q in qs[i:i + 200])):
            if v(r, "rank").endswith("DeprecatedRank") or v(r, "do"):
                continue
            kod, kat, t = druz[q_(v(r, "team"))]
            e = tr.setdefault(f"{kod}|{kat}", {}).setdefault(q_(v(r, "p")), {"qid": q_(v(r, "p")), "druzyna": q_(v(r, "team")), "nazwa": v(r, "pLabel"),
                                                                             "od": (v(r, "od") or "")[:10], "pref": v(r, "rank").endswith("PreferredRank"),
                                                                             "imiona": [], "nazwiska": [], "obywatelstwo": [], "dataUr": None})
            if v(r, "ur") and int(v(r, "prec") or 0) >= 11:
                e["dataUr"] = v(r, "ur")[:10]
            for k, pole in (("imL", "imiona"), ("nzL", "nazwiska"), ("iso", "obywatelstwo")):
                if v(r, k) and v(r, k) not in e[pole]:
                    e[pole].append(v(r, k))
    trenerzy = {}
    for k, osoby in tr.items():
        best = sorted(osoby.values(), key=lambda e: (e["pref"], e["od"]), reverse=True)[0]
        best["liczba"] = len(osoby)
        trenerzy[k] = best
    WYN["wd"]["trenerzy"] = trenerzy
    print("Wikidane: drużyn młodzieżowych", len(druz), "z aktualnym trenerem (P286 bez P582)", len(trenerzy), flush=True)


def uefa_zgloszenia():
    """Odświeżone zgłoszenia do rozgrywek UEFA (jak uefa.py) — ze skutkiem dla kadr U-21/U-19/U-17 (nowe rundy jesieni 2026)."""
    zaw = {}
    for kat, comp, rok, nazwa in U_ROZ:
        o = 0
        while True:
            d = wiki.pobierz(f"https://comp.uefa.com/v2/players?competitionId={comp}&seasonYear={rok}&offset={o}&limit=100")
            if not isinstance(d, list) or not d:
                break
            for z in d:
                w = zaw.setdefault(z["id"], {k: v for k, v in z.items() if k not in ("translations", "imageUrl")})
                w.setdefault("_roz", [])
                if [kat, rok] not in w["_roz"]:
                    w["_roz"].append([kat, rok])
            o += 100
            if len(d) < 100 or o > 8000:
                break
    ids = sorted({z.get("nationalTeamId") for z in zaw.values() if z.get("nationalTeamId")} | {z.get("clubId") for z in zaw.values() if z.get("clubId")})
    druz = {}
    for i in range(0, len(ids), 40):
        for t in wiki.pobierz("https://comp.uefa.com/v2/teams?teamIds=" + ",".join(ids[i:i + 40]) + "&language=EN") or []:
            druz[t["id"]] = {k: t.get(k) for k in ("id", "internationalName", "countryCode", "teamTypeDetail", "teamCode")}
    WYN["uefa_zgloszenia"] = list(zaw.values())
    WYN["uefa_druzyny"] = druz
    print("UEFA zgłoszenia:", len(zaw), "drużyn/klubów", len(druz), flush=True)


def inne_wiki():
    """Część 4: trenerzy z infoboksów innych wersji językowych Wikipedii (mlodziez_trenerzy_iw.py) — tylko luki po źródłach 1–3."""
    import mlodziez_trenerzy_iw
    mlodziez_trenerzy_iw.inne_wiki(WYN, B, wiki, sparql)


if __name__ == "__main__":
    czesci = sys.argv[1:] or ["uefa", "zgloszenia", "fifa", "wikidane", "inne_wiki"]
    p = f"{B}/mlodziez_sztaby.json"
    if os.path.exists(p):
        WYN.update(json.load(open(p)))
    for c in czesci:
        {"uefa": uefa, "zgloszenia": uefa_zgloszenia, "fifa": fifa, "wikidane": wikidane, "inne_wiki": inne_wiki}[c]()
        json.dump(WYN, open(p, "w"), ensure_ascii=False)
    print("zapisano", p)
