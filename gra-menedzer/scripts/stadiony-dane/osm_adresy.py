#!/usr/bin/env python3
"""Nazwa i adres stadionu z OpenStreetMap (addr:*, name) dla klubów, którym ich brakuje — BEZ SIECI, z kafli danych
sportowych pipeline'u (scripts/stadiony/.cache/kafle: boiska, stadiony, ośrodki sportowe z pełnymi znacznikami).

  python3 -I scripts/stadiony-dane/osm_adresy.py <braki.json z tester.ts --braki> <katalog_roboczy>

Tylko obiekty klubu o PEWNEJ identyfikacji w scripts/stadiony/dane/obiekty.json (typ z TYPY_PEWNE: znaleziony po adresie,
nazwie, obiekcie z danych gry, jedyne boisko wsi…; bez przybliżonych, „z profilu”, rezerw dziedziczących i miejscowości
zgadywanych). Obiekt = boisko klubu (id OSM) + obejmujący je leisure=stadium/sports_centre (środek boiska w obrysie).
- adres: addr:street/addr:place + addr:housenumber (+ addr:postcode, addr:city) z boiska albo obejmującego obiektu;
  miejscowość adresu musi być miejscowością klubu albo leżeć ≤ 3 km od obiektu (zawsze tak jest — to jego adres);
- nazwa stadionu: name obejmującego stadionu/ośrodka albo boiska, gdy wygląda na nazwę obiektu (stadion, arena, boisko
  klubu, ośrodek…) — bez nazw ogólnych („Orlik”, „boisko”, „Moje Boisko – Orlik 2012”).
Wynik: <katalog>/propozycje.json (format scal.py: pole → {v, zr}); zr = adres obiektu w openstreetmap.org (tylko komentarz).
"""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "stadiony"))
import lokalizacja, siec  # noqa: E402

TYPY_PEWNE = {"adres", "adres2", "adres_boisko", "obiekt", "obiekt2", "nazwa_osm", "nazwa_osm2", "abceo+osm", "klub",
              "stadion_w_miejscowosci", "boisko_miejscowosci", "ulica_osm", "miejscowosc_adresu_osm", "boisko_pelnowymiarowe",
              "boisko_obok_profilu", "wspolny_obiekt"}
OGOLNE = re.compile(r"^(boisko|boiska|orlik|moje boisko|stadion|plac|pitch|kompleks boisk|boisko (piłkarskie|sportowe|trawiaste|główne|treningowe|wielofunkcyjne|ze sztuczną nawierzchnią|pełnowymiarowe))\b.{0,25}$|orlik|szkoł|szkol|przedszkol|plac zabaw", re.I)
NAZWA_OBIEKTU = re.compile(r"stadion|arena|ośrod|osir|mosir|gosir|centrum sport|kompleks sport|park sport|boisko\s+\S*\s*(ks|lks|gks|mks|klubu|im\.)|im\.", re.I)


