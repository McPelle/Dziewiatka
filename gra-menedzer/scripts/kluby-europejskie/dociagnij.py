"""Domknięcie luk (po wikidane.py, wzrost.py): publiczny SPARQL Wikidanych + infoboksy Wikipedii w kolejnych językach.
1) pozycje szczegółowe zawodników — Wikidane P413 (tylko pozycje jednoznaczne co do strony boiska: „left-back” → LO,
   „centre-back” → SO, „right winger” → PS…; „winger”/„full-back” bez strony pomijamy — nie zgadujemy);
2) kluby — nazwa oficjalna (P1448), siedziba (P159), adres (P6375), adres i kod pocztowy stadionu (P6375, P281),
   współrzędne stadionu (P625), gdy brak; dla klubów bez współrzędnych — artykuł stadionu w Wikipedii (prop=coordinates);
3) wzrost / waga z infoboksów: fr (taille/poids), pt (altura/peso), ru (рост/вес), uk (зріст/вага), pl (wzrost), cs (výška/
   hmotnost), hu (magasság/testsúly), nl (lengte/gewicht), ro (înălțime/greutate), tr (boy/kilo), sr, hr, bg, el, sv, da, no.
Wynik: dociagnij.json — scalany w buduj.py. Bez blokad, uczciwy UA, pamięć podręczna i odstępy (wiki.py)."""
import json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")


def sparql(z):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": z, "format": "json"}))
    return d["results"]["bindings"]


v = lambda r, k: r[k]["value"] if k in r else None
q_ = lambda u: u.rsplit("/", 1)[1] if u else None

POZ = [  # etykieta en (małe litery) → pozycja gry; kolejność = pierwszeństwo przy wielu wpisach
    (r"^goalkeeper$", "BR"), (r"^centre[- ]?back$|^center[- ]?back$|^central defender$|^sweeper$", "SO"),
    (r"^left[- ]?back$", "LO"), (r"^right[- ]?back$", "PO"), (r"^left wing[- ]?back$", "LWA"), (r"^right wing[- ]?back$", "PWA"),
    (r"^defensive midfielder$|^holding midfielder$", "DP"), (r"^central midfielder$|^centre midfielder$|^box-to-box midfielder$", "SP"),
    (r"^attacking midfielder$|^playmaker$", "OP"), (r"^left midfielder$", "LP"), (r"^right midfielder$", "PP"),
    (r"^left winger$", "LS"), (r"^right winger$", "PS"), (r"^centre[- ]forward$|^center[- ]forward$|^striker$|^target man$", "NAP"),
    (r"^second striker$|^supporting striker$", "DN"),
]
KAT = {"BR": "BR", "SO": "OBR", "LO": "OBR", "PO": "OBR", "LWA": "OBR", "PWA": "OBR", "DP": "POM", "SP": "POM", "OP": "POM", "LP": "POM", "PP": "POM",
       "LS": "NAP", "PS": "NAP", "NAP": "NAP", "DN": "NAP"}


def pozycje(osoby):
    wyn = {}
    for i in range(0, len(osoby), 200):
        rs = sparql("""SELECT ?p ?l WHERE { VALUES ?p { %s } ?p wdt:P413 ?x . ?x rdfs:label ?l FILTER(lang(?l)="en") }""" % " ".join("wd:" + q for q in osoby[i:i + 200]))
        for r in rs:
            wyn.setdefault(q_(v(r, "p")), []).append(v(r, "l").lower())
        print("P413", i, len(wyn), flush=True)
    out = {}
    for q, ety in wyn.items():
        tr = [p for re_, p in POZ for e in ety if re.match(re_, e)]
        if tr:
            out[q] = list(dict.fromkeys(tr))
    return out


