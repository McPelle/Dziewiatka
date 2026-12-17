"""Brakujące daty urodzenia (→ wiek w grze) i narodowości zawodników OBECNYCH kadr klubów LM/LE/LK — drugi przebieg po daty_ur.py
(paczka „Kluby UEFA”, 9.12.2026). Tylko pewne źródła, każde dopasowanie jednoznaczne:
 1) zgłoszenia UEFA (comp.uefa.com) z clubId = TEN klub: rozgrywki klubowe 2020–2027 (uefa.py, uefa_poprzedni.py — pliki
    uefa_zawodnicy/uefa_poprzednie/uefa_starsze/uefa_najstarsze.json) oraz rozgrywki reprezentacji i UEFA Youth League
    (uefa_reprezentacje.py → uefa_repr.json: EURO, ME U-21/U-19/U-17, el. MŚ, Liga Narodów, mecze towarzyskie — rekord ma klub
    zawodnika w chwili zgłoszenia). Dopasowanie: imię+nazwisko (także w odwrotnej kolejności i nazwa międzynarodowa) po
    normalizacji; awaryjnie to samo nazwisko i ten sam początek imienia (≥ 3 litery) — jeden kandydat w klubie, jedna data;
 2) Wikidane (SPARQL): osoba z P54 (zawodnik klubu) = TEN klub, etykieta LUB alias w dowolnym języku = imię i nazwisko
    (także odwrotnie), jedna osoba, jedna data P569; narodowość z P1532 (reprezentuje kraj) albo jedynego P27.
Narodowość z UEFA: kod reprezentacji (zgłoszenie do rozgrywek reprezentacji = pewna przynależność sportowa) albo countryCode
zgłoszenia klubowego. Kod → nazwa po polsku: głosowanie na zawodnikach, którzy już mają kraj w kadrach, + RECZNE z buduj.py.
Wejście: KC_DANE (kluby_scal.json, mapa_baza.json, pliki UEFA), GRA (repo gry — kadry.ts). Wynik: KC_DANE/daty_ur2.json
  {"<id klubu>|<imię>|<nazwisko>": {"dataUr"?: "RRRR-MM-DD", "kraj"?: "...", "zr": "<URL>"}} — stosuje wlacz.py (bez GT).
Wikidane: uczciwy User-Agent, pamięć podręczna, odstępy; HTTP 429 = koniec kroku 2 (bez ponawiania, bez obchodzenia)."""
import ast, collections, json, os, re, sys, unicodedata, urllib.parse, urllib.request, urllib.error
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402

KC = os.environ["KC_DANE"]
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
BEZ_WIKIDANYCH = "--bez-wikidanych" in sys.argv


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", (s or "").replace("ł", "l").replace("Ł", "L").replace("ø", "o").replace("Ø", "O")
                                                   .replace("đ", "d").replace("Đ", "D").replace("ß", "ss")).encode("ascii", "ignore").decode().lower())


kadry_ts = open(os.path.join(GRA, "src/data/kluby-europejskie/kadry.ts"), encoding="utf-8").read()
KADRY = {m.group(1): json.loads(m.group(2)) for m in re.finditer(r'^  "([^"]+)": (\[.*\]),$', kadry_ts, re.M)}
L = json.load(open(f"{KC}/kluby_scal.json"))
MB = json.load(open(f"{KC}/mapa_baza.json"))
po_id = {}
for k in L:
    kid = MB.get(k["qid"], [None])[0]
    if kid:
        po_id[kid] = k
for k in L:
    if k["kraj3"] != "POL":
        slug = re.sub(r"[^a-z0-9]+", "-", unicodedata.normalize("NFKD", k.get("uefaNazwa") or k["nazwaEn"]).encode("ascii", "ignore").decode().lower()).strip("-")
        po_id.setdefault(f"{k['kraj3']}-{slug}", k)
ALIAS = {"LVA-rfs": "LVA-rfs-riga", "FRO-h-boltfelag": "FRO-hb-torshavn", "ALB-dinamo-city": "ALB-dinamo-tirana"}

UZ = []
for plik in ("uefa_zawodnicy.json", "uefa_poprzednie.json", "uefa_starsze.json", "uefa_najstarsze.json", "uefa_repr.json"):
    p = os.path.join(KC, plik)
    if os.path.exists(p):
        x = json.load(open(p))
        for z in x:
            z["_plik"] = plik
        UZ += x
        print(plik, len(x))


