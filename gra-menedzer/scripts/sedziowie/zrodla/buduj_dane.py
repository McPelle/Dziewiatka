#!/usr/bin/env python3
# Buduje dane PRAWDZIWYCH sędziów z surowych wyciągów źródeł (scripts/sedziowie/zrodla/surowe/*):
#   src/data/sedziowieUefa.ts        — kategorie UEFA 2026/27 (I połowa sezonu, okólnik UEFA nr 34/2026) + zespoły UEFA z MŚ 2026
#   src/data/sedziowieZpnRealni.ts   — listy kolegiów sędziów ZPN 2026/27 (tam, gdzie są publiczne)
# Użycie (z katalogu gra-menedzer):  python3 -I scripts/sedziowie/zrodla/buduj_dane.py
# Adresy źródeł: src/engine/generatorSedziow/zrodla.ts (i README).
import json, re, os, sys

KAT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "surowe")
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))

def czytaj(n):
    with open(os.path.join(KAT, n), encoding="utf-8") as f:
        return f.read()

def js(s):
    return json.dumps(s, ensure_ascii=False)

# ——— UEFA ———
KRAJE = {
    "ALB": "Albania", "AND": "Andora", "ARM": "Armenia", "AUT": "Austria", "AZE": "Azerbejdżan", "BEL": "Belgia", "BIH": "Bośnia i Hercegowina",
    "BLR": "Białoruś", "BUL": "Bułgaria", "CRO": "Chorwacja", "CYP": "Cypr", "CZE": "Czechy", "DEN": "Dania", "ENG": "Anglia", "ESP": "Hiszpania",
    "EST": "Estonia", "FIN": "Finlandia", "FRA": "Francja", "FRO": "Wyspy Owcze", "GEO": "Gruzja", "GER": "Niemcy", "GIB": "Gibraltar", "GRE": "Grecja",
    "HUN": "Węgry", "IRL": "Irlandia", "ISL": "Islandia", "ISR": "Izrael", "ITA": "Włochy", "KAZ": "Kazachstan", "KOS": "Kosowo", "LIE": "Liechtenstein",
    "LTU": "Litwa", "LUX": "Luksemburg", "LVA": "Łotwa", "MDA": "Mołdawia", "MKD": "Macedonia Północna", "MLT": "Malta", "MNE": "Czarnogóra",
    "NED": "Holandia", "NIR": "Irlandia Północna", "NOR": "Norwegia", "POL": "Polska", "POR": "Portugalia", "ROU": "Rumunia", "RUS": "Rosja",
    "SCO": "Szkocja", "SMR": "San Marino", "SRB": "Serbia", "SUI": "Szwajcaria", "SVK": "Słowacja", "SVN": "Słowenia", "SWE": "Szwecja",
    "TUR": "Turcja", "UKR": "Ukraina", "WAL": "Walia",
}
ANG2PL = {"Norway": "NOR", "Spain": "ESP", "Romania": "ROU", "France": "FRA", "Netherlands": "NED", "Poland": "POL", "Italy": "ITA", "Sweden": "SWE",
          "England": "ENG", "Portugal": "POR", "Switzerland": "SUI", "Slovenia": "SVN", "Germany": "GER", "Croatia": "CRO", "Belgium": "BEL"}