def kluby(L):
    qs = sorted({k["qid"] for k in L})
    out = {}
    for i in range(0, len(qs), 60):
        rs = sparql("""SELECT ?k ?on ?onL ?hq ?hqL ?hqLen ?adr ?st ?stAdr ?stPc ?stCoord ?web WHERE { VALUES ?k { %s }
          OPTIONAL { ?k wdt:P1448 ?on . BIND(lang(?on) AS ?onL) }
          OPTIONAL { ?k wdt:P159 ?hq . OPTIONAL { ?hq rdfs:label ?hqL FILTER(lang(?hqL)="pl") } OPTIONAL { ?hq rdfs:label ?hqLen FILTER(lang(?hqLen)="en") } }
          OPTIONAL { ?k wdt:P6375 ?adr }
          OPTIONAL { ?k wdt:P115 ?st . OPTIONAL { ?st wdt:P6375 ?stAdr } OPTIONAL { ?st wdt:P281 ?stPc } OPTIONAL { ?st wdt:P625 ?stCoord } } }""" % " ".join("wd:" + q for q in qs[i:i + 60]))
        for r in rs:
            o = out.setdefault(q_(v(r, "k")), {"nazwyOficjalne": {}, "stadiony": {}})
            if v(r, "on"):
                o["nazwyOficjalne"].setdefault(v(r, "onL") or "", v(r, "on"))
            if v(r, "hq") and "siedziba" not in o:
                o["siedziba"] = v(r, "hqL") or v(r, "hqLen")
            if v(r, "adr") and "adres" not in o:
                o["adres"] = v(r, "adr")
            if v(r, "st"):
                s = o["stadiony"].setdefault(q_(v(r, "st")), {})
                for a, b in (("stAdr", "adres"), ("stPc", "kod"), ("stCoord", "coord")):
                    if v(r, a) and b not in s:
                        s[b] = v(r, a)
        print("kluby", i, flush=True)
    return out


def wspolrzedne_artykulow(tytuly):
    """{tytuł en: (lat, lon)} — prop=coordinates (artykuły stadionów)."""
    out = {}
    tytuly = [t for t in dict.fromkeys(tytuly) if t]
    for i in range(0, len(tytuly), 40):
        d = wiki.api({"action": "query", "prop": "coordinates", "redirects": "1", "titles": "|".join(tytuly[i:i + 40])})
        mapa = {t: t for t in tytuly[i:i + 40]}
        for key in ("normalized", "redirects"):
            for n in d["query"].get(key, []):
                for k, x in list(mapa.items()):
                    if x == n["from"]:
                        mapa[k] = n["to"]
        st = {s["title"]: s for s in d["query"]["pages"]}
        for k, x in mapa.items():
            c = (st.get(x) or {}).get("coordinates")
            if c:
                out[k] = (round(c[0]["lat"], 5), round(c[0]["lon"], 5))
    return out


# ——— wzrost / waga: kolejne języki ———
def liczba(s):
    s = (s or "").replace(",", ".")
    m = re.search(r"\d+(?:\.\d+)?", s)
    return float(m.group(0)) if m else None


def cm(x):
    if x is None:
        return None
    if 1.4 < x < 2.2:
        x *= 100
    return int(round(x)) if 150 <= x <= 210 else None


def param(tx, nazwy):
    for n in nazwy:
        m = re.search(r"\|\s*%s\s*=\s*([^\n|]*(?:\{\{[^}]*\}\}[^\n|]*)?)" % n, tx, re.I)
        if m and m.group(1).strip():
            w = re.sub(r"<!--.*?-->|<ref.*?(?:/>|</ref>)", "", m.group(1)).strip()
            w = re.sub(r"\{\{\s*(?:convert|nts|formatnum|число|Висина)\s*\|\s*([\d.,]+).*?\}\}", r"\1", w, flags=re.I)
            if w:
                return w
    return None


JEZ = {
    "fr": (["taille"], ["poids"]), "pt": (["altura"], ["peso"]), "ru": (["рост"], ["вес"]), "uk": (["зріст"], ["вага"]),
    "pl": (["wzrost"], ["waga", "masa"]), "cs": (["výška"], ["hmotnost", "váha"]), "hu": (["magasság"], ["testsúly", "súly"]),
    "nl": (["lengte"], ["gewicht"]), "ro": (["înălțime", "inaltime"], ["greutate"]), "tr": (["boy"], ["kilo", "ağırlık"]),
    "sr": (["висина", "visina"], ["тежина", "težina"]), "hr": (["visina"], ["težina"]), "bg": (["ръст"], ["тегло"]),
    "el": (["ύψος"], ["βάρος"]), "sv": (["längd"], ["vikt"]), "da": (["højde"], ["vægt"]), "no": (["høyde"], ["vekt"]),
    "sl": (["višina"], ["teža"]), "sk": (["výška"], ["hmotnosť"]), "fi": (["pituus"], ["paino"]), "az": (["boy"], ["çəki"]),
    "ka": (["სიმაღლე"], ["წონა"]), "lt": (["ūgis"], ["svoris"]), "lv": (["augums"], ["svars"]), "et": (["pikkus"], ["kaal"]),
    "he": (["גובה"], ["משקל"]), "sq": (["gjatësia"], ["pesha"]), "mk": (["висина"], ["тежина"]), "ca": (["alçada"], ["pes"]),
}


