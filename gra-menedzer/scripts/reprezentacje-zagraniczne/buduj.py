"""Scalenie danych → pliki gry src/data/reprezentacje-zagraniczne/{kraje,kadry,flagi,stadiony,otoczenie}.ts.
Wejście (.dane/): parsed.json (parsuj.py), wikidane.json (wikidane.py), kity_klas.json (kity_klas.py z pipeline'u klubów),
ranking.json, flagi.json + flagi/*.svg (flagi.py), osm_z.json (osm.py), emblematy.json (opis emblematów — ręcznie, z obejrzenia
oryginałów). Nic nie zgadujemy: brak w źródłach = pole puste."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import B, GRA, TU
from powolania import powolanie_pl
from flaga_norm import normalizuj
import mlodziez

P = json.load(open(f"{B}/parsed.json"))
WD = json.load(open(f"{B}/wikidane.json")) if os.path.exists(f"{B}/wikidane.json") else {"osoby": {}, "federacje": {}, "druzyny": {}, "stadiony": {}}
KITY = json.load(open(f"{B}/kity_klas.json")) if os.path.exists(f"{B}/kity_klas.json") else {}
RANK = json.load(open(f"{B}/ranking.json"))
FL = json.load(open(f"{B}/flagi.json")) if os.path.exists(f"{B}/flagi.json") else {}
OSM = json.load(open(f"{B}/osm_euro.json")) if os.path.exists(f"{B}/osm_euro.json") else {}  # wynik scripts/kluby-europejskie/osm.py uruchomionego z KE_DANE=.dane
IW = json.load(open(f"{B}/inne_wiki.json")) if os.path.exists(f"{B}/inne_wiki.json") else {}   # inne_wiki.py: braki z es/fr/pt/it/de/ar/ru.wikipedii
MIW = json.load(open(f"{B}/mlodziez_iw.json")) if os.path.exists(f"{B}/mlodziez_iw.json") else {}   # mlodziez_iw.py: kadry młodzieżowe z innych Wikipedii
TRZ = json.load(open(f"{B}/trzeci.json")) if os.path.exists(f"{B}/trzeci.json") else {}   # trzeci_stroj.py: trzecie komplety z innych Wikipedii
MWD = json.load(open(f"{B}/mlodziez_wd.json")) if os.path.exists(f"{B}/mlodziez_wd.json") else {}   # mlodziez_wd.py: kadry młodzieżowe z Wikidanych
EMB = json.load(open(os.path.join(TU, "emblematy.json"))) if os.path.exists(os.path.join(TU, "emblematy.json")) else {}
D = os.path.join(GRA, "src", "data", "reprezentacje-zagraniczne")

# ——— UEFA (publiczne API uefa.com): stadiony meczów domowych i zgłoszone kadry w bieżących rozgrywkach ———
UM = json.load(open(f"{B}/uefa_mecze.json")) if os.path.exists(f"{B}/uefa_mecze.json") else []
UZ = json.load(open(f"{B}/uefa_zawodnicy.json")) if os.path.exists(f"{B}/uefa_zawodnicy.json") else []
UT = json.load(open(f"{B}/uefa_druzyny.json")) if os.path.exists(f"{B}/uefa_druzyny.json") else {}
U_KOD = {"KOS": "KVX"}
U_TYP = {"NATIONAL_MEN_TEAM_A": "A", "NATIONAL_MEN_U21": "U21", "NATIONAL_MEN_U19": "U19", "NATIONAL_MEN_U17": "U17"}
U_POZ = {"GOALKEEPER": "BR", "DEFENDER": "OBR", "MIDFIELDER": "POM", "FORWARD": "NAP"}
U_STAD = {}   # (kod, kat) → {id: [stadion, liczba, rozgrywki]}
for m in UM:
    st, kat = m.get("stadion") or {}, U_TYP.get(m.get("typDom") or "", m.get("kat"))
    dom = U_KOD.get(m["dom"], m["dom"])
    if not st.get("nazwa") or U_KOD.get(st.get("kraj"), st.get("kraj")) != dom:
        continue   # mecz na neutralnym terenie / u siebie poza krajem — nie „dom”
    e = U_STAD.setdefault((dom, kat), {}).setdefault(st["id"], [st, 0, set()])
    e[1] += 1; e[2].add(m["roz"])
U_KADRA = {}  # (kod, kat) → [zawodnik] — najnowszy sezon
for z in UZ:
    t = UT.get(z.get("nationalTeamId") or "")
    if not t or t["teamTypeDetail"] not in U_TYP:
        continue
    kod_, kat_ = U_KOD.get(t["teamCode"], t["teamCode"]), U_TYP[t["teamTypeDetail"]]
    for kk, rok in z["_roz"]:
        if kk == kat_:
            U_KADRA.setdefault((kod_, kat_, rok), []).append(z)


def bez_ak(x):
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", x) if unicodedata.category(c) != "Mn").lower()


def u_dziel(z):
    """Imię / nazwisko z internationalName; granica wg nazwiska na koszulce (nationalShirtName), inaczej ostatni wyraz."""
    n = z.get("internationalName") or ""
    import unicodedata
    bez = lambda x: "".join(c for c in unicodedata.normalize("NFD", x) if unicodedata.category(c) != "Mn").lower()
    sh = (z.get("nationalShirtName") or z.get("clubShirtName") or "").strip()
    cz = n.split()
    if sh and len(cz) > 1:
        for i in range(1, len(cz)):
            if bez(" ".join(cz[i:])) == bez(sh):
                return " ".join(cz[:i]), " ".join(cz[i:])
    return (" ".join(cz[:-1]), cz[-1]) if len(cz) > 1 else ("", n)


def u_stadiony(kod, kat):
    out = []
    for q, (st, n, roz) in sorted(U_STAD.get((kod, kat), {}).items(), key=lambda kv: -kv[1][1]):
        nm, neutr = nazwa_stadionu({"nazwa": st["nazwa"], "miasto": st.get("miasto")})
        if not nm:
            continue
        x = {"id": f"uefa:{q}", "nazwa": nm, "zrodlo": f"https://www.uefa.com (mecze domowe: {', '.join(sorted(roz))}; {n}×)" + (" (nazwa bez marki sponsora)" if neutr else "")}
        if st.get("miasto"): x["miasto"] = miasto_c(st["miasto"])
        if st.get("pojemnosc"): x["pojemnosc"] = st["pojemnosc"]
        if st.get("lat") is not None: x["lat"], x["lon"] = st["lat"], st["lon"]
        out.append(x)
    return out
os.makedirs(D, exist_ok=True)

KRAJ_KOD = dict(re.findall(r'\{ kod: "([A-Z]{3})", nazwa: "([^"]+)"', open(os.path.join(GRA, "src/data/kluby-europejskie/kraje.ts"), encoding="utf-8").read()))
KRAJ_KOD.update({k["kod"]: k["pl"] for k in P.values()})
KRAJ_KOD.update({"NLD": "Holandia", "DEU": "Niemcy", "PRT": "Portugalia", "CHE": "Szwajcaria", "HRV": "Chorwacja", "DNK": "Dania", "GRC": "Grecja", "BGR": "Bułgaria",
                 "SVN": "Słowenia", "LVA": "Łotwa", "KOS": "Kosowo", "KVX": "Kosowo", "ARG": "Argentyna", "BRA": "Brazylia", "URU": "Urugwaj", "USA": "Stany Zjednoczone",
                 "FAR": "Wyspy Owcze", "IRE": "Irlandia", "ITA": "Włochy", "ESP": "Hiszpania", "CHI": "Chile", "PER": "Peru", "VEN": "Wenezuela", "NGA": "Nigeria", "CMR": "Kamerun",
                 "KSA": "Arabia Saudyjska", "UAE": "Zjednoczone Emiraty Arabskie", "QAT": "Katar", "CHN": "Chiny", "Germany": "Niemcy", "Netherlands": "Holandia"})
RANK_ALIAS = {"United States": "USA", "Iran": "IR Iran", "Ivory Coast": "Côte d'Ivoire", "South Korea": "Korea Republic", "Turkey": "Türkiye", "DR Congo": "Congo DR",
              "Czech Republic": "Czechia", "Cape Verde": "Cabo Verde", "New Zealand": "Aotearoa New Zealand"}
from kraje_rz import RANKING_NAZWA  # noqa: E402
RANK_ALIAS.update(RANKING_NAZWA)

ROLE = {"head coach": "Selekcjoner", "manager": "Selekcjoner", "coach": "Trener", "assistant coach": "Asystent selekcjonera", "assistant coaches": "Asystent selekcjonera",
        "assistant manager": "Asystent selekcjonera", "assistant head coach": "Asystent selekcjonera", "assistant": "Asystent", "assistants": "Asystent",
        "goalkeeping coach": "Trener bramkarzy", "goalkeeper coach": "Trener bramkarzy", "goalkeeping coaches": "Trener bramkarzy", "goalkeeper coaches": "Trener bramkarzy",
        "fitness coach": "Trener przygotowania fizycznego", "fitness coaches": "Trener przygotowania fizycznego", "physical coach": "Trener przygotowania fizycznego",
        "athletic coach": "Trener przygotowania motorycznego", "conditioning coach": "Trener przygotowania motorycznego", "physiotherapist": "Fizjoterapeuta",
        "physiotherapists": "Fizjoterapeuta", "physio": "Fizjoterapeuta", "doctor": "Lekarz", "team doctor": "Lekarz", "doctors": "Lekarz", "team doctors": "Lekarz",
        "analyst": "Analityk", "match analyst": "Analityk", "video analyst": "Analityk wideo", "performance analyst": "Analityk", "analysts": "Analityk",
        "sporting director": "Dyrektor sportowy", "technical director": "Dyrektor techniczny", "team manager": "Kierownik drużyny", "kit manager": "Kierownik sprzętu",
        "general manager": "Dyrektor reprezentacji", "director": "Dyrektor", "masseur": "Masażysta", "nutritionist": "Dietetyk", "psychologist": "Psycholog",
        "press officer": "Rzecznik prasowy", "media officer": "Rzecznik prasowy", "scout": "Skaut", "chief scout": "Szef skautingu", "set piece coach": "Trener stałych fragmentów"}


def rola_pl(r):
    x = r.lower().strip(" :")
    if x in ROLE:
        return ROLE[x]
    for k, v in sorted(ROLE.items(), key=lambda kv: -len(kv[0])):
        if k in x:
            return v
    return r


def dziel(nazwa, sort=""):
    """Imię i nazwisko: wg „sortname” (Nazwisko, Imię) z szablonu; inaczej ostatni wyraz = nazwisko. Jednoczłonowe (Brazylia) → nazwisko."""
    nazwa = re.sub(r"\s*\(.*?\)", "", nazwa).strip()
    cz = nazwa.split()
    if len(cz) <= 1:
        return "", nazwa
    if sort and "," in sort:
        n = len(sort.split(",")[0].split())
        if 0 < n < len(cz):
            return " ".join(cz[:-n]), " ".join(cz[-n:])
    return " ".join(cz[:-1]), cz[-1]


def kolor(h):
    h = (h or "").strip().lstrip("#")
    return "#" + h.lower() if re.fullmatch(r"[0-9A-Fa-f]{6}", h) else None


def komplet(klucz, st, nr):
    kl = KITY.get(f"{klucz}|{nr}", {})
    body, la, sh, so = kolor(st.get("body")), kolor(st.get("leftarm")), kolor(st.get("shorts")), kolor(st.get("socks"))
    kos = kl.get("koszulka") or body
    if not kos:
        return None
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
    if la and rozne(la, kos) and wz in (None, "rekawy"):   # rękawy w innym kolorze (infoboks: leftarm) → wygląd 3D
        c["rekawy"] = la
    c["spodenki"] = kl.get("spodenki") or sh or kos
    c["getry"] = kl.get("getry") or so or c["spodenki"]
    m = re.search(r"_[a-z]{2,4}(\d{2})", st.get("pattern_b") or st.get("pattern_la") or "")
    if m:
        c["sezon"] = "20" + m.group(1)
    c["rodzaj"] = {"1": "domowy", "2": "wyjazdowy", "3": "trzeci"}[nr]
    return c


MIES = {"January": "stycznia", "February": "lutego", "March": "marca", "April": "kwietnia", "May": "maja", "June": "czerwca", "July": "lipca", "August": "sierpnia",
        "September": "września", "October": "października", "November": "listopada", "December": "grudnia"}
WYN = [(r"\bChampions\b", "mistrzostwo"), (r"\bWinners\b", "zwycięstwo"), (r"\bRunners-up\b", "wicemistrzostwo"), (r"\bThird place\b", "3. miejsce"),
       (r"\bFourth place\b", "4. miejsce"), (r"\bSemi-finals?\b", "półfinał"), (r"\bQuarter-finals?\b", "ćwierćfinał"), (r"\bRound of 16\b", "1/8 finału"),
       (r"\bRound of 32\b", "1/16 finału"), (r"\bGroup stage\b", "faza grupowa"), (r"\bFirst round\b", "1. runda"), (r"\bSecond round\b", "2. runda"),
       (r"\bAs Yugoslavia\b", "jako Jugosławia"), (r"\bAs Czechoslovakia\b", "jako Czechosłowacja"), (r"\bAs Soviet Union\b", "jako ZSRR"), (r"\bAs West Germany\b", "jako RFN"),
       (r"\bAs Germany\b", "jako Niemcy"), (r"\bAs Serbia\b", "jako Serbia"), (r"\bAs FR Yugoslavia/Serbia and Montenegro\b", "jako FR Jugosławia / Serbia i Czarnogóra"),
       (r"\bAs Russia\b", "jako Rosja"), (r"\bAs CIS\b", "jako WNP"), (r"\bAs Zaire\b", "jako Zair"), (r"\bAs DR Congo\b", "jako DR Konga"), (r"\bGold medal\b", "złoty medal"),
       (r"\bSilver medal\b", "srebrny medal"), (r"\bBronze medal\b", "brązowy medal"), (r"\bLeague [A-D]\b", lambda m: "Dywizja " + m.group(0)[-1]), (r"\bfinals?\b", "finał")]


def stan_pl(s):
    """Stan kadry („17 November 2026”, „the 2025–2026”, „{{as of|…}}”) → po polsku; nieznany zapis angielski → pomijamy."""
    s = re.sub(r"^\s*(?:the|as of|correct as of)\s+", "", s or "", flags=re.I).strip()
    m = re.fullmatch(r"(\d{4})\s*[–/-]\s*(\d{2,4})(?:\s+season)?", s)
    if m:
        return f"sezon {m.group(1)}/{m.group(2)[-2:]}"
    s = pl_tekst(s)
    return s if s and not re.search(r"[A-Za-z]{3,}", re.sub("|".join(MIES.values()), "", s)) else None


def pl_tekst(s):
    if not s:
        return s
    for a, b in WYN:
        s = re.sub(a, b, s)
    for a, b in MIES.items():
        s = re.sub(r"\b%s\b" % a, b, s)
    return s


TURN = {"world cup": "Mistrzostwa świata", "regional cup": None, "2ndregional cup": "Liga Narodów UEFA (turniej finałowy)", "confederations cup": "Puchar Konfederacji",
        "uefau21champ": "Mistrzostwa Europy U-21", "uefau19champ": "Mistrzostwa Europy U-19", "uefau17champ": "Mistrzostwa Europy U-17", "u20 world cup": "Mistrzostwa świata U-20",
        "fifau20wc": "Mistrzostwa świata U-20", "fifau17wc": "Mistrzostwa świata U-17", "u17 world cup": "Mistrzostwa świata U-17", "olympics": "Igrzyska olimpijskie",
        "uefau18champ": "Mistrzostwa Europy U-18", "uefau16champ": "Mistrzostwa Europy U-16"}
REG = {"European Championship": "Mistrzostwa Europy", "UEFA European Championship": "Mistrzostwa Europy", "Copa América": "Copa América", "Africa Cup of Nations": "Puchar Narodów Afryki",
       "AFC Asian Cup": "Puchar Azji", "Asian Cup": "Puchar Azji", "CONCACAF Gold Cup": "Złoty Puchar CONCACAF", "Gold Cup": "Złoty Puchar CONCACAF", "OFC Nations Cup": "Puchar Narodów Oceanii",
       "CONCACAF Championship": "Mistrzostwa CONCACAF", "UEFA Nations League": "Liga Narodów UEFA (turniej finałowy)", "CONCACAF Nations League": "Liga Narodów CONCACAF (turniej finałowy)",
       "Arab Cup": "Puchar Arabski", "FIFA Arab Cup": "Puchar Arabski", "African Nations Championship": "Mistrzostwa Afryki (CHAN)", "Caribbean Cup": "Puchar Karaibów",
       "Copa Centroamericana": "Puchar Ameryki Środkowej", "Gulf Cup": "Puchar Zatoki Perskiej", "Arabian Gulf Cup": "Puchar Zatoki Perskiej", "AFF Championship": "Mistrzostwa ASEAN",
       "ASEAN Championship": "Mistrzostwa ASEAN", "SAFF Championship": "Mistrzostwa SAFF", "EAFF Championship": "Mistrzostwa Azji Wschodniej", "COSAFA Cup": "Puchar COSAFA",
       "CECAFA Cup": "Puchar CECAFA", "WAFF Championship": "Mistrzostwa WAFF", "Pacific Games": "Igrzyska Pacyfiku", "CAFA Nations Cup": "Puchar Narodów CAFA"}


def turnieje(t, konf="UEFA"):
    out = []
    reg = REG.get((t.get("regional_name") or {}).get("nazwa", ""), (t.get("regional_name") or {}).get("nazwa"))
    reg2 = REG.get((t.get("regional_name2") or {}).get("nazwa", ""), (t.get("regional_name2") or {}).get("nazwa"))
    for k, v in t.items():
        if k in ("regional_name", "regional_name2"):
            continue
        if k.lower().replace(" ", "") == "2ndregionalcup":
            out.append({"nazwa": reg2 or ("Liga Narodów UEFA (turniej finałowy)" if konf == "UEFA" else "Druga impreza kontynentalna"),
                        **({"udzialy": pl_tekst(v["apps"])} if v.get("apps") else {}), **({"pierwszy": pl_tekst(v["first"])} if v.get("first") else {}),
                        **({"najlepszy": pl_tekst(v["best"])} if v.get("best") else {})})
            continue
        kl = k.lower().replace(" ", "").replace("-", "")
        nazwa = TURN.get(k.lower()) or TURN.get(kl) or (reg if k.lower() == "regional cup" else None)
        if not nazwa:
            for a, b in TURN.items():
                if b and a.replace(" ", "") == kl:
                    nazwa = b
            nazwa = nazwa or ("Mistrzostwa kontynentu" if "regional" in kl else k)
        x = {"nazwa": nazwa}
        if v.get("apps"):
            x["udzialy"] = pl_tekst(v["apps"])
        if v.get("first"):
            x["pierwszy"] = pl_tekst(v["first"])
        if v.get("best"):
            x["najlepszy"] = pl_tekst(v["best"])
        out.append(x)
    return out


# ——— stadiony: nazwa bez marek (zasada gry: bez prawdziwych marek) ———
MARKI = re.compile(r"\b(Allianz|Emirates|Etihad|Signal Iduna|Red Bull|Mercedes-Benz|Volkswagen|Veltins|PreZero|Strawberry|Friends|Tele2|Telia|Telenor|Ziraat|Rams|Vodafone|"
                   r"Türk Telekom|Ülker|Şükrü|Aviva|Pinatar|Groupama|Orange|Generali|Citi|MetLife|SoFi|AT&T|Mercedes|Hard Rock|Lumen|BMO|Rogers|BC Place|Arena Națională|"
                   r"Huawei|Wanda|Cívitas|Metropolitano|Puskás|Pancho|Ghelamco|Lotto|PGE|Energa|Polsat|Tauron|Unity|Doosan|Gazprom|Ziggo|Philips|Johan|Mapei|Dacia|Unibet|Bet|"
                   r"Casino|Kia|Hyundai|Samsung|Toyota|Nissan|Ford|Coca|Pepsi|Ford|AFAS|Abe|Eleda|Bravida|Borås|Tre|Elisa|Bolt|OlyBet|A\. Le Coq|Le Coq|Stožice|Toumba)\b")
NEUTR = {"Strawberry Arena": "Nationalarenan", "Friends Arena": "Nationalarenan"}


def miasto_c(m):
    if not m:
        return m
    if m.startswith("London Borough") or m == "City of London":
        return "London"
    return re.sub(r"\s+(Municipality|Municipal District|District|Urban Municipality)$|^City of |^Municipality of ", "", m).strip()


def nazwa_stadionu(s):
    n = s.get("npl") or s.get("nazwa") or ""
    if re.match(r"(lista |list of )", n, re.I):
        return None, False
    n = NEUTR.get(n, n)
    if re.search(r"\b(Allianz|Emirates|Etihad|Signal Iduna|Red Bull|Mercedes-Benz|Volkswagen|Veltins|PreZero|Strawberry|Telia|Ziraat|Rams|Vodafone|Türk Telekom|Ülker|Aviva|"
                 r"Groupama|Orange|MetLife|SoFi|AT&T|Hard Rock|Lumen|BMO|Huawei|Wanda|Cívitas|Ghelamco|Lotto|PGE|Energa|Polsat|Tauron|Unibet|Doosan|Gazprom|Ziggo|Philips|"
                 r"AFAS|Air Albania|Emir Hotels|First National Bank|Opus Arena|Itaka|Josko|Mustapekka|Dalga Arena|Mapei|Dacia|Bolt|OlyBet|A\. Le Coq|Le Coq|Coca|Pepsi|Hyundai|Samsung|Toyota|Kia|Elisa|Tele2|Telenor|Unity)\b", n):
        return f"Stadion ({s.get('miasto')})" if s.get("miasto") else None, True
    return n, False


def kolory_flagi(kod):
    """Dwie dominujące barwy flagi (render 120 px, kwantyzacja) — strój zastępczy kraju bez żadnego stroju w źródłach."""
    import subprocess, tempfile
    from PIL import Image
    sv = f"{B}/flagi/{kod}.svg"
    if not os.path.exists(sv):
        return None
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "f.png")
        subprocess.run(["inkscape", sv, "-w", "120", "-o", p], capture_output=True, timeout=120)
        if not os.path.exists(p):
            return None
        im = Image.open(p).convert("RGB").quantize(6).convert("RGB")
    licz = sorted(im.getcolors(10000), reverse=True)
    out = []
    for _, c in licz:
        h = "#%02x%02x%02x" % c
        if all(sum(abs(c[i] - int(o[1 + 2 * i:3 + 2 * i], 16)) for i in range(3)) > 90 for o in out):
            out.append(h)
    return out[:3]


# barwy klasyczne kompletów rezerwowych kadr (granat, czerń, antracyt, bordo, butelkowa zieleń, ecru, błękit) — gdy flaga nie daje kontrastu
REZ = ["#14213d", "#151515", "#3d4149", "#6b1a2a", "#0f4d33", "#ece4cf", "#6fa8dc"]


def roznica(a, b):
    """Odległość barw jak ui/strojeDane.roznicaKolorow (redmean)."""
    r1, g1, b1 = (int(a[i:i + 2], 16) for i in (1, 3, 5))
    r2, g2, b2 = (int(b[i:i + 2], 16) for i in (1, 3, 5))
    rm = (r1 + r2) / 2
    return ((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2) ** 0.5


def barwy_flagi(kod):
    """Czyste barwy flagi (≥ 6% powierzchni po kwantyzacji — bez mieszanin z wygładzania krawędzi i drobnych godeł); bliskie bieli → biel."""
    import subprocess, tempfile
    from PIL import Image
    sv = f"{B}/flagi/{kod}.svg"
    if not os.path.exists(sv):
        return []
    with tempfile.TemporaryDirectory() as t:
        p = os.path.join(t, "f.png")
        subprocess.run(["inkscape", sv, "-w", "150", "-o", p], capture_output=True, timeout=120)
        if not os.path.exists(p):
            return []
        im = Image.open(p).convert("RGB").quantize(8).convert("RGB")
    n = im.size[0] * im.size[1]
    out = []
    for ile, c in sorted(im.getcolors(10000), reverse=True):
        if ile < 0.06 * n:
            break
        h = "#ffffff" if min(c) > 215 else "#%02x%02x%02x" % c
        if all(roznica(h, o) > 120 for o in out):
            out.append(h)
    return out[:4]


def trzeci_generowany(kod, pole):
    """Komplet rezerwowy (trzeci z pola) kraju bez trzeciego kompletu w źródłach: barwa z flagi (albo klasyczna barwa rezerwowa),
    kontrastująca z domowym i wyjazdowym (koszulka i spodenki), detale w drugiej barwie flagi; deterministycznie z kodu FIFA."""
    import hashlib
    h = int(hashlib.md5(kod.encode()).hexdigest(), 16)
    fl = barwy_flagi(kod)
    koszulki = [c["koszulka"] for c in pole]
    kand = fl + REZ[h % len(REZ):] + REZ[:h % len(REZ)]
    kos = next((k for k in kand if all(roznica(k, o) >= 170 for o in koszulki)), None) \
        or next((k for k in kand if all(roznica(k, o) >= 130 for o in koszulki)), None)
    if not kos:
        return None
    det = max(fl + ["#ffffff", "#151515"], key=lambda k: roznica(k, kos))
    c = {"koszulka": kos, "kolor2": det}
    w = h % 10
    if w >= 7:
        c["wzor"] = "rekawy"   # rękawy w barwie detali (częsty krój kompletów rezerwowych); pasy/szarfy kadry noszą tylko z tradycji
    kol = next((x["kolnierz"] for x in pole if x.get("kolnierz")), None)
    if kol:
        c["kolnierz"] = kol
    # spodenki: zwykle w barwie koszulki (komplet jednolity), co trzeci kraj — w barwie detali, jeśli nie zlewa się z innymi kompletami
    sp = det if h % 3 == 0 and all(roznica(det, x["spodenki"]) >= 120 for x in pole) else kos
    c["spodenki"], c["getry"] = sp, kos
    c["rodzaj"] = "trzeci"
    c["generowany"] = True
    return c


def stadiony(kod, kat, d):
    out, widz = [], set()
    kand = list(WD["druzyny"].get(d.get("qid") or "", []))
    art = d.get("stadionArt")
    if art and WD.get("stadionyArt", {}).get(art):
        kand.insert(0, WD["stadionyArt"][art])
    for q in kand:
        if q in widz or q not in WD["stadiony"]:
            continue
        widz.add(q)
        s = WD["stadiony"][q]
        n, neutr = nazwa_stadionu(s)
        if not n:
            continue
        x = {"id": q, "nazwa": n, "zrodlo": f"https://www.wikidata.org/wiki/{q}" + (" (nazwa bez marki sponsora)" if neutr else "")}
        if s.get("miasto"):
            x["miasto"] = miasto_c(s["miasto"])
        if s.get("pojemnosc"):
            x["pojemnosc"] = s["pojemnosc"]
        if s.get("lat") is not None:
            x["lat"], x["lon"] = s["lat"], s["lon"]
        out.append(x)
    if not out and d.get("stadion") and not re.search(r"various|#", d["stadion"], re.I) and not MARKI.search(d["stadion"]):
        out.append({"nazwa": d["stadion"], "zrodlo": d["url"]})
    return out


NAZWANE = {"white": "#ffffff", "red": "#ff0000", "blue": "#0000ff", "green": "#008000", "yellow": "#ffff00", "black": "#000000", "navy": "#000080", "gold": "#ffd700"}


def emblemat_auto(kod, svg, skrot, nazwa_fed):
    """Emblemat federacji bez opisu oryginału: tarcza w barwach flagi (kolejność barw jak w pliku flagi), piłka, skrót federacji.
    Oznaczony jako uproszczony — nie udaje oryginalnego znaku."""
    kol = []
    for m in re.finditer(r'fill(?:="|:)\s*(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3}\b|[a-z]+)', svg):
        c = m.group(1).lower()
        c = NAZWANE.get(c, c)
        if not c.startswith("#"):
            continue
        if len(c) == 4:
            c = "#" + "".join(ch * 2 for ch in c[1:])
        if c not in kol:
            kol.append(c)
        if len(kol) == 3:
            break
    if not kol:
        kol = ["#1e3a8a", "#ffffff"]
    jasny = lambda h: int(h[1:3], 16) * 0.299 + int(h[3:5], 16) * 0.587 + int(h[5:7], 16) * 0.114 > 150
    tlo0 = kol[0]
    e = {"ksztalt": "tarcza", "tlo": kol, "obwodka": "#c8a24a", "motyw": {"typ": "pilka", "kolor": "#111111", "kolor2": "#ffffff"},
         "tekst": {"t": skrot[:8], "kolor": "#111111" if jasny(tlo0) else "#ffffff", "miejsce": "gora", "tlo": tlo0},
         "opis": f"{nazwa_fed or kod} — barwy narodowe"}  # emblemat zastępczy (gdy brak pliku herbu) — tylko w danych; skąd: emblemat_auto
    if len(kol) == 3:
        e["podzial"] = "trzyPoz"
    elif len(kol) == 2:
        e["podzial"] = "poziomy"
    return e


def osoba(nazwa, art, rola, kraj_kod=None):
    imie, nazw = dziel(nazwa)
    o = {"rola": rola, "imie": imie, "nazwisko": nazw}
    w = WD["osoby"].get(art or "", {})
    if kraj_kod and KRAJ_KOD.get(kraj_kod):
        o["kraj"] = KRAJ_KOD[kraj_kod]
    elif w.get("kraj"):
        o["kraj"] = w["kraj"]
    if w.get("dataUr"):
        o["dataUr"] = w["dataUr"]
    return o


KRAJE_FLAGI = {"GER": "GER", "NLD": "NED"}
wynik, kadry, stad_sync, flagi, staty = {}, {}, {}, {}, {"zaw": 0, "wzrost": 0, "kity": 0}
for kod, k in P.items():
    kraj = k["pl"]
    A = k["kat"]["A"]
    fed_art = A.get("federacjaArt") or ""
    fw = WD["federacje"].get(fed_art, {})
    skrot = re.search(r"\(([A-ZÀ-Ž/\-\. ]{2,12})\)\s*$", A.get("federacja") or "")
    fed = {"nazwa": re.sub(r"\s*;?\s*\([^)]*\)\s*$", "", A.get("federacja") or "").strip("; ") or fed_art, "zrodlo": A["url"]}
    if fw.get("lpl"):
        fed["nazwaPl"] = fw["lpl"]
    if skrot:
        fed["skrot"] = skrot.group(1).strip()
    if fw.get("zalozona"):
        fed["zalozona"] = fw["zalozona"]
    if fw.get("siedziba"):
        fed["siedziba"] = fw["siedziba"]
    if fw.get("prezesi") and len(fw["prezesi"]) == 1:
        fed["prezes"] = fw["prezesi"][0]
    if fw.get("www"):
        fed["www"] = fw["www"]
    elif A.get("www"):
        fed["www"] = re.sub(r"[\[\]].*", "", A["www"]).strip()
    if fw.get("qid"):
        fed["zrodlo"] += f" ; https://www.wikidata.org/wiki/{fw['qid']}"
    r = {"kraj": kraj, "en": k["en"], "kod": kod, "konf": k["konf"], "ms2026": k["ms2026"], "federacja": fed, "kategorie": {}}
    if A.get("przydomek"):
        r["przydomek"] = A["przydomek"]
    rw = RANK["wiersze"].get(RANK_ALIAS.get(k["en"], k["en"]))
    if rw:
        r["ranking"] = {"miejsce": rw["miejsce"], "pkt": rw["pkt"], "zmiana": rw["zmiana"], "data": pl_tekst(RANK["data"]), "zrodlo": RANK["zrodlo"]}
        for a, b in (("max", "fifaMax"), ("maxData", "fifaMaxData"), ("min", "fifaMin"), ("minData", "fifaMinData")):
            if A.get(b):
                r["ranking"][a] = pl_tekst(A[b])
    if k.get("bilansZPolska"):
        r["bilansZPolska"] = {kk: vv for kk, vv in k["bilansZPolska"].items()}
        r["bilansZPolska"]["stan"] = pl_tekst(r["bilansZPolska"]["stan"].replace("after match against Sweden", "po meczu ze Szwecją"))
    if kod in EMB:
        r["emblemat"] = EMB[kod]
    elif os.path.exists(f"{B}/flagi/{kod}.svg"):
        r["emblemat"] = emblemat_auto(kod, open(f"{B}/flagi/{kod}.svg", encoding="utf-8").read(), fed.get("skrot") or kod, fed.get("nazwa") or "")
    if kod in FL and os.path.exists(f"{B}/flagi/{kod}.svg"):
        r["flaga"] = {"plik": FL[kod]["plik"], "zrodlo": FL[kod]["strona"]}
        flagi[kraj] = normalizuj(open(f"{B}/flagi/{kod}.svg", encoding="utf-8").read())  # viewBox, CSS → atrybuty (flaga_norm.py)
    stad_sync[kraj] = {}
    kats = dict(k["kat"])
    for kat_ in ("A", "U21", "U19", "U17"):
        if kat_ not in kats and ((kod, kat_, 2027) in U_KADRA or (kod, kat_) in U_STAD):
            kats[kat_] = {"url": "https://www.uefa.com", "sztab": [], "kadra": [], "turnieje": {}}
    for kat in [c for c in ("A", "U21", "U20", "U19", "U18", "U17", "U16", "U15") if c in kats]:
        d = kats[kat]
        iw, zr_iw = (IW.get(kod) or {}) if kat == "A" else {}, []
        if iw.get("kity") and len(iw["kity"]) > len(d.get("kity") or {}):
            d = dict(d, kity=iw["kity"]); zr_iw += [iw.get("kityZrodlo") or iw["zrodla"][0]]
        if iw.get("trener") and not d.get("trener"):
            d = dict(d, trener=iw["trener"]); zr_iw += [u for u in iw["zrodla"] if u not in zr_iw][-1:]
        st_w, st_u = stadiony(kod, kat, d), u_stadiony(kod, kat)
        if kat == "A" and not st_w and iw.get("stadion"):
            sw = iw.get("stadionWD") or {}
            n = nazwa_stadionu(sw)[0] if sw else None
            st_w = [dict({"id": sw["id"], "nazwa": n, "zrodlo": f"https://www.wikidata.org/wiki/{sw['id']}"},
                         **{k_: v_ for k_, v_ in (("miasto", miasto_c(sw["miasto"]) if sw.get("miasto") else None), ("pojemnosc", sw.get("pojemnosc")), ("lat", sw.get("lat")), ("lon", sw.get("lon"))) if v_ is not None})] if n else \
                   ([{"nazwa": iw["stadion"], "zrodlo": iw["zrodla"][-1] if iw["zrodla"] else d["url"]}] if not MARKI.search(iw["stadion"]) else [])
        # młodzieżówki: najpierw obiekty z rzeczywistych meczów UEFA (zwykle mniejsze), kadra A: najpierw stadion narodowy z Wikidata
        st_all = (st_u + st_w) if kat != "A" else (st_w + st_u)
        st_ok, nazwy = [], set()
        for s_ in st_all:
            kl = re.sub(r"\W", "", s_["nazwa"].lower())
            if kl in nazwy or any(abs(s_.get("lat", 99) - o.get("lat", -99)) < 0.004 and abs(s_.get("lon", 99) - o.get("lon", -99)) < 0.004 for o in st_ok):
                continue
            nazwy.add(kl); st_ok.append(s_)
        x = {"sztab": [], "stadiony": st_ok[:6], "pole": [], "turnieje": turnieje(d.get("turnieje") or {}, k["konf"]), "zawodnikow": 0, "zrodla": [d["url"]]}
        if d.get("trener"):
            tr = re.split(r";", d["trener"])[0].strip()
            if not re.search(r"team \d{4}", tr, re.I):
                x["trener"] = osoba(re.sub(r"\s*\(.*?\)", "", tr), d.get("trenerArt"), "Selekcjoner")
        for o in d["sztab"]:
            rp = rola_pl(o["rola"])
            if rp == "Selekcjoner" and x.get("trener"):
                continue
            x["sztab"].append(osoba(o["nazwa"], o.get("art"), rp, o.get("kraj")))
        if d.get("kapitan"):
            x["kapitan"] = d["kapitan"]
        for a, b in (("najwiecejMeczow", "najwiecejMeczow"), ("krolStrzelcow", "krolStrzelcow")):
            if d.get(b):
                x[a] = d[b]
        for a in ("pierwszyMecz", "najwyzszeZwyciestwo", "najwyzszaPorazka"):
            if d.get(a):
                x[a] = pl_tekst(d[a])
        if d.get("powolanie"):
            x["powolanie"] = powolanie_pl(d["powolanie"])   # powolania.py: szablony po polsku
        if d.get("stanKadry"):
            if sp_ := stan_pl(re.sub(r"\{\{\s*as of\s*\|\s*(\d{4})(?:\|(\d{1,2}))?(?:\|(\d{1,2}))?.*", lambda m: " ".join(g for g in (m.group(3), list(MIES)[int(m.group(2)) - 1] if m.group(2) else None, m.group(1)) if g), d["stanKadry"], flags=re.I)):
                x["stan"] = sp_
        for nr, st in (d.get("kity") or {}).items():
            c = komplet(f"{kod}:{kat}", st, nr)
            if c:
                x["pole"].append(c); staty["kity"] += 1
        x["zrodla"] += [u for u in zr_iw if u not in x["zrodla"]]
        if kat == "A" and not x["pole"] and (kf := kolory_flagi(kod)):
            # brak jakiegokolwiek stroju w źródłach → komplet domowy w barwach narodowych (flaga), oznaczony; wyjazdowy wybiera reguła kontrastu
            x["pole"].append({"koszulka": kf[0], "spodenki": kf[1] if len(kf) > 1 else kf[0], "getry": kf[0], **({"kolor2": kf[1]} if len(kf) > 1 else {}),
                              "rodzaj": "domowy", "zBarwNarodowych": True})
            x["zrodla"].append(f"https://commons.wikimedia.org/wiki/File:{FL[kod]['plik'].replace(' ', '_')} (barwy flagi)" if kod in FL else "barwy flagi")
        while kat == "A" and 0 < len(x["pole"]) < 3:
            brak = next(r_ for r_ in ("domowy", "wyjazdowy", "trzeci") if not any(c_["rodzaj"] == r_ for c_ in x["pole"]))
            t3 = TRZ.get(kod) if brak == "trzeci" else None   # trzeci_stroj.py: trzeci komplet z innej wersji Wikipedii
            c = komplet(f"{kod}:{kat}", t3["kit"], "3") if t3 else None
            if c:
                x["pole"].append(c); staty["kity"] += 1; x["zrodla"].append(t3["zrodlo"])
                continue
            c = trzeci_generowany(kod, x["pole"])
            if not c:
                break
            # brak kompletu w źródłach (większość federacji ma tylko domowy i wyjazdowy) → komplet REZERWOWY gry z barw flagi,
            # kontrastujący z pozostałymi (Przepisy gry, prawidło 4: barwy obu drużyn muszą się od siebie odróżniać); oznaczony `generowany`
            c["rodzaj"] = brak
            x["pole"].append(c); staty["trzeci_gen"] = staty.get("trzeci_gen", 0) + 1
            x["pole"].sort(key=lambda c_: ("domowy", "wyjazdowy", "trzeci").index(c_["rodzaj"]))
            zr_ = f"https://commons.wikimedia.org/wiki/File:{FL[kod]['plik'].replace(' ', '_')} (barwy flagi — komplet rezerwowy gry)" if kod in FL else "https://commons.wikimedia.org (barwy flagi)"
            if zr_ not in x["zrodla"]:
                x["zrodla"].append(zr_)
        x["zrodla"] += sorted({s["zrodlo"].split(" ")[0] for s in x["stadiony"] if s["zrodlo"].startswith("https://www.wikidata")})
        if any(s["id"].startswith("uefa:") for s in x["stadiony"] if s.get("id")):
            x["zrodla"].append("https://match.uefa.com/v5/matches (stadiony meczów domowych)")
        if x["pole"]:
            x["zrodla"].append("https://commons.wikimedia.org/wiki/Category:Football_kit_templates (parametry strojów)")
        wiersze = []
        WIKI_OS = {}   # zawodnik z Wikipedii (dowolna kategoria tego kraju) → Wikidane (wzrost/waga) po dacie urodzenia + nazwisku
        for d2 in kats.values():
            for z2 in d2.get("kadra", []):
                if z2.get("dataUr") and z2.get("art") and z2["art"] in WD["osoby"]:
                    WIKI_OS[(z2["dataUr"], bez_ak(dziel(z2["nazwa"], z2.get("sort", ""))[1]).split()[-1] if z2["nazwa"] else "")] = WD["osoby"][z2["art"]]
        uk = U_KADRA.get((kod, kat, 2027)) if kat in ("U21", "U19", "U17") or not d["kadra"] else None
        if uk:   # kadra zgłoszona do bieżących rozgrywek UEFA (sezon 2026/27) — aktualniejsza niż Wikipedia dla młodzieżówek
            for z in sorted(uk, key=lambda z: (["BR", "OBR", "POM", "NAP"].index(U_POZ.get(z.get("nationalFieldPosition"), "NAP")), int(z.get("nationalJerseyNumber") or 99))):
                imie, nazw = u_dziel(z)
                kl = UT.get(z.get("clubId") or "")
                w = WIKI_OS.get((z.get("birthDate") or "", bez_ak(nazw).split()[-1] if nazw else ""), {})
                wiersze.append([int(z.get("nationalJerseyNumber") or 0), U_POZ.get(z.get("nationalFieldPosition"), ""), imie, nazw, z.get("birthDate") or "",
                                kl["internationalName"] if kl else "", U_KOD.get(kl["countryCode"], kl["countryCode"]) if kl else "", w.get("wzrost") or (z.get("height") if 140 < (z.get("height") or 0) < 215 else 0), w.get("waga") or (z.get("weight") if 45 < (z.get("weight") or 0) < 125 else 0), -1, -1, 0])
                staty["wzrost"] += 1 if w.get("wzrost") else 0
            x["zrodla"].append(f"https://comp.uefa.com/v2/players (zgłoszeni do rozgrywek UEFA 2026/27, kategoria {kat})")
            x["stan"] = "zgłoszenia UEFA, sezon 2026/27"
            staty["uefa"] = staty.get("uefa", 0) + len(wiersze)
        for z in ([] if uk else d["kadra"]):
            imie, nazw = dziel(z["nazwa"], z.get("sort", ""))
            w = WD["osoby"].get(z.get("art") or "", {})
            data = z.get("dataUr") or w.get("dataUr") or ""
            wiersze.append([z.get("nr") or 0, z.get("poz") or "", imie, nazw, data, z.get("klub") or "", z.get("klubKraj") or "", w.get("wzrost", 0), w.get("waga", 0),
                            z["mecze"] if z.get("mecze") is not None else -1, z["gole"] if z.get("gole") is not None else -1, 1 if z.get("kapitan") or (x.get("kapitan") and x["kapitan"] == z["nazwa"]) else 0])
            staty["wzrost"] += 1 if w.get("wzrost") else 0
        if wiersze:
            kadry.setdefault(kraj, {})[kat] = wiersze
            x["zawodnikow"] = len(wiersze); staty["zaw"] += len(wiersze)
            if not uk and any(w_.get("wzrost") for w_ in (WD["osoby"].get(z.get("art") or "", {}) for z in d["kadra"])):
                x["zrodla"].append("https://query.wikidata.org (wzrost P2048, waga P2067)")
        r["kategorie"][kat] = x
        if x["stadiony"]:
            stad_sync[kraj][kat] = [s["nazwa"] + (f", {s['miasto']}" if s.get("miasto") and s["miasto"] not in s["nazwa"] else "") for s in x["stadiony"]]
    # ——— wiek kadr młodzieżowych (mlodziez.py): za starzy → starsza kategoria albo wypadają; bez daty → rocznik z powołania; uzupełnienia ———
    if kraj in kadry or any(c in r["kategorie"] for c in ("U21", "U20", "U19", "U18", "U17", "U16", "U15")):
        kk_ = kadry.setdefault(kraj, {})
        info_ = {c: ((kats[c].get("powolanie") or ""), (kats[c].get("stanKadry") or "")) for c in r["kategorie"] if c in kats and not (U_KADRA.get((kod, c, 2027)) and c in ("U21", "U19", "U17"))}
        for c in r["kategorie"]:
            info_.setdefault(c, ("", ""))
        dod_ = []
        for (kod_u, kat_u, rok_u), lz in sorted(U_KADRA.items()):
            if kod_u != kod or kat_u == "A":
                continue
            for z in lz:
                imie, nazw = u_dziel(z); kl = UT.get(z.get("clubId") or "")
                dod_.append(([int(z.get("nationalJerseyNumber") or 0), U_POZ.get(z.get("nationalFieldPosition"), ""), imie, nazw, z.get("birthDate") or "",
                              kl["internationalName"] if kl else "", U_KOD.get(kl["countryCode"], kl["countryCode"]) if kl else "", z.get("height") if 140 < (z.get("height") or 0) < 215 else 0,
                              z.get("weight") if 45 < (z.get("weight") or 0) < 125 else 0, -1, -1, 0], kat_u, f"uefa {kat_u} {rok_u}"))
        for o in sorted(MWD.values(), key=lambda o: max((d[2] for d in o["druzyny"]), default=""), reverse=True):
            d0 = [d for d in o["druzyny"] if d[0] == kod]
            if d0:
                dod_.append((mlodziez.wd_wiersz(o), d0[0][1], "wikidane"))
        for kat_i, lz in sorted((MIW.get(kod) or {}).items()):   # mlodziez_iw.py: inne wersje językowe Wikipedii (tylko właściwy rocznik)
            for poz_, im_, nz_, dt_, kl_, url_ in lz:
                dod_.append(([0, poz_, im_, nz_, dt_, kl_, "", 0, 0, -1, -1, 0], kat_i, url_))
        st_m, stare_ = mlodziez.oczysc(kod, kk_, info_, dod_)
        for c, v in st_m.items():
            staty["mlodz_" + c] = staty.get("mlodz_" + c, 0) + v
        for c, ws in list(kk_.items()):
            if c not in r["kategorie"]:
                continue
            x_ = r["kategorie"][c]
            x_["zawodnikow"] = len(ws)
            if c in stare_:   # opis powołania / stan z przestarzałej kadry nie dotyczy bieżącego rocznika
                x_.pop("stan", None); x_.pop("powolanie", None)
            x_["zrodla"].append("https://query.wikidata.org (P54 — kadry młodzieżowe, rocznik) ; https://comp.uefa.com/v2/players (zgłoszenia UEFA 2026–2027, po roczniku)")
        for c in [c for c, ws in kk_.items() if not ws and c not in r["kategorie"]]:
            del kk_[c]
    if not stad_sync[kraj]:
        del stad_sync[kraj]
    wynik[kraj] = r

# ——— łatka 1.4: prawdziwi trenerzy, sztaby i zawodnicy młodzieżówek (UEFA: protokoły i zgłoszenia, FIFA: kadry MŚ U-17/U-20, Wikidane P286) ———
import mlodziez_nakladka  # noqa: E402
print("młodzieżówki (mlodziez_nakladka.py):", mlodziez_nakladka.naloz(wynik, kadry))

NAGL = "// WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).\n"
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
with open(f"{D}/kraje.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Reprezentacje rywali: federacja, ranking FIFA, historia, bilans z Polską, sztaby, stadiony, stroje, emblemat (ładowane LENIWIE).\n")
    f.write('import type { ReprezentacjaZ } from "./typy";\n\n')
    f.write("// dane jako JSON (szybsze dla kompilatora TypeScript i parsera JS niż wielki literał obiektu)\n")
    f.write("export const REPREZENTACJE: Record<string, ReprezentacjaZ> = JSON.parse(" + js(js(wynik)) + ");\n")
with open(f"{D}/kadry.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Kadry reprezentacji rywali (en.wikipedia „Current squad” + Wikidane: wzrost/waga). Wiersz: WierszZ (typy.ts). Ładowane LENIWIE.\n")
    f.write('import type { KatZ, WierszZ } from "./typy";\n\n')
    f.write("export const KADRY_Z: Record<string, Partial<Record<KatZ, WierszZ[]>>> = JSON.parse(" + js(js(kadry)) + ");\n")
with open(f"{D}/flagi.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Flagi państwowe (SVG z Wikimedia Commons — symbole państwowe, domena publiczna; źródło pliku: REPREZENTACJE[kraj].flaga). Ładowane LENIWIE.\n")
    f.write("export const FLAGI: Record<string, string> = {\n" + "".join(f"  {js(k)}: {js(v)},\n" for k, v in flagi.items()) + "};\n")
    f.write("/** kod FIFA → nazwa kraju (klucz FLAGI) — dla wywołań po kodzie (generator świata reprezentacji). */\nexport const FLAGI_KOD: Record<string, string> = " + js({r["kod"]: r["kraj"] for r in wynik.values() if r["kraj"] in flagi}) + ";\n")
with open(f"{D}/stadiony.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Mały, SYNCHRONICZNY spis stadionów domowych kadr rywali (kraj → kategoria → [„Nazwa, Miasto”…]) — dla terminarza generatora\n"
            "// reprezentacji (miejsce meczów domowych rywala). Źródło: mecze domowe UEFA (match.uefa.com), Wikidane P115, infoboks en.wikipedii (szczegóły w kraje.ts).\n")
    f.write('import type { KatZ } from "./typy";\n\nexport const STADIONY_RYWALI: Record<string, Partial<Record<KatZ, string[]>>> = {\n')
    f.write("".join(f"  {js(k)}: {js(v)},\n" for k, v in stad_sync.items()) + "};\n")
with open(f"{D}/otoczenie.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Otoczenie stadionów reprezentacji z OpenStreetMap (© autorzy OSM, ODbL) — format binarny jak src/data/otoczenieOsm.ts. Ładowane LENIWIE.\n")
    f.write("export const OTOCZENIE_Z: Record<string, string> = {\n" + "".join(f"  {js(k)}: {js(v['ot'])},\n" for k, v in OSM.items() if "ot" in v) + "};\n")
    # nazwy, pod którymi szukane jest otoczenie w scenie meczu (ui/three/otoczenieZagraniczne): kraj (stadion kadry A), „kraj Ukat”, nazwa stadionu
    nz = {}
    for r in wynik.values():
        if r["kod"] == "POL":
            continue
        for kat, x in r["kategorie"].items():
            s0 = next((s for s in x["stadiony"] if s.get("id") in OSM and "ot" in OSM[s["id"]]), None)
            if not s0:
                continue
            l = nz.setdefault(s0["id"], [])
            l += ([r["kraj"]] if kat == "A" else []) + [f"{r['kraj']} {kat}", s0["nazwa"]]
    f.write("/** id stadionu → nazwy (kraj = kadra A, „kraj U21”…, nazwa stadionu). */\nexport const NAZWY_OTOCZENIA_Z: Record<string, string[]> = " + json.dumps({k: sorted(set(v)) for k, v in nz.items()}, ensure_ascii=False) + ";\n")
# prawdziwe herby federacji (herby.py → assets/herby/reprezentacje/<KOD>.png); źródło i licencja każdego pliku: .dane/herby.json
HERBY = json.load(open(f"{B}/herby.json")) if os.path.exists(f"{B}/herby.json") else {}
# paczka P4 (pkt 48): herby federacji uzupełnione osobno (scripts/paczka-p4/federacje_herby.py; źródło i licencja w pliku)
_P4 = os.path.join(GRA, "scripts", "paczka-p4", "dane", "federacje_herby.json")
if os.path.exists(_P4):
    HERBY.update({k: v for k, v in json.load(open(_P4, encoding="utf-8")).items() if v.get("plik")})
with open(f"{D}/herby.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Prawdziwe herby/emblematy federacji (oryginały: uefa.com, Wikipedia/Commons, Wikidata P154 — źródło i licencja\n"
            "// każdego pliku w scripts/reprezentacje-zagraniczne/.dane/herby.json), tło wycięte, 256 px. Moduł ładowany LENIWIE.\n"
            "import type { ImageSourcePropType } from \"react-native\";\n\n/** Prawdziwe herby federacji (kod FIFA → plik). */\n"
            "export const HERBY_Z: Record<string, ImageSourcePropType> = {\n"
            + "".join(f"  {js(k)}: require(\"../../../assets/herby/reprezentacje/{k}.png\"), // {v['zrodlo']}; {v.get('licencja', '')[:80]}\n"
                      for k, v in sorted(HERBY.items()) if os.path.exists(os.path.join(GRA, "assets", "herby", "reprezentacje", f"{k}.png"))
                      # flaga państwa z infoboksu to nie znak federacji (prostokąt z tłem) — emblemat rysuje wtedy gra (emblematSvg.ts)
                      and "Flag_of" not in (v.get("url", "") + v.get("strona", ""))) + "};\n")
# mały, synchroniczny spis strojów z pola (dla generatora reprezentacji: rejestrujStrojeRywali → kompletNaMecz)
with open(f"{D}/stroje.ts", "w", encoding="utf-8") as f:
    f.write(NAGL + "// Komplety z pola kadr rywali (2026; Wikipedia „Football kit”) — mały spis SYNCHRONICZNY dla wyboru strojów na mecz\n"
            "// (src/engine/reprezentacjeZagraniczne/stroje.ts → generatorReprezentacji.rejestrujStrojeRywali). Kategorii brak = stroje kadry A. Pełne dane: kraje.ts (leniwie).\n"
            "import type { KompletEuro } from \"../kluby-europejskie/typy\";\nimport type { KatZ } from \"./typy\";\n\n")
    sp = {}
    for r in wynik.values():
        m = {kat: [{kk: vv for kk, vv in c.items() if kk in ("koszulka", "spodenki", "getry", "kolor2", "wzor", "kolnierz", "rekawy")} for c in x["pole"]] for kat, x in r["kategorie"].items() if x["pole"]}
        sp[r["kraj"]] = {kat: v for kat, v in m.items() if kat == "A" or v != m.get("A")}   # młodzieżówka w strojach kadry A → tylko A
    f.write("export const STROJE_RYWALI: Record<string, Partial<Record<KatZ, KompletEuro[]>>> = JSON.parse(" + js(json.dumps({k: v for k, v in sp.items() if v}, ensure_ascii=False, separators=(",", ":"))) + ");\n")
# wejście dla osm.py: główne stadiony (z położeniem)
wej = {}
for r in wynik.values():
    for kat, x in r["kategorie"].items():
        for s in x["stadiony"][:2]:
            if s.get("lat") is not None and s.get("id"):
                wej[s["id"]] = {"id": s["id"], "nazwa": s["nazwa"], "lat": s["lat"], "lon": s["lon"]}
json.dump(list(wej.values()), open(f"{B}/osm_wej.json", "w"), ensure_ascii=False)
print("komplety rezerwowe gry (brak w źródłach):", staty.get("trzeci_gen", 0))
print("kraje", len(wynik), "zawodnicy", staty["zaw"], "z wzrostem", staty["wzrost"], "komplety z pola", staty["kity"], "flagi", len(flagi),
      "emblematy", sum(1 for r in wynik.values() if "emblemat" in r), "stadiony do OSM", len(wej), "otoczenie", sum(1 for v in OSM.values() if "ot" in v), "z UEFA", staty.get("uefa", 0))
print("wiek kadr młodzieżowych:", {k[6:]: v for k, v in staty.items() if k.startswith("mlodz_")})
