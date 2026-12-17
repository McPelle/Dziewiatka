"""Scalenie zebranych danych → pliki gry (format src/data/kluby-europejskie/typy.ts, UzupelnienieKlubu) + szczegóły, historia, OSM.
Brak danych = pole puste (nic nie zgadujemy)."""
import urllib.parse
import json, os, re, sys, unicodedata, collections
B = os.environ.get("KE_DANE") or os.path.join(os.path.dirname(os.path.abspath(__file__)), ".dane")
G = os.environ.get("GRA") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
D = os.path.join(G, "src", "data", "kluby-europejskie")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parsuj import czysc, link  # noqa: E402


def slug(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def n(s):
    return re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower())


L = json.load(open(f"{B}/kluby_scal.json"))
KW = {k["qid"]: k for k in json.load(open(f"{B}/kluby_wiki.json"))}
for _k in L:  # stroje zawsze z kluby_wiki.json (parsuj → sezony → kity_jezyki), bez ponownego przebiegu wikidane.py
    if _k["qid"] in KW:
        _k["kit"] = KW[_k["qid"]]["kit"]; _k["kitSezon"] = KW[_k["qid"]].get("kitSezon")
W = json.load(open(f"{B}/wikidane.json"))
OS, KL, DE = W["osoby"], W["kluby"], W["druzyny_en"]
TQ = json.load(open(f"{B}/tytuly_qid.json"))
UQ = json.load(open(f"{B}/uefa_qid.json"))
UZ = {z["id"]: z for z in json.load(open(f"{B}/uefa_zawodnicy.json"))}
MB = json.load(open(f"{B}/mapa_baza.json"))
KITY = json.load(open(f"{B}/kity_klas.json")) if os.path.exists(f"{B}/kity_klas.json") else {}
def _j(n):
    return json.load(open(f"{B}/{n}")) if os.path.exists(f"{B}/{n}") else {}


SM, TJ, WW, KAR = _j("smaczki.json"), _j("trenerzy_jezyki.json"), _j("wzrost_wiki.json"), _j("kariera_wiki.json")  # smaczki.py, kity_jezyki.py, wzrost.py
OSM = json.load(open(f"{B}/osm_euro.json")) if os.path.exists(f"{B}/osm_euro.json") else {}
DOC, SZJ, OSMA = _j("dociagnij.json"), _j("sztab_jezyki.json"), _j("osm_adresy.json")  # + osm_adresy.py (OSM addr:*, położenie po nazwie)  # dociagnij.py (P413, P1448/P159/P6375, wzrost/waga z kolejnych wiki), sztab_jezyki.py
DPOZ, DKL, DWZ, DWSP = DOC.get("pozycje", {}), DOC.get("kluby", {}), DOC.get("wzrost", {}), DOC.get("wspStadionow", {})
# oryginalne herby obcych klubów (agent herbów: src/data/herbyObce.ts) — klucz „obcy-uefa-<id klubu UEFA>” albo dokładna nazwa
_HO = open(os.path.join(G, "src", "data", "herbyObce.ts"), encoding="utf-8").read() if os.path.exists(os.path.join(G, "src", "data", "herbyObce.ts")) else ""
HERB_KLUCZE = set(re.findall(r'^  "(obcy-[^"]+)": require', _HO, re.M))
HERB_NAZWY = {a: b for a, b in re.findall(r'^  "([^"]+)": "(obcy-[^"]+)",', _HO, re.M) if b in HERB_KLUCZE}
baza_txt = open(os.path.join(D, "baza.ts"), encoding="utf-8").read()
BAZA = {r[0]: r for r in re.findall(r'\["([^"]+)", "([^"]+)", "([^"]+)", "([A-Z]{3})"', baza_txt)}

# ——— kraje: kod (FIFA/UEFA) → polska nazwa ———
KRAJ = dict(re.findall(r'\{ kod: "([A-Z]{3})", nazwa: "([^"]+)"', open(os.path.join(D, "kraje.ts"), encoding="utf-8").read()))
glosy = collections.defaultdict(collections.Counter)


def tq(t):
    return TQ.get(t[0].upper() + t[1:]) if t else None


for k in L:
    for g in k["kadra"]:
        q = tq(g.get("art")) or (UQ.get(g.get("uefa")) if g.get("uefa") else None)
        kod = g.get("nat") or (UZ[g["uefa"]].get("countryCode") if g.get("uefa") else None)
        o = OS.get(q or "", {})
        if kod and o.get("obyw"):
            for c in o["obyw"][:1]:
                glosy[kod][c] += 1
for kod, c in glosy.items():
    if kod not in KRAJ:
        naz, ile = c.most_common(1)[0]
        if ile >= 2 and not naz.startswith("Q"):
            KRAJ[kod] = naz
