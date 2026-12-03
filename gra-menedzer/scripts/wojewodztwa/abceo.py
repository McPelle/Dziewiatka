#!/usr/bin/env python3
"""Dodatkowy etap „abceo” (nie zmienia rdzenia generuj.py) — katalog klubów futbolowe.abceo.pl (publiczny, robots.txt: Allow /):
karta klubu podaje miejscowość/gminę/powiat, rok założenia, barwy (opis), stadion z liczbą miejsc i adresem, położenie
stadionu (znacznik mapy OSM) i herb klubu (PNG z przezroczystością, do ~230 px).

  python3 scripts/wojewodztwa/abceo.py --woj lubelskie            # pobierz: dane/<woj>/abceo.json (województwo → powiaty → gminy → kluby)
  python3 scripts/wojewodztwa/abceo.py --woj lubelskie --scal     # „model+”: rok, barwy, pojemność — TYLKO braki (po minut90.py --scal)
  python3 scripts/wojewodztwa/abceo.py --woj lubelskie --herby    # herby klubów bez herbu (zaślepka/brak) — ten sam proces co etap „herby”
  python3 scripts/wojewodztwa/abceo.py --woj lubelskie --stadiony # obiekty bez lokalizacji (scripts/stadiony/dane/status.json):
                                                                  # znacznik stadionu → najbliższe boisko piłkarskie OSM (≤ 250 m)

Kolejność: po `model` → `minut90.py --scal` → `abceo.py --scal` → `kontrola.py` → `ts`. Źródła o wyższej wiarygodności (Wikipedia,
protokoły i karty obiektów regiowyniki.pl, europlan, 90minut) mają pierwszeństwo — abceo uzupełnia wyłącznie puste pola i każde
pole dostaje adres karty w polu `…Z`. Dopasowanie: nazwa drużyny (słowa bez form prawnych, rezerwy „II/III” osobno — dane
pierwszej drużyny dziedziczą rezerwy) ORAZ miejscowość klubu = miejscowość/gmina karty (albo występuje w nazwie). Tylko
jednoznaczne pary. Zasady przeglądu (bez zgadywania): rok 1880–2026, pojemność 50–60 000 i nie większa niż 3× wartość
typowa dla szczebla, barwy tylko gdy opis daje ≥ 2 kolory; herb tylko gdy plik nie jest wspólny dla kilku klubów.
Uczciwy User-Agent, odstęp 0,6 s, pamięć podręczna (dane/<woj>/cache).
"""
import argparse, html, json, os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, ODSTEP, katalog_woj, konfig, log, norm, pobierz, wczytaj_json, zapisz_json

B = "https://futbolowe.abceo.pl"
ODSTEP["futbolowe.abceo.pl"] = 0.6
SLUG_WOJ = {"dolnośląskie": "dolnoslaskie", "kujawsko-pomorskie": "kujawsko-pomorskie", "lubelskie": "lubelskie", "lubuskie": "lubuskie",
            "łódzkie": "lodzkie", "małopolskie": "malopolskie", "mazowieckie": "mazowieckie", "opolskie": "opolskie", "podkarpackie": "podkarpackie",
            "podlaskie": "podlaskie", "pomorskie": "pomorskie", "śląskie": "slaskie", "świętokrzyskie": "swietokrzyskie",
            "warmińsko-mazurskie": "warminsko-mazurskie", "wielkopolskie": "wielkopolskie", "zachodniopomorskie": "zachodniopomorskie"}
PREF = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "zks", "oks", "pks", "wks",
        "cks", "kks", "ulks", "mgks", "klub", "sportowy", "ogks", "mgls", "gminny", "ludowy", "aks", "kts", "gkp", "sp", "ksp", "umks", "gluks",
        "mluks", "glzs", "lmks", "mkp", "kkp", "spkis", "scs", "gmina", "gminy"}
REZ = re.compile(r"\s+(II|III|IV)(?=\s|$)")
TYP_POJ = {"IV": 3000, "V": 2000, "OKR": 1500, "A": 1000, "B": 800, "C": 600}


