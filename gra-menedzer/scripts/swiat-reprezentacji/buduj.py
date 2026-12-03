"""Buduje src/engine/generatorSwiataReprezentacji/dane/*.ts z artykułów en/pl.wikipedii (pobierz.py) i rankingu (ranking_fifa.py).
   python3 scripts/swiat-reprezentacji/buduj.py
Wynik: kraje (211 reprezentacji FIFA z rankingiem 25.11.2026, konfederacją, hymnem), mecze rzeczywiste jesieni 2026
(Liga Narodów A–D, Liga Narodów CONCACAF A) z frekwencją i stadionem, grupy Pucharu Azji 2027, finały MŚ i EURO (archiwum)."""
import json, os, re, sys
TU = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(TU, ".dane")
sys.path.insert(0, TU)
from nazwy_pl import PL, ALIASY
GRA = os.path.abspath(os.path.join(TU, "..", ".."))
OUT = os.path.join(GRA, "src/engine/generatorSwiataReprezentacji/dane")
os.makedirs(OUT, exist_ok=True)
czyt = lambda n: open(os.path.join(B, n)).read()
def url(n):
    l = czyt(n).split("\n", 1)[0]; return l.split(" ")[-1]
def bez_ref(t):
    t = re.sub(r"<ref[^>]*/>", "", t); t = re.sub(r"<ref[^>]*>.*?</ref>", "", t, flags=re.S); return re.sub(r"<!--.*?-->", "", t, flags=re.S)

R = json.load(open(os.path.join(B, "ranking.json")))
EN2KOD = {x["en"]: x["kod"] for x in R["druzyny"]}

# ——— hymny ———
EN_FLAG = {"The Bahamas": "BAH", "United States": "USA", "Ivory Coast": "CIV", "Cape Verde": "CPV", "Democratic Republic of the Congo": "COD", "Republic of the Congo": "CGO",
           "South Korea": "KOR", "North Korea": "PRK", "China": "CHN", "Iran": "IRN", "Czech Republic": "CZE", "Turkey": "TUR", "New Zealand": "NZL", "Kyrgyzstan": "KGZ",
           "The Gambia": "GAM", "Gambia": "GAM", "Brunei": "BRU", "East Timor": "TLS", "Timor-Leste": "TLS", "São Tomé and Príncipe": "STP", "Saint Kitts and Nevis": "SKN",
           "Saint Lucia": "LCA", "Saint Vincent and the Grenadines": "VIN", "Eswatini": "SWZ", "Republic of Ireland": "IRL", "Ireland": "IRL", "Palestine": "PLE", "State of Palestine": "PLE",
           "Taiwan": "TPE", "Republic of China": "TPE", "Hong Kong": "HKG", "Macau": "MAC", "Myanmar": "MYA", "Syria": "SYR", "Laos": "LAO", "Moldova": "MDA", "Russia": "RUS",
           "Vietnam": "VIE", "Bolivia": "BOL", "Venezuela": "VEN", "Tanzania": "TAN", "North Macedonia": "MKD", "Federated States of Micronesia": None, "Curaçao": "CUW"}
t = czyt("en_List_of_national_anthems.txt"); HYMN = {}
for r in t.split("\n|-"):
    m = re.search(r'\{\{[Ff]lag(?:country)?\|([^}|]+)', r)
    if not m: continue
    tl = [l for l in r.strip().split("\n") if l.startswith('| "') or l.startswith('|"')]
    if not tl: continue
    x = re.sub(r"\{\{efn.*", "", tl[0])
    tit = re.search(r'"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]"', x) or re.search(r'"([^"\[]+)"', x)
    en = re.search(r'<small>\("([^"]+)"\)</small>', x)
    nazwa = m.group(1).strip(); kod = EN_FLAG.get(nazwa, EN2KOD.get(nazwa))
    if kod and tit: HYMN[kod] = [tit.group(1).strip(), en.group(1) if en else ""]
# Wielka Brytania: hymn państwowy „God Save the King”; reprezentacje sportowe: Szkocja i Walia — własne pieśni (artykuły en.wikipedii)
gb = HYMN.get(EN2KOD.get("United Kingdom", ""), ["God Save the King", ""])
HYMN["ENG"] = ["God Save the King", ""]; HYMN["NIR"] = ["God Save the King", ""]
HYMN["SCO"] = ["Flower of Scotland", ""]; HYMN["WAL"] = ["Hen Wlad Fy Nhadau", "Land of My Fathers"]
ZR_HYMN = url("en_List_of_national_anthems.txt")

