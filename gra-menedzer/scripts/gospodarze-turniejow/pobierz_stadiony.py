#!/usr/bin/env python3
"""Stadiony piłkarskie świata z Wikidanych (SPARQL) → src/engine/gospodarzeTurniejow/dane/stadiony.ts.

Do generatora gospodarzy turniejów: infrastruktura kraju (liczba i pojemność stadionów) i miejsca meczów turnieju.
Jedno zapytanie na kraj nie jest potrzebne — jedno zbiorcze (stadiony ≥ 8000 miejsc, sport: piłka nożna albo klasa
„stadion piłkarski”), wynik w pamięci podręcznej (scripts/budowa-realna/cache). Uczciwy User-Agent, bez obchodzenia blokad.
Kraje Wielkiej Brytanii: z P131* (Anglia Q21, Szkocja Q22, Walia Q25, Irlandia Północna Q26).

Uruchomienie: python3 -I scripts/gospodarze-turniejow/pobierz_stadiony.py
"""
from __future__ import annotations

import json, os, re, sys, urllib.parse

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "budowa-realna"))
import siec  # noqa: E402

siec.UA = "DziewiatkaGospodarzeTurniejow/1.0 (gra hobbystyczna: spis stadionow pilkarskich do generatora gospodarzy turniejow; jedno zapytanie z pamiecia podreczna)"
ENDPOINT = "https://query.wikidata.org/sparql"
WYJ = os.path.join(TU, "..", "..", "src", "engine", "gospodarzeTurniejow", "dane", "stadiony.ts")

ZAPYTANIE = """
SELECT ?s ?sLabel ?miastoLabel ?poj ?kraj ?fifa ?uk WHERE {
  { ?s wdt:P31/wdt:P279* wd:Q1154710 } UNION { ?s wdt:P31/wdt:P279* wd:Q483110 . ?s wdt:P641 wd:Q2736 }
  ?s wdt:P1083 ?poj . FILTER(?poj >= 8000)
  ?s wdt:P17 ?kraj .
  OPTIONAL { ?kraj wdt:P3441 ?fifa }
  OPTIONAL { ?s wdt:P131* ?uk . VALUES ?uk { wd:Q21 wd:Q22 wd:Q25 wd:Q26 } }
  OPTIONAL { ?s wdt:P131 ?miasto }
  FILTER NOT EXISTS { ?s wdt:P576 ?zburzony }
  FILTER NOT EXISTS { ?s wdt:P5817 wd:Q56556915 }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pl,en,es,fr,de,pt,it". }
}
"""
# Wpisy Wikidanych, które nie są dziś czynnymi stadionami piłkarskimi (zburzone bez P576, projekty, stadiony futbolu amerykańskiego)
POMIN = {"New Trafford", "Burnden Park", "Stanley Park Stadium", "Cathkin Park", "Kyle Field", "Cotton Bowl", "Citrus Bowl", "Estadio Mestalla"}
UK = {"Q21": "ENG", "Q22": "SCO", "Q25": "WAL", "Q26": "NIR"}
# Kody FIFA tam, gdzie Wikidane ich nie mają albo kraj ma inny kod (P3441 bywa pusty)
RECZNE = {"Q30": "USA", "Q16": "CAN", "Q96": "MEX", "Q155": "BRA", "Q414": "ARG", "Q29": "ESP", "Q45": "POR", "Q1028": "MAR", "Q851": "KSA",
          "Q38": "ITA", "Q43": "TUR", "Q183": "GER", "Q142": "FRA", "Q36": "POL", "Q17": "JPN", "Q884": "KOR", "Q148": "CHN", "Q408": "AUS",
          "Q664": "NZL", "Q258": "RSA", "Q79": "EGY", "Q1033": "NGA", "Q117": "GHA", "Q1009": "CMR", "Q1008": "CIV", "Q1041": "SEN", "Q262": "ALG",
          "Q948": "TUN", "Q114": "KEN", "Q924": "TAN", "Q1036": "UGA", "Q115": "ETH", "Q1013": "LES", "Q963": "BOT", "Q1030": "NAM", "Q954": "ZIM",
          "Q736": "ECU", "Q739": "COL", "Q298": "CHI", "Q419": "PER", "Q77": "URU", "Q733": "PAR", "Q750": "BOL", "Q717": "VEN", "Q794": "IRN",
          "Q796": "IRQ", "Q846": "QAT", "Q878": "UAE", "Q817": "KUW", "Q810": "JOR", "Q842": "OMA", "Q398": "BHR", "Q252": "IDN", "Q928": "PHI",
          "Q869": "THA", "Q881": "VIE", "Q833": "MAS", "Q668": "IND", "Q265": "UZB", "Q232": "KAZ", "Q227": "AZE", "Q399": "ARM", "Q230": "GEO",
          "Q27": "IRL", "Q55": "NED", "Q31": "BEL", "Q39": "SUI", "Q40": "AUT", "Q213": "CZE", "Q214": "SVK", "Q28": "HUN", "Q218": "ROU",
          "Q219": "BUL", "Q403": "SRB", "Q224": "CRO", "Q215": "SVN", "Q222": "ALB", "Q41": "GRE", "Q34": "SWE", "Q20": "NOR", "Q35": "DEN",
          "Q33": "FIN", "Q189": "ISL", "Q212": "UKR", "Q184": "BLR", "Q37": "LTU", "Q211": "LVA", "Q191": "EST", "Q217": "MDA", "Q221": "MKD",
          "Q225": "BIH", "Q236": "MNE", "Q229": "CYP", "Q233": "MLT", "Q32": "LUX", "Q801": "ISR", "Q159": "RUS", "Q712": "FIJ", "Q691": "PNG",
          "Q685": "SOL", "Q686": "VAN", "Q683": "SAM", "Q678": "TGA", "Q241": "CUB", "Q766": "JAM", "Q800": "CRC", "Q774": "GUA", "Q783": "HON",
          "Q792": "SLV", "Q811": "PAN", "Q754": "TRI", "Q786": "DOM", "Q790": "HAI", "Q1025": "MTN", "Q1049": "SDN", "Q1016": "LBY", "Q1029": "MOZ",
          "Q1020": "MWI", "Q953": "ZAM", "Q916": "ANG", "Q974": "COD", "Q971": "CGO", "Q1000": "GAB", "Q962": "BEN", "Q945": "TOG", "Q912": "MLI",
          "Q965": "BFA", "Q1032": "NIG", "Q1006": "GUI", "Q1044": "SLE", "Q1014": "LBR", "Q1005": "GAM", "Q1011": "CPV", "Q1019": "MAD", "Q1027": "MRI",
          "Q1037": "RWA", "Q967": "BDI", "Q657": "CHA", "Q929": "CTA", "Q983": "EQG", "Q1045": "SOM", "Q977": "DJI", "Q986": "ERI", "Q958": "SSD",
          "Q889": "AFG", "Q843": "PAK", "Q902": "BAN", "Q854": "SRI", "Q837": "NEP", "Q826": "MDV", "Q917": "BHU", "Q836": "MYA", "Q424": "CAM",
          "Q819": "LAO", "Q334": "SGP", "Q921": "BRU", "Q574": "TLS", "Q711": "MNG", "Q423": "PRK", "Q865": "TPE", "Q8646": "HKG", "Q14773": "MAC",
          "Q805": "YEM", "Q858": "SYR", "Q822": "LBN", "Q813": "KGZ", "Q863": "TJK", "Q874": "TKM", "Q347": "LIE", "Q238": "SMR", "Q228": "AND",
          "Q235": "MON", "Q1410": "GIB", "Q4628": "FRO", "Q1246": "KOS"}


