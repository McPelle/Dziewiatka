"""Oryginalne herby obcych klubów z Wikipedii / Wikimedia Commons — dopasowanie nazwy z danych gry do artykułu klubu.

  python3 -I scripts/herby-obce/pobierz.py [--etap strony|szukaj|wikidane|logo|pliki|wszystko] [--limit N]

Wejście: .dane/nazwy.json (npx tsx scripts/herby-obce/zbierz.ts). Wyjście (pamięć, poza repo): .dane/rozw.json
(nazwa → artykuł/Q/pewność), .dane/kluby.json (Q → kraj, etykiety, logo), .dane/pliki/ (oryginalne pliki).

Kolejność dopasowania nazwy (nigdy zgadywanie — brak pewności = brak herbu, gra zostawia emblemat w barwach):
  1. artykuł klubu z wikitekstu kadry reprezentacji (parametr club = [[Artykuł|Nazwa]]) albo ze źródła klubu europejskiego,
  2. artykuł z Wikidanych zebranych wcześniej dla barw (scripts/herby-transferow/dane/wikidane.json) — gdy kraj się zgadza,
  3. tytuł = nazwa (z przekierowaniami en.wikipedii), także bez dopisku rezerw (U23/B/II/Reserves → pierwsza drużyna),
  4. wyszukiwarka en.wikipedii (hastemplate:"Infobox football club"), potem pl.wikipedii ("Klub piłkarski infobox"):
     kraj klubu (P17) zgodny z krajem z danych gry, wszystkie znaczące człony nazwy obecne w etykiecie/aliasie klubu,
     bez dwóch różnych pasujących klubów (niejednoznaczność = odrzucenie).
Strona musi mieć infoboks klubu piłkarskiego (nie wielosekcyjnego — inny herb).
Logo: infoboks en.wikipedii (image/logo) → Wikidane P154 (Commons) → infoboks wiki w języku kraju / pl.wikipedii.
Licencja i źródło każdego pliku zapisywane w .dane/kluby.json → buduj.py → dane/zrodla.json (nigdy w UI).
"""
from __future__ import annotations

import json, os, re, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siec import DANE, Przerwij, api, log, pobierz, wczytaj, zapisz  # noqa: E402
from nazwy import bez_dopisku, luzny, rezerwa, tokeny, zloz  # noqa: E402

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))
INFOBOKS = re.compile(r"\{\{\s*Infobox[ _](?:football|soccer)[ _]club(?![ _]season)\s*[|\n}]", re.I)
INFOBOKS_PL = re.compile(r"\{\{\s*Klub piłkarski infobox", re.I)
OBRAZ = re.compile(r"\.(svg|png|jpe?g|gif|webp|tiff?)$", re.I)
JEZYK = {  # kraj (kod ISO3/FIFA) → wiki w języku kraju (zapas, gdy en.wikipedia nie ma herbu)
    "GER": "de", "DEU": "de", "AUT": "de", "SUI": "de", "CHE": "de", "LIE": "de", "ESP": "es", "ARG": "es", "MEX": "es", "COL": "es", "CHI": "es", "CHL": "es",
    "URU": "es", "URY": "es", "PAR": "es", "PRY": "es", "PER": "es", "ECU": "es", "BOL": "es", "VEN": "es", "CRC": "es", "CRI": "es", "HON": "es", "HND": "es",
    "GUA": "es", "GTM": "es", "SLV": "es", "PAN": "es", "CUB": "es", "DOM": "es", "NCA": "es", "NIC": "es", "ITA": "it", "SMR": "it", "FRA": "fr", "BEL": "fr",
    "MON": "fr", "MCO": "fr", "LUX": "fr", "SEN": "fr", "CIV": "fr", "CMR": "fr", "MAR": "fr", "ALG": "fr", "DZA": "fr", "TUN": "fr", "POR": "pt", "PRT": "pt",
    "BRA": "pt", "ANG": "pt", "AGO": "pt", "TUR": "tr", "CZE": "cs", "SVK": "sk", "NED": "nl", "NLD": "nl", "CRO": "hr", "HRV": "hr", "SRB": "sr", "SVN": "sl",
    "BIH": "bs", "MNE": "sr", "MKD": "mk", "ALB": "sq", "KOS": "sq", "XKX": "sq", "GRE": "el", "GRC": "el", "CYP": "el", "BUL": "bg", "BGR": "bg", "ROU": "ro",
    "MDA": "ro", "HUN": "hu", "UKR": "uk", "RUS": "ru", "BLR": "be", "KAZ": "ru", "LTU": "lt", "LVA": "lv", "EST": "et", "FIN": "fi", "SWE": "sv", "NOR": "no",
    "DEN": "da", "DNK": "da", "ISL": "is", "FRO": "fo", "GEO": "ka", "ARM": "hy", "AZE": "az", "ISR": "he", "KSA": "ar", "SAU": "ar", "UAE": "ar", "ARE": "ar",
    "QAT": "ar", "EGY": "ar", "JPN": "ja", "KOR": "ko", "CHN": "zh", "IRN": "fa", "IRL": "en", "POL": "pl", "UZB": "uz", "IDN": "id", "THA": "th", "VIE": "vi",
}
KLUB_OPIS = re.compile(r"foot|soccer|club|klub|fútbol|futbol|calcio|fu(ß|ss)ball|futebol|voetbal|kul[üu]b|spor|fotbal|nogomet|fudbal|piłk|клуб|футбол|"
                      r"fodbold|fotboll|fotball|jalkapallo|labdarúgó|ποδοσφ|σύλλογ|فريق|نادي|כדורגל|team|squadra|équipe|equipo|equipa|drużyn", re.I)