def uefa():
    out = []
    kat = None
    for l in czytaj("uefa_kategorie_2026_27_men.txt").splitlines():
        m = re.search(r"Men (Elite|First|Second|Third)", l)
        if m:
            kat = m.group(1); continue
        m = re.match(r"\s*(\d+)\s+([A-Z]{3})\s+(.+?)\s{2,}(\S.*?)\s*$", l)
        if m and kat:
            out.append({"kat": kat, "kraj": m.group(2), "nazwisko": m.group(3).strip(), "imie": m.group(4).strip()})
    ms = json.loads(czytaj("ms2026_uefa.json"))
    # zespoły z MŚ 2026: dopasowanie po nazwisku (pierwszy człon) i kraju
    import unicodedata
    norm = lambda x: re.sub(r"[^a-z]", "", unicodedata.normalize("NFKD", x.lower().replace("ł", "l").replace("đ", "d")).encode("ascii", "ignore").decode())
    for z in ms["zespoly"]:
        k = ANG2PL.get(z["kraj"])
        for o in out:
            if o["kraj"] == k and norm(o["nazwisko"].split()[0]) in norm(z["glowny"]):
                o["asystenci"] = z["asystenci"]
    var = [{"imieNazwisko": v["var"], "kraj": ANG2PL.get(v["kraj"], v["kraj"])} for v in ms["var"]]
    linie = ["// WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py — nie edytować ręcznie.",
             "// Sędziowie UEFA (mężczyźni), kategorie na I połowę sezonu 2026/27 — okólnik UEFA nr 34/2026 z 8.06.2026, stan na 1.07.2026",
             "// (lista oparta na liście FIFA 2026). Asystenci przy sędziach z MŚ 2026 — zespoły sędziowskie FIFA (te same federacje).",
             "// VAR z MŚ 2026 (UEFA). Pozostali asystenci / VAR zespołów UEFA nie są publikowani imiennie — gra oznacza ich jako „generowani”.",
             "export type KategoriaUefa = \"Elite\" | \"First\" | \"Second\";",
             "export interface SedziaUefa { imie: string; nazwisko: string; kraj: string; kat: KategoriaUefa; asystenci?: string[] }",
             f"export const KRAJE_UEFA: Record<string, string> = {js(KRAJE)};",
             "export const SEDZIOWIE_UEFA: SedziaUefa[] = ["]
    for o in out:
        a = f", asystenci: {js(o['asystenci'])}" if o.get("asystenci") else ""
        linie.append(f"  {{ imie: {js(o['imie'])}, nazwisko: {js(o['nazwisko'])}, kraj: {js(o['kraj'])}, kat: {js(o['kat'])}{a} }},")
    linie.append("];")
    linie.append(f"export const VAR_UEFA_MS2026: {{ imieNazwisko: string; kraj: string }}[] = {js(var)};")
    with open(os.path.join(REPO, "src/data/sedziowieUefa.ts"), "w", encoding="utf-8") as f:
        f.write("\n".join(linie) + "\n")
    # P4/pkt 57b: data urodzenia i rok wpisu na listę FIFA (Wikidane, scripts/paczka-p4/dane/sedziowie_wd.json) — dopisywane po zapisie
    sys.path.insert(0, os.path.join(REPO, "scripts", "paczka-p4"))
    import sedziowie_wd  # noqa: E402
    sedziowie_wd.zapisz_ts()
    return len(out)

# ——— ZPN ———
ZRODLA = []
def zrodlo(url, opis):
    ZRODLA.append({"url": url, "opis": opis}); return len(ZRODLA) - 1

DOP = re.compile(r"\s*(\((awans|spadek)[^)]*\)|-\s*(awans|spadek))\s*$", re.I)
def osoba_ni(txt):
    """„Nazwisko Imię [(dopisek)]” → (imie, nazwisko, dopisek)."""
    d = None
    m = DOP.search(txt)
    if m:
        d = "awans" if "awans" in m.group(0).lower() else "spadek"; txt = txt[:m.start()]
    miasto = None
    m = re.search(r"\(([^)]+)\)\s*$", txt)
    if m:
        miasto = m.group(1).strip(); txt = txt[:m.start()]
    cz = txt.strip().split()
    if len(cz) < 2:
        return None
    return {"imie": cz[-1], "nazwisko": " ".join(cz[:-1]), "dop": d, "miasto": miasto}

TYTUL = lambda s: " ".join(w[:1] + w[1:].lower() for w in s.split())
def osoby_z_linii(linie):
    for l in linie:
        l = l.strip().lstrip("•").strip()
        l = re.sub(r"^\d+\.\s*", "", l)
        if not l or not re.match(r"^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźżA-ZĄĆĘŁŃÓŚŹŻ\-]+\s+[A-ZĄĆĘŁŃÓŚŹŻ]", l):
            continue
        if re.search(r"LISTA|SEZON|Sezon|Aktualizacja|Powyższa|Przewodnicz|Poznań,|Strona|Kolegium|Przejdź|Obserwator|Asystenci|Sędzi|Kadet|IV Liga|V Liga|Remigiusz", l):
            continue
        o = osoba_ni(l)
        if o: yield o

REAL = {}
def dodaj(zpn, o, klasa, rola, z, okreg=None, szczebel=None):
    REAL.setdefault(zpn, []).append({"i": o["imie"], "n": o["nazwisko"], "k": klasa, "r": rola, **({"o": okreg} if okreg else {}),
                                     **({"sz": szczebel} if szczebel else {}), **({"d": o["dop"]} if o.get("dop") else {}), "z": z})