def tok(n):
    n = re.sub(r"\([^)]*\)", " ", n)
    n = re.sub(r"\b(18|19|20)\d\d\b", " ", n)
    return {t for t in norm(n).replace("/", " ").replace("-", " ").split() if t not in PREF}


def karta(slug, c):
    url = f"{B}/klub/{slug}"
    t = pobierz(url, c)
    if not t:
        return None
    o = {"slug": slug, "url": url}
    j = re.search(r'"@type":"SportsTeam","name":"([^"]+)".*?"addressLocality":"([^"]*)"', t)
    if j:
        o["nazwa"], o["miejscowosc"] = html.unescape(j.group(1)), html.unescape(j.group(2))
    for pole, klucz in (("Powiat", "powiat"), ("Gmina", "gmina")):
        m = re.search(r"<dt>" + pole + r"</dt>\s*<dd>(?:<a[^>]*>)?([^<]+)", t)
        if m:
            o[klucz] = html.unescape(m.group(1)).strip()
    m = re.search(r"<dt>Rok założenia</dt><dd>([^<]+)</dd>", t)
    if m:
        r = re.search(r"\b(18[89]\d|19\d\d|20[0-2]\d)\b", m.group(1))
        if r and 1880 <= int(r.group(1)) <= 2026:
            o["rok"] = int(r.group(1)); o["rokOpis"] = m.group(1).strip()
    m = re.search(r"<dt>Barwy</dt><dd>([^<]+)</dd>", t)
    if m:
        o["barwy"] = html.unescape(m.group(1)).strip()
    m = re.search(r"<dt>Stadion</dt>\s*<dd>(.*?)</dd>", t, re.S)
    if m:
        s = m.group(1)
        adr = re.search(r'class="stadium-address">([^<]+)<', s)
        if adr:
            o["adresStadionu"] = html.unescape(adr.group(1)).strip()
        s = re.sub(r"<[^>]+>.*", "", s, flags=re.S)
        p = re.search(r"\(([\d  .]+)\s*miejsc", s)
        if p:
            v = int(re.sub(r"\D", "", p.group(1)) or 0)
            if 50 <= v <= 60000:
                o["pojemnosc"] = v
        o["stadion"] = re.sub(r"\s*\([^)]*\)\s*$", "", html.unescape(re.sub(r"\s+", " ", s)).strip())
    m = re.search(r"marker=([\d.]+)%2C([\d.]+)", t)
    if m:
        o["lat"], o["lon"] = float(m.group(1)), float(m.group(2))
    if f"/images/kluby/thumb/{slug}." in t:
        e = re.search(r"/images/kluby/thumb/" + re.escape(slug) + r"\.(\w+)", t).group(1)
        o["herb"] = f"{B}/images/kluby/{slug}.{e}"
    lg = re.search(r"·\s*([^<(]+?)\s*\((20\d\d-20\d\d)\)", re.sub(r"<[^>]+>", " ", t))
    if lg:
        o["liga"] = re.sub(r"\s+", " ", lg.group(1)).strip(); o["sezonLigi"] = lg.group(2)
    return o


def pobierz_wszystko(woj):
    d = katalog_woj(woj); c = os.path.join(d, "cache")
    ws = SLUG_WOJ[konfig(woj)["woj"]]
    t = pobierz(f"{B}/wojewodztwo/{ws}", c) or ""
    powiaty = sorted(set(re.findall(r'href="/powiat/([^"]+)"', t)))
    gminy = set()
    for p in powiaty:
        gminy |= set(re.findall(r'href="/gmina/([^"]+)"', pobierz(f"{B}/powiat/{p}", c) or ""))
    kluby = set()
    for g in sorted(gminy):
        kluby |= set(re.findall(r'href="/klub/([^"]+)"', pobierz(f"{B}/gmina/{g}", c) or ""))
    out = {}
    for s in sorted(kluby):
        k = karta(s, c)
        if k:
            out[s] = k
    zapisz_json(os.path.join(d, "abceo.json"), out)
    log(f"abceo: {len(powiaty)} powiatów, {len(gminy)} gmin, {len(out)} klubów; rok {sum(1 for x in out.values() if x.get('rok'))}, "
        f"barwy {sum(1 for x in out.values() if x.get('barwy'))}, pojemność {sum(1 for x in out.values() if x.get('pojemnosc'))}, "
        f"herb {sum(1 for x in out.values() if x.get('herb'))}, położenie {sum(1 for x in out.values() if x.get('lat'))}")


