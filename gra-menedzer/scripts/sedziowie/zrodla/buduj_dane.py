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

def zpn():
    zzpn(); slzpn(); podkarpacie(); podhale(); wielkopolska()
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

if __name__ == "__main__":
    print("UEFA:", uefa())
    print("ZPN:", zpn())