OBS = {}
def obserwator(zpn, o, z, okreg=None):
    OBS.setdefault(zpn, []).append({"i": o["imie"], "n": o["nazwisko"], **({"o": okreg} if okreg else {}), "z": z})

def zzpn():
    for plik, kl, url, op, sz in [
        ("sedziowie-iv-ligi-sezon-2026-27.lst", "4liga", "https://sedzia.net/sedziowie-iv-ligi-sezon-2026-27/", "KS ZZPN — sędziowie IV ligi 2026/27 (aktualizacja 28.07.2026)", None),
        ("sedziowie-klasy-o-sezon-2026-27.lst", "okregowa", "https://sedzia.net/sedziowie-klasy-o-sezon-2026-27/", "KS ZZPN — sędziowie klasy okręgowej 2026/27", None),
        ("sedziowie-klasy-a-sezon-2026-27.lst", "A", "https://sedzia.net/sedziowie-klasy-a-sezon-2026-27/", "KS ZZPN — sędziowie klasy A 2026/27", None),
    ]:
        z = zrodlo(url, op)
        for o in osoby_z_linii(czytaj(plik).splitlines()): dodaj("ZZPN", o, kl, "glowny", z, szczebel=sz)
    z = zrodlo("https://sedzia.net/kadeci-2025-oraz-2026-sezon-2026-27/", "KS ZZPN — kadeci 2025 i 2026 (sędziowie po kursie; w grze: klasa B)")
    rok = None
    for l in czytaj("kadeci-2025-oraz-2026-sezon-2026-27.lst").splitlines():
        m = re.match(r"Kadet (\d{4})", l.strip())
        if m: rok = m.group(1); continue
        for o in osoby_z_linii([l]): dodaj("ZZPN", o, "B", "glowny", z, szczebel=f"kadet {rok}" if rok else "kadet")
    z = zrodlo("https://sedzia.net/obserwatorzy-ks-zzpn-2026-27/", "KS ZZPN — obserwatorzy 2026/27")
    sek = None
    for l in czytaj("obserwatorzy-ks-zzpn-2026-27.lst").splitlines():
        if "Obserwatorzy Kolegium" in l: sek = "zpn"; continue
        if "Obserwatorzy" in l: sek = "centralny"; continue
        if sek == "zpn":
            for o in osoby_z_linii([l]): obserwator("ZZPN", o, z)

def slzpn():
    for plik, kl, rola, url, op, sz in [
        ("ks_slzpn_pl_iv-liga_.txt", "4liga", "glowny", "https://ks.slzpn.pl/iv-liga/", "KS Śl. ZPN — IV liga 2026/27", None),
        ("slzpn_asystenci-iii-liga.txt", "3liga", "asystent", "https://ks.slzpn.pl/asystenci-iii-liga/", "KS Śl. ZPN — asystenci III ligi 2026/27", None),
        ("slzpn_asystenci-iv-liga.txt", "4liga", "asystent", "https://ks.slzpn.pl/asystenci-iv-liga/", "KS Śl. ZPN — asystenci IV ligi 2026/27", None),
        ("slzpn_v-liga-i-klasa-okregowa.txt", "okregowa", "glowny", "https://ks.slzpn.pl/v-liga-i-klasa-okregowa/", "KS Śl. ZPN — V liga i klasa okręgowa 2026/27", "V liga / klasa okręgowa"),
    ]:
        z = zrodlo(url, op)
        for o in osoby_z_linii(czytaj(plik).splitlines()[3:]): dodaj("SLA", o, kl, rola, z, okreg=o["miasto"], szczebel=sz)
    z = zrodlo("https://ks.slzpn.pl/obserwatorzy-szczebla-okregu/", "KS Śl. ZPN — obserwatorzy szczebla okręgu 2026/27")
    for o in osoby_z_linii(czytaj("slzpn_obserwatorzy-szczebla-okregu.txt").splitlines()[3:]): obserwator("SLA", o, z, okreg=o["miasto"])

def podkarpacie():
    z = zrodlo("https://podkarpackizpn.pl/poznalismy-liste-sedziow-4-ligi-podkarpackiej-na-sezon-2026-2027/", "Podkarpacki ZPN — lista sędziów IV ligi 2026/27 (15 sędziów)")
    for l in czytaj("podkarpackizpn_pl_poznalismy-liste-sedziow-4-ligi-podkarpackiej-na-sezon-2026-2027_.txt").splitlines():
        m = re.match(r"^([A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+)\s+([A-ZĄĆĘŁŃÓŚŹŻ][\wąćęłńóśźż-]+)\s+\(KS ([^)]+)\)$", l.strip())
        if m: dodaj("PKR", {"imie": m.group(1), "nazwisko": m.group(2)}, "4liga", "glowny", z, okreg=m.group(3).strip())