RECZNE = {"ENG": "Anglia", "SCO": "Szkocja", "WAL": "Walia", "NIR": "Irlandia Północna", "USA": "Stany Zjednoczone", "CIV": "Wybrzeże Kości Słoniowej",
          "COD": "Demokratyczna Republika Konga", "CGO": "Kongo", "KOR": "Korea Południowa", "CPV": "Republika Zielonego Przylądka", "GUI": "Gwinea",
          "GNB": "Gwinea Bissau", "EQG": "Gwinea Równikowa", "RSA": "Republika Południowej Afryki", "NED": "Holandia", "SUI": "Szwajcaria", "GER": "Niemcy",
          "CRO": "Chorwacja", "DEN": "Dania", "POR": "Portugalia", "GRE": "Grecja", "BUL": "Bułgaria", "KVX": "Kosowo", "KOS": "Kosowo", "CUW": "Curaçao",
          "SUR": "Surinam", "IRL": "Irlandia", "NZL": "Nowa Zelandia", "TRI": "Trynidad i Tobago", "JAM": "Jamajka", "HAI": "Haiti", "DOM": "Dominikana",
          "BRA": "Brazylia", "ARG": "Argentyna", "URU": "Urugwaj", "PAR": "Paragwaj", "CHI": "Chile", "COL": "Kolumbia", "VEN": "Wenezuela", "ECU": "Ekwador",
          "PER": "Peru", "BOL": "Boliwia", "MEX": "Meksyk", "CAN": "Kanada", "JPN": "Japonia", "AUS": "Australia", "NGA": "Nigeria", "GHA": "Ghana",
          "SEN": "Senegal", "CMR": "Kamerun", "MLI": "Mali", "MAR": "Maroko", "ALG": "Algieria", "TUN": "Tunezja", "EGY": "Egipt", "BFA": "Burkina Faso",
          "GAM": "Gambia", "TOG": "Togo", "BEN": "Benin", "GAB": "Gabon", "ANG": "Angola", "MOZ": "Mozambik", "ZAM": "Zambia", "ZIM": "Zimbabwe",
          "KEN": "Kenia", "UGA": "Uganda", "TAN": "Tanzania", "ETH": "Etiopia", "LBR": "Liberia", "SLE": "Sierra Leone", "IRN": "Iran", "IRQ": "Irak",
          "SYR": "Syria", "JOR": "Jordania", "LBN": "Liban", "KSA": "Arabia Saudyjska", "UZB": "Uzbekistan", "TJK": "Tadżykistan", "KGZ": "Kirgistan",
          "TKM": "Turkmenistan", "CHN": "Chiny", "PHI": "Filipiny", "IDN": "Indonezja", "THA": "Tajlandia", "VIE": "Wietnam", "PLE": "Palestyna",
          "CRC": "Kostaryka", "HON": "Honduras", "PAN": "Panama", "GUA": "Gwatemala", "SLV": "Salwador", "CUB": "Kuba", "MTQ": "Martynika", "GLP": "Gwadelupa",
          "GUF": "Gujana Francuska", "MAD": "Madagaskar", "COM": "Komory", "MTN": "Mauretania", "NIG": "Niger", "SUD": "Sudan", "BDI": "Burundi", "RWA": "Rwanda",
          "LBY": "Libia", "CTA": "Republika Środkowoafrykańska", "CHA": "Czad", "NAM": "Namibia", "BOT": "Botswana", "MWI": "Malawi", "SSD": "Sudan Południowy"}
for a, b in RECZNE.items():
    KRAJ.setdefault(a, b)


def kraj(kod):
    return KRAJ.get(kod or "", None)


POZ = {"GK": "BR", "DF": "OBR", "MF": "POM", "FW": "NAP", "GOALKEEPER": "BR", "DEFENDER": "OBR", "MIDFIELDER": "POM", "FORWARD": "NAP"}
KAT_POZ = {"BR": "BR", "SO": "OBR", "LO": "OBR", "PO": "OBR", "LWA": "OBR", "PWA": "OBR", "DP": "POM", "SP": "POM", "OP": "POM", "LP": "POM", "PP": "POM",
           "LS": "NAP", "PS": "NAP", "NAP": "NAP", "DN": "NAP"}
POZS = {"CENTRE_BACK": "SO", "STRIKER": "NAP", "CENTRAL_MIDFIELDER": "SP", "GOALKEEPER": "BR", "ATTACKING_MIDFIELDER": "OP", "DEFENSIVE_MIDFIELDER": "DP"}


def rok(s):
    m = re.search(r"(1[89]\d\d|20\d\d)", s or "")
    return int(m.group(1)) if m else None


def liczba(s):
    m = re.search(r"\d[\d,.\s]*\d|\d", (s or "").replace(" ", " "))
    if not m:
        return None
    x = re.sub(r"[,.\s]", "", m.group(0))
    return int(x) if x.isdigit() else None


def podziel(nazwa):
    cz = nazwa.split()
    if not cz:
        return "", ""
    if len(cz) == 1:
        return "", cz[0]
    # cząstki nazwiska (van, de, da, dos, del, di, le, el, ter, von, ben, al)
    for i, c in enumerate(cz[1:], 1):
        if c.lower() in ("van", "de", "da", "dos", "das", "del", "della", "di", "le", "el", "ter", "von", "ben", "al", "mac", "de la"):
            return " ".join(cz[:i]), " ".join(cz[i:])
    return " ".join(cz[:-1]), cz[-1]


def osoba_z(nazwa, art):
    """OsobaKlubuEuro: imię/nazwisko z wiki, data ur. i kraj z Wikidanych (gdy jest link)."""
    if not nazwa:
        return None
    nazwa = re.sub(r"\s*\(.*?\)", "", nazwa).split(";")[0].strip()
    if not nazwa or len(nazwa) > 50:
        return None
    im, nz = podziel(nazwa)
    o = {"imie": im, "nazwisko": nz}
    q = tq(art)
    w = OS.get(q or "", {})
    if w.get("dob"):
        o["dataUr"] = w["dob"][:10]
    if w.get("obyw") and not w["obyw"][0].startswith("Q"):
        o["kraj"] = w["obyw"][0]
    return o


def kariera(q):
    """Historia klubowa z Wikidanych (P54): klub, od, do, mecze, gole; bez reprezentacji."""
    o = OS.get(q or "", {})
    out, kadry = [], []
    for e in o.get("kariera", {}).values():
        nazwa = e.get("pl") or DE.get(e["q"]) or None
        if not nazwa:
            continue
        od, do = rok(e.get("od")), rok(e.get("do"))
        wpis = {"klub": nazwa, "od": od}
        if do:
            wpis["do"] = do
        for a, b in (("m", "mecze"), ("g", "gole")):
            try:
                wpis[b] = int(float(e[a]))
            except (KeyError, ValueError):
                pass
        if re.search(r"reprezentacja|national .*team|national under|U-?\d\d national|olympic", nazwa, re.I):
            kadry.append(wpis)
        else:
            out.append(wpis)
    out = [w for w in out if w["od"]] + [w for w in out if not w["od"]]
    out.sort(key=lambda w: (w["od"] or 9999, w.get("do") or 9999))
    return out, kadry


