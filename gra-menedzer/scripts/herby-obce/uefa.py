"""Herby klubów z publicznego katalogu uefa.com (te same dane i obrazy, z których korzysta strona uefa.com) — dla klubów
zgłoszonych do rozgrywek UEFA (puchary 2021/22–2026/27) i klubów zawodników reprezentacji z kadr UEFA.

  python3 -I scripts/herby-obce/uefa.py            → .dane/uefa_katalog.json, .dane/uefa_rozw.json, assets/herby/obce/uefa-<id>.png

Dopasowanie (tylko pewne): identyfikator klubu UEFA ↔ nazwa w danych gry:
  - nazwa w grze = `internationalName` UEFA (po normalizacji) i kraj klubu z danych gry = `countryCode` UEFA,
  - klub z bazy pucharów (`KLUBY_BAZA`: nazwa UEFA + kod federacji),
  - bez kraju w danych: tylko nazwa jednoznaczna w całym katalogu i dłuższa niż 4 znaki (bez skrótów typu „FCB”),
  - drużyna rezerw / młodzieżowa (U23, B, II…) → herb pierwszej drużyny.
Obraz: img.uefa.com/imgml/TP/teams/logos/240x240/<id>.png (PNG z przezroczystością) → wytnij.py (96 px, test herb-tlo).
Zaślepka (ten sam obraz u ≥ 3 klubów) jest odrzucana. Odstęp 1 s, pamięć podręczna, przy 429 dłuższe czekanie (siec.py).
"""
from __future__ import annotations

import collections, gzip, hashlib, json, os, sys

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "../.."))
sys.path.insert(0, KAT)
import siec  # noqa: E402
from siec import _klucz, log, pobierz, wczytaj, zapisz  # noqa: E402
from nazwy import bez_dopisku, luzny, rezerwa, zloz  # noqa: E402
from wytnij import przetworz  # noqa: E402
from herby import zapisz as zapisz_png  # noqa: E402

siec.ODSTEP["uefa"] = 1.0; siec._ost["uefa"] = 0.0
ROZGRYWKI = [(1, "LM"), (14, "LE"), (2019, "LK")]
SEZONY = range(2005, 2028)
LOGO = "https://img.uefa.com/imgml/TP/teams/logos/240x240/{}.png"
KRAJ_PL = {"Ukraina": "UKR", "Kazachstan": "KAZ", "Bułgaria": "BUL", "Rumunia": "ROU", "Węgry": "HUN", "Czechy": "CZE", "Słowacja": "SVK", "Serbia": "SRB",
           "Chorwacja": "CRO", "Słowenia": "SVN", "Bośnia i Hercegowina": "BIH", "Gruzja": "GEO", "Azerbejdżan": "AZE", "Norwegia": "NOR", "Szwecja": "SWE",
           "Dania": "DEN", "Islandia": "ISL", "Szwajcaria": "SUI", "Austria": "AUT", "Niemcy": "GER", "Turcja": "TUR", "Hiszpania": "ESP", "Portugalia": "POR",
           "Cypr": "CYP", "Grecja": "GRE", "Włochy": "ITA", "Francja": "FRA", "Holandia": "NED", "Belgia": "BEL", "Anglia": "ENG", "Szkocja": "SCO",
           "Litwa": "LTU", "Łotwa": "LVA", "Estonia": "EST", "Finlandia": "FIN", "Irlandia": "IRL", "Albania": "ALB", "Czarnogóra": "MNE",
           "Macedonia Północna": "MKD", "Mołdawia": "MDA", "Armenia": "ARM", "Izrael": "ISR", "Malta": "MLT", "Luksemburg": "LUX", "Walia": "WAL"}
ZAMIENNE = {"CRO": {"HRV"}, "HRV": {"CRO"}, "GER": {"DEU"}, "NED": {"NLD"}, "POR": {"PRT"}, "SUI": {"CHE"}, "DEN": {"DNK"}, "GRE": {"GRC"}, "BUL": {"BGR"},
            "KOS": {"KVX", "XKX"}, "KVX": {"KOS"}}


