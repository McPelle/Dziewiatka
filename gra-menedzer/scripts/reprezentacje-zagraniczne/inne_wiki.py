"""Uzupełnienia kadr A z innych wersji językowych Wikipedii (es, fr, pt, it, de, ar, ru — artykuł przez sitelinki Wikidanych):
stroje (parametry szablonu Football kit — te same nazwy pól w infoboksach es/fr/pt/it), stadion domowy, selekcjoner.
Tylko dla krajów z brakami w en.wikipedii. Wyjście: .dane/inne_wiki.json {kod: {kity, stadion, stadionArt, trener, zrodla[]}}.
Uruchomienie: python3 -I inne_wiki.py"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import wiki, B
from kraje_rz import kraje
import wt

P = json.load(open(f"{B}/parsed.json"))
ART = json.load(open(f"{B}/artykuly.json"))
JEZ = ("fr", "it", "es", "pt", "de", "ar", "ru")
BRAKI = json.load(open(f"{B}/braki_a.json"))   # luki kadry A po zbudowaniu danych (rz_braki: stadion, trener, pole0, pole1)
ALIAS_KIT = {"body": ("color_cuerpo", "corpo", "cuerpo"), "leftarm": ("color_brazo_izq", "braçoesquerdo"), "rightarm": ("color_brazo_der", "braçodireito"),
             "shorts": ("color_pantalón", "calções"), "socks": ("color_medias", "meias"), "pattern_b": ("trama_cuerpo",), "pattern_sh": ("trama_pantalón",), "pattern_so": ("trama_medias",)}
STADION = ("estadio", "stade", "estádio", "stadio", "stadion", "ملعب", "стадион", "home stadium", "sede")
TRENER = ("director técnico", "técnico", "entrenador", "seleccionador", "sélectionneur", "entraîneur", "treinador", "selecionador", "allenatore", "ct", "trainer", "nationaltrainer", "مدرب", "главный тренер", "тренер", "coach")
STADION_EN = {"SYR": "Abbasiyyin Stadium"}
POLA_KIT = ("pattern_la", "pattern_b", "pattern_ra", "pattern_sh", "pattern_so", "leftarm", "body", "rightarm", "shorts", "socks")


def infobox(tx):
    for nazwa in ("Infobox", "Ficha", "Info", "Карточка", "صندوق", "Nationalmannschaft", "Selección", "Sélection", "Squadra", "Seleção"):
        i = tx.find("{{" + nazwa)
        if i >= 0:
            break
    else:
        i = tx.find("{{")
    if i < 0:
        return {}
    if True:
        # zbalansowane nawiasy od i
        g, j = 0, i
        while j < len(tx) - 1:
            if tx[j:j + 2] == "{{":
                g += 1; j += 2; continue
            if tx[j:j + 2] == "}}":
                g -= 1; j += 2
                if g == 0:
                    break
                continue
            j += 1
        t = tx[i + 2:j - 2]
    _, p = wt.szablony_param(t)
    return {k.strip().lower(): v for k, v in p.items()}


def kity(p):
    k = {}
    for nr in "123":
        st = {}
        for pole in POLA_KIT:
            v = next((p[a + nr] for a in (pole, pole.replace("_", " ")) + ALIAS_KIT.get(pole, ()) if p.get(a + nr)), "")
            v = wt.czysc(v).strip().lstrip("#")
            if v:
                st[pole] = v
        if st.get("body"):
            k[nr] = st
    return k


def main():
    wyn = {}
    for k in kraje():
        kod = k["kod"]
        a = (P.get(kod) or {}).get("kat", {}).get("A", {})
        brak_kit = kod in BRAKI["pole0"] + BRAKI["pole1"]
        brak_st = kod in BRAKI["stadion"]
        brak_tr = kod in BRAKI["trener"] and not a.get("trener")
        if not (brak_kit or brak_st or brak_tr):
            continue
        qa = (ART.get(k["art"]) or {}).get("qid")
        if not qa:
            continue
        d = wiki.pobierz("https://www.wikidata.org/wiki/Special:EntityData/%s.json" % qa)
        try:
            sl = d["entities"][qa]["sitelinks"]
        except (KeyError, TypeError):
            continue
        x = {"zrodla": []}
        for jez in JEZ:
            t = (sl.get(f"{jez}wiki") or {}).get("title")
            if not t:
                continue
            host = f"{jez}.wikipedia.org"
            tx = (wiki.wikitekst([t], host).get(t) or (None, ""))[1]
            p = infobox(tx or "")
            if not p:
                continue
            url = f"https://{host}/wiki/" + t.replace(" ", "_")
            uzyte = False
            if brak_kit and len(x.get("kity") or {}) < 2:   # szukamy dalej, aż jakaś wersja poda komplet domowy i wyjazdowy
                kk = kity(p)
                if len(kk) > max(len(a.get("kity") or {}), len(x.get("kity") or {})):
                    x["kity"] = kk; x["kityZrodlo"] = url; uzyte = True
            if brak_st and "stadion" not in x:
                for pole in STADION:
                    v = wt.czysc(p.get(pole, "")).strip()
                    if v and not re.search(r"vari|diver|plusieurs|múltipl|разн|متعدد", v, re.I):
                        x["stadion"] = re.split(r"\s*[,(\n]", v)[0].strip(); x["stadionArt"] = (wt.link(p.get(pole, ""))[0] or "") + f"@{jez}"; uzyte = True
                        break
            if brak_tr and "trener" not in x:
                for pole in TRENER:
                    v = wt.czysc(p.get(pole, "")).strip()
                    if v:
                        x["trener"] = re.sub(r"\s*\(.*?\)", "", v).strip(); uzyte = True
                        break
            if uzyte:
                x["zrodla"].append(url)
            if (not brak_kit or len(x.get("kity") or {}) >= 2) and (not brak_st or "stadion" in x) and (not brak_tr or "trener" in x):
                break
        if len(x) > 1:
            wyn[kod] = x
            print(kod, {k2: (v if k2 != "kity" else len(v)) for k2, v in x.items() if k2 != "zrodla"}, flush=True)
    json.dump(wyn, open(f"{B}/inne_wiki.json", "w"), ensure_ascii=False, indent=0)
    print("uzupełnienia", len(wyn))


def stadiony_wd():
    """Stadion z artykułu w innej wersji językowej → Wikidane (nazwa en/pl, pojemność, miejscowość, współrzędne)."""
    import urllib.parse
    wyn = json.load(open(f"{B}/inne_wiki.json"))
    for kod, x in wyn.items():
        art = x.get("stadionArt") or ""
        if "@" not in art or not art.split("@")[0]:
            continue
        t, jez = art.rsplit("@", 1)
        q = ((wiki.wikitekst([t], f"{jez}.wikipedia.org").get(t) or (None, None, None))[2])   # QID przez pageprops (z przekierowaniami)
        if not q and kod in STADION_EN:   # artykuł w innej wersji bez elementu Wikidanych → ten sam obiekt w en.wikipedii
            q = (wiki.wikitekst([STADION_EN[kod]]).get(STADION_EN[kod]) or (None, None, None))[2]
        if not q:
            continue
        zap = """SELECT ?st ?nazwa ?npl ?poj ?miasto ?coord WHERE { VALUES ?st { wd:%s }
          OPTIONAL { ?st rdfs:label ?nazwa FILTER(lang(?nazwa)="en") } OPTIONAL { ?st rdfs:label ?npl FILTER(lang(?npl)="pl") }
          OPTIONAL { ?st wdt:P1083 ?poj } OPTIONAL { ?st wdt:P131 ?m . ?m rdfs:label ?miasto FILTER(lang(?miasto)="en") } OPTIONAL { ?st wdt:P625 ?coord } }""" % q
        d = wiki.pobierz("https://query.wikidata.org/sparql", dane=urllib.parse.urlencode({"query": zap, "format": "json"}))
        for r in d["results"]["bindings"]:
            g = lambda k: r[k]["value"] if k in r else None
            s = x.setdefault("stadionWD", {"id": g("st").rsplit("/", 1)[1]})
            for k_ in ("nazwa", "npl", "miasto"):
                if g(k_):
                    s[k_] = g(k_)
            if g("poj"):
                s["pojemnosc"] = max(s.get("pojemnosc", 0), int(float(g("poj"))))
            if g("coord"):
                lon, lat = g("coord").replace("Point(", "").rstrip(")").split()
                s["lat"], s["lon"] = round(float(lat), 6), round(float(lon), 6)
        print(kod, x.get("stadionWD"), flush=True)
    json.dump(wyn, open(f"{B}/inne_wiki.json", "w"), ensure_ascii=False, indent=0)


if __name__ == "__main__":
    if "--stadiony" not in sys.argv:
        main()
    stadiony_wd()