def wzrosty(potrz, juz):
    sl = {}
    for i in range(0, len(potrz), 50):
        d = wiki.api({"action": "wbgetentities", "ids": "|".join(potrz[i:i + 50]), "props": "sitelinks"}, "www.wikidata.org")
        for q, e in d.get("entities", {}).items():
            sl[q] = {s[:-4]: x["title"] for s, x in e.get("sitelinks", {}).items() if s.endswith("wiki") and s[:-4] in JEZ}
    wyn = {}
    for j, (ph, pw) in JEZ.items():
        tyt = {}
        for q in potrz:
            o = {**juz.get(q, {}), **wyn.get(q, {})}
            if j in sl.get(q, {}) and (not o.get("wzrost") or not o.get("waga")):
                tyt[sl[q][j]] = q
        if not tyt:
            continue
        w = wiki.wikitekst(list(tyt), host=f"{j}.wikipedia.org")
        n = 0
        for t, (cel, tx, _) in w.items():
            q = tyt[t]; tx = tx[:9000]
            h, m = cm(liczba(param(tx, ph))), liczba(param(tx, pw))
            o = wyn.setdefault(q, {"zr": []}); jz = juz.get(q, {})
            uz = False
            if h and not (o.get("wzrost") or jz.get("wzrost")):
                o["wzrost"] = h; uz = True
            if m and 50 <= m <= 110 and not (o.get("waga") or jz.get("waga")):
                o["waga"] = int(round(m)); uz = True
            if uz:
                o["zr"].append(f"https://{j}.wikipedia.org/wiki/" + cel.replace(" ", "_")); n += 1
        print(j, "artykułów", len(tyt), "z danymi", n, flush=True)
    return {q: o for q, o in wyn.items() if o.get("wzrost") or o.get("waga")}


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_scal.json"))
    W = json.load(open(f"{B}/wikidane.json"))
    OS = W["osoby"]
    UZ = {z["id"]: z for z in json.load(open(f"{B}/uefa_zawodnicy.json"))}
    UQ = json.load(open(f"{B}/uefa_qid.json"))
    TQ = json.load(open(f"{B}/tytuly_qid.json"))
    WW = json.load(open(f"{B}/wzrost_wiki.json")) if os.path.exists(f"{B}/wzrost_wiki.json") else {}
    kadra = set()
    for k in L:
        for g in k["kadra"]:
            t = g.get("art"); q = (TQ.get(t[0].upper() + t[1:]) if t else None) or UQ.get(g.get("uefa") or "")
            if q:
                kadra.add(q)
        for i in k.get("uefaTylko", []):
            if UQ.get(i):
                kadra.add(UQ[i])
    kadra = sorted(kadra)
    wyj = json.load(open(f"{B}/dociagnij.json")) if os.path.exists(f"{B}/dociagnij.json") else {}
    if "--bez-pozycji" not in sys.argv:
        wyj["pozycje"] = pozycje(kadra)
    if "--bez-klubow" not in sys.argv:
        wyj["kluby"] = kluby(L)
        # współrzędne stadionów z artykułów (gdy brak w Wikidanych i w infoboksie klubu)
        tyt = {}
        for k in L:
            st = k["ib_link"].get("ground") or k["ib_link"].get("stadium")
            if st:
                tyt[st[0].upper() + st[1:]] = k["qid"]
        wsp = wspolrzedne_artykulow(list(tyt))
        wyj["wspStadionow"] = {tyt[t]: c for t, c in wsp.items()}
    if "--bez-wzrostu" not in sys.argv:
        zu = {q: UZ.get(u, {}) for u, q in UQ.items() if q}
        juz = {}
        for q in kadra:
            o = OS.get(q, {}); u = zu.get(q, {}); ww = WW.get(q, {})
            juz[q] = {"wzrost": o.get("wzrost") or u.get("height") or ww.get("wzrost"), "waga": o.get("waga") or u.get("weight") or ww.get("waga")}
        potrz = [q for q in kadra if not juz[q]["wzrost"] or not juz[q]["waga"]]
        print("osób bez wzrostu lub wagi:", len(potrz), flush=True)
        wyj["wzrost"] = wzrosty(potrz, juz)
    json.dump(wyj, open(f"{B}/dociagnij.json", "w"), ensure_ascii=False, indent=1)
    print("pozycje", len(wyj.get("pozycje", {})), "kluby", len(wyj.get("kluby", {})), "wsp", len(wyj.get("wspStadionow", {})), "wzrost/waga", len(wyj.get("wzrost", {})))
