"""Sędziowie międzynarodowi FIFA spoza UEFA (i UEFA na MŚ) — z publicznych list obsady turniejów (en.wikipedia: sekcje
„Match officials” artykułów turniejów; kopie w .dane/, pobierane przez pobierz.py).
→ src/engine/generatorSwiataReprezentacji/dane/sedziowie.ts: [kod FIFA federacji, imię i nazwisko, rola S/A/V, konfederacja].
Uruchom: python3 scripts/swiat-reprezentacji/sedziowie.py"""
import json, os, re

TU = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(TU, ".dane")
WYJ = os.path.join(TU, "..", "..", "src", "engine", "generatorSwiataReprezentacji", "dane", "sedziowie.ts")
R = json.load(open(os.path.join(B, "ranking.json")))
KONF = {d["kod"]: d["konf"] for d in R["druzyny"]}
EN = {d["en"]: d["kod"] for d in R["druzyny"]}
EN.update({"United States": "USA", "South Korea": "KOR", "Korea Republic": "KOR", "Iran": "IRN", "IR Iran": "IRN", "China": "CHN", "China PR": "CHN",
           "Ivory Coast": "CIV", "DR Congo": "COD", "Czech Republic": "CZE", "Czechia": "CZE", "Turkey": "TUR", "Türkiye": "TUR", "Cape Verde": "CPV"})
ALIAS = {"ALG": "ALG", "KSA": "KSA", "UAE": "UAE", "TRI": "TRI", "SLV": "SLV", "HON": "HON"}

ZRODLA = [  # (plik, nazwa turnieju)
    ("en_2026_FIFA_World_Cup_officials.txt", "MŚ 2026"),
    ("en_2025_Africa_Cup_of_Nations.txt", "PNA 2025"),
    ("en_2023_AFC_Asian_Cup.txt", "Puchar Azji 2023"),
    ("en_2023_AFC_Asian_Cup_officials.txt", "Puchar Azji 2023"),
    ("en_2024_Copa_América.txt", "Copa América 2024"),
    ("en_2025_CONCACAF_Gold_Cup.txt", "Złoty Puchar 2025"),
    ("en_2024_OFC_Men's_Nations_Cup.txt", "Puchar OFC 2024"),
]

def nazwa(link: str) -> str:
    m = re.match(r"\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", link)
    t = m.group(1) if m else link
    m = re.match(r"\{\{ill\|([^|}]*)", link)
    if m: t = m.group(1)
    t = re.sub(r"\s*\(.*?\)\s*$", "", t)
    return re.sub(r"<[^>]+>|'''?|\{\{[^}]*\}\}", "", t).strip()

OSOBA = r"(\[\[[^\]]+\]\]|\{\{ill\|[^}]+\}\}|[A-ZÀ-Ž][\w'’.\-]+(?: [A-ZÀ-Ž][\w'’.\-]+){1,3})"

def sekcja(t: str) -> str:
    m = re.search(r"==\s*(Match officials|Referees and assistant referees|Referees)\s*==(.*?)(?=\n==[^=])", t, re.S)
    return (m.group(2) if m else "") + ("" if "officials.txt" not in t else "")

