"""Paczka P4, pkt 57b — data urodzenia (`urodzony`) i rok wpisu na listę FIFA (`fifaOd`) sędziów z list UEFA i FIFA (MŚ 2026)
z Wikidanych. NIC nie jest zgadywane: brak w Wikidanych / niejednoznaczne dopasowanie → null.

Źródło: query.wikidata.org (SPARQL, 1 zapytanie/s, ogólny User-Agent, pamięć podręczna .dane/):
  • osoby z zawodem „sędzia piłkarski” (P106 = Q859528) — etykiety i aliasy (łaciński zapis), obywatelstwo P27 / kraj w sporcie
    P1532 → kod FIFA kraju (P3441), data urodzenia P569 z dokładnością (dzień → RRRR-MM-DD, rok → RRRR),
  • `fifaOd`: rok z kwalifikatora „początek” (P580) przy stanowisku „sędzia FIFA” (P39 = Q20994440). Inne pola (np. ogólny
    „początek pracy” P2031) NIE są brane — nie mówią o liście FIFA.
Dopasowanie: kraj z listy = kraj osoby (Wielka Brytania ↔ ENG/SCO/WAL/NIR), wszystkie człony nazwiska i pierwsze imię
(bez znaków diakrytycznych) w etykiecie/aliasie, DOKŁADNIE jedna osoba; sprzeczne daty urodzenia → null.

  python3 -I scripts/paczka-p4/sedziowie_wd.py           # → scripts/paczka-p4/dane/sedziowie_wd.json + zapis do plików danych
"""
from __future__ import annotations

import json, os, re, sys, unicodedata

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "..", ".."))
sys.path.insert(0, KAT)
import siec  # noqa: E402

JEZ = "en,mul,pl,de,fr,es,it,pt,nl,tr,cs,sk,sl,hr,sr-el,sh,bs,hu,ro,sv,nb,da,fi,et,lv,lt,sq,mt,is,ga,cy,ca,eu,gl,az,uz,id,ms,vi"
ZAP_OSOBY = """SELECT ?s ?l WHERE { ?s wdt:P106 wd:Q859528. { ?s rdfs:label ?l } UNION { ?s skos:altLabel ?l }
 FILTER(LANG(?l) IN (%s)) }""" % ",".join(f'"{j}"' for j in JEZ.split(","))
ZAP_KRAJ = """SELECT ?s ?k ?kod WHERE { ?s wdt:P106 wd:Q859528. { ?s wdt:P27 ?k } UNION { ?s wdt:P1532 ?k } OPTIONAL { ?k wdt:P984 ?kod } }"""
# kod MKOl (P984) → kod FIFA tam, gdzie się różnią; kraje Wielkiej Brytanii (bez kodu MKOl) po elemencie
MKOL_FIFA = {"TTO": "TRI", "IRI": "IRN", "KOS": "KVX", "GBR": "GB"}
KRAJ_Q = {"Q21": "ENG", "Q22": "SCO", "Q25": "WAL", "Q26": "NIR", "Q145": "GB", "Q1246": "KVX"}
ZAP_UR = """SELECT ?s ?t ?pr WHERE { ?s wdt:P106 wd:Q859528; p:P569/psv:P569 [ wikibase:timeValue ?t; wikibase:timePrecision ?pr ] }"""
ZAP_FIFA = """SELECT ?s ?st WHERE { ?s wdt:P106 wd:Q859528; p:P39 ?x. ?x ps:P39 wd:Q20994440; pq:P580 ?st }"""
GB = {"ENG", "SCO", "WAL", "NIR"}


def norm(s: str) -> str:
    s = s.lower().replace("ł", "l").replace("đ", "d").replace("ø", "o").replace("æ", "ae").replace("ß", "ss").replace("ı", "i").replace("ð", "d").replace("þ", "th")
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z ]", " ", s.replace("-", " ")).split())