def zawodnik(g, k):
    z = UZ.get(g.get("uefa")) if g.get("uefa") else None
    q = tq(g.get("art")) or (UQ.get(g.get("uefa")) if g.get("uefa") else None)
    w = OS.get(q or "", {})
    if z:
        t = z["translations"]
        im, nz = (t.get("firstName", {}).get("EN") or "").strip(), (t.get("lastName", {}).get("EN") or "").strip()
        if not nz:
            im, nz = podziel(z["internationalName"])
        elif not im and " " in nz:
            im, nz = podziel(nz)  # UEFA podaje całość w nazwisku (np. „Arda Güler”) — imię + nazwisko jak w danych polskich
    else:
        im, nz = podziel(re.sub(r"\s*\(.*?\)", "", g["nazwa"]))
    r = {"imie": im, "nazwisko": nz}
    dob = (z or {}).get("birthDate") or (w.get("dob") or "")[:10] or None
    if dob:
        r["dataUr"] = dob
    kr = kraj(g.get("nat")) or kraj((z or {}).get("countryCode"))
    if kr:
        r["kraj"] = kr
    r["pozycja"] = POZ.get((g.get("poz") or "").upper()) or POZ.get((z or {}).get("fieldPosition", "")) or "POM"
    ps = POZS.get((z or {}).get("detailedFieldPosition", ""))
    if not ps:  # Wikidane P413 — pierwsza pozycja zgodna z kategorią (UEFA / kadra)
        ps = next((x for x in DPOZ.get(q or "", []) if KAT_POZ.get(x) == r["pozycja"]), None)
    if ps:
        r["pozycjaSzczegolowa"] = ps
    nr = g.get("nr") or (z or {}).get("clubJerseyNumber")
    if nr and str(nr).isdigit():
        r["numer"] = int(nr)
    ww = dict(DWZ.get(q or "", {}), **{a: b for a, b in WW.get(q or "", {}).items() if b})  # infoboksy artykułów (en/it/es/de), gdy brak w UEFA i Wikidanych
    h = (z or {}).get("height") or (round(float(w["wzrost"]) * 100) if w.get("wzrost") else None) or ww.get("wzrost")
    if h and 150 <= h <= 210:
        r["wzrost"] = int(h)
    m = (z or {}).get("weight") or (round(float(w["waga"])) if w.get("waga") else None) or ww.get("waga")
    if m and 50 <= m <= 110:
        r["waga"] = int(m)
    zr = []
    if z:
        zr.append("uefa")
    if g.get("art") or g.get("nazwa"):
        zr.append("wiki")
    if q:
        zr.append(q)
    hist, kadry = kariera(q)
    ke = KAR.get(q or "", {}).get("h") or []  # infoboks en (lata, kluby, mecze, gole) — pełniejszy niż P54, gdy ma więcej wpisów
    if len(ke) > len(hist):
        hist = [dict({"klub": w[0], "od": w[1]}, **({"do": w[2]} if w[2] else {}), **({"mecze": w[3]} if w[3] >= 0 else {}), **({"gole": w[4]} if w[4] >= 0 else {}),
                     **({"wyp": 1} if len(w) > 5 and w[5] else {})) for w in ke]
    return r, hist, kadry, zr, (g.get("uwagi") or "")


def kolor(h):
    h = (h or "").strip().lstrip("#")
    return "#" + h.lower() if re.fullmatch(r"[0-9a-fA-F]{6}", h) else None


def komplet(k, nr):
    st = k["kit"].get(nr)
    if not st:
        return None, None
    kl = KITY.get(f"{k['qid']}|{nr}", {})
    body, la = kolor(st.get("body")), kolor(st.get("leftarm"))
    sh, so = kolor(st.get("shorts")), kolor(st.get("socks"))
    kos = kl.get("koszulka") or body
    if not kos:
        return None, None
    c = {"koszulka": kos}
    wz = kl.get("wzor")
    if not wz:
        p = (st.get("pattern_b") or "").lower()
        wz = ("pasy" if re.search(r"stripe|vertical", p) else "pasyPoziome" if re.search(r"hoop|horizontal", p) else "szarfa" if "sash" in p
              else "polowki" if "halves" in p or "half" in p else "kratka" if re.search(r"check|quarter", p) else None)
        if not wz and la and body and la != body and not p:
            wz = "rekawy"
    if wz:
        c["wzor"] = wz
    def rozne(a, b):
        return a and b and sum(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5)) > 90
    k2 = kl.get("kolor2") or (la if rozne(la, kos) else None) or (sh if rozne(sh, kos) else None) or (so if rozne(so, kos) else None)
    if k2:
        c["kolor2"] = k2
    if kl.get("kolnierz"):
        c["kolnierz"] = kl["kolnierz"]
    c["spodenki"] = kl.get("spodenki") or sh or kos
    c["getry"] = kl.get("getry") or so or c["spodenki"]
    m = re.search(r"(\d{2})(\d{2})", st.get("pattern_b") or st.get("pattern_la") or "")
    sezon = st.get("_sezon")
    if not sezon and m and int(m.group(2)) == (int(m.group(1)) + 1) % 100:
        sezon = f"20{m.group(1)}/{m.group(2)}"
    c["opis"] = ("Bramkarski" + (f" ({nr[2]})" if nr in ("bk2", "bk3") else "") if nr.startswith("bk") else ("Domowy", "Wyjazdowy", "Trzeci")[int(nr) - 1]) + (f" {sezon}" if sezon else "")
    return c, sezon