def podhale():
    z = zrodlo("https://pppn.nowytarg.pl/listy-sedziow", "Podhalański Podokręg PN (Nowy Targ) — lista Kolegium Sędziów 2026/27")
    kl = None; sz = None; obs = False
    for l in czytaj("pppn_nowytarg_pl_listy-sedziow.txt").splitlines():
        u = l.upper()
        if "LISTA OBSERWATORÓW" in u: obs = True; kl = None; continue
        if "SĘDZIOWIE ASYSTENCI" in u or "SĘDZIE ASYSTENTKI" in u or "MŁODZIEŻOWE" in u: kl = None; obs = False; continue
        if "4 LIGA" in u: kl, sz, obs = "4liga", None, False; continue
        if "5 LIGA" in u: kl, sz, obs = "4liga", "V liga", False; continue
        if "KLASA „O”" in u or 'KLASA "O"' in u: kl, sz, obs = "okregowa", None, False; continue
        if "KLASA „A”" in u: kl, sz, obs = "A", None, False; continue
        if "KLASA „B”" in u: kl, sz, obs = "B", None, False; continue
        for o in osoby_z_linii([re.sub(r"\(awans z [^)]*\)", "(awans)", l)]):
            if obs: obserwator("MZPN", o, z, okreg="Nowy Targ")
            elif kl: dodaj("MZPN", o, kl, "glowny", z, okreg="Nowy Targ", szczebel=sz)

def wielkopolska():
    for plik, kl, url, sz in [
        ("lista-sedziow-iv-liga-202627-2902.txt", "4liga", "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-iv-liga-202627-2902.pdf", None),
        ("lista-sedziow-v-liga-202627-2903.txt", "4liga", "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-v-liga-202627-2903.pdf", "V liga"),
        ("lista-sedziow-klasa-okregowa-202627-2904.txt", "okregowa", "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-klasa-okregowa-202627-2904.pdf", None),
        ("lista-sedziow-a-klasa-202627-2905.txt", "A", "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-a-klasa-202627-2905.pdf", None),
        ("lista-sedziow-b-klasa-202627-2915.txt", "B", "https://wielkopolskizpn.pl/files/document/499/lista-sedziow-b-klasa-202627-2915.pdf", None),
    ]:
        z = zrodlo(url, f"KS Wielkopolskiego ZPN — lista sędziów {sz or {'4liga': 'IV ligi', 'okregowa': 'klasy okręgowej', 'A': 'klasy A', 'B': 'klasy B'}[kl]} 2026/27")
        okreg = None
        for l in czytaj(plik).splitlines():
            s = l.strip()
            if s in ("KALISZ", "KONIN", "LESZNO", "PIŁA", "POZNAŃ"): okreg = TYTUL(s); continue
            for o in osoby_z_linii([s]): dodaj("WLKP", o, kl, "glowny", z, okreg=okreg, szczebel=sz)

def _ni(txt, kolejnosc):
    """Osoba z linii listy: kolejnosc „ni” (NAZWISKO Imię) albo „in” (Imię Nazwisko); dopisek „awans/spadek” lub „*” (awans)."""
    t = txt.replace("\uf0b7", "").replace("•", "").strip()
    t = re.sub(r"^\d+\s*[.|]?\s*\|?\s*", "", t).strip()
    t = t.split("|")[0].strip()
    d = None
    m = re.search(r"\s*(-\s*)?(awans|spadek)\b.*$", t, re.I)
    if m: d = m.group(2).lower(); t = t[:m.start()].strip()
    if t.endswith("*"): d = d or "awans"; t = t.rstrip("*").strip()
    cz = t.split()
    if len(cz) < 2 or not all(re.match(r"^[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż\-']+$", c) for c in cz): return None
    if kolejnosc == "ni": nazw, imie = cz[:-1], cz[-1]
    else: imie, nazw = cz[0], cz[1:]
    f = lambda w: "-".join(x[:1].upper() + x[1:].lower() for x in w.split("-"))
    return {"imie": f(imie), "nazwisko": " ".join(f(x) for x in nazw), "dop": d}