def pary(woj):
    """id drużyny (model) → karta abceo; tylko jednoznaczne pary (nazwa + miejscowość)."""
    d = katalog_woj(woj)
    m = wczytaj_json(os.path.join(d, "model.json")); ab = wczytaj_json(os.path.join(d, "abceo.json"), {})
    kart = list(ab.values())
    out = {}
    for fid, k in m["kluby"].items():
        rdzen = REZ.sub("", k["nazwaZrodlo"]); tn = tok(rdzen)
        if not tn:
            continue
        miasta = {norm(x) for x in (k.get("miasto"), ) if x}
        kand = []
        for a in kart:
            if REZ.search(a.get("nazwa", "")):
                continue
            ta = tok(a.get("nazwa", ""))
            if not ta:
                continue
            msc = {norm(a.get("miejscowosc", "")), norm(a.get("gmina", ""))}
            zgodne_miasto = bool(miasta & msc) or any(norm(x) in norm(rdzen) for x in msc if x)
            if not zgodne_miasto:
                continue
            # część nazwy poza miejscowością („Cisowianka” vs „KS”) musi się pokrywać — sama miejscowość to za mało
            mt = set().union(*(tok(x) for x in (k.get("miasto") or "", a.get("miejscowosc", ""), a.get("gmina", "")) if x))
            if tn != ta and not ((tn - mt) & (ta - mt)):
                continue
            j = len(tn & ta) / len(tn | ta)
            if tn == ta or (min(len(tn), len(ta)) >= 1 and (tn <= ta or ta <= tn) and len(tn & ta) >= 1 and j >= 0.6):
                kand.append((j, a))
        if not kand:
            continue
        kand.sort(key=lambda x: -x[0])
        if len(kand) > 1 and kand[0][0] == kand[1][0]:
            continue  # niejednoznaczne
        out[fid] = {"karta": kand[0][1], "pierwsza": rdzen == k["nazwaZrodlo"], "dopasowanie": round(kand[0][0], 2)}
    # jedna karta → jedna drużyna (pierwsza); rezerwy dziedziczą w scal()
    uzyte = Counter(v["karta"]["slug"] for v in out.values() if v["pierwsza"])
    return {f: v for f, v in out.items() if uzyte[v["karta"]["slug"]] <= 1}