RUNDY = {"1R": "I runda", "2R": "II runda", "3R": "III runda", "1Q": "I runda el.", "2Q": "II runda el.", "3Q": "III runda el.", "Q": "eliminacje",
         "PO": "baraż", "1/16": "1/16 finału", "1/8": "1/8 finału", "1/4": "ćwierćfinał", "1/2": "półfinał", "F": "finał", "First round": "I runda",
         "Second round": "II runda", "Third round": "III runda", "Play-off round": "baraż", "Quarter-finals": "ćwierćfinał", "Semi-finals": "półfinał", "Final": "finał"}
ROZGR = {"UEFA Champions League": "Liga Mistrzów", "European Cup": "Puchar Europy", "UEFA Cup": "Puchar UEFA", "UEFA Europa League": "Liga Europy",
         "UEFA Europa Conference League": "Liga Konferencji Europy", "UEFA Conference League": "Liga Konferencji Europy", "Liga Konferencji": "Liga Konferencji Europy",
         "European Cup Winners' Cup": "Puchar Zdobywców Pucharów", "UEFA Cup Winners' Cup": "Puchar Zdobywców Pucharów", "UEFA Intertoto Cup": "Puchar Intertoto",
         "Inter-Cities Fairs Cup": "Puchar Miast Targowych", "Puchar Europy Mistrzów Klubowych": "Puchar Europy", "Puchar": ""}
GDZIE = {"D": "u siebie", "W": "na wyjeździe", "N": "na neutralnym boisku", "H": "u siebie", "A": "na wyjeździe"}


def mecz_pl(x):
    """Mecz z polskim klubem po polsku: sezon 1976/77, nazwy rozgrywek i rund, „(W)” → „na wyjeździe”."""
    r = re.sub(r"[;\s]+", " ", x["runda"]).strip()
    m = re.match(r"(?i)grupa\s+(\w+)$|group\s+(\w+)$", r)
    r = f"faza grupowa, gr. {m.group(1) or m.group(2)}" if m else ("faza ligowa" if re.match(r"(?i)faza ligowa|league phase", r) else RUNDY.get(r, r))
    wyn = [re.sub(r"\s*\(([DWNHA])\)$", lambda g: " " + GDZIE[g.group(1)], w) for w in x["wyniki"]]
    kol = list(x["kolumny"])
    for j, w in enumerate(wyn):  # faza grupowa: trzecia kolumna to miejsce w grupie, nie wynik dwumeczu
        if re.search(r"miejsce|place|\d\.\s*$", w) and not re.search(r"\d–\d", w):
            wyn[j] = f"w grupie: {w}"
            if j < len(kol):
                kol[j] = ""
    rywal = x["rywal"].replace("Warsaw", "Warszawa").replace("Dyskobolia Grodzisk", "Dyskobolia Grodzisk Wlkp.")
    return {"sezon": re.sub(r"^(\d{4})[–-](\d{2})$", r"\1/\2", x["sezon"]), "rozgrywki": ROZGR.get(x["rozgrywki"], x["rozgrywki"]), "runda": r,
            "rywal": rywal, "wyniki": wyn, "kolumny": kol}


# stadiony brakujące w en.wikipedii i Wikidanych — z infoboksu Wikipedii w języku kraju (źródło w krotce)
STADION_JEZ = {"Q12760457": ("SRC Mladost", 1200, "Pančevo", "https://sr.wikipedia.org/wiki/ФК_Железничар_Панчево")}


JEZ_KRAJU = {"ESP": "es", "ITA": "it", "FRA": "fr", "GER": "de", "AUT": "de", "SUI": "de", "NED": "nl", "BEL": "nl", "POR": "pt", "TUR": "tr", "GRE": "el",
             "CYP": "el", "CZE": "cs", "SVK": "sk", "HUN": "hu", "ROU": "ro", "MDA": "ro", "CRO": "hr", "SRB": "sr", "BIH": "bs", "SVN": "sl", "BUL": "bg",
             "UKR": "uk", "RUS": "ru", "BLR": "be", "KAZ": "kk", "AZE": "az", "GEO": "ka", "ARM": "hy", "ISR": "he", "SWE": "sv", "NOR": "nb", "DEN": "da",
             "FIN": "fi", "ISL": "is", "EST": "et", "LVA": "lv", "LTU": "lt", "ALB": "sq", "KOS": "sq", "MKD": "mk", "MNE": "sr", "MLT": "mt", "LUX": "lb",
             "AND": "ca", "SMR": "it", "GIB": "en", "ENG": "en", "SCO": "en", "WAL": "en", "NIR": "en", "IRL": "en", "FRO": "fo"}


# Ręczne korekty herbu (sprawdzone wizualnie): lista klubów miała id UEFA innego klubu — 50058 to AC Milan, Inter to 50138.
KOREKTA_HERBU = {"ITA-internazionale": "obcy-uefa-50138"}