UK = {"ENG", "SCO", "WAL", "NIR", "GBR", "ANGLIA", "SZKOCJA", "WALIA", "IRLANDIA PÓŁNOCNA"}


def wikitekst_infoboksu(tekst: str) -> str:
    """Pierwszy infoboks z wikitekstu (z zagnieżdżeniami)."""
    i = tekst.find("{{Infobox"); i = i if i >= 0 else tekst.find("{{infobox")
    if i < 0:
        m = re.search(r"\{\{\s*(?:Infobox|Ficha|Klub|Info/|Football club infobox|Infobox Fußballverein|Squadra di calcio|Kulüp|Fotbalový klub)", tekst, re.I)
        if not m:
            return tekst[:6000]
        i = m.start()
    g, j = 0, i
    while j < len(tekst) - 1:
        if tekst[j:j + 2] == "{{": g += 1; j += 2; continue
        if tekst[j:j + 2] == "}}":
            g -= 1; j += 2
            if g == 0:
                return tekst[i:j]
            continue
        j += 1
    return tekst[i:i + 8000]


PARAM_LOGO = re.compile(r"\|\s*(image|logo|crest|badge|emblem|escudo|imagen|imagem|logotipo|stemma|wappen|logo_?\w*|bild|znak|grb|herb|logotyp|amblem|arma|"
                        r"címer|vaakuna|immagine|embleem|grafika|obr[aá]zek|ime|slika|изображение|эмблема|логотип|емблема|herbo|armoiries|image_?\w*)\s*=\s*([^\n|]*)", re.I)


def plik_z_infoboksu(ib: str) -> str | None:
    for m in PARAM_LOGO.finditer(ib):
        v = m.group(2).strip()
        v = re.sub(r"^\[\[\s*(?:File|Image|Plik|Datei|Archivo|Fichier|File|Immagine|Ficheiro|Soubor|Bestand|Dosya|Файл|Податотека|Датотека|Slika)\s*:\s*", "", v, flags=re.I)
        v = re.sub(r"^(?:File|Image|Plik|Datei|Archivo|Fichier|Immagine|Ficheiro|Soubor|Bestand|Dosya|Файл)\s*:\s*", "", v, flags=re.I)
        v = re.sub(r"<!--.*?-->", "", v).strip().rstrip("]").strip()
        if OBRAZ.search(v) and not re.search(r"kit|_shirt|shorts|socks|stadium|stadion|estadio|flag_of|map|location", v, re.I):
            return v.replace("_", " ")
    return None