def scal(woj):
    from generuj import barwy_z_opisu
    d = katalog_woj(woj)
    m = wczytaj_json(os.path.join(d, "model.json"))
    p = pary(woj)
    kat = {fid: l["kat"] for l in m["ligi"].values() for fid in l["druzyny"]}
    licz = Counter()
    for fid, v in p.items():
        c, a = m["kluby"][fid], v["karta"]
        if not v["pierwsza"]:
            continue
        u = a["url"]
        rn = re.search(r"\b(18[89]\d|19\d\d|20[0-2]\d)\b", c["nazwaZrodlo"])  # rok w nazwie („OKS 1926”) — reaktywacja ≠ założenie
        if not c.get("rok") and a.get("rok") and (not rn or int(rn.group(1)) == a["rok"]):
            c["rok"] = a["rok"]; c["rokZ"] = f"futbolowe.abceo.pl: {u} („Rok założenia: {a.get('rokOpis', a['rok'])}”)"; licz["rok"] += 1
        if not c.get("barwy") and a.get("barwy") and barwy_z_opisu(a["barwy"]):
            c["barwy"] = barwy_z_opisu(a["barwy"]); c["barwyZ"] = f"futbolowe.abceo.pl: {u} („{a['barwy']}”; odcienie przybliżone wg opisu)"; licz["barwy"] += 1
        typ = TYP_POJ.get(kat.get(fid), 1500)
        # pojemność tylko dla TEGO SAMEGO obiektu: ulica z protokołu meczu (regiowyniki) występuje w adresie stadionu na karcie
        ul = [w for w in tok((c.get("adres") or "").split(",")[0]) if len(w) >= 4 and not w.isdigit()]
        ten_obiekt = bool(ul) and all(w in tok(a.get("adresStadionu", "")) for w in ul)
        if not c.get("pojemnosc") and a.get("pojemnosc") and a["pojemnosc"] <= 3 * typ and ten_obiekt:
            c["pojemnosc"] = a["pojemnosc"]; c["pojemnoscZ"] = f"futbolowe.abceo.pl: {u} („{a.get('stadion', '')} ({a['pojemnosc']} miejsc)”)"; licz["pojemnosc"] += 1
    po = {c["nazwaZrodlo"]: c for c in m["kluby"].values()}
    for c in m["kluby"].values():
        b = REZ.sub("", c["nazwaZrodlo"])
        if b != c["nazwaZrodlo"] and po.get(b):
            for pole in ("rok", "barwy"):
                if po[b].get(pole) and not c.get(pole):
                    c[pole] = po[b][pole]
                    if po[b].get(pole + "Z"):
                        c[pole + "Z"] = po[b][pole + "Z"]
    m.setdefault("model+abceo", {})
    m["model+abceo"] = {"zrodlo": "futbolowe.abceo.pl (karty klubów)", "par": len(p), "uzupelniono": dict(licz)}
    zapisz_json(os.path.join(d, "model.json"), m)
    log(f"model+ (abceo): par {len(p)}/{len(m['kluby'])}, uzupełniono {dict(licz)}")


def herby(woj):
    import hashlib
    import herby as herbylib
    d = katalog_woj(woj); c = os.path.join(d, "cache")
    hw = wczytaj_json(os.path.join(d, "herby.json"), {}); kl = wczytaj_json(os.path.join(d, "kluby.json"))
    p = pary(woj)
    # pliki herbów abceo wspólne dla kilku kart (zaślepki) — odrzucane
    md = Counter()
    pobrane = {}
    for fid, v in p.items():
        u = v["karta"].get("herb")
        if not v["pierwsza"]:
            continue  # rezerwy dziedziczą herb pierwszej drużyny (ui/Herb.tsx)
        if u and hw.get(fid, {}).get("status") in ("zaslepka", "brak", None):
            b = pobierz(u, c, binarny=True)
            if b and len(b) > 500:
                pobrane[fid] = (u, b); md[hashlib.md5(b).hexdigest()] += 1
    n = 0
    for fid, (u, b) in pobrane.items():
        if md[hashlib.md5(b).hexdigest()] > 1:
            continue
        try:
            im = herbylib.wytnij(b)
        except Exception:
            im = None
        if im is None:
            continue
        plik = os.path.join(GRA, "assets/herby", f"{fid}.png")
        herbylib.zapisz(im, plik)
        a = p[fid]["karta"]
        hw[fid] = {"status": "nowy", "klucz": fid, "zrodlo": u, "zrodloTyp": "abceo", "strona": a["url"],
                   "opis": f"herb z karty klubu {a.get('nazwa', '')} ({a.get('miejscowosc', '')}) w katalogu futbolowe.abceo.pl",
                   "poprzednieZrodlo": (hw.get(fid) or {}).get("zrodlo"), "kolory": herbylib.dominujace(im)}
        n += 1
        log(f"  herb: {kl[fid]['nazwaZrodlo']} ← {u}")
    zapisz_json(os.path.join(d, "herby.json"), hw)
    log(f"herby (abceo): nowe {n}")