def lubelskie():
    z = zrodlo("https://kolegium.lzpn.pl/sedziowie/szczebel-regionalny/", "KS Lubelskiego ZPN — sędziowie IV ligi 2026/27 (wg komisji sędziowskich)")
    okr = None
    for l in czytaj("lzpn_iv_liga_2026_27.txt").splitlines()[2:]:
        m = re.match(r"KOMISJA SĘDZIOWSKA (.+)", l.strip())
        if m: okr = TYTUL(m.group(1).strip()); continue
        o = _ni(l, "ni")
        if o and okr: dodaj("LUBL", o, "4liga", "glowny", z, okreg=okr)
    sekcje = {"KLASA OKRĘGOWA": "okregowa", "KLASA A": "A", "KLASA B": "B", "KLASA O": "okregowa"}
    def lista(plik, url, opis, okreg, kol, extra):
        z = zrodlo(url, opis); kl = None; sz = None
        for l in czytaj(plik).splitlines():
            u = re.sub(r"^LP\.\s*", "", l.strip().upper()).rstrip(":").strip()
            u = re.sub(r"\s+UWAGI$", "", u)
            if not u: continue
            hit = next((v for k, v in sekcje.items() if u.startswith(k) or u.startswith("SĘDZIOWIE " + k)), None)
            if hit: kl, sz = hit, None; continue
            e = next((v for k, v in extra.items() if u.startswith(k)), None)
            if e is not None: kl, sz = e; continue
            if kl is None: continue
            o = _ni(l, kol)
            if not o: continue
            if kl == "obs": obserwator("LUBL", o, z, okreg=okreg)
            elif kl == "asy": dodaj("LUBL", o, "B", "asystent", z, okreg=okreg, szczebel="asystent bezklasowy")
            else: dodaj("LUBL", o, kl, "glowny", z, okreg=okreg, szczebel=sz)
    lista("lzpn_lublin_2026_27.txt", "https://kolegium.lzpn.pl/wp-content/uploads/2026/07/LISTA-SEDZIOW-2026.27-v-16.07.26.pdf", "KS LZPN — lista sędziów Komisji Sędziowskiej Lublin 2026/27 (stan 16.07.2026)", "Lublin", "ni",
          {"NIESKLASYFIKOWANI": ("B", "niesklasyfikowany"), "PODGRUPA KURS": ("B", "po kursie")})
    lista("lzpn_chelm_2026_27.txt", "https://kolegium.lzpn.pl/wp-content/uploads/2026/07/Sedziowie-i-obserwatorzy-KS-LZPN-–-oddzial-Chelm-na-sezon-2026-20271.docx", "KS LZPN — sędziowie oddziału Chełm 2026/27", "Chełm", "in",
          {"ASYSTENCI": ("asy", None)})
    lista("lzpn_zamosc_2026_27.txt", "https://kolegium.lzpn.pl/wp-content/uploads/2026/07/wstepne-uprawnienia-26_27-komisja-zamosc-.docx", "KS LZPN — uprawnienia sędziów Komisji Zamość 2026/27 (runda jesienna)", "Zamość", "ni",
          {"NIESKLASYFIKOWANI": ("B", "niesklasyfikowany / senior")})
    lista("lzpn_biala_podlaska_2026_27.txt", "https://kolegium.lzpn.pl/wp-content/uploads/2026/07/LISTA_sedziow_oks_biala_podlaska-2026_2027-awanse_.xlsx", "KS LZPN — lista sędziów Komisji Biała Podlaska 2026/27", "Biała Podlaska", "ni",
          {"SĘDZIOWIE KLASA B": ("B", None), "SĘDZIOWIE SENIORZY": ("obs", None), "SĘDZIOWIE KURS": (None, None), "LP": None})