def strony(wiki: str, tytuly: list[str], pl=False) -> dict:
    """tytuł → {tytul, q, klub, plik, ujedn} — batch 40, z przekierowaniami, sekcja 0 wikitekstu."""
    wyn = {}
    tytuly = [t for t in dict.fromkeys(tytuly) if t and len(t) < 250]
    for i in range(0, len(tytuly), 40):
        part = tytuly[i:i + 40]
        d = api(f"{wiki}.wikipedia", action="query", titles="|".join(part), redirects="1", prop="revisions|pageprops", rvprop="content",
                rvslots="main", rvsection="0", ppprop="wikibase_item|disambiguation")
        if not d or "query" not in d:
            continue
        q = d["query"]
        mapa = {t: t for t in part}
        for n in q.get("normalized", []):
            for k, v in list(mapa.items()):
                if v == n["from"]: mapa[k] = n["to"]
        for r in q.get("redirects", []):
            for k, v in list(mapa.items()):
                if v == r["from"]: mapa[k] = r["to"]
        poT = {p["title"]: p for p in q.get("pages", [])}
        for t, cel in mapa.items():
            p = poT.get(cel)
            if not p or p.get("missing") or p.get("invalid"):
                wyn[t] = None; continue
            tekst = (p.get("revisions") or [{}])[0].get("slots", {}).get("main", {}).get("content", "")
            pp = p.get("pageprops", {})
            klub = bool((INFOBOKS_PL if pl else INFOBOKS).search(tekst)) and "disambiguation" not in pp
            wyn[t] = {"tytul": cel, "q": pp.get("wikibase_item"), "klub": klub, "plik": plik_z_infoboksu(wikitekst_infoboksu(tekst)) if klub else None}
    return wyn


def kandydaci(w: dict, wd: dict) -> list[tuple[str, str]]:
    """[(tytuł, źródło)] — kolejność = zaufanie."""
    c = []
    for a in w["art"]:
        c.append((a, "art")); b = bez_dopisku(a)
        if b != a: c.append((b, "art-rez"))
    x = wd.get(w["n"])
    if x and x.get("enwiki"):
        c.append((x["enwiki"].replace("_", " "), "wikidane"))
    c.append((w["n"], "tytul"))
    b = bez_dopisku(w["n"])
    if b != w["n"]: c.append((b, "tytul-rez"))
    if rezerwa(w["n"]):  # drużyna rezerw / młodzieżowa → herb pierwszej drużyny (warianty bez dopisku najpierw)
        c.sort(key=lambda x: not x[1].endswith("-rez"))
    return c


# ——— kraje ———
def kraje_wd(qs: set[str]) -> dict:
    """Q kraju → zbiór kodów/nazw (ISO3 P298, FIFA P3441, MKOl P984, etykiety pl/en)."""
    K = wczytaj("kraje.json")
    brak = [q for q in qs if q not in K]
    for i in range(0, len(brak), 50):
        d = api("www.wikidata", action="wbgetentities", ids="|".join(brak[i:i + 50]), props="claims|labels", languages="pl|en")
        for q, e in (d or {}).get("entities", {}).items():
            kody = set()
            for p in ("P298", "P3441", "P984"):
                for c in e.get("claims", {}).get(p, []):
                    v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
                    if isinstance(v, str): kody.add(v.upper())
            for l in e.get("labels", {}).values():
                kody.add(l["value"].upper())
            K[q] = sorted(kody)
    zapisz("kraje.json", K)
    return K


