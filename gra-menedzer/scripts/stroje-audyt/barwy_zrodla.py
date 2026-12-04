# Prawdziwe barwy klubów z dozwolonych źródeł (pl.wikipedia — pole „barwy” infoboksu klubu) dla klubów, którym audyt strojów
# wykazał E14 (barwy zgadywane) albo E04 (domowy poza barwami). Pobieranie grzeczne (scripts/budowa-realna/siec.py:
# uczciwy User-Agent, odstęp 3 s, pamięć podręczna w cache/ — gitignorowana). Bez FB/IG, bez Google, bez obchodzenia blokad.
# Cyklicznie: uruchomienie ponowne bierze z pamięci i dopytuje tylko o to, czego jeszcze nie ma (warianty zapytań).
# Wyjście: wynik/barwy_zrodla.json {nazwa: {barwy:[tło, akcent], slowa, strona}} + wynik/barwy_zrodla_braki.txt
# Użycie: python3 -I scripts/stroje-audyt/barwy_zrodla.py [wynik/po.json]
import json, os, re, sys, urllib.parse
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "budowa-realna"))
import siec  # noqa: E402
siec.CACHE = os.path.join(TU, "cache")
siec.ODSTEP["pl.wikipedia.org"] = 8.0  # wolniej niż domyślnie (wcześniej 429 przy 3 s)
siec.UA = "DziewiatkaStroje/1.0 (barwy klubow do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"

API = "https://pl.wikipedia.org/w/api.php?format=json&"
KOLORY = [  # rdzeń przymiotnika → kolor (kolejność: dłuższe rdzenie najpierw)
    ("ciemnoniebiesk", "#0b2a6f"), ("jasnoniebiesk", "#5bb6ea"), ("ciemnozielon", "#0b5a2a"), ("jasnozielon", "#5cc35c"),
    ("ciemnoczerwon", "#9b1020"), ("niebiesk", "#0057b8"), ("błękit", "#5bb6ea"), ("granat", "#1e2a50"),
    ("czerwon", "#d7141a"), ("biał", "#ffffff"), ("biel", "#ffffff"), ("zielon", "#1b8a3a"), ("żółt", "#ffd700"),
    ("czarn", "#111111"), ("bordo", "#7b1e2b"), ("bordow", "#7b1e2b"), ("wiśni", "#8b1a2b"), ("amarant", "#c0143c"),
    ("karmazyn", "#b0102c"), ("pomarańcz", "#f07c00"), ("fiolet", "#6a2c91"), ("wrzos", "#8e4585"), ("purpur", "#7d1f6e"),
    ("złot", "#d4af37"), ("srebr", "#c0c0c0"), ("szar", "#7f8287"), ("popiel", "#9a9a9a"), ("brąz", "#7a4a1f"),
    ("różow", "#e75480"), ("seledyn", "#7fd1ae"), ("turkus", "#1aa6a6"), ("kremow", "#f3e5c0"), ("ecru", "#efe6d0"),
    ("lazur", "#2a7fff"), ("szafir", "#0f52ba"), ("oliwk", "#708238"), ("khaki", "#8f8a5a"),
]

def kolory_z(txt: str):
    t = txt.lower()
    t = re.sub(r"<ref[^>]*/>|<ref.*?</ref>|\{\{.*?\}\}|<[^>]+>|\[\[(?:[^|\]]*\|)?([^\]]*)\]\]", lambda m: m.group(1) or " ", t)
    out = []
    for slowo in re.split(r"[\s,\-–—/;:+&.()]+", t):
        for rdzen, hx in KOLORY:
            if slowo.startswith(rdzen):
                if hx not in out: out.append(hx)
                break
    return out, t.strip()

def para(kol):
    if not kol: return None
    if len(kol) == 1: return [kol[0], "#ffffff" if kol[0] != "#ffffff" else "#111111"]
    a, b = kol[0], kol[1]
    if a == "#ffffff" and len(kol) >= 2: a, b = kol[1], "#ffffff"  # „biało-zielone” → zielony z białym (biel rzadko jest tłem)
    return [a, b]

