"""Daty urodzenia (→ wiek w grze) zawodników kadr klubów LM/LE/LK, których pipeline nie dopasował (artykuł pod przekierowaniem,
brak dopasowania do zgłoszenia UEFA). Tylko pewne źródła, każde dopasowanie jednoznaczne:
 1) artykuł zawodnika z kadry en.wikipedii → QID przez API Wikipedii (prop=pageprops, redirects=1 — rozwiązuje przekierowania,
    których nie łapał schema:name w wikidane.py) → data urodzenia P569 z Wikidanych (SPARQL); osoba musi być piłkarzem
    (P106 = Q937857) — inaczej pomijamy (link do strony ujednoznaczniającej / innej osoby);
 2) bez artykułu: zgłoszenia UEFA (comp.uefa.com) TEGO SAMEGO klubu z poprzednich sezonów (uefa_poprzedni.py) — identyczne
    imię i nazwisko po normalizacji, jeden kandydat;
 3) Wikidane: osoba z „zawodnik klubu” (P54) = ten klub i etykietą = imię i nazwisko — jedna osoba, jedna data.
Wejście: KC_DANE (dane scalone: kluby_scal.json, uefa_zawodnicy.json), GRA (kadry.ts). Wynik: KC_DANE/daty_ur.json
  {"<id klubu>|<imię>|<nazwisko>": {"dataUr": "RRRR-MM-DD", "kraj"?: "...", "zr": "<URL>"}} — stosuje wlacz.py.
Uczciwy User-Agent, pamięć podręczna, odstępy, Retry-After (wiki.py); bez obchodzenia limitów."""
import json, os, re, sys, unicodedata, urllib.parse
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402

KC = os.environ["KC_DANE"]
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
wiki.ODSTEP = 1.2


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())


def sparql(z):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": z, "format": "json"}))
    return d["results"]["bindings"]


kadry_ts = open(os.path.join(GRA, "src/data/kluby-europejskie/kadry.ts"), encoding="utf-8").read()
KADRY = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'^  "([^"]+)": (\[.*\]),$', kadry_ts, re.M)}
dodatkowe = os.path.join(KC, "kadry_nowe.json")  # kadry klubów spoza 2026/27 (z przebudowy w katalogu tymczasowym — wlacz.py)
if os.path.exists(dodatkowe):
    for k, v in json.load(open(dodatkowe)).items():
        KADRY.setdefault(k, v)
L = json.load(open(f"{KC}/kluby_scal.json"))
MB = json.load(open(f"{KC}/mapa_baza.json"))
UZ = json.load(open(f"{KC}/uefa_zawodnicy.json"))
if os.path.exists(f"{KC}/uefa_poprzednie.json"):  # uefa_poprzedni.py --wyjscie uefa_poprzednie.json (wszystkie kluby, sezony 2025/26 i 2024/25)
    UZ += json.load(open(f"{KC}/uefa_poprzednie.json"))
if os.path.exists(f"{KC}/uefa_starsze.json"):  # uefa_poprzedni.py --sezony 2024,2023 --wyjscie uefa_starsze.json
    UZ += json.load(open(f"{KC}/uefa_starsze.json"))
# id klubu w grze ↔ wpis pipeline'u (jak buduj.py: mapa_baza albo kraj-slug)
po_id = {}
for k in L:
    kid = MB.get(k["qid"], [None])[0]
    if kid:
        po_id[kid] = k
for k in L:
    if k["kraj3"] != "POL":
        slug = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", k.get("uefaNazwa") or k["nazwaEn"]).encode("ascii", "ignore").decode().lower()).strip("-")
        po_id.setdefault(f"{k['kraj3']}-{slug}", k)

braki = []  # (kid, imie, nazwisko, art)
for kid, w in KADRY.items():
    k = po_id.get(kid) or po_id.get({"LVA-rfs": "LVA-rfs-riga", "FRO-h-boltfelag": "FRO-hb-torshavn", "ALB-dinamo-city": "ALB-dinamo-tirana"}.get(kid, ""))
    gr = {n(g["nazwa"]): g for g in (k or {}).get("kadra", []) + (k or {}).get("wypozyczeni", [])}
    for z in w:
        if z[2]:
            continue
        g = gr.get(n(f"{z[0]} {z[1]}")) or gr.get(n(z[1]))
        braki.append((kid, z[0], z[1], (g or {}).get("art"), (k or {}).get("uefaId"), (k or {}).get("qid")))
print("zawodników bez daty urodzenia:", len(braki), "z artykułem:", sum(1 for b in braki if b[3]))

# 1) artykuły → QID (z przekierowaniami)
tyt = sorted({b[3] for b in braki if b[3]})
t2q = {}
for i in range(0, len(tyt), 50):
    d = wiki.api({"action": "query", "titles": "|".join(tyt[i:i + 50]), "redirects": 1, "prop": "pageprops", "ppprop": "wikibase_item"})
    q = d.get("query", {})
    mapa = {}
    for x in q.get("normalized", []):
        mapa[x["from"]] = x["to"]
    for x in q.get("redirects", []):
        mapa[x["from"]] = x["to"]
    cel = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in q.get("pages", []) if not p.get("missing")}
    for t in tyt[i:i + 50]:
        x = t
        for _ in range(3):
            if x in mapa:
                x = mapa[x]
        if cel.get(x):
            t2q[t] = cel[x]
# linki międzyjęzykowe z kadry („:cs:Matěj Koubek”) — QID z artykułu w tamtej Wikipedii
iw = {}
for t in tyt:
    m = re.match(r"^:?([a-z]{2,3}):(.+)$", t)
    if m and t not in t2q:
        iw.setdefault(m.group(1), []).append((t, m.group(2)))