kraje = []
for x in R["druzyny"]:
    pl, dop = PL[x["kod"]]
    kraje.append([x["kod"], pl, dop, x["konf"], x["region"] or "", x["miejsce"], x["pkt"], *(HYMN.get(x["kod"]) or ["", ""])])
print("kraje", len(kraje), "z hymnem", sum(1 for k in kraje if k[7]))

# ——— mecze rzeczywiste (Football box) ———
def mecze(plik, roz, faza_z_naglowka=True):
    t = bez_ref(czyt(plik)); out = []; faza = ""
    for blok in re.split(r"(?=\{\{Football box)|(?=\n===?[^=])", t):
        h = re.match(r"\n(===?)([^=]+)===?", blok)
        if h: faza = h.group(2).strip(); continue
        if not blok.startswith("{{Football box"): continue
        d = re.search(r"\|\s*date\s*=\s*\{\{Start date\|(\d+)\|(\d+)\|(\d+)", blok)
        a = re.search(r"\|\s*team1\s*=\s*\{\{fb-rt\|([A-Z]{3})", blok); b = re.search(r"\|\s*team2\s*=\s*\{\{fb\|([A-Z]{3})", blok)
        sc = re.search(r"\|\s*score\s*=\s*[^0-9\n]*?(\d+)\s*[–-]\s*(\d+)", blok)
        if not (d and a and b): continue
        st = re.search(r"\|\s*stadium\s*=\s*([^\n]*)", blok); at = re.search(r"\|\s*attendance\s*=\s*([\d,]+)", blok)
        pen = re.search(r"\|\s*penaltyscore\s*=\s*(\d+)\s*[–-]\s*(\d+)", blok)
        stad = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", st.group(1)).strip() if st else ""
        stad = re.sub(r"\{\{[^}]*\}\}", "", stad).strip(" ,")
        KOD = {"DRC": "COD"}  # en.wikipedia używa „DRC”, FIFA „COD”
        out.append([f"{int(d.group(1)):04d}-{int(d.group(2)):02d}-{int(d.group(3)):02d}", KOD.get(a.group(1), a.group(1)), KOD.get(b.group(1), b.group(1)),
                    int(sc.group(1)) if sc else -1, int(sc.group(2)) if sc else -1, roz, faza, stad, int(at.group(1).replace(",", "")) if at else 0,
                    [int(pen.group(1)), int(pen.group(2))] if pen else None])
    return out
M = []
for lit in "ABCD":
    M += mecze(f"en_2026–27_UEFA_Nations_League_{lit}.txt", f"LN-{lit}")
M += mecze("en_2026–27_CONCACAF_Nations_League_A.txt", "CNL-A")
# eliminacje PNA 2027 (runda wstępna + grupy A–L) i ligi B/C LN CONCACAF 2026/27
M += mecze("en_2027_Africa_Cup_of_Nations_qualification_preliminary_round.txt", "PNA-el-W")
for g in "ABCDEFGHIJKL": M += mecze(f"en_2027_Africa_Cup_of_Nations_qualification_Group_{g}.txt", f"PNA-el-{g}")
for lit in "BC": M += mecze(f"en_2026–27_CONCACAF_Nations_League_{lit}.txt", f"CNL-{lit}")
M += mecze("en_2026–27_CONCACAF_Nations_League_Play-in.txt", "CNL-PI")
# pary turniejów finałowych lig B i C (drabinka) i eliminacji Złotego Pucharu 2027 („Prelims”, marzec 2027)
MIES = {m: i + 1 for i, m in enumerate("January February March April May June July August September October November December".split())}
FIN_CNL = {}
for lit in "BC":
    for d, mi, y, a, b in re.findall(r"\|(\d+) (\w+) (\d{4}) – [^|]*\|\{\{fb\|([A-Z]{3})\}\}\|[^|]*\|\{\{fb\|([A-Z]{3})\}\}", czyt(f"en_2026–27_CONCACAF_Nations_League_{lit}.txt")):
        FIN_CNL.setdefault(lit, []).append([f"{y}-{MIES[mi]:02d}-{int(d):02d}", a, b])