def osoby_z_gry() -> list[dict]:
    """Wszyscy sędziowie list w grze: SEDZIOWIE_UEFA (sędziowie, asystenci, VAR MŚ 2026) i SEDZIOWIE_FIFA_MS2026."""
    out = []
    u = open(os.path.join(GRA, "src/data/sedziowieUefa.ts"), encoding="utf-8").read()
    for m in re.finditer(r'\{ imie: ("[^"]*"), nazwisko: ("[^"]*"), kraj: "(\w+)", kat: "\w+"(?:, asystenci: (\[[^\]]*\]))?', u):
        out.append({"plik": "uefa", "imie": json.loads(m.group(1)), "nazwisko": json.loads(m.group(2)), "kraj": m.group(3), "funkcja": "sędzia"})
        for a in json.loads(m.group(4) or "[]"):
            out.append({"plik": "uefa", "pelne": a, "kraj": m.group(3), "funkcja": "asystent"})
    mv = re.search(r"VAR_UEFA_MS2026[^=]*= (\[.*\]);", u)
    for v in json.loads(mv.group(1)):
        out.append({"plik": "uefa", "pelne": v["imieNazwisko"], "kraj": v["kraj"], "funkcja": "VAR"})
    f = open(os.path.join(GRA, "src/data/sedziowieFifa.ts"), encoding="utf-8").read()
    for m in re.finditer(r"^  (\w+): \{ g: (\[.*?\]), a: (\[.*?\]), v: (\[.*?\]) \},$", f, re.M):
        for fun, grp in (("sędzia", 2), ("asystent", 3), ("VAR", 4)):
            for im, nz in json.loads(m.group(grp)):
                out.append({"plik": "fifa", "imie": im, "nazwisko": nz, "kraj": m.group(1), "funkcja": fun})
    for o in out:
        if "pelne" not in o:
            o["pelne"] = f"{o['imie']} {o['nazwisko']}"
    return out