def lodzkie():
    z = zrodlo("https://ws.lzpn.org/wp-content/uploads/2026/08/Komunikat-2_2026.pdf", "Wydział Sędziowski ŁZPN w Łodzi — komunikat nr 2/2026: sędziowie WS Łódź na sezon 2026/27")
    tekst = czytaj("ws_lzpn_komunikat_2_2026.txt")
    i = tekst.find("VI. SĘDZIE I SĘDZIOWIE WS ŁÓDŹ"); j = tekst.find("Futsal", i)
    kl = None; sz = None
    for l in tekst[i:j].splitlines():
        u = l.strip().upper()
        if not u or re.match(r"^\d+$", u): continue
        if "SZCZEBLA CENTRALNEGO" in u or "TOP AMATOR C" in u: kl = None; continue
        if "IV LIGA" in u: kl, sz = "4liga", None; continue
        if "LIGA OKRĘGOWA" in u: kl, sz = "okregowa", None; continue
        if "A-KLASA" in u: kl, sz = "A", None; continue
        if "B-KLASA" in u: kl, sz = "B", None; continue
        if "PRÓBNI" in u: kl, sz = "B", "sędzia próbny"; continue
        if u.startswith("GRUPA"): continue
        if kl:
            o = _ni(l.replace("•", "").replace("\uf0b7", ""), "ni")
            if o: dodaj("LOD", o, kl, "glowny", z, okreg="Łódź", szczebel=sz)
    k = tekst.find("OBSERWATORZY SZCZEBLA CENTRALNEGO"); kk = tekst.find("VI. SĘDZIE", k)
    for l in tekst[k:kk].splitlines():
        if re.search(r"[A-ZĄĆĘŁŃÓŚŹŻ]{4,}", l) and not re.search(r"[a-ząćęłńóśźż]", l.split()[0] if l.split() else "x") and l.strip().isupper(): continue
        o = _ni(l, "ni")
        if o and not re.search(r"Na wniosek|uprawnienia|obserwacji", l): obserwator("LOD", o, z, okreg="Łódź")

def _tsv(plik):
    sc = os.path.join(KAT, plik)
    if not os.path.exists(sc): return []
    return [l.rstrip("\n").split("\t") for l in open(sc, encoding="utf-8") if l.strip() and not l.startswith("#")]

def kujawsko_pomorskie():
    # Brak publicznej listy KS K-PZPN — sędziowie z obsad (XLS kpzpn.pl, VIII–XI 2026; pobierz_obsady_kp.py), imiona uzupełnione
    # z innych publicznych źródeł (imiona_kp.py). Tylko osoby, które prowadziły mecz jako główny (klasa = najwyższa obsada).
    z = zrodlo("https://kpzpn.pl/", "K-PZPN — obsady sędziowskie 2026/27 (pliki XLS), imiona z publicznych wpisów i protokołów")
    for w in _tsv("kpzpn_sedziowie_2026_27.tsv"):
        imie, nazw, kl, mg = w[0], w[1], w[2], int(w[3] or 0)
        if not kl or mg < 1: continue
        okr = (w[5].split(",")[0].strip() if len(w) > 5 else "") or None
        dodaj("KP", {"imie": imie, "nazwisko": nazw}, kl, "glowny", z, okreg=okr)

def warminsko_mazurskie():
    # Brak publicznej listy KS WMZPN 2026/27 (obsady 2026/27 nieopublikowane) — obsady jesień 2025/26 (pobierz_obsady_wm.py):
    # „Imię Nazwisko (miejscowość)”. Kolegium = miejscowość tylko, gdy to siedziba okręgu (Olsztyn/Elbląg/Ełk).
    z = zrodlo("https://wmzpn.pl/", "WMZPN — obsady sędziowskie, runda jesienna 2025/26 (xlsx/pdf)")
    for w in _tsv("wmzpn_obsady_2025_26.tsv"):
        imie, nazw, miasto, kl, mg = w[0], w[1], w[2], w[3], int(w[4] or 0)
        if not kl or mg < 1: continue
        dodaj("WM", {"imie": imie, "nazwisko": nazw}, kl, "glowny", z, okreg=miasto if miasto in ("Olsztyn", "Elbląg", "Ełk") else None)

def pomorskie():
    # Brak imiennej listy KS Pomorskiego ZPN — nazwiska z komunikatów obsad (jesień 2026), imiona z listy licencji 2022/23
    # (pobierz_obsady_pom.py; tylko jednoznaczne dopasowania). Podokręg nieznany → pula całego ZPN.
    z = zrodlo("https://www.pomorski-zpn.pl/obsady-s%C4%99dziowskie/", "Pomorski ZPN — komunikaty obsad sędziów 2026/27 + lista licencji sędziów 2022/23")
    for w in _tsv("pomorski_sedziowie_2026_27.tsv"):
        if not w[2] or int(w[3] or 0) < 1: continue
        dodaj("POM", {"imie": w[0], "nazwisko": w[1]}, w[2], "glowny", z)