def imie_nazw(z):
    t = z.get("translations") or {}
    return ((t.get("firstName") or {}).get("EN") or "").strip(), ((t.get("lastName") or {}).get("EN") or "").strip()


idx, idx_nazw = collections.defaultdict(list), collections.defaultdict(list)
for z in UZ:
    if not z.get("birthDate") or not z.get("clubId"):
        continue
    im, nz = imie_nazw(z)
    for kl in {n(im + nz), n(nz + im), n(z.get("internationalName"))}:
        if kl:
            idx[(str(z["clubId"]), kl)].append(z)
    if nz:
        idx_nazw[(str(z["clubId"]), n(nz.split()[-1]))].append(z)

# kod kraju UEFA → nazwa po polsku: RECZNE z buduj.py + głosy zawodników, którzy mają kraj w kadrach
src = open(os.path.join(TU, "..", "kluby-europejskie", "buduj.py"), encoding="utf-8").read()
i0 = src.index("RECZNE = {") + len("RECZNE = ")
glebia, j = 0, i0
while True:
    glebia += {"{": 1, "}": -1}.get(src[j], 0); j += 1
    if glebia == 0:
        break
KOD = dict(ast.literal_eval(src[i0:j]))
glosy = collections.defaultdict(collections.Counter)


def kandydaci(kid, imie, nazw, uid):
    c = idx.get((uid, n(imie + nazw)), []) + (idx.get((uid, n(nazw + imie)), []) if imie else [])
    if not c and imie:
        c = [z for z in idx_nazw.get((uid, n(nazw.split()[-1])), []) if n(imie)[:3] and n(imie)[:3] == n(imie_nazw(z)[0] or (z.get("internationalName") or ""))[:3]
             and n(imie_nazw(z)[1]) == n(nazw)]
    return c


for kid, w in KADRY.items():
    k = po_id.get(kid) or po_id.get(ALIAS.get(kid, ""))
    uid = str((k or {}).get("uefaId") or "")
    for z in w:
        if z[3] and uid:
            for c in kandydaci(kid, z[0], z[1], uid):
                if c.get("countryCode"):
                    glosy[c["countryCode"]][z[3]] += 1
for kod, c in glosy.items():
    naz, ile = c.most_common(1)[0]
    if kod not in KOD and ile >= 2 and ile >= 0.6 * sum(c.values()):
        KOD[kod] = naz

wyn, stat = {}, collections.Counter()
reszta = collections.defaultdict(list)
for kid, w in KADRY.items():
    k = po_id.get(kid) or po_id.get(ALIAS.get(kid, ""))
    uid = str((k or {}).get("uefaId") or "")
    for z in w:
        if z[2] and z[3]:
            continue
        klucz = f"{kid}|{z[0]}|{z[1]}"
        c = kandydaci(kid, z[0], z[1], uid) if uid else []
        ids = {x["id"] for x in c}
        dat = {x["birthDate"] for x in c}
        r = {}
        if c and len(ids) == 1 and len(dat) == 1:
            x = sorted(c, key=lambda x: (x["_plik"] != "uefa_repr.json", -int(x.get("_sezonUefa") or 2027)))[0]  # reprezentacja = pewna narodowość
            if not z[2]:
                r["dataUr"] = x["birthDate"]; stat["data_uefa"] += 1
            if not z[3] and KOD.get(x.get("countryCode")):
                r["kraj"] = KOD[x["countryCode"]]; stat["kraj_uefa"] += 1
            if r:
                r["zr"] = f"https://comp.uefa.com/v2/players (id {x['id']}, rozgrywki {x.get('_rozgrywki', 'klubowe')}, sezon {x.get('_sezonUefa', 2027)})"
                wyn[klucz] = r
        if (not z[2] and "dataUr" not in r) or (not z[3] and "kraj" not in r):
            if k and k.get("qid") and z[1]:
                reszta[k["qid"]].append((kid, z[0], z[1], not z[2] and "dataUr" not in r, not z[3] and "kraj" not in r))
print("po UEFA:", dict(stat), "do Wikidanych:", sum(len(v) for v in reszta.values()), "w", len(reszta), "klubach", flush=True)


class Blokada(Exception):
    pass


