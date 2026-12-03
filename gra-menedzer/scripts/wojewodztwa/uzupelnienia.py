#!/usr/bin/env python3
"""Etap „uzupełnienia” — dane klubów z dodatkowych źródeł, nakładane na model.json PO KAŻDYM etapie „model”
(wywoływany automatycznie na końcu etap_model w generuj.py, więc przebudowa modelu nie gubi uzupełnień).

  python3 scripts/wojewodztwa/uzupelnienia.py --woj podkarpackie --wikidata   # pobierz Wikidata → dane/<woj>/wikidata.json
  python3 scripts/wojewodztwa/uzupelnienia.py --woj podkarpackie              # nałóż na model.json (90minut + Wikidata + kontrola)

Kolejność nakładania (tylko BRAKI — dane z regiowyniki/Wikipedii/europlanu mają pierwszeństwo):
  1. karty 90minut.pl (dane/<woj>/minut90.json, minut90.scal), potem katalog futbolowe.abceo.pl (abceo.json, abceo.scal),
  2. Wikidata (dane/<woj>/wikidata.json): rok założenia (P571), barwy (P6364, ≥ 2 kolory), pojemność obiektu (P115 → P1083),
     nazwa obiektu (P115) — tylko kluby dopasowane jednoznacznie (słowa nazwy bez form prawnych + miejscowość),
  3. kontrola (kroki 2–3 z kontrola.py, bez kroku herbów): barwy 90minut > futbolowo przy niezgodności, pojemność nierealna
     dla szczebla usunięta.
Źródło przy każdym polu (URL). Wikidata: publiczny SPARQL (query.wikidata.org), uczciwy User-Agent, pamięć podręczna.
"""
import argparse, json, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import ODSTEP, katalog_woj, konfig, log, norm, pobierz, wczytaj_json, zapisz_json

ODSTEP["query.wikidata.org"] = 2.0
PREF = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "zks", "oks", "pks", "wks",
        "cks", "kks", "ulks", "mgks", "klub", "sportowy", "ogks", "mgls", "gminny", "ludowy", "aks", "kts", "gkp", "sp", "ksp", "umks", "gluks", "mluks"}
OGOLNY = re.compile(r"^(Stadion( Miejski| Gminny| MOSiR| OSiR)?|Boisko( Gminne| Sportowe| Szkolne| przy Szkole Podstawowej)?)$", re.I)  # jak macierz.ts
REZ = re.compile(r"\s+(II|III|IV)(?=\s|$)")
KOLORY = {"biały": "#ffffff", "czarny": "#000000", "czerwony": "#d7141a", "niebieski": "#0057b8", "zielony": "#1b8a3a", "żółty": "#ffd700",
          "pomarańczowy": "#f39200", "granatowy": "#1e2a50", "bordowy": "#800020", "fioletowy": "#6a1b9a", "błękitny": "#5aa9e6", "szary": "#808080",
          "złoty": "#d4af37", "srebrny": "#c0c0c0", "brązowy": "#7b4a12", "różowy": "#e75480", "seledynowy": "#a8e4a0"}


def tok(n):
    n = re.sub(r"\([^)]*\)", " ", REZ.sub(" ", n))
    n = re.sub(r"\b(18|19|20)\d\d\b", " ", n)
    return {t for t in norm(n).split() if t not in PREF}


def sparql(q, c):
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode({"query": q, "format": "json"})
    t = pobierz(url, c, timeout=180, proby=2)
    return json.loads(t)["results"]["bindings"] if t else []