DOD_KODY = {"Q145": UK, "Q21": UK, "Q22": UK, "Q25": UK, "Q26": UK, "Q1246": {"KOS", "XKX", "KVX", "KOSOWO"}, "Q30": {"USA"}, "Q16": {"CAN"},
            "Q41": {"GRE"}, "Q38": {"ITA"}, "Q183": {"GER"}, "Q55": {"NED", "HOL"}, "Q29": {"ESP"}, "Q45": {"POR"}, "Q35": {"DEN"}, "Q39": {"SUI"},
            "Q224": {"CRO"}, "Q219": {"BUL"}, "Q218": {"ROU", "ROM"}, "Q851": {"KSA"}, "Q878": {"UAE"}, "Q398": {"BHR"}, "Q817": {"KUW"}, "Q842": {"OMA"},
            "Q32": {"LUX"}, "Q235": {"MON"}, "Q233": {"MLT"}, "Q229": {"CYP"}, "Q211": {"LVA"}, "Q37": {"LTU"}, "Q191": {"EST"}, "Q27": {"IRL"},
            "Q159": {"RUSSIA", "RUS"}}


def zgodny_kraj(hinty: list[str], kraj_q: list[str], K: dict) -> bool | None:
    """None — brak danych do porównania; True/False — zgodność."""
    if not hinty or not kraj_q:
        return None
    kody = set()
    for q in kraj_q:
        kody |= set(K.get(q, [])) | DOD_KODY.get(q, set())
    return any(h.upper() in kody for h in hinty)


def tok_ok(nazwa: str, etykiety: list[str]) -> bool:
    t = set(tokeny(nazwa))
    for e in etykiety:
        te = set(zloz(e).split()) | set(tokeny(e))
        if t <= te:
            return True
    return False


def dokladny(nazwa: str, etykiety: list[str]) -> bool:
    l = luzny(nazwa)
    return any(luzny(e) == l for e in etykiety)


def main():
    arg = sys.argv[1:]
    etap = arg[arg.index("--etap") + 1] if "--etap" in arg else "wszystko"
    limit = int(arg[arg.index("--limit") + 1]) if "--limit" in arg else 0
    N = json.load(open(os.path.join(DANE, "nazwy.json")))
    if "--tylko" in arg:
        zr = arg[arg.index("--tylko") + 1]
        N = [w for w in N if any(z.startswith(zr) for z in w["zr"])]
    if "--wszystkie" not in arg:  # kluby z herbem z katalogu uefa.com (uefa.py) nie potrzebują Wikipedii — mniej zapytań przy limitach 429
        UR = wczytaj("uefa_rozw.json"); UW = wczytaj("uefa_wyciete.json")
        N = [w for w in N if not (w["n"] in UR and (UW.get(UR[w["n"]]["id"]) or {}).get("slug"))]
    if limit:
        N = N[:limit]
    wdp = os.path.join(GRA, "scripts/herby-transferow/dane/wikidane.json")
    WD = json.load(open(wdp)) if os.path.exists(wdp) else {}
    S = wczytaj("strony_en.json")  # tytuł → wynik strony (en)
    R = wczytaj("rozw.json")        # nazwa → {q, tytul, zr, rez}
    try:
        if etap in ("strony", "wszystko"):
            tyt = [t for w in N for t, _ in kandydaci(w, WD) if t not in S]
            log(f"[strony] {len(tyt)} tytułów do sprawdzenia")
            for i in range(0, len(tyt), 400):
                S.update(strony("en", tyt[i:i + 400])); zapisz("strony_en.json", S)
                log(f"  {min(i + 400, len(tyt))}/{len(tyt)}")
        if etap in ("szukaj", "wszystko"):
            # wyszukiwarka Wikidanych (wbsearchentities — lekka; wyszukiwarka Wikipedii przy wspólnym IP zwraca 429 co minutę):
            # etykiety i aliasy w języku angielskim, polskim (egzonimy) i w języku kraju klubu
            SZ = wczytaj("szukaj.json")
            for j, w in enumerate(N):
                n = w["n"]
                if any((S.get(t) or {}).get("klub") for t, _ in kandydaci(w, WD)):
                    continue
                jez = ["en"] + (["pl"] if re.search(r"[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]", n) or w.get("zr") == ["sparingi"] or "sparingi" in w.get("zr", []) else [])
                jez += [JEZYK[h.upper()] for h in w["kraje"] if h.upper() in JEZYK]
                for jz in dict.fromkeys(jez):
                    k = f"wd|{jz}|{n}"
                    if k in SZ:
                        continue
                    d = api("www.wikidata", action="wbsearchentities", search=bez_dopisku(n), language=jz, uselang=jz, type="item", limit="10")
                    # tylko trafienia, których opis wskazuje klub sportowy (albo bez opisu) — miasta, osoby, stadiony odpadają od razu
                    SZ[k] = [x["id"] for x in (d or {}).get("search", []) if not x.get("description") or KLUB_OPIS.search(x["description"])]
                if j % 100 == 0:
                    zapisz("szukaj.json", SZ); log(f"[szukaj] {j}/{len(N)}")
            zapisz("szukaj.json", SZ)
        if etap in ("wikidane", "wszystko"):
            wikidane(N, WD, S)
        if etap in ("rozstrzygnij", "wszystko", "wikidane"):
            rozstrzygnij(N, WD, S, R)
        if etap in ("logo", "wszystko"):
            logo()
        if etap in ("pliki", "wszystko"):
            pliki()
    except Przerwij as e:
        log(f"[przerwane] {e}")
        zapisz("strony_en.json", S)
        sys.exit(2)