def sparql(q):
    p = os.path.join(wiki.KAT, "uk2_" + __import__("hashlib").sha1(q.encode()).hexdigest())
    if os.path.exists(p):
        return json.load(open(p))
    import time
    time.sleep(1.5)
    req = urllib.request.Request("https://query.wikidata.org/sparql", data=urllib.parse.urlencode({"query": q, "format": "json"}).encode(),
                                 headers={"User-Agent": wiki.UA, "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/sparql-results+json"})
    try:
        with urllib.request.urlopen(req, timeout=70) as r:
            b = json.loads(r.read())["results"]["bindings"]
    except urllib.error.HTTPError as e:
        if e.code == 429:
            raise Blokada("Wikidane: HTTP 429 — wycofuję się (bez ponawiania)")
        raise
    json.dump(b, open(p, "w"))
    return b


# 2) Wikidane — P54 = klub, etykieta albo alias = imię i nazwisko
if not BEZ_WIKIDANYCH:
    kl = sorted(reszta)
    zatrzymano = None
    for i in range(0, len(kl), 3):
        q = """SELECT ?k ?p ?l ?dob ?nat ?obyw WHERE { VALUES ?k { %s } ?p wdt:P54 ?k ; wdt:P106 wd:Q937857 .
               { ?p rdfs:label ?l } UNION { ?p skos:altLabel ?l }
               OPTIONAL { ?p wdt:P569 ?dob } OPTIONAL { ?p wdt:P1532 ?nat } OPTIONAL { ?p wdt:P27 ?obyw } }""" % " ".join("wd:" + x for x in kl[i:i + 3])
        try:
            rs = sparql(q)
        except Blokada as e:
            zatrzymano = str(e); print(zatrzymano, flush=True); break
        except Exception as e:  # przekroczony czas zapytania — pomijamy paczkę
            print("  paczka", i, "pominięta:", str(e)[:80], flush=True); continue
        os_ = collections.defaultdict(lambda: collections.defaultdict(lambda: {"dob": set(), "nat": set(), "obyw": set()}))
        for r in rs:
            k_ = r["k"]["value"].rsplit("/", 1)[1]; p_ = r["p"]["value"].rsplit("/", 1)[1]
            o = os_[(k_, n(r["l"]["value"]))][p_]
            if "dob" in r:
                o["dob"].add(r["dob"]["value"][:10])
            for a in ("nat", "obyw"):
                if a in r:
                    o[a].add(r[a]["value"].rsplit("/", 1)[1])
        for qk in kl[i:i + 3]:
            for kid, imie, nazw, chce_d, chce_k in reszta[qk]:
                o = os_.get((qk, n(imie + nazw))) or os_.get((qk, n(nazw + imie))) or {}
                if len(o) != 1:
                    continue
                p_, d = next(iter(o.items()))
                r = wyn.setdefault(f"{kid}|{imie}|{nazw}", {})
                if chce_d and len(d["dob"]) == 1 and re.match(r"(19[6-9]\d|20[01]\d)-\d\d-\d\d$", next(iter(d["dob"]))):
                    r["dataUr"] = next(iter(d["dob"])); stat["data_wd"] += 1
                if chce_k:
                    q2 = d["nat"] if len(d["nat"]) == 1 else d["obyw"] if len(d["obyw"]) == 1 else set()
                    if q2:
                        r["_qkraj"] = next(iter(q2))
                r["zr"] = r.get("zr") or f"https://www.wikidata.org/wiki/{p_}"
                if not ({"dataUr", "_qkraj"} & set(r)):
                    del wyn[f"{kid}|{imie}|{nazw}"]
        if i % 60 == 0:
            print("  Wikidane:", i, "z", len(kl), dict(stat), flush=True)
    # QID kraju → nazwa po polsku (etykieta pl; reprezentacje P1532 to państwa / federacje — etykieta państwa)
    qk = sorted({r["_qkraj"] for r in wyn.values() if "_qkraj" in r})
    nazwy = {}
    if qk and not zatrzymano:
        try:
            for r in sparql("SELECT ?q ?l WHERE { VALUES ?q { %s } ?q rdfs:label ?l FILTER(LANG(?l)='pl') }" % " ".join("wd:" + x for x in qk)):
                nazwy[r["q"]["value"].rsplit("/", 1)[1]] = r["l"]["value"]
        except Blokada as e:
            print(e)
    znane = set(KOD.values())
    for r in wyn.values():
        x = r.pop("_qkraj", None)
        if x and nazwy.get(x) in znane:  # tylko nazwy krajów już używane w danych gry (bez „Królestwo …” itp.)
            r["kraj"] = nazwy[x]; stat["kraj_wd"] += 1
    for k_ in [k_ for k_, r in wyn.items() if not ({"dataUr", "kraj"} & set(r))]:
        del wyn[k_]

    # 3) Wikidane bez P54 tego klubu (dane klubowe w Wikidanych bywają nieaktualne): etykieta = imię i nazwisko w jednym z języków
    #    Europy, zawód piłkarz, JEDYNA taka osoba w Wikidanych, obywatelstwo / reprezentacja zgodne z narodowością z kadry, data
    #    ur. 1975–2011. Bez narodowości w kadrze — pomijamy (za słabe dopasowanie).
    JEZ = ["en", "mul", "de", "fr", "es", "it", "pt", "nl", "hu", "pl", "cs", "sk", "sl", "hr", "sr", "sh", "bs", "sq", "ro", "bg", "el", "tr",
           "uk", "be", "ka", "hy", "az", "kk", "lt", "lv", "et", "fi", "sv", "nb", "da", "is", "fo", "mt", "ga", "cy", "lb", "mk", "ca", "he"]
    znane = set(KOD.values())
    chca = []
    for kid, w in KADRY.items():
        for z in w:
            kl = f"{kid}|{z[0]}|{z[1]}"
            if z[2] or "dataUr" in wyn.get(kl, {}) or not z[0] or not z[1]:
                continue
            kraj = z[3] or wyn.get(kl, {}).get("kraj")
            if kraj:
                chca.append((kl, f"{z[0]} {z[1]}", kraj))
    print("krok 3 (etykiety bez P54):", len(chca), "zawodników", flush=True)
    for i in range(0, len(chca) if not zatrzymano else 0, 20):
        cz = chca[i:i + 20]
        vals = " ".join(json.dumps(x[1], ensure_ascii=False) + "@" + j for x in cz for j in JEZ)
        q = """SELECT ?l ?p ?dob ?cl WHERE { VALUES ?l { %s } ?p rdfs:label ?l ; wdt:P106 wd:Q937857 .
               OPTIONAL { ?p wdt:P569 ?dob } OPTIONAL { { ?p wdt:P27 ?c } UNION { ?p wdt:P1532 ?c } ?c rdfs:label ?cl FILTER(LANG(?cl) = "pl") } }""" % vals
        try:
            rs = sparql(q)
        except Blokada as e:
            zatrzymano = str(e); print(zatrzymano, flush=True); break
        except Exception as e:
            print("  paczka", i, "pominięta:", str(e)[:80], flush=True); continue
        po = collections.defaultdict(lambda: collections.defaultdict(lambda: {"dob": set(), "kraje": set()}))
        for r in rs:
            o = po[r["l"]["value"]][r["p"]["value"].rsplit("/", 1)[1]]
            if "dob" in r:
                o["dob"].add(r["dob"]["value"][:10])
            if "cl" in r:
                o["kraje"].add(r["cl"]["value"])
        for kl, nazwa, kraj in cz:
            o = po.get(nazwa, {})
            if len(o) != 1:
                continue
            p_, d = next(iter(o.items()))
            if len(d["dob"]) != 1 or kraj not in d["kraje"] or not re.match(r"(197[5-9]|19[89]\d|200\d|201[01])-\d\d-\d\d$", next(iter(d["dob"]))):
                continue
            r = wyn.setdefault(kl, {})
            r["dataUr"] = next(iter(d["dob"])); stat["data_wd_etykieta"] += 1
            r.setdefault("zr", f"https://www.wikidata.org/wiki/{p_}")
        if i % 200 == 0:
            print("  krok 3:", i, "z", len(chca), dict(stat), flush=True)
# bezpiecznik: z Wikidanych nie przyjmujemy osób znanych z jednego imienia (np. „Wesley” — P54 łapie dawnego zawodnika klubu)
# ani urodzonych przed 1984 (w obecnej kadrze 43+ lat — prawie zawsze imiennik z przeszłości klubu)
for k_ in list(wyn):
    r = wyn[k_]
    if "wikidata" in r.get("zr", "") and "dataUr" in r and (not k_.split("|")[1] or r["dataUr"] < "1984"):
        del r["dataUr"]; stat["odrzucone_bezpiecznik"] += 1
        if "kraj" not in r:
            del wyn[k_]
json.dump(wyn, open(f"{KC}/daty_ur2.json", "w"), ensure_ascii=False, indent=1)
print("wynik:", dict(stat), "wpisów", len(wyn))