def katalog() -> dict:
    K = wczytaj("uefa_katalog.json")
    rz = os.path.join(GRA, "scripts/reprezentacje-zagraniczne/.dane/uefa_druzyny.json")
    if os.path.exists(rz):
        for i, v in json.load(open(rz)).items():
            if v.get("teamTypeDetail", "").startswith("DOMESTIC_MEN_TEAM") and i not in K:
                K[i] = {"n": v["internationalName"], "kraj": v.get("countryCode"), "typ": v["teamTypeDetail"], "zr": "kadry UEFA"}
    # wszystkie kluby zgłoszone do LM / LE / LK (z eliminacjami) w sezonach 2004/05–2026/27 — z nazwami w kilku językach
    for c, skr in ROZGRYWKI:
        for rok in SEZONY:
            b = pobierz(f"https://comp.uefa.com/v2/teams?competitionId={c}&seasonYear={rok}&limit=500&offset=0", "uefa")
            d = json.loads(b) if b else None
            for t in d if isinstance(d, list) else []:
                if not t.get("id") or t.get("isPlaceHolder") or not t.get("teamTypeDetail", "").startswith("DOMESTIC"):
                    continue
                tr = t.get("translations") or {}
                nz = {t.get("internationalName")} | {v for k in ("displayName", "displayOfficialName") for j, v in (tr.get(k) or {}).items() if j in ("EN", "FR", "DE", "ES", "PT", "IT")}
                kr = {v for j, v in (tr.get("shortName") or {}).items() if j in ("EN", "DE", "ES", "IT", "FR", "PT")}
                e = K.setdefault(t["id"], {"n": t.get("internationalName"), "kraj": t.get("countryCode"), "typ": t.get("teamTypeDetail"), "zr": f"{skr} {rok}"})
                e["nz"] = sorted(set(e.get("nz", [])) | {x for x in nz if x}); e["krotkie"] = sorted(set(e.get("krotkie", [])) | {x for x in kr if x})
                e["kraj"] = e.get("kraj") or t.get("countryCode")
            log(f"[uefa] {skr} {rok}: katalog {len(K)}")
    zapisz("uefa_katalog.json", K)
    return K


def kody(h: str) -> set[str]:
    h = KRAJ_PL.get(h, h).upper()
    return {h} | ZAMIENNE.get(h, set())


