"""Kluby z bazy generatora pucharów (ranking UEFA 2026, baza.ts), które NIE grają w LM/LE/LK 2026/27, a mogą się w grze
zakwalifikować od 2027/28 (Chelsea, Tottenham, Lazio…). Buduje dla nich wejście pipeline'u scripts/kluby-europejskie
(lista.json: artykuł en.wikipedii, QID, id UEFA, kraj), żeby dostały te same prawdziwe dane co uczestnicy 2026/27.

Źródła: id klubu UEFA — publiczne API comp.uefa.com (lista współczynników klubowych, plik uefa_druzyny.json z uefa.py);
QID + tytuł artykułu en.wikipedii — publiczny SPARQL Wikidanych (P7361 „UEFA team ID”, sitelink en). Bez zgadywania:
klub bez jednoznacznego id UEFA albo bez QID z P7361 jest pomijany (wypisany na końcu).

Użycie: KE_DANE=<katalog danych kluby-europejskie> KU_DANE=<katalog wyjścia> python3 -I dodatkowe.py
"""
import json, os, re, sys, unicodedata, urllib.parse, difflib
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402  (uczciwy UA, pamięć podręczna, odstępy, Retry-After)

KE = os.environ.get("KE_DANE") or os.path.join(TU, "..", "kluby-europejskie", ".dane")
KU = os.environ.get("KU_DANE") or os.path.join(TU, ".dane")
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
os.makedirs(KU, exist_ok=True)
wiki.ODSTEP = 1.5