# ——— budowa ———
UZUP, SZCZ, HIST, BRAKI = [], {}, {}, collections.defaultdict(list)
for k in L:
    if k["kraj3"] == "POL":
        continue  # polskie kluby — świat gry (rostery-pelne.json)
    kid = MB.get(k["qid"], [None])[0] or f"{k['kraj3']}-{slug(k.get('uefaNazwa') or k['nazwaEn'])}"
    w = KL.get(k["qid"], {})
    ib = k["ib"]
    rec = {"id": kid}
    if kid not in BAZA:
        _n = w.get("plw") or w.get("pl") or k["nazwaEn"]
        if _n.startswith("http"):  # „plw” bywa adresem artykułu — tytuł z adresu
            _n = urllib.parse.unquote(_n.rsplit("/", 1)[-1]).replace("_", " ")
        rec["nazwa"] = _n.split(" (")[0]
        rec["nazwaUefa"] = k.get("uefaNazwa") or k["nazwaEn"]
        rec["kraj"] = k["kraj3"]
        BRAKI["poza_baza"].append(kid)
    hk = f"obcy-uefa-{k.get('uefaId')}" if k.get("uefaId") and f"obcy-uefa-{k.get('uefaId')}" in HERB_KLUCZE else None
    hk = hk or next((HERB_NAZWY[x] for x in (k.get("tytul"), k["artykul"], k["nazwaEn"], k.get("uefaNazwa")) if x and x in HERB_NAZWY), None)
    hk = KOREKTA_HERBU.get(kid, hk)  # błędne dopasowanie id UEFA w liście (Inter → 50058 = AC Milan)
    if hk:
        rec["herb"] = hk
    else:
        BRAKI["herb"].append(kid)
    # stadion: infobox (aktualny) + Wikidane (pojemność, położenie, miasto)
    stl = k["ib_link"].get("ground") or k["ib_link"].get("stadium")
    stq = tq(stl)
    sts = w.get("stadiony", {})
    s = sts.get(stq) if stq in sts else (next(iter(sts.values())) if len(sts) == 1 else None)
    nazwa_st = czysc(ib.get("ground") or ib.get("stadium") or "") or (s or {}).get("stEn")
    if s and s.get("stL") and not re.search(r"\(", s["stL"]):
        nazwa_st = s["stL"]
    if nazwa_st:
        rec["stadion"] = nazwa_st.split(";")[0].strip()
    if "stadion" not in rec and k["qid"] in STADION_JEZ:  # brak w en/Wikidanych → infoboks w języku kraju
        rec["stadion"], _poj, rec["miasto"], _zr = STADION_JEZ[k["qid"]]
        ib = dict(ib, capacity=str(_poj))
    poj = liczba(ib.get("capacity"))
    if not poj and s and s.get("caps"):
        poj = int(max(s["caps"]))
    if poj and poj > 300:
        rec["pojemnosc"] = poj
    if s and s.get("cityL"):
        rec["miasto"] = s["cityL"]
    zal = rok(w.get("inc")) or rok(ib.get("founded"))
    if zal:
        rec["zalozony"] = zal
    barwy = [b for b in (kolor(x) for x in w.get("barwy", [])) if b][:2]
    if len(barwy) < 2:
        st1 = k["kit"].get("1", {})
        for x in (st1.get("body"), st1.get("shorts"), st1.get("leftarm"), st1.get("socks")):
            c = kolor(x)
            if c and c not in barwy:
                barwy.append(c)
        barwy = barwy[:2]
    if len(barwy) == 2:
        rec["barwy"] = barwy
    nick = ib.get("nickname", "")
    if nick:
        rec["przydomek"] = re.sub(r"\s*\(.*?\)", "", nick.split(";")[0]).strip(" ,'\"")[:60] or None
        if not rec["przydomek"]:
            rec.pop("przydomek")
    tr = osoba_z(ib.get("manager") or ib.get("head_coach") or ib.get("mgrname"), k["ib_link"].get("manager") or k["ib_link"].get("head_coach") or k["ib_link"].get("mgrname"))
    tj = TJ.get(k["qid"])
    if not tr and tj:  # infoboks Wikipedii w innym języku (np. pt: „treinador”)
        tr = osoba_z(czysc(link(tj["tekst"])[1] or tj["tekst"]), None)
    if tr:
        rec["trener"] = tr
    else:
        BRAKI["trener"].append(kid)
    pr = osoba_z(ib.get("chairman") or ib.get("chrname") or ib.get("president"), k["ib_link"].get("chairman") or k["ib_link"].get("chrname"))
    if pr:
        rec["prezes"] = pr
    # kadra: wiki + zgłoszeni do UEFA spoza listy wiki
    kadra, widz, uwagi = [], set(), {}
    gracze = list(k["kadra"]) + [{"uefa": i, "nazwa": UZ[i]["internationalName"]} for i in k.get("uefaTylko", [])]
    for g in gracze:
        r, hist, kadry, zr, uw = zawodnik(g, k)
        if not r["nazwisko"]:
            continue
        klucz = (n(r["nazwisko"]), r.get("dataUr") or n(r["imie"]))
        if klucz in widz:
            continue
        widz.add(klucz)
        uwk = {}
        if re.search(r"on loan from", uw, re.I):
            uwk["wypozyczonyZ"] = re.sub(r"\[\[|\]\]", "", re.sub(r"(?i).*on loan from\s*", "", uw)).strip()  # bez znaczników wiki „[[”
        if re.search(r"captain", uw, re.I) and not re.search(r"vice", uw, re.I):
            uwk["kapitan"] = True
        if uwk:
            uwagi[f"{r['nazwisko']}|{r.get('dataUr', '')}"] = uwk
        if g.get("uefa") and not g.get("nazwa") == None and "art" not in g and r.get("numer") in {x.get("numer") for x in kadra}:
            r.pop("numer", None)  # numer z listy B UEFA koliduje z numerem w kadrze ligowej
        kadra.append(r)
        if hist or kadry:
            HIST[f"{kid}|{r['nazwisko']}|{r.get('dataUr', '')}"] = {"h": hist, **({"r": kadry} if kadry else {})}
    kadra.sort(key=lambda r: (["BR", "OBR", "POM", "NAP"].index(r["pozycja"]), r.get("numer") or 999))
    if kadra:
        rec["kadra"] = kadra
    # stroje
    sety = {}
    sez = collections.Counter()
    for nr, nazwa in (("1", "domowy"), ("2", "wyjazdowy"), ("3", "trzeci")):
        c, sz = komplet(k, nr)
        if c:
            sety[nazwa] = c
            if sz:
                sez[sz] += 1
    bk = [c for c in (komplet(k, n)[0] for n in ("bk1", "bk2", "bk3")) if c]
    if bk:
        sety["bramkarz"] = bk
    if "domowy" in sety and "wyjazdowy" in sety:
        rec["stroje"] = {"sezon": sez.most_common(1)[0][0] if sez else "", **sety}
    else:
        BRAKI["stroje"].append(kid)
    if "trzeci" not in sety:
        BRAKI["trzeci_stroj"].append(kid)
    art = "https://en.wikipedia.org/wiki/" + (k.get("tytul") or k["artykul"]).replace(" ", "_")
    zrodla = [art, f"https://www.wikidata.org/wiki/{k['qid']}"]
    if k.get("uefaId"):
        zrodla.append(f"https://comp.uefa.com/v2/players (zgłoszenia UEFA 2026/27, clubId={k['uefaId']})")
    if tj and rec.get("trener"):
        zrodla.append(tj["zrodlo"])
    rec["zrodla"] = zrodla
    UZUP.append(rec)
    # szczegóły (rozszerzenie formatu — osobny plik)
    sz = {"udzial": k["udzial"], "pelnaNazwa": ib.get("full_name") or None}
    if uwagi:
        sz["uwagiKadry"] = uwagi
    if k.get("wspUefa") is not None:
        sz["wspUefa"] = k["wspUefa"]; sz["pozUefa"] = k.get("pozUefa")
    if s and s.get("coord"):
        m = re.match(r"Point\(([-\d.]+) ([-\d.]+)\)", s["coord"])
        if m:
            sz["lat"], sz["lon"] = round(float(m.group(2)), 5), round(float(m.group(1)), 5)
    kw = KW.get(k["qid"], {})
    if "lat" not in sz and kw.get("coord"):
        sz["lat"], sz["lon"] = kw["coord"]
    if "lat" not in sz and DWSP.get(k["qid"]):  # artykuł stadionu w en.wikipedii (prop=coordinates)
        sz["lat"], sz["lon"] = DWSP[k["qid"]]
    if "lat" not in sz and (OSMA.get("wsp") or {}).get(kid):  # OSM: obiekt stadionu po nazwie w kraju klubu
        sz["lat"], sz["lon"] = OSMA["wsp"][kid]
    if "lat" not in sz:
        BRAKI["wspolrzedne"].append(kid)
    if s and s.get("opened"):
        sz["otwarcie"] = rok(s["opened"])
    if w.get("przydomki"):
        sz["przydomki"] = w["przydomki"][:4]
    elif nick:
        sz["przydomki"] = [x.strip() for x in nick.split(";") if x.strip()][:4]
    sztab = []
    szj = SZJ.get(k["qid"]) if not k["sztab"] else None  # sztab_jezyki.py: artykuł klubu w innym języku
    for x in (k["sztab"] or (szj or {}).get("sztab", [])):
        # tylko sztab pierwszej drużyny: bez znaczników tabel, drużyn młodzieżowych, rezerw, kobiet i akademii
        if (re.search(r"\{\||wikitable|is the current|women|ladies|\bu-?\d\d|under-\d\d|reserve|academy|youth|emerging", x["rola"], re.I)
                or x["nazwa"].lower() in ("name", "position")):
            continue
        for nm in x["nazwa"].split(";"):
            o = osoba_z(nm.strip(), x.get("art") if ";" not in x["nazwa"] else None)
            if o:
                sztab.append({"rola": x["rola"], **o})
    if sztab:
        sz["sztab"] = sztab[:20]
        if szj:
            sz.setdefault("zrodlaDod", []).append(szj["zr"])
    else:
        BRAKI["sztab"].append(kid)
    # dane klubu z Wikidanych: nazwa oficjalna (P1448), siedziba (P159), adres (P6375); stadion: adres, kod pocztowy
    dk = DKL.get(k["qid"], {})
    no = dk.get("nazwyOficjalne", {})
    if no:
        sz["nazwaOficjalna"] = next((no[j] for j in (JEZ_KRAJU.get(k["kraj3"]), "en", "") if j in no), next(iter(no.values())))
    if dk.get("siedziba") and not re.fullmatch(r"Q\d+", dk["siedziba"]):
        sz["siedziba"] = dk["siedziba"]
    if dk.get("adres"):
        sz["adres"] = dk["adres"]
    sd = dk.get("stadiony", {}).get(stq) if stq else None
    sd = sd or (next(iter(dk.get("stadiony", {}).values())) if len(dk.get("stadiony", {})) == 1 else None)
    if sd and sd.get("adres"):
        sz["adresStadionu"] = sd["adres"] + (f", {sd['kod']}" if sd.get("kod") and sd["kod"] not in sd["adres"] else "")
    elif (OSMA.get("adresy") or {}).get(kid):  # OSM addr:* obiektu stadionu
        sz["adresStadionu"] = OSMA["adresy"][kid]
    if "adresStadionu" not in sz:
        BRAKI["adres_stadionu"].append(kid)
    sz["kity"] = {nr: {a: b for a, b in k["kit"][nr].items() if not a.startswith("_")} for nr in k["kit"]}
    sz["zrodla"] = {"dane": art, "wikidane": f"https://www.wikidata.org/wiki/{k['qid']}",
                    "stroje": [f"https://commons.wikimedia.org/wiki/File:Kit_body{st.get('pattern_b')}.png" for st in k["kit"].values() if st.get("pattern_b")]
                    + sorted({st["_zrodlo"] for st in k["kit"].values() if st.get("_zrodlo")}) + ([k["kitSezon"]] if k.get("kitSezon") else [])}
    o = OSM.get(kid, {})
    if o.get("uklad"):
        sz["uklad"] = {a: o["uklad"][a] for a in ("boisko", "trybuny", "bieznia", "maszty") if a in o["uklad"]}
    sm = SM.get(k["qid"], {})
    smk = {a: sm[a] for a in ("meczeZPolska", "sukcesyEuropa", "legendy") if sm.get(a)}
    if smk.get("meczeZPolska"):
        smk["meczeZPolska"] = [mecz_pl(x) for x in smk["meczeZPolska"]]
    if smk.get("sukcesyEuropa"):
        smk["sukcesyEuropa"] = [re.sub(r"(\d{2})-(\d{2})-(\d{4})", r"\1.\2.\3", re.sub(r"\s*wg źródła", "", x)) for x in smk["sukcesyEuropa"]]
    if sm.get("legendy"):  # tylko osoby (bez nazw lig, klubów kibica itp.)
        lg = [x for x in sm["legendy"] if re.match(r"^[A-ZÀ-ÞĀ-ž]", x) and not re.search(r"\b(?:League|Liga|club|Club|Cup|Trophy|Award|FC|national|team|Stadium)\b", x)]
        if lg:
            smk["legendy"] = lg
        else:
            smk.pop("legendy", None)
    if sm.get("stadion"):
        st0 = sm["stadion"]
        so = {}
        if st0.get("przydomek"):
            pd = re.sub(r"\s*\(.*?\)|[\"“”„']", "", st0["przydomek"].split(";")[0]).strip(" ,")
            if pd:
                so["przydomek"] = pd
        rf = st0.get("rekordFrekwencji", "")
        mm = re.search(r"\d{1,3}(?:[ ,.\u00a0]\d{3})+|\d{4,6}", rf)
        if mm and not re.search(r"concert|tour|koncert|boxing|rugby|NFL|music", rf, re.I):
            widzow = int(re.sub(r"\D", "", mm.group(0)))
            rok_r = re.findall(r"(?:18|19|20)\d{2}", rf[mm.end():] or rf)
            if 1000 <= widzow <= 200000:
                so["rekordFrekwencji"] = f"{widzow:,}".replace(",", " ") + (f" widzów ({rok_r[0]})" if rok_r else " widzów")
        if st0.get("architekt"):
            so["architekt"] = re.sub(r"\s*\(.*?\)", "", st0["architekt"]).replace(";", ",").strip(" ,")
        NAW = {"grass": "trawa naturalna", "natural grass": "trawa naturalna", "hybrid": "trawa hybrydowa", "hybrid grass": "trawa hybrydowa",
               "artificial turf": "sztuczna", "artificial grass": "sztuczna", "artificial": "sztuczna", "astroturf": "sztuczna"}
        nw = NAW.get(re.sub(r"\s*\(.*?\)", "", st0.get("nawierzchnia", "")).strip().lower())
        if nw:
            so["nawierzchnia"] = nw
        ot = re.findall(r"(?:18|19|20)\d{2}", st0.get("otwarcie", ""))
        if ot:
            so["otwarcie"] = ot[0]
        if st0.get("dawneNazwy"):
            so["dawneNazwy"] = st0["dawneNazwy"].replace(";", ",").strip(" ,")
        if so:
            smk["stadion"] = so
    if smk:
        zr = list(dict.fromkeys(sm.get("zrMecze", []) + [x for x in (sm.get("zrSukcesy"), sm.get("zrLegendy"), sm.get("stadion", {}).get("zr")) if x]))
        sz["smaczki"] = dict(smk, zrodla=zr)
    SZCZ[kid] = sz
    if not kadra:
        BRAKI["kadra"].append(kid)
    if "stadion" not in rec:
        BRAKI["stadion"].append(kid)