def main():
    etyk: dict[str, set[str]] = {}
    for x in siec.sparql(ZAP_OSOBY):
        etyk.setdefault(siec.q(x, "s"), set()).add(norm(x["l"]["value"]))
    kraje: dict[str, set[str]] = {}
    for x in siec.sparql(ZAP_KRAJ):
        k = KRAJ_Q.get(siec.q(x, "k")) or MKOL_FIFA.get((x.get("kod") or {}).get("value", "").upper(), (x.get("kod") or {}).get("value", "").upper())
        if k:
            kraje.setdefault(siec.q(x, "s"), set()).update(GB if k == "GB" else {k})
    ur: dict[str, set[str]] = {}
    for x in siec.sparql(ZAP_UR):
        t, pr = x["t"]["value"], int(x["pr"]["value"])
        m = re.match(r"^\+?(\d{4})-(\d\d)-(\d\d)", t)
        if not m or pr < 9:
            continue
        ur.setdefault(siec.q(x, "s"), set()).add(f"{m.group(1)}-{m.group(2)}-{m.group(3)}" if pr >= 11 else m.group(1))
    fifa: dict[str, set[int]] = {}
    for x in siec.sparql(ZAP_FIFA):
        m = re.match(r"^\+?(\d{4})", x["st"]["value"])
        if m:
            fifa.setdefault(siec.q(x, "s"), set()).add(int(m.group(1)))
    siec.log(f"[wd] sędziów w Wikidanych: {len(etyk)}, z krajem {len(kraje)}, z datą ur. {len(ur)}, z rokiem FIFA {len(fifa)}")
    # indeks: kraj → [(q, etykiety)]
    po_kraju: dict[str, list[str]] = {}
    for q_, ks in kraje.items():
        for k in ks:
            po_kraju.setdefault(k, []).append(q_)
    wynik, stat = {}, {"osob": 0, "dopasowane": 0, "urodzony": 0, "fifaOd": 0, "niejednoznaczne": 0}
    for o in osoby_z_gry():
        klucz = f"{o['kraj']}|{o['pelne']}"
        if klucz in wynik:
            continue
        stat["osob"] += 1
        cz = norm(o["pelne"]).split()
        if "nazwisko" in o:
            nz = norm(o["nazwisko"]).split(); im = norm(o["imie"]).split()[:1]
        else:  # „Imię Nazwisko” (asystenci/VAR): pierwsze słowo = imię, reszta = nazwisko
            im, nz = cz[:1], cz[1:]
        kand = set()
        for q_ in po_kraju.get(o["kraj"].upper(), []) + (po_kraju.get("KOS", []) if o["kraj"] == "KVX" else []):
            for e in etyk.get(q_, ()):
                t = e.split()
                if all(x in t for x in nz) and all(x in t for x in im):
                    kand.add(q_); break
        w = {"funkcja": o["funkcja"], "plik": o["plik"], "q": None, "urodzony": None, "fifaOd": None}
        if len(kand) > 1:  # np. ojciec i syn — tylko gdy jedno z nich ma DOKŁADNIE te człony (bez dodatkowych)
            dokl = {q_ for q_ in kand if any(sorted(e.split()) == sorted(im + nz) for e in etyk.get(q_, ()))}
            kand = dokl if len(dokl) == 1 else kand
        if len(kand) == 1:
            q_ = next(iter(kand)); w["q"] = q_; stat["dopasowane"] += 1
            u = ur.get(q_, set())
            if len(u) == 1:
                w["urodzony"] = next(iter(u))
            elif len(u) > 1:  # dzień i sam rok zgodne → pełna data; sprzeczne → null
                pelne = {x for x in u if len(x) == 10}; lata = {x[:4] for x in u}
                if len(lata) == 1 and len(pelne) == 1:
                    w["urodzony"] = next(iter(pelne))
            f_ = fifa.get(q_, set())
            if len(f_) >= 1:
                w["fifaOd"] = min(f_)  # pierwszy wpis na listę FIFA (kolejne okresy — ponowny wpis)
            stat["urodzony"] += w["urodzony"] is not None; stat["fifaOd"] += w["fifaOd"] is not None
        elif len(kand) > 1:
            stat["niejednoznaczne"] += 1; w["niejednoznaczne"] = sorted(kand)
        wynik[klucz] = w
    json.dump(wynik, open(os.path.join(KAT, "dane", "sedziowie_wd.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0, sort_keys=True)
    print("sędziowie (Wikidane):", stat)


if __name__ == "__main__" and "--zapisz" not in sys.argv:
    main()
    zapisz_ts()


# ——— zapis do plików danych gry (wywoływany też przez scripts/sedziowie/zrodla/buduj_dane.py) ———
def pola(w: dict | None) -> str:
    w = w or {}
    return f"urodzony: {json.dumps(w.get('urodzony'))}, fifaOd: {json.dumps(w.get('fifaOd'))}"


def zapisz_ts():
    D = json.load(open(os.path.join(KAT, "dane", "sedziowie_wd.json"), encoding="utf-8"))
    pu = os.path.join(GRA, "src/data/sedziowieUefa.ts")
    u = open(pu, encoding="utf-8").read()
    u = u.replace("export interface SedziaUefa { imie: string; nazwisko: string; kraj: string; kat: KategoriaUefa; asystenci?: string[] }",
                  "export interface SedziaUefa { imie: string; nazwisko: string; kraj: string; kat: KategoriaUefa; asystenci?: string[];\n"
                  "  /** P4/pkt 57b: data urodzenia (RRRR-MM-DD albo RRRR) i rok wpisu na listę FIFA — z Wikidanych; brak — null */\n"
                  "  urodzony?: string | null; fifaOd?: number | null }")

    u = re.sub(r'^(  \{ imie: ("[^"]*"), nazwisko: ("[^"]*"), kraj: "(\w+)", kat: "\w+"(?:, asystenci: \[[^\]]*\])?)(?:, urodzony: [^,]+, fifaOd: [^ ]+)? \},$',
               lambda m: f"{m.group(1)}, {pola(D.get(f'{m.group(4)}|{json.loads(m.group(2))} {json.loads(m.group(3))}'))} }},", u, flags=re.M)
    inne = {k: v for k, v in sorted(D.items()) if v["plik"] == "uefa" and v["funkcja"] != "sędzia"}
    blok = ("// P4/pkt 57b: asystenci i VAR z list (klucz „KOD|Imię Nazwisko”) — data urodzenia i rok wpisu na listę FIFA z Wikidanych; brak — null.\n"
            "export const DANE_OSOB_UEFA: Record<string, { urodzony: string | null; fifaOd: number | null }> = {\n"
            + "".join(f"  {json.dumps(k, ensure_ascii=False)}: {{ {pola(v)} }},\n" for k, v in inne.items()) + "};\n")
    u = re.sub(r"// P4/pkt 57b: asystenci i VAR.*?\n\};\n", "", u, flags=re.S)
    open(pu, "w", encoding="utf-8").write(u.rstrip("\n") + "\n" + blok)
    pf = os.path.join(GRA, "src/data/sedziowieFifa.ts")
    f = open(pf, encoding="utf-8").read()
    f = re.sub(r"\n// P4/pkt 57b: dane osób.*?\n\};\n", "\n", f, flags=re.S).rstrip("\n") + "\n"
    fifa = {k: v for k, v in sorted(D.items()) if v["plik"] == "fifa"}
    f += ("\n// P4/pkt 57b: dane osób z listy MŚ 2026 (klucz „KOD|Imię Nazwisko” jak wyżej) — data urodzenia (RRRR-MM-DD albo RRRR) i rok\n"
          "// wpisu na listę FIFA z Wikidanych (P569; P39 „sędzia FIFA” z kwalifikatorem P580). Brak w Wikidanych — null (bez zgadywania).\n"
          "export const DANE_OSOB_FIFA: Record<string, { urodzony: string | null; fifaOd: number | null }> = {\n"
          + "".join(f"  {json.dumps(k, ensure_ascii=False)}: {{ {pola(v)} }},\n" for k, v in fifa.items()) + "};\n")
    open(pf, "w", encoding="utf-8").write(f)
    print("zapisano:", pu, pf)


if __name__ == "__main__" and "--zapisz" in sys.argv:
    zapisz_ts()