def pobierz_wikidata(woj, kf):
    d = katalog_woj(woj); c = os.path.join(d, "cache")
    wd = "Q36"  # cała Polska (≈ 600 klubów w Wikidata) — dopasowanie po nazwie i miejscowości zawęża do województwa
    q = f"""SELECT ?k ?kL ?art ?inc ?kolL ?ob ?obL ?poj ?mL WHERE {{
  ?k wdt:P31 wd:Q476028; wdt:P17 wd:{wd}.
  OPTIONAL {{ ?k wdt:P571 ?inc }}
  OPTIONAL {{ ?k wdt:P6364 ?kol. ?kol rdfs:label ?kolL FILTER(lang(?kolL)="pl") }}
  OPTIONAL {{ ?k wdt:P115 ?ob. ?ob rdfs:label ?obL FILTER(lang(?obL)="pl") OPTIONAL {{ ?ob wdt:P1083 ?poj }} }}
  OPTIONAL {{ ?k wdt:P131|wdt:P159 ?m. ?m rdfs:label ?mL FILTER(lang(?mL)="pl") }}
  OPTIONAL {{ ?art schema:about ?k; schema:isPartOf <https://pl.wikipedia.org/> }}
  ?k rdfs:label ?kL FILTER(lang(?kL)="pl")
}}"""
    out = {}
    for b in sparql(q, c):
        qid = b["k"]["value"].rsplit("/", 1)[-1]
        e = out.setdefault(qid, {"qid": qid, "url": f"https://www.wikidata.org/wiki/{qid}", "nazwa": b["kL"]["value"], "kolory": [], "miejsca": []})
        if "inc" in b and b["inc"]["value"][:4].isdigit():
            e["rok"] = int(b["inc"]["value"][:4])
        if "kolL" in b and b["kolL"]["value"] not in e["kolory"]:
            e["kolory"].append(b["kolL"]["value"])
        if "obL" in b:
            e["obiekt"] = b["obL"]["value"]
            if "poj" in b:
                try:
                    e["pojemnosc"] = int(float(b["poj"]["value"]))
                except ValueError:
                    pass
        if "mL" in b and b["mL"]["value"] not in e["miejsca"]:
            e["miejsca"].append(b["mL"]["value"])
        if "art" in b:
            e["artykul"] = urllib.parse.unquote(b["art"]["value"].rsplit("/", 1)[-1]).replace("_", " ")
    zapisz_json(os.path.join(d, "wikidata.json"), out)
    log(f"wikidata: {len(out)} klubów ({wd}); rok {sum(1 for e in out.values() if e.get('rok'))}, barwy ≥2 {sum(1 for e in out.values() if len(e['kolory']) >= 2)}, pojemność {sum(1 for e in out.values() if e.get('pojemnosc'))}")


def dopasuj_wikidata(m, wd):
    """fid → wpis Wikidata: wszystkie słowa nazwy klubu (bez form prawnych) w nazwie elementu i miejscowość klubu
    w nazwie elementu albo w jego P131; dokładnie jeden kandydat, a element nie pasuje do innego klubu."""
    kand = {}
    for fid, c in m["kluby"].items():
        if REZ.search(c["nazwaZrodlo"]):
            continue
        t = tok(c["nazwaZrodlo"]); miasto = norm(c.get("miasto") or "")
        if not t or not miasto:
            continue
        tr = [e for e in wd.values() if t <= tok(e["nazwa"]) and (miasto in norm(e["nazwa"]) or any(norm(x) == miasto for x in e["miejsca"]))]
        if len(tr) == 1:
            kand[fid] = tr[0]
    licz = {}
    for e in kand.values():
        licz[e["qid"]] = licz.get(e["qid"], 0) + 1
    return {f: e for f, e in kand.items() if licz[e["qid"]] == 1}