for jez, lst in iw.items():
    for i in range(0, len(lst), 50):
        d = wiki.api({"action": "query", "titles": "|".join(x[1] for x in lst[i:i + 50]), "redirects": 1, "prop": "pageprops", "ppprop": "wikibase_item"}, f"{jez}.wikipedia.org")
        q = d.get("query", {}); mapa = {x["from"]: x["to"] for k in ("normalized", "redirects") for x in q.get(k, [])}
        cel = {p["title"]: p.get("pageprops", {}).get("wikibase_item") for p in q.get("pages", []) if not p.get("missing")}
        for t, x in lst[i:i + 50]:
            for _ in range(3):
                x = mapa.get(x, x)
            if cel.get(x):
                t2q[t] = cel[x]
print("artykuły → QID:", len(t2q), "z", len(tyt))
qs = sorted(set(t2q.values()))
dane = {}
for i in range(0, len(qs), 150):
    rs = sparql("""SELECT ?p ?dob ?pil WHERE { VALUES ?p { %s } OPTIONAL { ?p wdt:P569 ?dob } OPTIONAL { ?p wdt:P106 wd:Q937857 . BIND(1 AS ?pil) } }""" % " ".join("wd:" + q for q in qs[i:i + 150]))
    for r in rs:
        q = r["p"]["value"].rsplit("/", 1)[1]
        o = dane.setdefault(q, {"dob": set(), "pil": False})
        if "dob" in r:
            o["dob"].add(r["dob"]["value"][:10])
        if "pil" in r:
            o["pil"] = True

# 2) zgłoszenia UEFA tego samego klubu (poprzednie sezony)
uefa, uefa_nazw = {}, {}
for z in UZ:
    t = z.get("translations", {})
    imie = (t.get("firstName", {}) or {}).get("EN") or ""
    nazw = (t.get("lastName", {}) or {}).get("EN") or ""
    for klucz in {n(imie + nazw), n(z.get("internationalName"))}:
        if klucz and z.get("birthDate"):
            uefa.setdefault((z.get("clubId"), klucz), []).append(z)
    if nazw and z.get("birthDate"):
        uefa_nazw.setdefault((z.get("clubId"), n(nazw)), []).append(z)

wyn = {}
for kid, imie, nazw, art, uid, _ in braki:
    klucz = f"{kid}|{imie}|{nazw}"
    q = t2q.get(art) if art else None
    o = dane.get(q) if q else None
    if o and o["pil"] and len(o["dob"]) == 1:
        wyn[klucz] = {"dataUr": next(iter(o["dob"])), "zr": f"https://www.wikidata.org/wiki/{q}"}
        continue
    c = uefa.get((uid, n(imie + nazw)), [])
    if not c and imie:  # to samo nazwisko i ten sam początek imienia (≥ 3 litery: „Aleksandar” / „Aleksandr”), jeden kandydat w klubie
        c = [z for z in uefa_nazw.get((uid, n(nazw)), []) if n(imie)[:3] == n(((z.get("translations", {}).get("firstName") or {}).get("EN")))[:3]]
        if len({z["id"] for z in c}) != 1:
            c = []
    if len({z["birthDate"] for z in c}) == 1:
        z = c[0]
        wyn[klucz] = {"dataUr": z["birthDate"], "zr": f"https://comp.uefa.com/v2/players (id {z['id']}, sezon {z.get('_sezonUefa', 2027)})"}
# 3) bez artykułu en i bez zgłoszenia UEFA: Wikidane — osoba z P54 (zawodnik klubu) = TEN klub, etykieta w dowolnym języku
#    równa imieniu i nazwisku z kadry (po normalizacji), jedna osoba i jedna data P569 (artykuły w innych Wikipediach)
reszta = {}
for kid, imie, nazw, art, uid, qk in braki:
    if f"{kid}|{imie}|{nazw}" not in wyn and qk and imie:
        reszta.setdefault(qk, []).append((kid, imie, nazw))
kl = sorted(reszta)
for i in range(0, len(kl), 4):
    z = """SELECT ?k ?p ?l ?dob WHERE { VALUES ?k { %s } ?p wdt:P54 ?k ; wdt:P569 ?dob ; rdfs:label ?l . }""" % " ".join("wd:" + q for q in kl[i:i + 4])
    try:
        rs = sparql(z)
    except Exception as e:  # przekroczony czas zapytania — pomijamy tę paczkę
        print("  paczka", i, "pominięta:", str(e)[:60], flush=True); continue
    os_ = {}
    for r in rs:
        k_ = r["k"]["value"].rsplit("/", 1)[1]; p_ = r["p"]["value"].rsplit("/", 1)[1]
        o = os_.setdefault((k_, n(r["l"]["value"])), {})
        o.setdefault(p_, set()).add(r["dob"]["value"][:10])
    for qk in kl[i:i + 4]:
        for kid, imie, nazw in reszta[qk]:
            o = os_.get((qk, n(imie + nazw))) or os_.get((qk, n(nazw + imie))) or {}
            if len(o) == 1:
                p_, d = next(iter(o.items()))
                if len(d) == 1:
                    wyn[f"{kid}|{imie}|{nazw}"] = {"dataUr": next(iter(d)), "zr": f"https://www.wikidata.org/wiki/{p_}"}
    if i % 40 == 0:
        print("  Wikidane P54:", i, "z", len(kl), "dat", len(wyn), flush=True)
json.dump(wyn, open(f"{KC}/daty_ur.json", "w"), ensure_ascii=False, indent=1)
print("uzupełnione daty:", len(wyn), "z", len(braki))