_otwarte = []


def atom(sciezka):
    """Zapis atomowy (plik tymczasowy + os.replace) — bundler nigdy nie widzi połowy pliku."""
    f = open(sciezka + ".tmp", "w", encoding="utf-8")
    _otwarte.append((f, sciezka))
    return f


def ts(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":"))


NAGL = ("// WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie (opis: scripts/kluby-europejskie/README.md).\n"
        "// Źródła: en.wikipedia.org (infoboksy, kadry pierwszych drużyn, sztaby, stroje), www.wikidata.org (daty urodzenia, wzrost, waga,\n"
        "// obywatelstwo, kariera P54, stadiony P115/P1083/P625, rok założenia P571), comp.uefa.com (zgłoszenia zawodników UEFA 2026/27,\n"
        "// współczynniki klubowe). Treści Wikipedii/Wikidanych: CC BY-SA / CC0. Brak danych = pole puste.\n")
KADRY = {}
for r in UZUP:
    if "kadra" in r:
        KADRY[r["id"]] = [[z["imie"], z["nazwisko"], z.get("dataUr", ""), z.get("kraj", ""), z["pozycja"], z.get("pozycjaSzczegolowa", ""),
                           z.get("numer", 0), z.get("wzrost", 0), z.get("waga", 0)] for z in r.pop("kadra")]
