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
SELECT ?s ?sLabel ?miasto ?miastoLabel ?nad ?nadLabel ?nad2 ?nad2Label ?poj ?kraj ?fifa ?uk WHERE {
  { ?s wdt:P31/wdt:P279* wd:Q1154710 } UNION { ?s wdt:P31/wdt:P279* wd:Q483110 . ?s wdt:P641 wd:Q2736 }
  ?s wdt:P1083 ?poj . FILTER(?poj >= 8000)
  ?s wdt:P17 ?kraj .
  OPTIONAL { ?kraj wdt:P3441 ?fifa }
  OPTIONAL { ?s wdt:P131* ?uk . VALUES ?uk { wd:Q21 wd:Q22 wd:Q25 wd:Q26 } }
  OPTIONAL { ?s wdt:P131 ?miasto . OPTIONAL { ?miasto wdt:P131 ?nad . OPTIONAL { ?nad wdt:P131 ?nad2 } } }
  FILTER NOT EXISTS { ?s wdt:P576 ?zburzony }
  FILTER NOT EXISTS { ?s wdt:P5817 wd:Q56556915 }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "pl,en,es,fr,de,pt,it". }
}
"""
# Typy jednostek „miasto” (Wikidane P31): miasto, duże miasto, stolica, milionowe, metropolia, miasto USA, miasto na prawach powiatu (DE),
# miasto wydzielone (JPN), miasto prefekturalne / wydzielone (CHN), miasto metropolitalne (KOR), gmina miejska (TUR — wielkie miasta).
TYPY_MIAST = ["Q515", "Q1549591", "Q5119", "Q1637706", "Q200250", "Q1093829", "Q22865", "Q1137833", "Q748149", "Q1615742", "Q15219655", "Q1724017", "Q3957"]
TYPY_ZAPYTANIE = "SELECT DISTINCT ?x WHERE { VALUES ?x { %ID% } ?x wdt:P31 ?t . VALUES ?t { %T% } }"

def miasta_wsrod(ids: set[str]) -> set[str]:
    """Które z jednostek (Q…) są miastami (drugie, lekkie zapytanie — paczki po 400, POST)."""
    out: set[str] = set(); lista = sorted(ids)
    for i in range(0, len(lista), 400):
        q = TYPY_ZAPYTANIE.replace("%ID%", " ".join("wd:" + x for x in lista[i:i + 400])).replace("%T%", " ".join("wd:" + t for t in TYPY_MIAST))
        txt = siec.pobierz(ENDPOINT, post=urllib.parse.urlencode({"query": q, "format": "json"}).encode())
        if txt:
            out |= {b["x"]["value"].rsplit("/", 1)[1] for b in json.loads(txt)["results"]["bindings"]}
    return out
# Wpisy Wikidanych, które nie są dziś czynnymi stadionami piłkarskimi (zburzone bez P576, projekty, stadiony futbolu amerykańskiego)
POMIN = {"New Trafford", "Burnden Park", "Stanley Park Stadium", "Cathkin Park", "Kyle Field", "Cotton Bowl", "Citrus Bowl", "Estadio Mestalla", "Estadio Zapote"}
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


# Miasta obiektów, którym w Wikidanych brakuje P131 (uzupełnione ręcznie — powszechnie znane lokalizacje).
MIASTA = {
    "Stadion Heysel": "Bruksela", "Basra International Stadium": "Basra", "Ellis Park": "Johannesburg", "Al Ahly SC Stadium": "Kair",
    "General Santander": "Cúcuta", "Estadio Atanasio Girardot": "Medellín", "MKO Abiola Stadium": "Abeokuta", "Ammo Baba stadium": "Bagdad",
    "Salah Al Din Stadium": "Tikrit", "Jeonju Sports Complex": "Jeonju", "Grolsch Veste": "Enschede", "Thomond Park": "Limerick",
    "Woldiya Stadium": "Woldiya", "Tun Abdul Razak Stadium": "Kuantan", "Barasat Stadium": "Barasat", "Stade Barema Bocoum": "Mopti",
    "Sheikh Amri Abeid Memorial Stadium": "Arusha", "Herat Stadium": "Herat", "Cicero Stadium": "Asmara", "Al-Kut Olympic Stadium": "Al-Kut",
    "Ninh Thuan Stadium": "Phan Rang", "Arthur Davies Stadium": "Kitwe", "Stadiumi i Qytetit w Gnjilane": "Gnjilane", "Stadiumi Përparim Thaçi": "Prizren",
    "St. Mary's Stadium-Kitende": "Kitende", "Niaz Mohammad Stadium": "Kabul", "Nakivubo War Memorial Stadium": "Kampala", "Maulana Jusuf Stadium": "Bulukumba",
    "Amaan Stadium": "Zanzibar", "Ahmad Yani Stadium": "Sumenep",
    # P131 wskazuje region/kraj albo błędną etykietę
    "Old Trafford": "Manchester", "NRG Stadium": "Houston", "Aramco Stadium": "Al-Chubar", "Chengdu Phoenix Hill Football Stadium": "Chengdu",
    "Fir Park": "Motherwell", "Central Park, Cowdenbeath": "Cowdenbeath", "East End Park": "Dunfermline", "Stadion Metallurg w Tursunzodzie": "Tursunzoda",
    "Stade de Kégué": "Lomé", "Barysau-Arena": "Borysów", "Stadion Łakamatyu w Homlu": "Homel",
}

# Jednostki poniżej miasta (dzielnice, rejony) i powyżej (regiony) z P131 — zamiast nich miasto nadrzędne albo poprawka ręczna.
DZIELNICA = re.compile(r"District|district|Distrikt|[Rr]ejon|arrondissement|Borough|Subdistrict|Ward No|-gu$|Prefecture|Municipal District|"
                       r"Zgromadzenie|okręg administracyjny|[Dd]zielnica|Pokrovskoye|Itaquera|La Maternitat|Praia de Belas|Municipality CH|Second Amreya")
POPRAWKI = {"Glasgow City": "Glasgow", "Vaud": "Lozanna", "City of Liverpool": "Liverpool", "Gmina Stoliczna": "Kopenhaga", "obszar metropolitalny Kapsztad": "Kapsztad",
            "Region Attyka": "Ateny", "Region Aszanti": "Kumasi", "Region Sikasso": "Sikasso", "Prowincja Lusaka": "Lusaka", "Prowincja Luanda": "Luanda",
            "Prowincja Lima": "Lima", "Monterrey metropolitan area": "Monterrey", "Metropolitan Borough of Trafford": "Manchester", "Ateny gmina": "Ateny",
            "Wolos (gmina)": "Wolos", "Warnes Municipality": "Warnes", "Lanús Partido": "Lanús", "La Plata Partido": "La Plata", "Partido Avellaneda": "Avellaneda",
            "Limassol Municipality": "Limassol", "Mejía (kanton)": "Machachi", "Ho Chi Minh": "Ho Chi Minh", "Wagadugu": "Wagadugu",
            "Aberdeen City": "Aberdeen", "Kozukuechō": "Jokohama", "Jinkōji": "Kashima", "Morumbi": "São Paulo", "Wielki Londyn": "Londyn", "Fulham": "Londyn",
            "Tottenham": "Londyn", "Stratford": "Londyn", "Owlerton": "Sheffield", "Altona": "Hamburg", "Başakşehir": "Stambuł", "Beşiktaş": "Stambuł", "Kadıköy": "Stambuł",
            "Sarıyer": "Stambuł", "Konak": "Izmir", "Tekkeköy district": "Samsun", "Şehitkâmil district": "Gaziantep", "Metropolia Lyonu": "Lyon", "Longeville-lès-Metz": "Metz",
            "Rosario Department": "Rosario", "General Pueyrredón": "Mar del Plata", "Miasto Melbourne": "Melbourne", "Charles Sturt": "Adelaide",
            "Nowa Południowa Walia": "Gosford", "Wilajet syrdaryjski": "Gulistan", "obwód brzeski": "Brześć", "obwód grodzieński": "Grodno", "obwód homelski": "Homel",
            "obwód witebski": "Witebsk", "Jangpura tehsil": "Nowe Delhi", "Maidan": "Kolkata", "Sarusajai": "Guwahati", "Bidhannagar": "Kolkata",
            "Sidi Bunnur (Maroko)": "Sidi Bennour", "East Ayrshire": "Kilmarnock", "Inverclyde": "Greenock", "Ticino": "Lugano", "Valais": "Sion",
            "Algés, Linda-a-Velha e Cruz Quebrada-Dafundo": "Oeiras", "Dystrykt Stołeczny Akra": "Akra", "Lenin Prospekt, Volgograd": "Wołgograd",
            "Mercier–Hochelaga-Maisonneuve": "Montreal", "Real, Dume e Semelhe": "Braga", "Stamford Hill, Durban": "Durban", "São Domingos de Benfica": "Lizbona",
            "Thingangyun Township": "Rangun", "União das freguesias de Braga (São José de São Lázaro e São João do Souto)": "Braga", "Východní Předměstí": "Pilzno",
            "Watermael-Boitsfort": "Bruksela", "Mueang Kanchanaburi": "Kanchanaburi",
            "Alberta": "Edmonton", "Departament Carazo": "Jinotepe", "Kiwu Północne": "Goma", "Manawatu-Wanganui": "Palmerston North", "Styria": "Graz",
            "Centar (Sarajewo)": "Sarajewo", "Centar": "Skopje", "Karaburma": "Belgrad", "Zemun": "Belgrad", "Zugló": "Budapeszt", "Újpest": "Budapeszt",
            "Královo Pole": "Brno", "Lumiar": "Lizbona", "Ñuñoa": "Santiago", "Ate": "Lima", "Drumcondra": "Dublin", "Copenhagen": "Kopenhaga", "Ituri": "Bunia",
            "Botanica": "Kiszyniów", "Fontvieille": "Monako", "Hudinja": "Celje", "Esgueira": "Aveiro", "Lavradio": "Barreiro", "Anderlecht": "Bruksela", "Dunedin City": "Dunedin", "Nasr City": "Kair", "Północno-zachodni okręg administracyjny Moskwy": "Moskwa"}

def czysc(m: str) -> str:
    if re.fullmatch(r"Q\d+", m or "") or len(m) > 45 or ":" in m:  # identyfikator bez etykiety albo zepsuta (zwandalizowana) etykieta
        return ""
    if m in POPRAWKI:
        return POPRAWKI[m]
    if m.startswith("London Borough of"):
        return "Londyn"
    m = re.sub(r"^(Gmina miejska|Gmina|gmina|City of|Metropolitan Borough of|Prowincja|Region|Departament|Dystrykt|Miasto)\s+", "", m)
    m = re.sub(r"\s+(kommune|\((kanton|miasto)\))$", "", m)
    m = re.sub(r"\s*(\(gmina\)|gmina|Municipality|Partido|Province|metropolitan area)$", "", m)
    return m.strip()

def norm_miasto(m: str, nad: str) -> str:
    """Miasto stadionu z P131: dzielnica/rejon → jednostka nadrzędna; prefiksy „gmina”, „City of” — usunięte."""
    if m in POPRAWKI:
        return POPRAWKI[m]
    if DZIELNICA.search(m or ""):
        n = czysc(nad)
        return n if n and not DZIELNICA.search(n) and not re.search(r"[Rr]egion|Prowincja|[Pp]rovince|County|Oblast|obwód|województwo", nad) else ""
    return czysc(m)

def main():
    url = ENDPOINT + "?" + urllib.parse.urlencode({"query": ZAPYTANIE, "format": "json"})
    txt = siec.pobierz(url)
    if not txt:
        siec.log("brak odpowiedzi Wikidanych — nic nie zapisuję"); return 1
    dane = json.loads(txt)["results"]["bindings"]
    qid = lambda b, k: b.get(k, {}).get("value", "").rsplit("/", 1)[-1]
    MIASTA_Q = miasta_wsrod({qid(b, k) for b in dane for k in ("miasto", "nad", "nad2") if qid(b, k)})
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
        v = lambda k: b.get(k, {}).get("value", "")
        # najbliższa jednostka typu „miasto”: bezpośrednia (3), nadrzędna (2), dwa poziomy wyżej (1), bez typu (0)
        if qid(b, "miasto") in MIASTA_Q:
            miasto, jak = czysc(v("miastoLabel")), 3
        elif qid(b, "nad") in MIASTA_Q:
            miasto, jak = czysc(v("nadLabel")), 2
        elif qid(b, "nad2") in MIASTA_Q:
            miasto, jak = czysc(v("nad2Label")), 1
        else:
            miasto, jak = norm_miasto(v("miastoLabel"), v("nadLabel")), 0
        if nazwa in MIASTA:
            miasto, jak = MIASTA[nazwa], 9
        if not miasto:
            jak = -1
        stare = po.setdefault(kod, {}).get(q)
        if stare and stare[3] >= jak:
            miasto, jak = stare[1], stare[3]
        po[kod][q] = (nazwa, miasto, max(poj, stare[2] if stare else 0), jak)
    wynik: dict[str, list] = {}
    for kod, d in po.items():
        lista = sorted((x[:3] for x in d.values()), key=lambda x: -x[2])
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