# okręg z protokołu 90minut → ZPN w grze (III liga: sędziowie główni ZPN prowadzący mecze III ligi)
OKREG_ZPN = {"Bydgoszcz": "KP", "Toruń": "KP", "Włocławek": "KP", "Inowrocław": "KP", "Grudziądz": "KP", "Kujawsko-Pomorski": "KP",
             "Olsztyn": "WM", "Elbląg": "WM", "Ełk": "WM", "Warmińsko-Mazurski": "WM", "Gdańsk": "POM", "Słupsk": "POM", "Pomorski": "POM",
             "Białystok": "POD", "Łomża": "POD", "Suwałki": "POD", "Podlaski": "POD", "Zielona Góra": "LUB", "Gorzów Wlkp.": "LUB", "Lubuski": "LUB",
             "Opole": "OPO", "Opolski": "OPO", "Wrocław": "DOL", "Legnica": "DOL", "Wałbrzych": "DOL", "Jelenia Góra": "DOL", "Dolnośląski": "DOL",
             "Kielce": "SWK", "Świętokrzyski": "SWK", "Warszawa": "MAZ", "Radom": "MAZ", "Płock": "MAZ", "Ciechanów": "MAZ", "Ostrołęka": "MAZ",
             "Siedlce": "MAZ", "Mazowiecki": "MAZ", "Łódź": "LOD", "Piotrków Trybunalski": "LOD", "Sieradz": "LOD", "Skierniewice": "LOD", "Łódzki": "LOD",
             "Żary": "LUB", "Żagań": "LUB", "Kluczbork": "OPO", "Nysa": "OPO", "Malbork": "POM", "Gdynia": "POM",
             "Poznań": "WLKP", "Konin": "WLKP", "Leszno": "WLKP", "Kalisz": "WLKP", "Piła": "WLKP", "Rzeszów": "PKR", "Mielec": "PKR", "Jarosław": "PKR",
             "Krosno": "PKR", "Przemyśl": "PKR", "Stalowa Wola": "PKR", "Dębica": "PKR", "Szczecin": "ZZPN", "Koszalin": "ZZPN", "Stargard": "ZZPN",
             "Katowice": "SLA", "Rybnik": "SLA", "Zabrze": "SLA", "Tychy": "SLA", "Częstochowa": "SLA", "Bytom": "SLA", "Sosnowiec": "SLA",
             "Bielsko-Biała": "SLA", "Lublin": "LUBL", "Chełm": "LUBL", "Biała Podlaska": "LUBL", "Zamość": "LUBL", "Kraków": "MZPN", "Tarnów": "MZPN",
             "Nowy Sącz": "MZPN", "Wadowice": "MZPN", "Podhale": "MZPN"}
def iii_liga_90minut(kody):
    # Sędziowie główni meczów III ligi 2026/27 z protokołów 90minut (pobierz_90minut.py iii). Dla ZPN z kodów
    # (kody), bez osób z list KS PZPN (te są w sedziowieKs.ts).
    ks = open(os.path.join(REPO, "src/data/sedziowieKs.ts"), encoding="utf-8").read()
    z = zrodlo("http://www.90minut.pl/", "90minut.pl — protokoły meczów III ligi 2026/27 (sędzia i okręg)")
    for w in _tsv("90minut_iii_liga_2026_27.tsv"):
        cz = w[1].split()
        if len(cz) < 2 or int(w[4] or 0) < 1: continue
        kod = OKREG_ZPN.get(w[2].strip())
        if kod not in kody or f'imie: "{cz[0]}", nazwisko: "{" ".join(cz[1:])}"' in ks: continue
        dodaj(kod, {"imie": cz[0], "nazwisko": " ".join(cz[1:])}, "3liga", "glowny", z, okreg=None if w[2].strip().endswith("ki") else w[2].strip())