def stadiony(woj):
    """Kluby bez lokalizacji obiektu w pipeline'ie stadionów: położenie stadionu z karty → najbliższe boisko piłkarskie OSM
    (≤ 250 m; analiza obiektu jak w scripts/stadiony) → wpis w scripts/stadiony/dane/obiekty.json (typ „abceo+osm”).
    Pipeline stadionów (buduj.py --woj X --ponow) użyje go zamiast wyszukiwania Nominatim."""
    import math
    sys.path.insert(0, os.path.join(GRA, "scripts/stadiony"))
    import siec, analiza  # noqa: E402 — tylko import (bez zmian w pipeline'ie stadionów)
    d = katalog_woj(woj)
    m = wczytaj_json(os.path.join(d, "model.json"))
    p = pary(woj)
    st_p = os.path.join(GRA, "scripts/stadiony/dane/status.json"); ob_p = os.path.join(GRA, "scripts/stadiony/dane/obiekty.json")
    status = json.load(open(st_p, encoding="utf-8")); obiekty = json.load(open(ob_p, encoding="utf-8"))
    nazwy = {fid: c["nazwa"] for fid, c in m["kluby"].items()}
    po_rdz = {}
    for fid, v in p.items():
        po_rdz.setdefault(v["karta"]["slug"], v["karta"])
    nowe = {}
    for fid, c in m["kluby"].items():
        n = nazwy[fid]
        if status.get(n) == "ok" or "lat" in obiekty.get(n, {}):
            continue
        a = (p.get(fid) or {}).get("karta")
        if not a or "lat" not in a:
            continue
        # znacznik nie dalej niż 8 km od miejscowości klubu (inaczej to inny obiekt)
        if c.get("lat") and math.hypot((a["lat"] - c["lat"]) * 111, (a["lon"] - c["lon"]) * 70) > 8:
            continue
        mapa = siec.boiska_w_obszarze(a["lat"], a["lon"], 400)
        if not mapa:
            continue
        an = analiza.analiza_stadionu(a["lat"], a["lon"], mapa)
        if not an:
            continue
        nodes, ways, _ = mapa
        refs = ways[an["boisko"]["osm"]][0]; pts = [nodes[x][:2] for x in refs if x in nodes]
        if not pts:
            continue
        la, lo = sum(q[0] for q in pts) / len(pts), sum(q[1] for q in pts) / len(pts)
        if math.hypot((la - a["lat"]) * 111000, (lo - a["lon"]) * 70000) > 250:
            continue
        nowe[n] = {"lat": la, "lon": lo, "zapytanie": a["url"], "typ": "abceo+osm"}
        log(f"  {n}: boisko OSM {an['boisko']['osm']} ({la:.5f}, {lo:.5f})")
    if nowe:
        obiekty = json.load(open(ob_p, encoding="utf-8"))  # świeży odczyt (pipeline mógł zapisać w międzyczasie)
        for n, v in nowe.items():
            if "lat" not in obiekty.get(n, {}):
                obiekty[n] = {**obiekty.get(n, {}), **v}
        tmp = ob_p + ".tmp"
        json.dump(obiekty, open(tmp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True); os.replace(tmp, ob_p)
    log(f"stadiony (abceo): lokalizacje {len(nowe)} — uruchom: python3 scripts/stadiony/buduj.py --woj {konfig(woj)['woj']} --ponow")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", required=True)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--scal", action="store_true")
    g.add_argument("--herby", action="store_true")
    g.add_argument("--stadiony", action="store_true")
    g.add_argument("--pary", action="store_true", help="tylko wypisz dopasowania")
    a = ap.parse_args()
    if a.scal:
        scal(a.woj)
    elif a.herby:
        herby(a.woj)
    elif a.stadiony:
        stadiony(a.woj)
    elif a.pary:
        m = wczytaj_json(os.path.join(katalog_woj(a.woj), "model.json"))
        p = pary(a.woj)
        for fid, v in sorted(p.items(), key=lambda x: m["kluby"][x[0]]["nazwaZrodlo"]):
            print(f"{m['kluby'][fid]['nazwaZrodlo']:40s} ↔ {v['karta'].get('nazwa')} ({v['karta'].get('miejscowosc')}) {v['dopasowanie']}")
        print(len(p), "/", len(m["kluby"]))
    else:
        pobierz_wszystko(a.woj)


if __name__ == "__main__":
    main()