def n(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(fc|fk|sk|sc|cf|ac|afc|nk|kf|ks|bk|if|ff|cd|rc|sv|pfc|hnk|gnk|club|de|cp|kv|vv|jk|osc|ssc|as|ca|cs|cfr|ofk|sl|ud|tsg|vfb|vfl|rb|bsc|ik|futbol|football|calcio)\b", "", s)
    return re.sub(r"[^a-z0-9]", "", s)


def sparql(zap):
    d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
    return d["results"]["bindings"]


baza = re.findall(r'\["([^"]+)", "([^"]+)", "([^"]+)", "([A-Z]{3})", \[([^\]]*)\], (\d+)\]', open(os.path.join(GRA, "src/data/kluby-europejskie/baza.ts"), encoding="utf-8").read())
mapa = json.load(open(f"{KE}/mapa_baza.json"))
ALIASY = {"LVA-rfs-riga": "LVA-rfs", "FRO-hb-torshavn": "FRO-h-boltfelag", "ALB-dinamo-tirana": "ALB-dinamo-city"}
uz_ids = set(re.findall(r'"id":\s*"([A-Z]{3}-[^"]+)"', open(os.path.join(GRA, "src/data/kluby-europejskie/uzupelnienia.ts"), encoding="utf-8").read()))
zmapowane = {v[0] for v in mapa.values()} | uz_ids
brak = [r for r in baza if r[0] not in zmapowane and ALIASY.get(r[0]) not in zmapowane]
U = json.load(open(f"{KE}/uefa_druzyny.json"))
czl = [m["member"] for m in U["wspolczynniki"]] + list(U["druzyny"].values())
# ranking klubowy UEFA 2026 (sezony 2021/22–2025/26) — ten sam, z którego powstała baza.ts; wszystkie strony
for sezon in (2026, 2025):
    for strona in range(1, 12):
        d = wiki.pobierz(f"https://comp.uefa.com/v2/coefficients?coefficientRange=OVERALL&coefficientType=MEN_CLUB&language=EN&page={strona}&pagesize=100&seasonYear={sezon}")
        m = (d or {}).get("data", {}).get("members", [])
        if not m:
            break
        czl += [x["member"] for x in m]
print("klubów bazy bez danych:", len(brak))

# Sprawdzone ręcznie (08.12.2026) dopasowania, których nazwa UEFA różni się od nazwy z rankingu:
#  id UEFA z listy współczynników comp.uefa.com, QID z Wikidanych (P7361 albo etykieta + kraj + artykuł en).
RECZNE_UEFA = {"SRB-tsc-backa-topola": "2610140", "LUX-f91-dudelange": "59028", "BLR-torpedo-zhodino": "79551", "HUN-zalaegerszegi-te": "64182",
               "AZE-kesla-fk": "74072", "BIH-zeljeznicar-sarajevo": "64381", "SVN-olimpija-ljubljana": "53081", "SRB-novi-pazar": "2601090",
               "AZE-araz-nakhchivan": "2606484"}
RECZNE_QID = {"SVN-olimpija-ljubljana": "Q31932", "ROU-farul-constanta": "Q368104", "LTU-fa-siauliai": "Q16478096",
              "UKR-kryvbas-kryviy-rih": "Q104841018", "SRB-novi-pazar": "Q995069", "AZE-araz-nakhchivan": "Q11040351", "SVK-fc-kosice": "Q5426448",
              "GEO-spaeri-tbilisi": "Q109236652", "HUN-zalaegerszegi-te": "Q144952", "BIH-zeljeznicar-sarajevo": "Q219929"}
ZLE = {"BIH-zeljeznicar-sarajevo"}  # dopasowanie przez zawieranie dało FK Sarajevo — inny klub
ZAWIESZONE = {"RUS"}  # federacja wykluczona z rozgrywek UEFA (kraje.ts: zawieszony) — kluby nie zagrają w grze
wyn, pominiete = [], []
for id_, nazwa, nazwaUefa, kraj, _p, _s in brak:
    if kraj in ZAWIESZONE:
        continue
    if id_ in RECZNE_UEFA or id_ in RECZNE_QID:
        m = next((x for x in czl if x.get("id") == RECZNE_UEFA.get(id_)), {})
        wyn.append({"id": id_, "nazwa": nazwa, "nazwaUefa": nazwaUefa, "kraj3": kraj, "uefaId": RECZNE_UEFA.get(id_, ""), "uefaNazwa": m.get("internationalName"), "_dop": 1.0, "_q": RECZNE_QID.get(id_)})
        continue
    best, bs = None, 0.0
    for m in czl:
        if m.get("countryCode") != kraj:
            continue
        for a in {m.get("internationalName", ""), m.get("displayName", ""), m.get("displayOfficialName", "")}:
            if not a:
                continue
            r = 1.0 if n(a) == n(nazwaUefa) else difflib.SequenceMatcher(None, n(a), n(nazwaUefa)).ratio()
            if r < 0.9 and len(n(a)) >= 4 and len(n(nazwaUefa)) >= 4 and (n(a) in n(nazwaUefa) or n(nazwaUefa) in n(a)):
                r = 0.9  # „FK Partizani” ⊂ „Partizani Tirana”, „Athletic Club” ⊂ „Athletic Bilbao”? — nie: tylko zawieranie, sprawdzane w wydruku
            if r > bs:
                bs, best = r, m
    if best and bs >= 0.8 and id_ not in ZLE:
        wyn.append({"id": id_, "nazwa": nazwa, "nazwaUefa": nazwaUefa, "kraj3": kraj, "uefaId": best["id"], "uefaNazwa": best.get("internationalName"), "_dop": round(bs, 2)})
    else:
        pominiete.append((id_, nazwaUefa, best and best.get("internationalName"), round(bs, 2)))

# QID + artykuł en.wikipedii po P7361 (UEFA team ID)
ids = sorted({w["uefaId"] for w in wyn if w["uefaId"]})
po_u = {}
for i in range(0, len(ids), 100):
    rs = sparql("""SELECT ?u ?k ?art WHERE { VALUES ?u { %s } ?k wdt:P7361 ?u .
      OPTIONAL { ?a schema:about ?k ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?art } }""" % " ".join('"%s"' % x for x in ids[i:i + 100]))
    for r in rs:
        po_u.setdefault(r["u"]["value"], set()).add((r["k"]["value"].rsplit("/", 1)[1], r.get("art", {}).get("value")))
qs = sorted({w["_q"] for w in wyn if w.get("_q")})
po_q = {}
if qs:
    for r in sparql("SELECT ?k ?art WHERE { VALUES ?k { %s } ?a schema:about ?k ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?art }" % " ".join("wd:" + q for q in qs)):
        po_q[r["k"]["value"].rsplit("/", 1)[1]] = r["art"]["value"]
lista = []
for w in wyn:
    k = {(w["_q"], po_q.get(w["_q"]))} if w.get("_q") else po_u.get(w["uefaId"], set())
    if len(k) != 1 or not next(iter(k))[1]:
        pominiete.append((w["id"], w["nazwaUefa"], "P7361: " + str(sorted(k)), 0)); continue
    q, art = next(iter(k))
    lista.append({"artykul": art, "kraj3": w["kraj3"], "nazwaEn": w["nazwaUefa"], "udzial": [], "qid": q, "uefaId": w["uefaId"], "uefaNazwa": w["uefaNazwa"],
                  "_dop": w["_dop"], "uefaZaw": 0, "_bazaId": w["id"], "_poza2026": True})
json.dump(lista, open(f"{KU}/lista_dodatkowe.json", "w"), ensure_ascii=False, indent=1)
print("do pobrania:", len(lista), "pominięte:", len(pominiete))
for p in pominiete:
    print("  pominięty", p)