def wszystkie_q(N, WD, S) -> set[str]:
    SZ = wczytaj("szukaj.json"); SP = wczytaj("strony_pl.json")
    qs = set()
    for w in N:
        for t, _ in kandydaci(w, WD):
            s = S.get(t)
            if s and s.get("klub") and s.get("q"): qs.add(s["q"])
        x = WD.get(w["n"])
        if x and x.get("q"): qs.add(x["q"])
        for wiki, SS in (("en", S), ("pl", SP)):
            for t in SZ.get(f"{wiki}|{w['n']}", []):
                s = SS.get(t)
                if s and s.get("klub") and s.get("q"): qs.add(s["q"])
        for k, v in SZ.items():
            pass
    for k, v in SZ.items():
        if k.startswith("wd|"): qs.update(v)
    return qs


def wikidane(N, WD, S):
    E = wczytaj("encje.json")
    qs = [q for q in wszystkie_q(N, WD, S) if q not in E or "lab" not in E[q]]
    log(f"[wikidane] {len(qs)} encji")
    for i in range(0, len(qs), 50):
        d = api("www.wikidata", action="wbgetentities", ids="|".join(qs[i:i + 50]), props="claims|labels|aliases|sitelinks")
        for q, e in (d or {}).get("entities", {}).items():
            cl = e.get("claims", {})
            def wart(p):
                o = []
                for c in cl.get(p, []):
                    v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
                    if isinstance(v, dict) and "id" in v: v = v["id"]
                    if v is not None and c.get("rank") != "deprecated": o.append(v)
                return o
            et = sorted({l["value"] for l in e.get("labels", {}).values()} | {a["value"] for al in e.get("aliases", {}).values() for a in al})
            E[q] = {"lab": {j: l["value"] for j, l in e.get("labels", {}).items()}, "p17": wart("P17"), "p31": wart("P31"), "p154": wart("P154"), "et": et[:80],
                    "sl": {k: v["title"] for k, v in e.get("sitelinks", {}).items() if k.endswith("wiki") and k not in ("commonswiki", "specieswiki")}}
        if i % 500 == 0:
            zapisz("encje.json", E); log(f"  {i}/{len(qs)}")
    zapisz("encje.json", E)
    kraje_wd({k for e in E.values() for k in e["p17"]})


PILKA = {"Q476028", "Q103229495", "Q15944511"}
KOBIECE = re.compile(r"women|kobie|femen|frauen|ladies|fémin|dames|damer|dam\b|naiset|ženy|žensk|femminil", re.I)


def pilkarski(q: str, E: dict, S: dict) -> bool:
    """Klub piłkarski (męski): P31 = klub piłkarski albo artykuł en.wikipedii z infoboksem klubu; bez drużyn kobiecych."""
    e = E.get(q)
    if not e:
        return False
    t = e.get("sl", {}).get("enwiki")
    if KOBIECE.search(" ".join([t or ""] + list((e.get("lab") or {}).values())[:5])):
        return False
    return bool(set(e["p31"]) & PILKA) or bool(t and (S.get(t) or {}).get("klub"))