with atom(os.path.join(D, "uzupelnienia.ts")) as f:
    f.write(NAGL + "// Klucz = `id` z baza.ts (kluby spoza bazy — z nazwą i krajem). Format: typy.ts (UzupelnienieKlubu). Kadry: kadry.ts,\n"
            "// kariery: historia.ts, szczegóły: szczegoly.ts — ładowane leniwie przez src/engine/klubyEuropejskieRealne.\n")
    f.write('import type { UzupelnienieKlubu } from "./typy";\n\n')
    f.write("export const UZUPELNIENIA: UzupelnienieKlubu[] = [\n")
    for r in UZUP:
        f.write("  " + ts(r) + ",\n")
    f.write("];\n")
with atom(os.path.join(D, "kadry.ts")) as f:
    f.write(NAGL + "// Kadry 2026/27: [imię, nazwisko, data ur., kraj, pozycja, poz. szczegółowa, numer, wzrost cm, waga kg] (puste = \"\"/0).\n"
            "// Wartości rynkowe: brak publicznego źródła dostępnego bez blokad — pole puste. Ładowane leniwie.\n")
    f.write('import type { WierszKadryEuro } from "./typyRealne";\n\n')
    f.write("export const KADRY: Record<string, WierszKadryEuro[]> = {\n")
    for kid, w in KADRY.items():
        f.write(f"  {json.dumps(kid)}: " + ts(w) + ",\n")
    f.write("};\n")