def zastosuj(woj):
    d = katalog_woj(woj)
    if os.path.exists(os.path.join(d, "minut90.json")):
        import minut90
        minut90.scal(woj)
    if os.path.exists(os.path.join(d, "abceo.json")):
        import abceo
        abceo.scal(woj)
    m = wczytaj_json(os.path.join(d, "model.json"))
    wd = wczytaj_json(os.path.join(d, "wikidata.json"), {})
    licz = {"rok": 0, "barwy": 0, "pojemnosc": 0, "stadion": 0}
    if wd:
        from generuj import barwy_z_opisu
        for fid, e in dopasuj_wikidata(m, wd).items():
            c = m["kluby"][fid]; u = e["url"]
            if not c.get("rok") and e.get("rok") and 1880 <= e["rok"] <= 2026:
                c["rok"] = e["rok"]; c["rokZ"] = f"Wikidata (P571): {u}"; licz["rok"] += 1
            if not c.get("barwy") and len(e["kolory"]) >= 2:
                b = barwy_z_opisu("-".join(e["kolory"][:2])) or [KOLORY[x] for x in e["kolory"][:2] if x in KOLORY]
                if b and len(b) >= 2:
                    c["barwy"] = b[:2]; c["barwyZ"] = f"Wikidata (P6364: {', '.join(e['kolory'])}): {u}"; c.pop("barwyHerbu", None); licz["barwy"] += 1
            if not c.get("pojemnosc") and e.get("pojemnosc") and 30 <= e["pojemnosc"] <= 60000:
                c["pojemnosc"] = e["pojemnosc"]; c["pojemnoscZ"] = f"Wikidata (P115 → P1083, {e.get('obiekt')}): {u}"; licz["pojemnosc"] += 1
            if not c.get("stadion") and e.get("obiekt"):
                c["stadion"] = e["obiekt"]; licz["stadion"] += 1
        # rezerwy dziedziczą rok i barwy pierwszej drużyny (jak w etapie „model”)
        po = {x["nazwaZrodlo"]: x for x in m["kluby"].values()}
        for c in m["kluby"].values():
            b = REZ.sub("", c["nazwaZrodlo"])
            if b != c["nazwaZrodlo"] and po.get(b):
                for pole in ("rok", "barwy"):
                    if po[b].get(pole) and not c.get(pole):
                        c[pole] = po[b][pole]
    # nazwa własna obiektu z karty futbolowe.abceo.pl — tylko gdy obecna nazwa jest ogólna („Stadion Miejski”, „Boisko”)
    # albo jej brak, adres stadionu na karcie zawiera ulicę/numer z protokołu (ten sam obiekt), a nazwa z karty nie jest ogólna
    licz["stadionAbceo"] = 0
    if os.path.exists(os.path.join(d, "abceo.json")):
        import abceo
        for fid, v in abceo.pary(woj).items():
            c, a = m["kluby"][fid], v["karta"]
            n = (a.get("stadion") or "").strip()
            if not n or (c.get("stadion") and not OGOLNY.match(c["stadion"].strip())):
                continue
            if OGOLNY.match(re.sub(r"\s+(w|we)\s+.*$", "", n)) or re.search(r"orlik|płyta|boczne", n, re.I):
                continue
            ul = [w for w in abceo.tok((c.get("adres") or "").split(",")[0]) if len(w) >= 3]
            if not ul or not all(w in abceo.tok(a.get("adresStadionu", "")) for w in ul):
                continue
            c["stadion"] = n; c["stadionZ"] = f"futbolowe.abceo.pl: {a['url']}"; licz["stadionAbceo"] += 1
    # kontrola (bez herbów — kontrola.py usuwa pliki PNG; herby prowadzi osobny etap)
    from kontrola import LIMIT
    from generuj import barwy_z_opisu
    mn = wczytaj_json(os.path.join(d, "minut90.json"), {})
    zm_b = zm_p = 0
    for fid, c in m["kluby"].items():
        k90 = (mn.get(fid) or {}).get("karta") or {}
        b90 = barwy_z_opisu(k90.get("barwy", "")) if k90.get("barwy") else None
        if b90 and str(c.get("barwyZ", "")).startswith("futbolowo") and set(b90) != set(c.get("barwy") or []):
            c["barwy"] = b90; c["barwyZ"] = f"90minut.pl: {k90['url']} („{k90['barwy']}”; odcienie przybliżone wg opisu; futbolowo.pl podawało inne)"; zm_b += 1
    kat = {f: l["kat"] for l in m["ligi"].values() for f in l["druzyny"]}
    for fid, c in m["kluby"].items():
        lim = LIMIT.get(kat.get(fid, ""))
        if lim and (c.get("pojemnosc") or 0) > lim:
            c["pojemnosc"] = None; c["pojemnoscZ"] = None; zm_p += 1
    m["uzupelnienia"] = {"wikidata": licz, "kontrola": {"barwy90": zm_b, "pojemnoscNierealna": zm_p}}
    zapisz_json(os.path.join(d, "model.json"), m)
    log(f"uzupełnienia: Wikidata {licz}; kontrola: barwy 90minut zamiast futbolowo {zm_b}, pojemność nierealna usunięta {zm_p}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    ap.add_argument("--wikidata", action="store_true")
    a = ap.parse_args()
    kf = konfig(a.woj)
    if a.wikidata:
        pobierz_wikidata(a.woj, kf)
    else:
        zastosuj(a.woj)


if __name__ == "__main__":
    main()