def rozstrzygnij(N, WD, S, R):
    E = wczytaj("encje.json"); K = wczytaj("kraje.json"); SZ = wczytaj("szukaj.json"); SP = wczytaj("strony_pl.json")
    # artykuły en kandydatów z Wikidanych (infoboks klubu) — dociągane partiami po 40
    poN = {w["n"]: w for w in N}
    brak = sorted({E[q]["sl"]["enwiki"] for kk, v in SZ.items() if kk.startswith("wd|") and kk.split("|", 2)[2] in poN for q in v
                   if q in E and E[q].get("sl", {}).get("enwiki") and E[q]["sl"]["enwiki"] not in S and not set(E[q]["p31"]) & PILKA
                   and tok_ok(kk.split("|", 2)[2], E[q]["et"] + [E[q]["sl"]["enwiki"]])
                   and zgodny_kraj(poN[kk.split("|", 2)[2]]["kraje"], E[q]["p17"], K) is not False})
    for i in range(0, len(brak), 400):
        S.update(strony("en", brak[i:i + 400])); zapisz("strony_en.json", S); log(f"[rozstrzygnij] strony kandydatów {min(i + 400, len(brak))}/{len(brak)}")
    stat = {}
    # R uzupełniany (partie --tylko nie kasują wcześniejszych rozstrzygnięć)
    for w in N:
        n = w["n"]; hint = w["kraje"]; rez = rezerwa(n)
        if (R.get(n) or {}).get("zr") == "reczne":  # wpis z reczne.py (artykuł wskazany i sprawdzony ręcznie) — nie nadpisujemy
            continue
        wybor = None; powod = ""
        def ocen(q, zr, tytul, etyk_dod=()):
            e = E.get(q)
            if not e: return None, "brak encji"
            if "Q476028" not in e["p31"] and not set(e["p31"]) & {"Q103229495", "Q15944511", "Q1194951", "Q847017", "Q20639856", "Q4498974", "Q17270000",
                                                                  "Q28140340", "Q1478437", "Q6979593", "Q13393265", "Q17156793"}:
                # nie klub piłkarski wg Wikidanych — ale infoboks klubu jest; dopuszczamy, gdy kraj się zgadza
                pass
            kz = zgodny_kraj(hint, e["p17"], K)
            et = list(e["et"]) + [tytul] + list(etyk_dod)
            return {"q": q, "tytul": tytul, "zr": zr, "kraj": kz, "tok": tok_ok(n, et), "dokl": dokladny(n, et)}, ""
        for t, zr in kandydaci(w, WD):
            s = S.get(t)
            if not s or not s.get("klub") or not s.get("q"):
                continue
            o, _ = ocen(s["q"], zr, s["tytul"])
            if not o: continue
            if zr.startswith("art"):
                wybor = o; break  # artykuł wskazany wprost w danych
            if zr == "wikidane" and o["kraj"] is not False and (o["tok"] or o["dokl"]):
                wybor = o; break
            if zr.startswith("tytul") and o["kraj"] is not False and o["tok"] and (o["kraj"] or o["dokl"]):
                wybor = o; break
        if not wybor:
            for wiki, SS in (("en", S), ("pl", SP), ("wd", None)):
                kand = []
                if wiki == "wd":
                    lista = []
                    for kk, v in SZ.items():
                        if kk.startswith("wd|") and kk.split("|", 2)[2] == n:
                            lista += [(q, E.get(q, {}).get("sl", {}).get("enwiki") or (E.get(q, {}).get("lab", {}) or {}).get("en") or q) for q in v]
                else:
                    lista = [((SS.get(t) or {}).get("q"), t) for t in SZ.get(f"{wiki}|{n}", []) if (SS.get(t) or {}).get("klub")]
                for q, t in dict.fromkeys(lista):
                    if not q: continue
                    if wiki == "wd" and not pilkarski(q, E, S):
                        continue
                    o, _ = ocen(q, f"szukaj-{wiki}", t)
                    if o and o["tok"] and o["kraj"] is not False and (o["kraj"] or o["dokl"]):
                        kand.append(o)
                if len({o["q"] for o in kand}) > 1:  # niejednoznaczność: najpierw klub piłkarski (P31), pierwsza drużyna
                    pil = [o for o in kand if "Q476028" in E.get(o["q"], {}).get("p31", [])]
                    kand = pil or kand
                    if not rez:
                        kand = [o for o in kand if not rezerwa(o["tytul"]) and not re.search(r"Academy|Youth|U-?\d\d|Women|Ladies|Femenino|Féminin|Frauen", o["tytul"])] or kand
                qs = {o["q"] for o in kand}
                if len(qs) == 1:
                    wybor = kand[0]
                elif len(qs) > 1:
                    d = [o for o in kand if o["dokl"]]
                    if len({o["q"] for o in d}) == 1: wybor = d[0]
                    else: powod = f"niejednoznaczne ({wiki}): " + ", ".join(sorted({o['tytul'] for o in kand})[:4])
                if wybor: break
        if wybor:
            wybor["rez"] = rez; R[n] = wybor
            stat[wybor["zr"]] = stat.get(wybor["zr"], 0) + 1
        else:
            R[n] = {"brak": powod or "nie znaleziono artykułu klubu piłkarskiego (en/pl) zgodnego z krajem i nazwą"}
            stat["brak"] = stat.get("brak", 0) + 1
    zapisz("rozw.json", R)
    log(f"[rozstrzygnij] {stat}")


