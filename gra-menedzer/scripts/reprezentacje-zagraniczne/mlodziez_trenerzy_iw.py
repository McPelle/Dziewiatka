"""Trenerzy młodzieżówek z infoboksów INNYCH wersji językowych Wikipedii — tylko dla kategorii, które po nałożeniu źródeł
oficjalnych (mlodziez_nakladka.py: UEFA, FIFA, Wikidane) nadal nie mają trenera. Część `inne_wiki` skryptu mlodziez_sztaby.py.

Postępowanie: Wikidane (SPARQL) → sitelinki elementu drużyny → wikitekst (API Wikipedii, partie po 40 tytułów; odstęp, pamięć
podręczna, Retry-After — wiki.py) → pole trenera infoboksu. Świeżość: liczy się tylko artykuł edytowany od 1.01.2025 (sprawdza
nakładka). Nazwisko podlinkowane → element Wikidanych (etykieta en, imię P735, nazwisko P734, data ur. P569, obywatelstwo P27;
tylko człowiek Q5); niepodlinkowane — tylko w alfabecie łacińskim."""
import re, urllib.parse

POLA_TRENER = {"trainer", "cheftrainer", "seleccionador", "entrenador", "director técnico", "director tecnico", "sélectionneur", "selectionneur", "entraîneur",
               "entraineur", "allenatore", "ct", "commissario tecnico", "selezionatore", "treinador", "técnico", "tecnico", "selecionador", "bondscoach",
               "тренер", "главный тренер", "головний тренер", "مدرب", "المدرب", "teknik direktör", "teknik direktor", "trener", "selekcjoner", "izbornik",
               "selektor", "антрењор", "селектор", "antrenor", "selecționer", "trenér", "szövetségi kapitány", "edző", "pelatih", "förbundskapten",
               "tränare", "landstræner", "landslagstrener", "manager", "head coach", "coach", "kocha", "huấn luyện viên", "trajner", "valmentaja",
               "päävalmentaja", "peatreener", "galvenais treneris", "vyriausiasis treneris", "treneris", "selektorius", "teknik direktörü"}
JEZYKI = ["de", "es", "fr", "it", "pt", "nl", "pl", "tr", "ro", "hr", "sr", "sh", "bs", "cs", "sk", "hu", "sl", "sq", "sv", "no", "da", "fi", "et", "lv", "lt",
          "id", "ms", "vi", "sw", "ca", "eu", "gl", "ru", "uk", "ar", "fa", "ja", "ko", "zh", "th", "he", "el", "bg", "mk", "ka", "hy", "az", "kk", "uz"]
v = lambda r, k: (r.get(k) or {}).get("value")


def pole_trenera(tx):
    """(tekst, cel linku) z pierwszego pola trenera infoboksu — albo None."""
    for m in re.finditer(r"^[ \t]*\|[ \t]*([^=|\n]{1,40}?)[ \t]*=[ \t]*(.*\S)[ \t]*$", tx, re.M):
        if m.group(1).strip().lower() not in POLA_TRENER:
            continue
        val = m.group(2).strip()
        lk = re.search(r"\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]", val)
        txt = re.sub(r"<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|\{\{[^{}]*\}\}|'{2,3}", "", val)
        txt = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r"\1", txt)
        txt = re.split(r"<br\s*/?>|\(|,|;|/", txt)[0].strip()
        return (txt, lk.group(1).strip() if lk else None) if (txt or lk) else None
    return None


def partie(tt, n=40, maks=5000):
    """Partie tytułów: do n sztuk i do `maks` znaków po zakodowaniu w URL (tytuły w alfabetach niełacińskich — HTTP 414)."""
    cz, dl = [], 0
    for t in tt:
        x = len(urllib.parse.quote(t)) + 3
        if cz and (len(cz) >= n or dl + x > maks):
            yield cz
            cz, dl = [], 0
        cz.append(t); dl += x
    if cz:
        yield cz