def zpn():
    zzpn(); slzpn(); podkarpacie(); podhale(); wielkopolska(); lubelskie(); lodzkie(); kujawsko_pomorskie(); warminsko_mazurskie(); pomorskie()
    iii_liga_90minut(set(OKREG_ZPN.values()))  # wszystkie ZPN: sędzia z listy kolegium, który prowadzi mecze III ligi → klasa 3liga
    # bez duplikatów w obrębie ZPN (ta sama osoba na dwóch listach: zostaje wyższa klasa / rola główny)
    rank = {"3liga": 0, "4liga": 1, "okregowa": 2, "A": 3, "B": 4}
    for k, lst in REAL.items():
        w = {}
        for o in lst:
            key = o["i"] + " " + o["n"]
            if key not in w or (o["r"] != "glowny", rank[o["k"]]) < (w[key]["r"] != "glowny", rank[w[key]["k"]]): w[key] = o
        REAL[k] = list(w.values())
    linie = ["// WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py — nie edytować ręcznie.",
             "// PRAWDZIWI sędziowie kolegiów ZPN 2026/27 — tylko tam, gdzie kolegium publikuje listę (bez logowania).",
             "// Pola: i/n — imię/nazwisko, k — klasa w grze (3liga|4liga|okregowa|A|B), r — rola, o — kolegium/okręg (jeśli podany na liście),",
             "// sz — szczebel z listy (np. „V liga”, „kadet 2026”), d — dopisek z listy (awans/spadek), z — indeks w ZRODLA_ZPN.",
             "// Ładowany leniwie (engine/generatorSedziow/realniZpn.ts). Pozostałe ZPN / klasy — sędziowie generowani (DNA), oznaczeni w grze.",
             "export interface SedziaZpnReal { i: string; n: string; k: \"3liga\" | \"4liga\" | \"okregowa\" | \"A\" | \"B\"; r: \"glowny\" | \"asystent\"; o?: string; sz?: string; d?: \"awans\" | \"spadek\"; z: number }",
             "export interface ObserwatorZpnReal { i: string; n: string; o?: string; z: number }",
             f"export const ZRODLA_ZPN: {{ url: string; opis: string }}[] = {json.dumps(ZRODLA, ensure_ascii=False, indent=1)};",
             "export const REALNI_ZPN: Record<string, SedziaZpnReal[]> = {"]
    for k, lst in REAL.items():
        linie.append(f"  {js(k)}: [")
        for o in lst: linie.append("    " + js(o).replace('"i":', "i:").replace('"n":', "n:").replace('"k":', "k:").replace('"r":', "r:").replace('"o":', "o:").replace('"sz":', "sz:").replace('"d":', "d:").replace('"z":', "z:") + ",")
        linie.append("  ],")
    linie.append("};")
    linie.append(f"export const OBSERWATORZY_ZPN: Record<string, ObserwatorZpnReal[]> = {js(OBS)};")
    with open(os.path.join(REPO, "src/data/sedziowieZpnRealni.ts"), "w", encoding="utf-8") as f:
        f.write("\n".join(linie) + "\n")
    return {k: len(v) for k, v in REAL.items()}, {k: len(v) for k, v in OBS.items()}

def debiuty():
    # Pierwszy mecz w Ekstraklasie sędziów prowadzących mecze Ekstraklasy/I ligi 2026/27 — z profili 90minut
    # (pobierz_90minut.py debiuty). Tylko osoby z list KS PZPN (sedziowieKs.ts) i tylko z ustaloną datą.
    ks = open(os.path.join(REPO, "src/data/sedziowieKs.ts"), encoding="utf-8").read()
    out = {}
    for w in _tsv("90minut_debiuty_ekstraklasa.tsv"):
        w += [""] * (9 - len(w))
        cz = w[1].split()
        if len(cz) < 2 or not re.match(r"\d{4}-\d\d-\d\d$", w[4]): continue
        if f'imie: "{cz[0]}", nazwisko: "{" ".join(cz[1:])}"' not in ks: continue
        out[w[1]] = {"data": w[4], "sezon": w[5], "mecz": w[7], "wynik": w[8]}
    linie = ["// WYGENEROWANE: scripts/sedziowie/zrodla/buduj_dane.py (z profili sędziów w archiwum 90minut) — nie edytować ręcznie.",
             "// Debiut w Ekstraklasie realnych sędziów KS PZPN: data, sezon, mecz (gospodarz – gość), wynik. Źródło tylko tu, nie w UI.",
             "export interface DebiutEkstraklasa { data: string; sezon: string; mecz: string; wynik: string }",
             f"export const DEBIUT_EKSTRAKLASA: Record<string, DebiutEkstraklasa> = {json.dumps(out, ensure_ascii=False, indent=1)};"]
    with open(os.path.join(REPO, "src/data/sedziowieDebiuty.ts"), "w", encoding="utf-8") as f:
        f.write("\n".join(linie) + "\n")
    return len(out)

if __name__ == "__main__":
    print("UEFA:", uefa())
    print("ZPN:", zpn())
    print("debiuty w Ekstraklasie:", debiuty())