GCQ = re.findall(r"\|\{\{fb-rt\|([A-Z]{3})\}\}\|–\|\{\{fb\|([A-Z]{3})\}\}", czyt("en_2027_CONCACAF_Gold_Cup_qualification.txt"))
print("finały CNL B/C", FIN_CNL, "eliminacje ZP", GCQ)
# składy grup z pełnego terminarza (także mecze jeszcze nierozegrane)
GR = {}
for m in M:
    if m[5].startswith("PNA-el-") and m[5] != "PNA-el-W": k, g = "PNA-el", m[5][-1]
    elif m[5] in ("CNL-B", "CNL-C") and m[6].startswith("Group "): k, g = m[5], m[6][6:]
    else: continue
    l = GR.setdefault(k, {}).setdefault(g, [])
    for x in (m[1], m[2]):
        if x not in l: l.append(x)
TERM = [m[:3] + [m[5], m[7]] for m in M if m[3] < 0 and m[5].startswith("PNA-el-")]  # ogłoszony terminarz (marzec 2027)
M = [m for m in M if m[3] >= 0 and m[0] <= "2026-12-03"]
print("terminarz", len(TERM))
print("mecze rzeczywiste", len(M), {r: sum(1 for m in M if m[5] == r) for r in sorted(set(m[5] for m in M))})
# grupy Pucharu Azji 2027 (losowanie wykonane; pary z terminarza)
t = bez_ref(czyt("en_2027_AFC_Asian_Cup.txt")); PA = {}
for g, blok in re.findall(r"=== Group ([A-F]) ===(.*?)(?==== Group|== Knockout)", t, flags=re.S):
    PA[g] = sorted(set(re.findall(r"\{\{fb(?:-rt)?\|([A-Z]{3})", blok)))
print("Puchar Azji 2027", PA)
# finały MŚ i EURO
def finaly(plik):
    t = bez_ref(czyt(plik)); out = []
    for r in t.split("\n|-"):
        y = re.search(r"scope=\"?row\"?[^|]*\|\s*\[\[[^|\]]*\|(\d{4})\]\]", r); a = re.search(r"\{\{fb-rt\|([A-Z]{3})", r); b = re.search(r"\n\|[^\n{]*?\{\{fb\|([A-Z]{3})", r)
        sc = re.search(r"\[\[[^|\]]*\|(\d+)[–-](\d+)\]\]", r)
        if y and a and b and sc: out.append([int(y.group(1)), a.group(1), b.group(1), f"{sc.group(1)}:{sc.group(2)}", "FBCEB1" in r.upper() or "CEDFF2" in r.upper() or "{{aet}}" in r, "CEDFF2" in r.upper()])
    return out
FMS, FEU = finaly("en_List_of_FIFA_World_Cup_finals.txt"), finaly("en_List_of_UEFA_European_Championship_finals.txt")
# wiersze z rowspan (parser ich nie czyta) — uzupełnione ręcznie z tych samych tabel en.wikipedii
FMS += [[1966, "ENG", "FRG", "4:2", True, False], [1982, "ITA", "FRG", "3:1", False, False], [1986, "ARG", "FRG", "3:2", False, False]]
FEU += [[1976, "TCH", "FRG", "2:2", True, True]]
for f in FEU:
    if f[0] == 1968: f[3] = "2:0"  # finał powtórzony po 1:1 po dogrywce
    if f[0] == 1996: f[4] = True  # złoty gol w dogrywce
FMS.sort(); FEU.sort()
print("finały MŚ", len(FMS), FMS[-2:], "EURO", len(FEU), FEU[-2:])
# ranking kobiet (FIFA Women's World Ranking) — punkty
tw = czyt("en_Module:SportsRankings_data_FIFA_Women's_World_Rankings.txt")
aw = dict((b, a) for a, b in re.findall(r'\{\s*"([A-Z]{3})",\s*"([^"]+)"\s*\}', tw.split("data.alias")[1].split("data.confederation")[0])) if "data.alias" in tw else {}
KOB = {}
for en, m, _, p in re.findall(r'\{\s*"([^"]+)",\s*(\d+),\s*(-?\d+),\s*([\d.]+)\s*\}', tw.split("data.alias")[0]):
    k = aw.get(en) or EN2KOD.get(en)
    if k: KOB[k] = float(p)
