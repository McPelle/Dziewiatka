"""Stroje 2026/27 z artykułów sezonowych Wikipedii w INNYCH językach niż en (it „<klub> 2026-2027”, fr „Saison 2026-2027 du …”,
hu, nl, tr, ru, es, pt, cs…). Artykuły znajdujemy przez Wikidane (element sezonu klubu: P5138 = klub, etykieta „2026–27”/„2026”
→ sitelinki) — bez zgadywania tytułów. Szablony kompletów w tych wiki mają te same parametry co en {{Football kit}}
(pattern_b, body, shorts…; it: {{Divisa calcio}}), z podpisem roli w `title` (Casa/Trasferta/Terza/Portiere, Domicile/Extérieur/
Gardien, Hazai/Idegen/Kapus, Thuis/Uit/Keeper…). Komplet z artykułu sezonu 2026–27 = komplet 2026/27 (jak sezony.py).
Uzupełnia brakujące komplety z pola (1/2/3) i zastępuje te bez pewnego sezonu 2026/27 i stroje bramkarskie (bk1–bk3), gdy klub ich nie ma. Zapis: kluby_wiki.json,
źródła: kity_sezon_jezyki.json. Uruchamiać PO sezony.py, PRZED kity.py / kity_klas.py / buduj.py."""
import json, os, re, sys, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki
from parsuj import szablony_param, czysc

B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
KIT = ["pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks"]
BK = r"portier|gardien|goal ?keep|\bgk\b|kapus|keeper|doelman|kaleci|вратар|воротар|portero|guarda.?redes|goleiro|brankář|torwart|målvakt|målmand|bramkar|golman|vratar|portar"
TRZECI = r"terz|third|3rd|troisi|harmadik|tercer|terceir|dritt|derde|üçüncü|третья|трет|alternat|ausweich|tredje|třetí"
WYJ = r"trasfert|away|extérieur|exterieur|idegen|visitant|alternativa?$|uit\b|deplasman|гостев|вийзн|auswärts|borta|ude|venku|second|2nd|seconda|segunda"
DOM = r"casa|home|domicile|hazai|local|thuis|iç saha|домашн|heim|hjemme|hemma|doma|prima|first|1st|primeira"


def rola(t):
    t = (t or "").lower()
    if re.search(BK, t):
        return "bk"
    if re.search(TRZECI, t):
        return "3"
    if re.search(WYJ, t):
        return "2"
    if re.search(DOM, t):
        return "1"
    return None


def biezacy(st):
    return st.get("_sezon") == "2026/27" or any(re.search(r"2627(?!\d)", st.get(p) or "") for p in ("pattern_b", "pattern_la"))


def szablony(tx):
    """Wszystkie szablony z parametrami kompletu (body / pattern_b) — z zagnieżdżeniami."""
    i = 0
    while True:
        i = tx.find("{{", i)
        if i < 0:
            return
        gl, j = 0, i
        while j < len(tx):
            if tx.startswith("{{", j):
                gl += 1; j += 2; continue
            if tx.startswith("}}", j):
                gl -= 1; j += 2
                if gl == 0:
                    break
                continue
            j += 1
        tresc = tx[i + 2:j - 2]
        if re.search(r"\|\s*(body|pattern_b)\s*=", tresc) and not re.match(r"\s*(infobox|info/|sportverein|calcio squadra|club de football|voetbalclub)", tresc, re.I):
            yield tresc
            i = j
        else:
            i += 2


def kity_z(tx):
    out = {}
    for t in szablony(tx):
        _, p = szablony_param(t)
        st = {x: re.sub(r"<!--.*?-->|<ref[^>]*/>|<ref.*?</ref>", "", p.get(x, ""), flags=re.S).strip() for x in KIT}
        if not any(st.get(x) for x in ("body", "pattern_b")):
            continue
        r = rola(czysc(re.sub(r"<ref.*?(</ref>|/>)", "", p.get("title", "") or p.get("titolo", "") or p.get("titre", ""), flags=re.S)))
        if r == "bk":
            out.setdefault("bk", []).append(st)
        elif r and r not in out:
            out[r] = st
    return out


if __name__ == "__main__":
    L = json.load(open(f"{B}/kluby_wiki.json"))
    q = sorted({k["qid"] for k in L})
    sl = {}
    for i in range(0, len(q), 80):
        z = """SELECT ?k ?sl WHERE { VALUES ?k { %s } ?s wdt:P5138 ?k . ?s rdfs:label ?l FILTER(lang(?l)="en" && (CONTAINS(?l,"2026–27") || CONTAINS(?l,"2026-27") || STRSTARTS(?l,"2026 "))) ?sl schema:about ?s . }""" % " ".join("wd:" + x for x in q[i:i + 80])
        d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": z, "format": "json"}))
        for r in d["results"]["bindings"]:
            u = r["sl"]["value"]
            if ".wikipedia.org/" in u and not u.startswith("https://en."):
                sl.setdefault(r["k"]["value"].rsplit("/", 1)[1], []).append(u)
    zebr, dod = {}, {"1": 0, "2": 0, "3": 0, "bk": 0}
    po_hoscie = {}
    for kq, urls in sl.items():
        for u in urls:
            host, tyt = u.split("/")[2], urllib.parse.unquote(u.split("/wiki/", 1)[1]).replace("_", " ")
            po_hoscie.setdefault(host, []).append((kq, tyt))
    for host, lst in po_hoscie.items():
        w = wiki.wikitekst([t for _, t in lst], host)
        for kq, t in lst:
            if t not in w:
                continue
            kk = kity_z(w[t][1])
            if kk:
                zebr.setdefault(kq, []).append({"art": f"https://{host}/wiki/" + w[t][0].replace(" ", "_"), "kity": kk})
    for k in L:
        for z in zebr.get(k["qid"], []):
            uzyte = False
            for nr, st in z["kity"].items():
                if nr == "bk":
                    if any(x.startswith("bk") for x in k["kit"]):
                        continue
                    for j, s in enumerate(st[:3]):
                        k["kit"][f"bk{j + 1}"] = dict(s, _sezon="2026/27", _zrodlo=z["art"])
                    dod["bk"] += 1; uzyte = True
                    continue
                if nr in k["kit"] and biezacy(k["kit"][nr]):
                    continue  # komplet już pewnie z 2026/27 (en: artykuł sezonu albo kod nakładki 2627)
                k["kit"][nr] = dict(st, _sezon="2026/27", _zrodlo=z["art"])
                dod[nr] += 1; uzyte = True
            if uzyte:
                k.setdefault("kitSezonJezyki", []).append(z["art"])
    json.dump(zebr, open(f"{B}/kity_sezon_jezyki.json", "w"), ensure_ascii=False, indent=1)
    json.dump(L, open(f"{B}/kluby_wiki.json", "w"), ensure_ascii=False, indent=1)
    print("artykułów sezonowych (inne języki)", sum(len(v) for v in sl.values()), "z kompletami", sum(len(v) for v in zebr.values()), "uzupełniono", dod)