def w_wielokacie(p, pier):
    x, y = p; w = False
    for i in range(len(pier)):
        (y1, x1), (y2, x2) = pier[i], pier[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: w = not w
    return w


def pierscienie(e):
    if e["type"] == "way": return [[(g["lat"], g["lon"]) for g in e.get("geometry") or [] if g]]
    if e["type"] == "relation":
        return [[(g["lat"], g["lon"]) for g in m.get("geometry") or [] if g] for m in e.get("members", []) if m.get("role", "outer") in ("outer", "")]
    return []


def adres(t):
    ul = t.get("addr:street") or t.get("addr:place"); nr = t.get("addr:housenumber")
    if not ul: return None
    m = t.get("addr:city") or (t.get("addr:place") if not t.get("addr:street") else None)
    czesci = [f"{'ul. ' if t.get('addr:street') and not re.match(r'(?i)(ul\.|al\.|aleja|plac|pl\.|os\.|osiedle|rondo|skwer)', ul) else ''}{ul}{' ' + nr if nr else ''}"]
    kod = t.get("addr:postcode")
    if m and m != ul: czesci.append(" ".join(x for x in (kod if kod and re.match(r"^\d\d-\d\d\d$", kod) else None, m) if x))
    return ", ".join(c for c in czesci if c) if nr or t.get("addr:street") else None


KLUBOWA = re.compile(r"\b(l?ks|gks|mks|uks|gts|kks|lzs|wks|klub|club|fc|ap)\b", re.I)
PREF = re.compile(r"^(l?ks|gks|mks|uks|gts|kks|lzs|wks|ts|ap|ks|ss|fc|luks|mlks|glks|ulks|gls|kp|sks|mkp|ckp)\b\.?\s*", re.I)


OGOLNE_SLOWA = set("stadion stadiony piłkarski piłkarskie sportowy sportowe sportowa ośrodek ośrodka boisko boiska wielofunkcyjne i w z im "
                   "miejski miejskie gminny gminne gminy miasta sportu rekreacji kompleks centrum park arena główne trawiaste".split())


def wyrazy_klubu(nazwa, miasto):
    """Wyróżniające słowa nazwy klubu (bez skrótów, numerów drużyn i nazwy miejscowości), np. „Dunajec”."""
    m = {lokalizacja.norm(x) for x in re.split(r"[\s-]+", miasto or "") if x}
    return {lokalizacja.norm(x) for x in re.split(r"[\s\-/\"„”]+", PREF.sub("", nazwa)) if len(x) > 2 and lokalizacja.norm(x) not in m and not re.match(r"^(II|III|IV|\d+)$", x)}


def main():
    braki, K = sys.argv[1], sys.argv[2]; os.makedirs(K, exist_ok=True)
    ob = json.load(open(os.path.join(TU, "..", "stadiony", "dane", "obiekty.json"), encoding="utf-8"))
    wyn, ile = {}, {"stadion": 0, "adres": 0, "pewne_obiekty": 0}
    for b in json.load(open(braki, encoding="utf-8")):
        if not ({"stadion", "adres"} & set(b["brak"])) or re.search(r"\s(II|III|IV)(\s|$)", b["nazwa"]): continue  # rezerwy — nie wiadomo, gdzie grają
        o = ob.get(b["nazwa"]) or {}
        if o.get("typ") not in TYPY_PEWNE or o.get("przyblizony") or o.get("profil") or o.get("dziedziczy") or not o.get("boisko"): continue
        ile["pewne_obiekty"] += 1
        osm = str(o["boisko"].get("osm")); lat, lon = o["lat"], o["lon"]
        s, w, n, e = siec.bbox(lat, lon, 7000)
        el = lokalizacja.elementy_obszaru(s, w, n, e) or []
        boisko = next((x for x in el if str(x["id"]) == osm and x["type"] in ("way", "relation")), None)
        if not boisko: continue
        pb = pierscienie(boisko)[0] if pierscienie(boisko) else []
        if not pb: continue
        c = (sum(a for a, _ in pb) / len(pb), sum(b_ for _, b_ in pb) / len(pb))
        obejm = [x for x in el if x.get("tags", {}).get("leisure") in ("stadium", "sports_centre") and any(len(r) > 2 and w_wielokacie((c[1], c[0]), r) for r in pierscienie(x))]
        obejm.sort(key=lambda x: x["tags"].get("leisure") != "stadium")
        # obiekt podpisany nazwą INNEGO klubu (np. „LKS Dunajec Zbylitowska Góra” dla Dunajca Mikołajowice z innej wsi) — pomijamy
        wk = wyrazy_klubu(b["nazwa"], b["miasto"]); nazwy = [(x.get("tags", {}).get("name") or "") for x in [boisko] + obejm]
        if any(KLUBOWA.search(nm) and not (wk & {lokalizacja.norm(t) for t in re.split(r"[\s\-/\"„”,.]+", nm)}) for nm in nazwy if nm): continue
        if any(KLUBOWA.search(nm) for nm in nazwy) and lokalizacja.norm(b["miasto"].split()[0]) not in lokalizacja.norm(" ".join(nazwy)) and not wk: continue
        # obiekt musi leżeć W miejscowości klubu: najbliższy węzeł place to ona, albo (miasto) dzielnica, a miasto ≤ 7 km
        miejsca = [(lokalizacja.odl(c[0], c[1], x["lat"], x["lon"]), x["tags"]["place"], lokalizacja.norm(x["tags"]["name"])) for x in el
                   if x["type"] == "node" and x.get("tags", {}).get("place") in ("city", "town", "village", "hamlet", "suburb", "quarter", "neighbourhood", "isolated_dwelling") and x["tags"].get("name")]
        if not miejsca: continue
        miejsca.sort(); nm_k = lokalizacja.norm(b["miasto"])
        if not (miejsca[0][2] == nm_k or miejsca[0][1] in ("suburb", "quarter", "neighbourhood") and any(m[2] == nm_k and m[1] in ("city", "town") for m in miejsca)): continue
        url = lambda x: f"https://www.openstreetmap.org/{x['type']}/{x['id']}"
        prop = {}
        if "adres" in b["brak"]:
            for x in [boisko] + obejm:
                a = adres(x.get("tags", {}))
                if a: prop["adres"] = {"v": a, "zr": url(x)}; break
        if "stadion" in b["brak"]:
            for x in obejm + [boisko]:
                nm = (x.get("tags", {}).get("name") or "").strip()
                wl = [t for t in re.split(r"[\s\-\"„”,.()]+", nm.lower()) if t]
                if nm and len(nm) >= 6 and not OGOLNE.search(nm) and NAZWA_OBIEKTU.search(nm) and any(t not in OGOLNE_SLOWA for t in wl):
                    prop["stadion"] = {"v": nm, "zr": url(x)}; break
        if prop:
            wyn[b["nazwa"]] = {"woj": b["woj"], **prop}
            for p in prop: ile[p] += 1
    json.dump(wyn, open(os.path.join(K, "propozycje.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("OSM addr/name:", ile, "→", os.path.join(K, "propozycje.json"))


if __name__ == "__main__":
    main()