def parsuj(plik: str):
    t = open(os.path.join(B, plik)).read()
    if plik.endswith("officials.txt"):
        s = t  # cały artykuł o obsadzie
    else:
        m = re.search(r"==\s*Match officials\s*==(.*?)(?=\n==[^=])", t, re.S)
        s = m.group(1) if m else ""
    s = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", s, flags=re.S)
    out = []
    rola = "S"
    # 1) listy „;Referees / ;Assistant referees / ;Video assistant referees” z {{fbaicon|KOD}} [[Nazwisko]]
    for linia in s.split("\n"):
        l = linia.strip()
        if l.startswith(";") or l.startswith("==="):
            low = l.lower()
            rola = "V" if "video" in low else "A" if "assistant" in low else "X" if ("support" in low or "stand" in low or "fourth" in low) else "S"
            continue
        m = re.match(r"\*\s*\{\{(?:fbaicon|fbicon|flagicon|fba)\|([A-Z]{3})[^}]*\}\}\s*(.+)$", l)
        if m and rola != "X": out.append((m.group(1), nazwa(m.group(2)), rola))
    # 2) tabele: wiersz z {{fba|KOD}} → komórki sędziów / asystentów / VAR (Copa, PNA)
    if not out:
        for tab in re.findall(r"\{\|(.*?)\|\}", s, re.S):
            nag = [n.strip().lower() for n in re.findall(r"^!(.*)$", tab, re.M)]
            kraj = None
            for wiersz in tab.split("|-")[1:]:
                kom = [k.strip() for k in re.split(r"\n\|", "\n" + wiersz.strip()) if k.strip()]
                if not kom: continue
                c0 = re.search(r"\{\{(?:fba|fb|flag|flagicon)\|([A-Z]{3})", kom[0])
                if c0: kraj = c0.group(1); kom = kom[1:]
                if not kraj: continue
                for j, k in enumerate(kom):
                    if "#" in k: continue  # przydział meczów
                    h = nag[1 + j] if 1 + j < len(nag) else ""
                    rk = "V" if "video" in h else "A" if "assistant" in h else "S"
                    k = re.sub(r'^(rowspan|data-sort-value)[^|]*\|', "", k).strip()
                    ma_flagi = re.findall(r"\{\{fbicon\|([A-Z]{3})\}\}\s*" + OSOBA, k)
                    if ma_flagi:
                        for kd, o in ma_flagi: out.append((kd, nazwa(o), "A"))
                        continue
                    for o in re.split(r"<br\s*/?>", k):
                        o = o.strip()
                        if o and re.match(OSOBA, o): out.append((kraj, nazwa(o), rk))
    # 3) MŚ 2026: „[[Nazwisko]] ([[Federacja|Kraj]])”, kolumny: sędziowie | asystenci | mecze | 4. sędzia; sekcja VAR
    if plik.endswith("_officials.txt"):
        out = []
        czesci = re.split(r"\n==\s*Video assistant referees\s*==", s)
        for i, cz in enumerate(czesci[:2]):
            for wiersz in cz.split("|-"):
                kom = [k.strip() for k in re.split(r"\n\|", "\n" + wiersz.strip()) if k.strip() and not k.strip().startswith("!")]
                kom = [k for k in kom if not k.startswith("rowspan")]
                for j, k in enumerate(kom):
                    if "#" in k: continue
                    for o, kr in re.findall(r"(\[\[[^\]]+\]\]|[A-ZÀ-Ž][\w'’.\- ]+?) \(\[\[[^|\]]*\|([^\]]+)\]\]\)", k):
                        kd = EN.get(kr.strip())
                        if kd: out.append((kd, nazwa(o), "V" if i == 1 else ("S" if j == 0 else "A")))
    return out

wszyscy = {}
for plik, turniej in ZRODLA:
    if not os.path.exists(os.path.join(B, plik)): print("BRAK", plik); continue
    lista = parsuj(plik)
    print(plik, len(lista))
    for kd, n, rola in lista:
        kd = ALIAS.get(kd, kd)
        if kd not in KONF or len(n) < 4 or not re.search(r"[a-ząćęłńóśźż]", n): continue
        k = (kd, re.sub(r"[^a-z]", "", __import__("unicodedata").normalize("NFD", n).lower()))  # „Al Ali” = „Al-Ali”, „Dos” = „dos”
        if k in wszyscy:
            if rola == "S": wszyscy[k][2] = "S"
            if turniej not in wszyscy[k][4]: wszyscy[k][4].append(turniej)
        else: wszyscy[k] = [kd, n, rola, KONF[kd], [turniej]]
rows = sorted(wszyscy.values(), key=lambda x: (x[3], x[0], x[2], x[1]))
from collections import Counter
print(Counter((r[3], r[2]) for r in rows))
with open(WYJ, "w") as f:
    f.write("// WYGENEROWANE: scripts/swiat-reprezentacji/sedziowie.py — sędziowie międzynarodowi z list obsady turniejów FIFA i konfederacji\n")
    f.write("// (en.wikipedia, sekcje „Match officials”: MŚ 2026, PNA 2025, Puchar Azji 2023, Copa América 2024, Złoty Puchar 2025, Puchar OFC 2024).\n")
    f.write("// [kod FIFA federacji, imię i nazwisko, rola: S sędzia główny / A asystent / V VAR, konfederacja, turnieje]. Nie edytować ręcznie.\n")
    f.write("export const SEDZIOWIE_FIFA: [string, string, \"S\" | \"A\" | \"V\", string, string[]][] = [\n")
    for r in rows: f.write("  " + json.dumps(r, ensure_ascii=False) + ",\n")
    f.write("];\n")
print("zapisano", len(rows), WYJ)