def main():
    url = ENDPOINT + "?" + urllib.parse.urlencode({"query": ZAPYTANIE, "format": "json"})
    txt = siec.pobierz(url)
    if not txt:
        siec.log("brak odpowiedzi Wikidanych — nic nie zapisuję"); return 1
    dane = json.loads(txt)["results"]["bindings"]
    po: dict[str, dict[str, tuple[str, str, int]]] = {}
    for b in dane:
        q = b["s"]["value"].rsplit("/", 1)[1]
        nazwa = b.get("sLabel", {}).get("value", "")
        if not nazwa or re.fullmatch(r"Q\d+", nazwa) or nazwa in POMIN:
            continue
        kraj_q = b["kraj"]["value"].rsplit("/", 1)[1]
        uk = b.get("uk", {}).get("value", "").rsplit("/", 1)[-1]
        kod = UK.get(uk) if kraj_q == "Q145" else (RECZNE.get(kraj_q) or b.get("fifa", {}).get("value"))
        if kraj_q == "Q145" and not kod:
            continue
        if not kod:
            continue
        try:
            poj = int(float(b["poj"]["value"]))
        except ValueError:
            continue
        if poj > 160000:
            continue
        miasto = b.get("miastoLabel", {}).get("value", "")
        if re.fullmatch(r"Q\d+", miasto):
            miasto = ""
        stare = po.setdefault(kod, {}).get(q)
        po[kod][q] = (nazwa, miasto or (stare[1] if stare else ""), max(poj, stare[2] if stare else 0))
    wynik: dict[str, list] = {}
    for kod, d in po.items():
        lista = sorted(d.values(), key=lambda x: -x[2])
        # bez duplikatów nazw (różne wpisy tego samego obiektu)
        widz: set[str] = set(); out = []
        for n, m, p in lista:
            k = n.lower()
            if k in widz:
                continue
            widz.add(k); out.append([n, m, p])
        wynik[kod] = out[:14]
    os.makedirs(os.path.dirname(WYJ), exist_ok=True)
    with open(WYJ, "w", encoding="utf-8") as f:
        f.write("// WYGENEROWANE przez scripts/gospodarze-turniejow/pobierz_stadiony.py — nie edytuj ręcznie.\n")
        f.write("// Stadiony piłkarskie (≥ 8000 miejsc) wg kraju (kod FIFA): [nazwa, miasto, pojemność], do 14 największych.\n")
        f.write("// Źródło: Wikidane (query.wikidata.org), właściwości P1083 (pojemność), P17 (kraj), P131 (położenie), P641 (sport).\n")
        f.write("export const STADIONY_KRAJU: Record<string, [string, string, number][]> = {\n")
        for kod in sorted(wynik):
            f.write(f"  {kod}: {json.dumps(wynik[kod], ensure_ascii=False)},\n")
        f.write("};\n")
    siec.log(f"zapisano {WYJ}: {len(wynik)} krajów, {sum(len(v) for v in wynik.values())} stadionów; sieć {siec.STAT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