def main():
    K = katalog()
    poNazwie = collections.defaultdict(list)
    for i, v in K.items():
        if v.get("n") and v.get("typ") == "DOMESTIC_MEN_TEAM_A":
            for x in {v["n"], *v.get("nz", [])}:
                if i not in poNazwie[zloz(x)]: poNazwie[zloz(x)].append(i)
                if i not in poNazwie["~" + luzny(x)]: poNazwie["~" + luzny(x)].append(i)
            for x in v.get("krotkie", []):  # nazwa skrócona — tylko z krajem (niżej filtr hintów)
                if i not in poNazwie["^" + zloz(x)]: poNazwie["^" + zloz(x)].append(i)
    class _KI(dict):
        def get_all(self, h):
            return [i for k in h for i in self.get(k, [])]
    kraj_ids = _KI()
    for i, v in K.items():
        if v.get("typ") == "DOMESTIC_MEN_TEAM_A" and v.get("kraj"):
            kraj_ids.setdefault(v["kraj"], []).append(i)
    N = json.load(open(os.path.join(KAT, ".dane/nazwy.json")))
    # baza pucharów: nazwa w grze ↔ nazwa UEFA + kraj (scripts/puchary-europejskie/buduj_kluby.py)
    baza = {}
    try:
        import re
        t = open(os.path.join(GRA, "src/data/kluby-europejskie/baza.ts")).read()
        for m in re.finditer(r'\["([^"]+)",\s*"([^"]+)",\s*"([^"]+)",\s*"([A-Z]{3})"', t):
            baza[m.group(2)] = (m.group(3), m.group(4)); baza[m.group(3)] = (m.group(3), m.group(4))
    except Exception as e:  # noqa
        log(f"[uefa] baza: {e}")
    R = {}
    stat = collections.Counter()
    for w in N:
        n = w["n"]
        hinty = set().union(*[kody(h) for h in w["kraje"]]) if w["kraje"] else set()
        warianty = [n] + ([bez_dopisku(n)] if rezerwa(n) and bez_dopisku(n) != n else [])
        if n in baza:
            warianty.insert(0, baza[n][0]); hinty |= kody(baza[n][1])
        wyb = None
        for v in warianty:
            ids = poNazwie.get(zloz(v), [])
            if hinty:
                ids = [i for i in ids if (K[i].get("kraj") or "") in hinty]
            if len(ids) == 1:
                wyb = ids[0]; break
            if not ids and hinty:  # luźno (bez FC/FK, roku), ale tylko z krajem
                ids = [i for i in poNazwie.get("~" + luzny(v), []) if (K[i].get("kraj") or "") in hinty]
                if len(ids) == 1 and len(luzny(v)) >= 4:
                    wyb = ids[0]; break
            if not ids and hinty:  # nazwa skrócona UEFA („Betis”, „Rapid”) — tylko z krajem i jednoznacznie
                ids = [i for i in poNazwie.get("^" + zloz(v), []) if (K[i].get("kraj") or "") in hinty]
                if len(ids) == 1 and len(zloz(v)) >= 4:
                    wyb = ids[0]; break
            if not ids and hinty:  # człony nazwy: jedna nazwa zawiera drugą („Bayer Leverkusen” ⊇ „Leverkusen”, „Internazionale” ⊆
                # „FC Internazionale Milano”) — tylko w kraju klubu i tylko jednoznacznie
                tv = set(luzny(v).split())
                ids = sorted({i for i in kraj_ids.get_all(hinty) for x in [K[i]["n"], *K[i].get("nz", [])]
                              if (lambda tx: tx and (tx <= tv or tv <= tx) and len("".join(tx & tv)) >= 5)(set(luzny(x).split()))})
                if len(ids) == 1:
                    wyb = ids[0]; break
            if not ids and hinty and n in baza:  # tylko kluby pucharów (baza.ts — kraj pewny): człony zgodne przedrostkiem
                # („Djurgårdens” ↔ „Djurgården”, „Lyon” ⊆ „Olympique Lyon”), każdy człon krótszej nazwy w dłuższej, jednoznacznie w kraju
                def pasuje(a, b):
                    ta, tb = luzny(a).split(), luzny(b).split()
                    if not ta or not tb: return False
                    S, L = (ta, tb) if len(ta) <= len(tb) else (tb, ta)
                    # człon krótki (<4: „HB”, „B36”) — tylko identyczny; dłuższy — przedrostek (≥4 znaki)
                    return all(any(l == x or (min(len(l), len(x)) >= 4 and (l.startswith(x) or x.startswith(l))) for l in L) for x in S)
                ids = sorted({i for i in kraj_ids.get_all(hinty) for x in [K[i]["n"], *K[i].get("nz", [])] if pasuje(v, x)})
                if len(ids) == 1:
                    wyb = ids[0]; stat["baza-człony"] += 1; R[n] = {"id": wyb, "uefa": K[wyb]["n"], "kraj": K[wyb]["kraj"], "przez": "baza-czlony"}; break
            if len(ids) > 1:
                break
        if n in R:
            continue
        if wyb and not hinty and len(zloz(n).replace(" ", "")) <= 4:
            wyb = None  # skrót bez kraju — niepewne
        if wyb:
            R[n] = {"id": wyb, "uefa": K[wyb]["n"], "kraj": K[wyb]["kraj"]}; stat["dopasowane"] += 1
    # nazwy rozstrzygnięte przez Wikipedię (pobierz.py: artykuł klubu → Q) — etykiety klubu w Wikidanych ↔ nazwy UEFA w tym samym kraju
    RW = wczytaj("rozw.json"); E = wczytaj("encje.json"); KR = wczytaj("kraje.json")
    for n, r in RW.items():
        if n in R or not r.get("q") or r["q"] not in E:
            continue
        e = E[r["q"]]
        kraje = set()
        for q in e.get("p17", []):
            kraje |= set(KR.get(q, []))
        if "Q145" in e.get("p17", []): kraje |= {"ENG", "SCO", "WAL", "NIR"}
        etk = {zloz(x) for x in e.get("et", [])} | {zloz(r.get("tytul") or "")}
        ids = {i for x in etk if x for i in poNazwie.get(x, []) if (K[i].get("kraj") or "") in kraje}
        if len(ids) == 1:
            i = ids.pop(); R[n] = {"id": i, "uefa": K[i]["n"], "kraj": K[i]["kraj"], "przez": r["q"]}; stat["przez Wikidane"] += 1
    log(f"[uefa] dopasowane nazwy: {len(R)} / {len(N)} (w tym przez Wikidane {stat['przez Wikidane']})")
    # obrazy
    ids = sorted({r["id"] for r in R.values()})
    hashe = collections.Counter()
    for j, i in enumerate(ids):
        b = pobierz(LOGO.format(i), "uefa")
        if b: hashe[hashlib.md5(b).hexdigest()] += 1
        if j % 100 == 0: log(f"[uefa] obrazy {j}/{len(ids)}")
    W = wczytaj("uefa_wyciete.json")
    wyj = os.path.join(GRA, "assets/herby/obce")
    os.makedirs(wyj, exist_ok=True)
    for i in ids:
        if i in W and (not W[i].get("slug") or os.path.exists(os.path.join(wyj, W[i]["slug"] + ".png"))):
            continue
        p = _klucz(LOGO.format(i))
        if not os.path.exists(p):
            continue
        b = gzip.open(p).read()
        if b == b"__404__" or hashe[hashlib.md5(b).hexdigest()] >= 3:
            W[i] = {"slug": None, "powod": "zaślepka/brak"}; continue
        im, jak = przetworz(b, False)
        if im is None:
            W[i] = {"slug": None, "powod": jak}; continue
        zapisz_png(im, os.path.join(wyj, f"uefa-{i}.png"))
        W[i] = {"slug": f"uefa-{i}", "jak": jak}
    zapisz("uefa_wyciete.json", W)
    zapisz("uefa_rozw.json", R)
    log(f"[uefa] herby: {sum(1 for v in W.values() if v.get('slug'))} · odrzucone: {sum(1 for v in W.values() if not v.get('slug'))}")


if __name__ == "__main__":
    main()