def logo():
    """Q → plik logo: infoboks en → P154 → infoboks wiki języka kraju / pl."""
    R = wczytaj("rozw.json"); E = wczytaj("encje.json"); S = wczytaj("strony_en.json"); L = wczytaj("logo.json")
    N = {w["n"]: w for w in json.load(open(os.path.join(DANE, "nazwy.json")))}
    poQ = {}
    for n, r in R.items():
        if r.get("q"): poQ.setdefault(r["q"], set()).update(N.get(n, {}).get("kraje", []))
    # en: strony już mamy (sekcja 0) — tytuł enwiki z sitelinks
    brak_en = []
    for q in poQ:
        if q in L: continue
        e = E.get(q, {}); t = e.get("sl", {}).get("enwiki")
        if t and t not in S: brak_en.append(t)
    for i in range(0, len(brak_en), 400):
        S.update(strony("en", brak_en[i:i + 400])); zapisz("strony_en.json", S)
    lok = {}
    for q, hint in poQ.items():
        if q in L: continue
        e = E.get(q, {}); t = e.get("sl", {}).get("enwiki")
        s = S.get(t) if t else None
        if s and s.get("plik"):
            L[q] = {"plik": s["plik"], "wiki": "en", "art": s["tytul"]}; continue
        if e.get("p154"):
            L[q] = {"plik": e["p154"][0], "wiki": "commons", "art": f"wikidata:{q}"}; continue
        jez = [JEZYK.get(h.upper()) for h in hint if JEZYK.get(h.upper())]
        for j in dict.fromkeys(jez + ["pl", "de", "es", "it", "fr", "pt"]):
            if e.get("sl", {}).get(f"{j}wiki"):
                lok.setdefault(j, []).append((q, e["sl"][f"{j}wiki"]))
    for j, lst in lok.items():
        tyt = [t for q, t in lst if q not in L]
        log(f"[logo] {j}.wikipedia: {len(tyt)} artykułów")
        for i in range(0, len(tyt), 40):
            d = api(f"{j}.wikipedia", action="query", titles="|".join(tyt[i:i + 40]), redirects="1", prop="revisions", rvprop="content", rvslots="main",
                    rvsection="0")
            pages = {p["title"]: p for p in (d or {}).get("query", {}).get("pages", [])}
            red = {r["from"]: r["to"] for r in (d or {}).get("query", {}).get("redirects", [])}
            for q, t in lst[i:i + 40]:
                if q in L: continue
                p = pages.get(red.get(t, t))
                if not p: continue
                tekst = (p.get("revisions") or [{}])[0].get("slots", {}).get("main", {}).get("content", "")
                f = plik_z_infoboksu(wikitekst_infoboksu(tekst))
                if f: L[q] = {"plik": f, "wiki": j, "art": f"{j}:{p['title']}"}
        zapisz("logo.json", L)
    zapisz("logo.json", L)
    log(f"[logo] klubów z logo {sum(1 for q in poQ if q in L)}/{len(poQ)}")