def wikitekst(tytul):
    r = siec.pobierz(API + "action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&titles=" + urllib.parse.quote(tytul))
    if not r: return None, None
    try:
        p = next(iter(json.loads(r)["query"]["pages"].values()))
        return p.get("title"), p["revisions"][0]["slots"]["main"]["*"]
    except Exception:
        return None, None

def szukaj(q):
    r = siec.pobierz(API + "action=query&list=search&srlimit=5&srnamespace=0&srsearch=" + urllib.parse.quote(q))
    try: return [x["title"] for x in json.loads(r)["query"]["search"]]
    except Exception: return []

def norm(s): return re.sub(r"[^a-ząćęłńóśźż0-9 ]", " ", s.lower())
SLABE = {"ks", "lks", "gks", "uks", "mks", "klub", "sportowy", "sportowe", "ii", "iii", "nad", "dolny", "górny"}

def tytul_pasuje(nazwa, tytul):
    tok = [t for t in norm(nazwa).split() if len(t) >= 2 and t not in SLABE]  # także skróty (AM, AP): inaczej „AM Cracovia” = Cracovia
    tt = norm(tytul)
    return bool(tok) and all((t[:5] in tt) if len(t) > 2 else re.search(r"\b" + t + r"\b", tt) for t in tok)

def pasuje(nazwa, tytul, tekst):
    if not tytul_pasuje(nazwa, tytul): return False
    return bool(re.search(r"\{\{\s*klub\s+(sportowy|piłkarski)", tekst, re.I) or re.search(r"klub\w* piłk", tekst[:3000], re.I))

def barwy_z_infoboksu(tekst):
    m = re.search(r"^\s*\|\s*barwy\s*=\s*(.+)$", tekst, re.M | re.I)
    if not m or not m.group(1).strip(): return None
    return m.group(1).strip()

def main():
    po = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(TU, "wynik", "po.json")))
    cel = [n for n, e in po["kluby"].items() if any(x.startswith(("E14_", "E04_")) for x in e)]
    cel = [n for n in cel if re.sub(r"\s+(II|III|IV|2)\b", "", n) == n or n == "Korona III Kielce"]
    plik = os.path.join(TU, "wynik", "barwy_zrodla.json")
    wynik = json.load(open(plik)) if os.path.exists(plik) else {}
    m90 = os.path.join(TU, "wynik", "barwy_90minut.json")
    juz = set(json.load(open(m90))) if os.path.exists(m90) else set()  # 90minut już dało barwy — nie pytaj Wikipedii
    braki = []
    for n in cel:
        if n in wynik or n in juz: continue
        baza = re.sub(r"\(.*?\)", "", n).replace("/", " ").strip()
        znalezione = None
        for q in [baza, baza + " klub piłkarski", f'"{baza}"']:  # cykl wariantów zapytania
            for t in szukaj(q)[:3]:
                if not tytul_pasuje(baza, t): continue  # nie pobieraj stron o czym innym
                tyt, tekst = wikitekst(t)
                if not tekst or not pasuje(baza, tyt or t, tekst): continue
                b = barwy_z_infoboksu(tekst)
                if not b: continue
                kol, slowa = kolory_z(b)
                if para(kol):
                    znalezione = {"barwy": para(kol), "slowa": slowa[:80], "strona": "pl.wikipedia: " + (tyt or t)}
                    break
            if znalezione: break
        if znalezione:
            wynik[n] = znalezione; siec.log(f"[ok] {n}: {znalezione['slowa']} ← {znalezione['strona']}")
        else: braki.append(n)
    json.dump(wynik, open(plik, "w"), ensure_ascii=False, indent=1)
    open(os.path.join(TU, "wynik", "barwy_zrodla_braki.txt"), "w").write("\n".join(braki) + "\n")
    siec.log(f"znalezione: {len(wynik)}, braki: {len(braki)}, sieć {siec.STAT}")

if __name__ == "__main__":
    main()