updw = re.search(r"data.updated\s*=\s*\{\s*day = (\d+),\s*month = '(\w+)',\s*year =\s*(\d+)", tw)
print("kobiety", len(KOB), updw.groups() if updw else None)
ZRODLA = {"rankingKobiet": url("en_Module:SportsRankings_data_FIFA_Women's_World_Rankings.txt"), "ranking": "https://inside.fifa.com/fifa-rankings/world-ranking/men (kopia: " + url("en_Module:SportsRankings_data_FIFA_World_Rankings.txt") + ")",
          "hymny": ZR_HYMN, "LN": [url(f"en_2026–27_UEFA_Nations_League_{l}.txt") for l in "ABCD"], "CNL": [url(f"en_2026–27_CONCACAF_Nations_League_{l}.txt") for l in "ABC"], "CNLpi": url("en_2026–27_CONCACAF_Nations_League_Play-in.txt"), "ZPel": url("en_2027_CONCACAF_Gold_Cup_qualification.txt"), "PNAel": [url(f"en_2027_Africa_Cup_of_Nations_qualification_Group_{g}.txt") for g in "ABCDEFGHIJKL"],
          "PA2027": url("en_2027_AFC_Asian_Cup.txt"), "finalyMS": url("en_List_of_FIFA_World_Cup_finals.txt"), "finalyEURO": url("en_List_of_UEFA_European_Championship_finals.txt")}
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
ali = {pl: k for k, l in ALIASY.items() for pl in l}
ali["Demokratyczna Republika Kongo"] = "COD"
with open(os.path.join(OUT, "kraje.ts"), "w") as f:
    f.write("// WYGENEROWANE: scripts/swiat-reprezentacji/buduj.py — nie edytować ręcznie.\n// Ranking FIFA mężczyzn z " + "-".join(R["data"]) + f": {ZRODLA['ranking']}\n// Hymny (tylko tytuły): {ZR_HYMN}\n")
    f.write("/** [kod FIFA, nazwa, dopełniacz, konfederacja, strefa regionalna, miejsce w rankingu, punkty, tytuł hymnu, tytuł po angielsku] */\n")
    f.write("export type KrajSurowy = [string, string, string, string, string, number, number, string, string];\n")
    f.write(f"export const RANKING_DATA = \"2026-11-25\";\nexport const KRAJE_SUROWE: KrajSurowy[] = {J(kraje)};\n")
    f.write(f"/** Ranking FIFA kobiet ({'-'.join(updw.groups()) if updw else ''}): kod → punkty — {ZRODLA['rankingKobiet']} */\nexport const PUNKTY_KOBIET: Record<string, number> = {J(KOB)};\n")
    f.write(f"/** inne nazwy krajów w danych gry → kod FIFA */\nexport const ALIASY_KRAJOW: Record<string, string> = {J(ali)};\n")
with open(os.path.join(OUT, "realne.ts"), "w") as f:
    f.write("// WYGENEROWANE: scripts/swiat-reprezentacji/buduj.py — nie edytować ręcznie. Wyniki rzeczywiste (en.wikipedia, raporty meczowe UEFA/CONCACAF).\n")
    f.write("/** [data, gospodarz, gość, gole gosp., gole gości, rozgrywki, faza, stadion, widzów, karne] */\n")
    f.write("export type MeczRealny = [string, string, string, number, number, string, string, string, number, [number, number] | null];\n")
    f.write(f"export const MECZE_REALNE_2026: MeczRealny[] = {J(M)};\n")
    f.write(f"/** Puchar Azji 2027 (Arabia Saudyjska) — grupy z losowania */\nexport const PUCHAR_AZJI_2027: Record<string, string[]> = {J(PA)};\n")
    f.write(f"/** składy grup z losowań (eliminacje PNA 2027, ligi B/C LN CONCACAF 2026/27) */\nexport const GRUPY_REALNE: Record<string, Record<string, string[]>> = {J(GR)};\n")
    f.write(f"/** ogłoszony terminarz meczów jeszcze nierozegranych: [data, gospodarz, gość, rozgrywki, stadion] */\nexport const TERMINARZ_REALNY: [string, string, string, string, string][] = {J(TERM)};\n")
    f.write(f"/** LN CONCACAF 2026/27: półfinały turniejów finałowych lig B i C [data, A, B] oraz pary eliminacji Złotego Pucharu 2027 (pierwszy mecz u pierwszej drużyny) */\nexport const FINALY_CNL_BC: Record<string, [string, string, string][]> = {J(FIN_CNL)};\nexport const PARY_ELIM_ZP_2027: [string, string][] = {J([list(x) for x in GCQ])};\n")
    f.write("/** finały: [rok, zwycięzca, finalista, wynik, po dogrywce, karne] */\n")
    f.write(f"export const FINALY_MS: [number, string, string, string, boolean, boolean][] = {J(FMS)};\nexport const FINALY_EURO: [number, string, string, string, boolean, boolean][] = {J(FEU)};\n")
    f.write(f"export const ZRODLA_DANYCH = {J(ZRODLA)};\n")
print("zapisano", OUT)