def inne_wiki(WYN, B, wiki, sparql):
    import json
    import mlodziez_nakladka as N
    wyn, kad = N.wczytaj_ts("kraje.ts"), N.wczytaj_ts("kadry.ts")
    N.naloz(wyn, kad, dict(WYN, inne_wiki={}))
    braki = {f"{r['kod']}|{k}" for r in wyn.values() for k, x in r["kategorie"].items() if k != "A" and not x.get("trener")}
    druz = (WYN.get("wd") or {}).get("druzyny") or {}
    qs = {druz[b]: b for b in braki if b in druz}
    print("inne Wikipedie: kategorii bez trenera", len(braki), "z elementem Wikidanych", len(qs), flush=True)
    linki = {}   # (lang, tytuł) → klucz
    q = sorted(qs)
    for i in range(0, len(q), 150):
        for r in sparql("""SELECT ?item ?t ?w WHERE { VALUES ?item { %s } ?sl schema:about ?item; schema:isPartOf ?w; schema:name ?t .
              FILTER(CONTAINS(STR(?w), "wikipedia.org")) }""" % " ".join("wd:" + x for x in q[i:i + 150])):
            lang = re.match(r"https://([a-z\-]+)\.wikipedia", v(r, "w")).group(1)
            if lang in JEZYKI:
                linki[(lang, v(r, "t"))] = qs[v(r, "item").rsplit("/", 1)[1]]
    po_j = {}
    for (lang, t), k in linki.items():
        po_j.setdefault(lang, []).append(t)
    znal = {}    # klucz → [{lang, url, tekst, link, edycja}]
    for lang in sorted(po_j, key=JEZYKI.index):
        tt = sorted(po_j[lang])
        for cz in partie(tt):
            d = wiki.api({"action": "query", "prop": "revisions", "rvprop": "content|timestamp", "rvslots": "main", "redirects": "1", "titles": "|".join(cz)},
                         f"{lang}.wikipedia.org")
            qd = (d or {}).get("query") or {}
            for pg in qd.get("pages") or []:
                if not pg.get("revisions"):
                    continue
                rv = pg["revisions"][0]
                k = linki.get((lang, pg["title"])) or next((linki.get((lang, x["from"])) for x in qd.get("redirects") or [] if x["to"] == pg["title"]), None)
                pt = pole_trenera(rv["slots"]["main"]["content"])
                if k and pt:
                    znal.setdefault(k, []).append({"lang": lang, "url": f"https://{lang}.wikipedia.org/wiki/{urllib.parse.quote(pg['title'].replace(' ', '_'))}",
                                                   "tekst": pt[0], "link": pt[1], "edycja": rv.get("timestamp", "")[:10]})
        print("inne Wikipedie:", lang, len(tt), "artykułów; kategorii z trenerem w infoboksach", len(znal), flush=True)
    # podlinkowane nazwiska → elementy Wikidanych
    pl = {}
    for l in znal.values():
        for e in l:
            if e["link"]:
                pl.setdefault(e["lang"], set()).add(e["link"])
    qid = {}
    for lang, ts_ in pl.items():
        for cz in partie(sorted(ts_)):
            d = wiki.api({"action": "query", "prop": "pageprops", "ppprop": "wikibase_item", "redirects": "1", "titles": "|".join(cz)}, f"{lang}.wikipedia.org")
            qd = (d or {}).get("query") or {}
            red = {x["to"]: x["from"] for x in qd.get("redirects") or []}
            nor = {x["to"]: x["from"] for x in qd.get("normalized") or []}
            for pg in qd.get("pages") or []:
                w = (pg.get("pageprops") or {}).get("wikibase_item")
                if w:
                    t0 = red.get(pg["title"], pg["title"])
                    qid[(lang, nor.get(t0, t0))] = w
    osoby = {}
    wq = sorted(set(qid.values()))
    for i in range(0, len(wq), 150):
        for r in sparql("""SELECT ?p ?pLabel ?ur ?prec ?imL ?nzL ?iso ?czl WHERE { VALUES ?p { %s }
              OPTIONAL { ?p wdt:P31 ?czl } OPTIONAL { ?p p:P569/psv:P569 [ wikibase:timeValue ?ur ; wikibase:timePrecision ?prec ] }
              OPTIONAL { ?p wdt:P735 ?im . ?im rdfs:label ?imL FILTER(lang(?imL) IN ("en","mul")) }
              OPTIONAL { ?p wdt:P734 ?nz . ?nz rdfs:label ?nzL FILTER(lang(?nzL) IN ("en","mul")) }
              OPTIONAL { ?p wdt:P27/wdt:P298 ?iso }
              SERVICE wikibase:label { bd:serviceParam wikibase:language "en,mul,de,fr,es,it,pt". } }""" % " ".join("wd:" + x for x in wq[i:i + 150])):
            p_ = v(r, "p").rsplit("/", 1)[1]
            e = osoby.setdefault(p_, {"qid": p_, "nazwa": v(r, "pLabel"), "imiona": [], "nazwiska": [], "obywatelstwo": [], "dataUr": None, "czlowiek": False})
            if v(r, "czl") == "http://www.wikidata.org/entity/Q5":
                e["czlowiek"] = True
            if v(r, "ur") and int(v(r, "prec") or 0) >= 11:
                e["dataUr"] = v(r, "ur")[:10]
            for kk, pole in (("imL", "imiona"), ("nzL", "nazwiska"), ("iso", "obywatelstwo")):
                if v(r, kk) and v(r, kk) not in e[pole]:
                    e[pole].append(v(r, kk))
    for l in znal.values():
        for e in l:
            w = qid.get((e["lang"], e["link"])) if e["link"] else None
            if w and osoby.get(w, {}).get("czlowiek"):
                e["osoba"] = osoby[w]
    WYN["inne_wiki"] = znal
    print("inne Wikipedie: kategorii z trenerem w infoboksie", len(znal), "; z elementem osoby w Wikidanych",
          sum(1 for l in znal.values() if any(e.get("osoba") for e in l)), flush=True)