STD = (120, 250, 330, 500)


def adresy(v: dict) -> list[str]:
    """Adresy do pobrania: miniatura z thumb.wikimedia.org (render SVG / zmniejszenie po stronie Wikimedia — upload.wikimedia.org
    odmawia (429) oryginałów spoza pamięci podręcznej), potem oryginał."""
    czysty = lambda u: re.sub(r"\?utm_[^#]*$", "", u or "")
    org = czysty(v["url"]); th = czysty(v.get("thumb"))
    w = []
    if "/thumb/" in th:
        w.append(th)
    else:
        m = re.match(r"https://upload\.wikimedia\.org/(wikipedia/[^/]+)/([0-9a-f])/([0-9a-f]{2})/(.+)$", org)
        sz = [s for s in STD if s < (v.get("w") or 0)]
        if m and sz:
            nazwa = m.group(4); ext = ".png" if nazwa.lower().endswith((".svg", ".tif", ".tiff")) else ""
            w.append(f"https://thumb.wikimedia.org/{m.group(1)}/thumb/{m.group(2)}/{m.group(3)}/{nazwa}/{sz[-1]}px-{nazwa}{ext}")
    w.append(org)
    return w


def pliki():
    """Informacje o plikach (url, licencja) i pobranie oryginału / miniatury (SVG — oryginał, renderujemy sami)."""
    L = wczytaj("logo.json"); I = wczytaj("pliki.json")
    pw = {}
    for q, l in L.items():
        k = f"{l['wiki']}|{l['plik']}"
        if k not in I: pw.setdefault(l["wiki"], []).append(l["plik"])
    for wiki, lst in pw.items():
        host = "commons.wikimedia" if wiki == "commons" else f"{wiki}.wikipedia"
        lst = list(dict.fromkeys(lst))
        for i in range(0, len(lst), 40):
            part = lst[i:i + 40]
            d = api(host, action="query", titles="|".join("File:" + p for p in part), prop="imageinfo", iiprop="url|size|mime|extmetadata",
                    iiurlwidth="500", iiextmetadatafilter="LicenseShortName|NonFree|Artist|UsageTerms")
            q = (d or {}).get("query", {})
            norm = {x["to"]: x["from"] for x in q.get("normalized", [])}
            for p in q.get("pages", []):
                ii = (p.get("imageinfo") or [None])[0]
                orig = norm.get(p["title"], p["title"])[5:]
                em = (ii or {}).get("extmetadata"); em = em if isinstance(em, dict) else {}  # bywa [] zamiast {}
                I[f"{wiki}|{orig}"] = None if not ii else {
                    "url": ii["url"], "thumb": ii.get("thumburl"), "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
                    "opis": ii.get("descriptionurl"),
                    "licencja": (em.get("LicenseShortName") or {}).get("value", ""),
                    "nonfree": (em.get("NonFree") or {}).get("value", "")}
            zapisz("pliki.json", I)
    os.makedirs(os.path.join(DANE, "pliki"), exist_ok=True)
    ile = 0
    for k, v in I.items():
        if not v: continue
        b = None
        for url in adresy(v):
            v["pobrany"] = url
            b = pobierz(url, "plik")
            if b: break
        if b:
            ile += 1
        if ile % 200 == 0:
            log(f"[pliki] {ile}")
    zapisz("pliki.json", I)
    log(f"[pliki] pobrane {ile}")


if __name__ == "__main__":
    main()