with atom(os.path.join(D, "szczegoly.ts")) as f:
    f.write(NAGL + "// Szczegóły spoza wspólnego formatu: udział w pucharach 2026/27, współczynnik UEFA, położenie stadionu (lat/lon),\n"
            "// otwarcie, przydomki, sztab, parametry strojów z infoboksu (nakładki Commons), układ obiektu z OSM. Ładowane leniwie.\n")
    f.write('import type { SzczegolyKlubuEuro } from "./typyRealne";\n\n')
    f.write("export const SZCZEGOLY: Record<string, SzczegolyKlubuEuro> = {\n")
    for kid, sz in SZCZ.items():
        f.write(f"  {json.dumps(kid)}: " + ts(sz) + ",\n")
    f.write("};\n")
with atom(os.path.join(D, "historia.ts")) as f:
    f.write(NAGL + "// Kariera klubowa (h) i reprezentacyjna (r) zawodników: klucz „id klubu|nazwisko|data ur.”. Ładowane leniwie (podgląd).\n")
    f.write('import type { HistoriaZawodnikaEuro } from "./typyRealne";\n\n')
    f.write("export const HISTORIA: Record<string, HistoriaZawodnikaEuro> = {\n")
    def zw(l):
        # 6. pole 1 = wypożyczenie („→ Klub (loan)” w infoboksie; wzrost.py: nazwa_klubu) — nazwa klubu bez dopisku „(wyp.)”
        return [[w["klub"], w.get("od") or 0, w.get("do") or 0, w.get("mecze", -1), w.get("gole", -1)] + ([1] if w.get("wyp") else []) for w in l]
    for kl, h in HIST.items():
        f.write(f"  {json.dumps(kl, ensure_ascii=False)}: " + ts({"h": zw(h["h"]), **({"r": zw(h["r"])} if h.get("r") else {})}) + ",\n")
    f.write("};\n")
# herby: nazwa w grze (polska z bazy, UEFA, en, uzupełnienia) → klucz oryginalnego herbu (data/herbyObce.ts) — ui/herbZNazwy.ts
ALIAS_BAZY = {"LVA-rfs": "LVA-rfs-riga", "FRO-h-boltfelag": "FRO-hb-torshavn", "ALB-dinamo-city": "ALB-dinamo-tirana"}
HN = {}
for k in L:
    if k["kraj3"] == "POL":
        continue
    kid = MB.get(k["qid"], [None])[0] or f"{k['kraj3']}-{slug(k.get('uefaNazwa') or k['nazwaEn'])}"
    r = next((x for x in UZUP if x["id"] == kid), None)
    if not r or not r.get("herb"):
        continue
    b = BAZA.get(kid) or BAZA.get(ALIAS_BAZY.get(kid, ""))
    for nz in ((b[1], b[2]) if b else ()) + (r.get("nazwa"), r.get("nazwaUefa"), k.get("uefaNazwa"), k["nazwaEn"]):
        if nz and not nz.startswith("http") and nz not in HN:
            HN[nz] = r["herb"]
with atom(os.path.join(D, "herby.ts")) as f:
    f.write("// WYGENEROWANE: scripts/kluby-europejskie/buduj.py — nie edytować ręcznie. Nazwy klubów pucharowych 2026/27 (polska z gry, UEFA,\n"
            "// angielska) → klucz ORYGINALNEGO herbu z data/herbyObce.ts (agent herbów; klucz „obcy-uefa-<id klubu UEFA>” albo dokładna nazwa\n"
            "// artykułu). Czytane przez ui/herbZNazwy.ts (indeks herbów obcych) — mały plik, bez obrazów.\n")
    f.write("export const HERBY_EURO_NAZWY: Record<string, string> = " + json.dumps(HN, ensure_ascii=False, indent=0).replace("\n", " ") + ";\n")
ot = {kid: v["ot"] for kid, v in OSM.items() if v.get("ot")}
with atom(os.path.join(D, "otoczenie.ts")) as f:
    f.write("// Otoczenie stadionów klubów europejskich z OpenStreetMap (© autorzy OpenStreetMap, ODbL) — ten sam format binarny co\n"
            "// src/data/otoczenieOsm.ts (koder scripts/stadiony/koduj.py). WYGENEROWANE: scripts/kluby-europejskie/osm.py + buduj.py. Leniwie.\n")
    f.write("export const OTOCZENIE_EURO: Record<string, string> = {\n")
    for kid, b in ot.items():
        f.write(f"  {json.dumps(kid)}: {json.dumps(b)},\n")
    f.write("};\n")
for f, sc in _otwarte:
    os.replace(sc + ".tmp", sc)
json.dump([{"id": kid, "lat": sz["lat"], "lon": sz["lon"]} for kid, sz in SZCZ.items() if "lat" in sz], open(f"{B}/osm_wej.json", "w"))
_poz = {r["id"]: r for r in UZUP}
json.dump([{"id": kid, "stadion": _poz[kid].get("stadion"), "miasto": _poz[kid].get("miasto"), "kraj3": kid[:3]} for kid, sz in SZCZ.items() if "lat" not in sz],
          open(f"{B}/osm_braki.json", "w"), ensure_ascii=False)
json.dump({"kluby": len(UZUP), "zawodnicy": sum(len(v) for v in KADRY.values()), "historia": len(HIST), "osm": len(ot),
           "braki": {a: b for a, b in BRAKI.items()}}, open(f"{B}/raport_buduj.json", "w"), ensure_ascii=False, indent=1)
print("kluby", len(UZUP), "zawodnicy", sum(len(v) for v in KADRY.values()), "historia", len(HIST), "osm", len(ot))
print({a: len(b) for a, b in BRAKI.items()})
