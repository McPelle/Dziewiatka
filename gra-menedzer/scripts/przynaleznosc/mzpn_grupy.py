#!/usr/bin/env python3
"""Klasy A i B podokręgów (PPN) MZPN, których brakowało w danych gry (2026/27) — prawdziwe składy grup z regiowyniki.pl.

Wcześniej gra miała tylko 8 ścieżek Małopolski (Kraków I/II, Kraków III/Myślenice, Chrzanów/Oświęcim, Nowy Sącz/Gorlice,
Limanowa/Podhale, Bochnia/Brzesko, Żabno/Tarnów) — kluby PPN Brzesko, Olkusz, Oświęcim, Podhale, Tarnów, Wadowice i Wieliczka
spadały do „grup wirtualnych” (poza symulacją). Ten skrypt dokłada brakujące grupy jako nowe ścieżki (okręgówka z danych →
klasa A → klasa B):

  1. pobiera tabele grup z regiowyniki.pl (pamięć podręczna w --cache),
  2. nazwy klubów i id herbów z tabeli; miejscowość z nazwy (+ poprawki MIASTO),
  3. położenie miejscowości: Nominatim (OSM, ≤1 zapytanie/s, cache) — wynik musi leżeć w powiatach podokręgu (PRG/TERYT),
  4. herby: flags/<id>.jpg → scripts/wojewodztwa/herby.py (wytnij + zapisz, jak w grze) → assets/herby/<id>.png + herby.ts,
  5. zapis: src/data/malopolskaPpn.ts (grupy + współrzędne miejscowości).

Użycie: python3 -I scripts/przynaleznosc/mzpn_grupy.py --cache <katalog> --powiaty <poland.counties.json> [--bez-sieci]
Potem: scripts/przynaleznosc (zrzut → geo.py → buduj.ts → analiza.ts), stadiony: scripts/stadiony/buduj.py --kluby …
"""
import argparse, glob, html, json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "scripts", "wojewodztwa"))
BASE = "https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Malopolskie"
UA = "Mozilla/5.0 (compatible; gra-menedzer-dane/1.0)"

# Powiaty (TERYT) podokręgów — terytorium PPN (jak TERYTORIUM_DEKLAROWANE w src/data/przynaleznosc/podzial.ts)
POW = {
    "Kraków": ["1261", "1206", "1208", "1214", "1219", "1209"], "Nowy Sącz": ["1210", "1262", "1207", "1205"],
    "Olkusz": ["1212", "1206", "1208", "2416"], "Oświęcim": ["1213", "1218", "1203", "2402", "2417"],
    "Podhale": ["1211", "1217", "1215", "1209", "1207"], "Brzesko": ["1202", "1216", "1201", "1204", "1263"],
    "Tarnów": ["1216", "1263", "1205", "1204", "1202"], "Wadowice": ["1218", "1215", "1206", "1209", "1213"],
    "Wieliczka": ["1219", "1206", "1201", "1261", "1214", "1209"],
}
# (id ścieżki, nazwa ścieżki, ścieżka-rodzic (okręgówka z danych gry), PPN, [(nazwa ligi w grze, ścieżka regiowyniki)])
GRUPY = [
    ("krakow-iii", "Małopolska — Kraków III", "krakow-iii-myslenice", "Kraków",
     [("Klasa A (Kraków III)", "Klasa_A/Krakow_III"), ("Klasa B (Kraków III)", "Klasa_B/Krakow_III")]),
    ("wieliczka", "Małopolska — Wieliczka", "krakow-iii-myslenice", "Wieliczka",
     [("Klasa A (Wieliczka)", "Klasa_A/Wieliczka"), ("Klasa B (Wieliczka)", "Klasa_B/Wieliczka")]),
    ("olkusz", "Małopolska — Olkusz", "krakow-i", "Olkusz",
     [("Klasa A (Olkusz)", "Klasa_A/Olkusz"), ("Klasa B (Olkusz)", "Klasa_B/Olkusz")]),
    ("oswiecim", "Małopolska — Oświęcim", "chrzanow-oswiecim", "Oświęcim",
     [("Klasa A (Oświęcim)", "Klasa_A/Oswiecim"), ("Klasa B (Oświęcim)", "Klasa_B/Oswiecim")]),
    ("wadowice-i", "Małopolska — Wadowice I", "chrzanow-oswiecim", "Wadowice",
     [("Klasa A (Wadowice I)", "Klasa_A/Wadowice_I"), ("Klasa B (Wadowice I)", "Klasa_B/Wadowice_I")]),
    ("wadowice-ii", "Małopolska — Wadowice II", "chrzanow-oswiecim", "Wadowice",
     [("Klasa A (Wadowice II)", "Klasa_A/Wadowice_II"), ("Klasa B (Wadowice II)", "Klasa_B/Wadowice_II")]),
    ("nowy-sacz", "Małopolska — Nowy Sącz", "nowy-sacz-gorlice", "Nowy Sącz",
     [("Klasa A (Nowy Sącz)", "Klasa_A/Nowy_Sacz"), ("Klasa B (Nowy Sącz)", None)]),  # klasa B Nowy Sącz już w danych
    ("podhale-i", "Małopolska — Podhale I", "limanowa-podhale", "Podhale",
     [("Klasa A (Podhale)", "Klasa_A/Podhale"), ("Klasa B (Podhale I)", "Klasa_B/Podhale_I")]),
    ("podhale-ii", "Małopolska — Podhale II", "limanowa-podhale", "Podhale",
     [("Klasa A (Podhale)", "Klasa_A/Podhale"), ("Klasa B (Podhale II)", "Klasa_B/Podhale_II")]),
    ("brzesko", "Małopolska — Brzesko", "bochnia-brzesko", "Brzesko",
     [("Klasa A (Brzesko)", "Klasa_A/Tarnow_II__Brzesko_"), ("Klasa B (Brzesko)", "Klasa_B/Tarnow_II__Brzesko_")]),
    ("tarnow-i", "Małopolska — Tarnów I", "zabno-tarnow", "Tarnów",
     [("Klasa A (Tarnów IV)", "Klasa_A/Tarnow_IV"), ("Klasa B (Tarnów IV)", "Klasa_B/Tarnow_IV__I_")]),
    ("tarnow-ii", "Małopolska — Tarnów II", "zabno-tarnow", "Tarnów",
     [("Klasa A (Tarnów IV)", "Klasa_A/Tarnow_IV"), ("Klasa B (Tarnów V)", "Klasa_B/Tarnow_V__II_")]),
]
PREF = {"LKS", "KS", "LZS", "UKS", "GKS", "WKS", "LUKS", "ULKS", "KPT", "BCS", "ATP", "AM", "ZOR", "GLKS", "MKS", "TS"}
MULTI = ["English Football", "Hot Boys", "For Fun", "Trzy Buki", "Trzy Korony", "Dąbski KS", "Zwierzyniecki KS", "KS US",
         "Korona Beskidu", "Złote Piaski", "Kolejarz/Prokocim", "Błękitni 1947", "Babia Góra"]
# miejscowość, gdy nazwa klubu jej wprost nie daje (siedziba wg regiowyniki/OSM)
MIASTO = {
    "LKS Mszalnica-Kamionka Wielka": "Kamionka Wielka", "Dłubnia Trzyciąż/Jangrot": "Trzyciąż", "Spartak Wielkanoc-Gołcza": "Gołcza",
    "Tuchovia II Tuchów/Biała Lubaszowa": "Tuchów", "Znicz Sułkowice Bolęcina": "Sułkowice", "AM Cracovia": "Kraków",
    "Skałka Rogoźnik-Stare Bystre": "Rogoźnik", "Zaskawianka Zaskawie (Wadowice)": "Wadowice", "LKS Olszyny (k. Ołpin)": "Olszyny",
    "Dragoons Kraków": "Kraków", "Hot Boys Wolbrom": "Wolbrom", "English Football Zakliczyn": "Zakliczyn",
}

# ta sama nazwa wsi co w innym podokręgu / u klubu już w grze — w nazwie miejscowości dopisany powiat (współrzędne się nie mylą)
ROZROZNIJ = {"Lawina Spytkowice", "Bór Dębno", "Nadwiślanka Brzeźnica", "Iskra Łęki", "Orzeł Stróże"}
RANGA = {"city": 0, "town": 0, "village": 0, "municipality": 0, "administrative": 0,
         "suburb": 1, "quarter": 1, "city_district": 1, "neighbourhood": 1, "hamlet": 1, "residential": 1, "locality": 1, "isolated_dwelling": 2}
# wynik geokodera musi zawierać ten fragment (kilka wsi o tej nazwie w jednym podokręgu)
FILTR = {"LKS Olszyny (k. Ołpin)": "gmina Rzepiennik Strzyżewski", "Znicz Sułkowice Bolęcina": "gmina Andrychów"}

# herby spoza regiowyniki (tam zaślepka flags/0): plik źródłowy, strona źródła, tolerancja usuwania kolorowego tła (herby_tlo.bez_tla)
HERBY_INNE = {
    "Skawianin Skawa": ("https://futbolowe.abceo.pl/images/kluby/skawianin-skawa.png", "https://futbolowe.abceo.pl/klub/skawianin-skawa", 110),
}
# sprawdzone bez wyniku (12.2026) dla pozostałych klubów bez herbu: regiowyniki (strony drużyn — flags/0), futbolowe.abceo.pl
# (gminy pow. nowotarskiego, tatrzańskiego, nowosądeckiego, olkuskiego, Krakowa), futbolowo.pl (subdomeny z nazwy),
# bazaherbow.pl (wyszukiwarka), pl.wikipedia i Wikimedia Commons (wyszukiwarka)


def miasto(n):
    if n in MIASTO:
        return MIASTO[n]
    s = re.sub(r"\s*\(([^)]*)\)", "", n).strip()
    t = [x for x in s.split() if x not in ("II", "III", "IV")]
    s = " ".join(t)
    for m in MULTI:
        if s.startswith(m + " "):
            return s[len(m) + 1:]
    if t[0] in PREF:
        return " ".join(t[1:])
    return " ".join(t[1:]) if len(t) > 1 else s


def skrot(n):
    sl = [w for w in re.sub(r"[^\w ]", "", n, flags=re.U).split() if w]
    s = "".join(w[0] for w in sl).upper()
    return s[:3] if len(s) >= 2 else n[:3].upper()


def pobierz(url, plik, sieci=True):
    if os.path.exists(plik) and os.path.getsize(plik) > 100:
        return open(plik, "rb").read()
    if not sieci:
        return None
    for _ in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                b = r.read()
            open(plik, "wb").write(b)
            time.sleep(1.1)
            return b
        except Exception:
            time.sleep(5)
    return None


RX = re.compile(r'/druzyna/Pilka_Nozna/[^"]*"[^>]*>\s*<img src="/static/flags/(\d+)\.jpg" alt="([^"]+)"')


def druzyny(h):
    out, seen = [], set()
    for cid, n in RX.findall(h):
        n = html.unescape(re.sub(r"\s+", " ", n)).strip()
        if n not in seen:
            seen.add(n); out.append((cid, n))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", required=True)
    ap.add_argument("--powiaty", required=True)
    ap.add_argument("--bez-sieci", action="store_true")
    a = ap.parse_args()
    sieci = not a.bez_sieci
    os.makedirs(a.cache, exist_ok=True)
    from shapely.geometry import shape, Point
    pow_geom = [(f["properties"]["terc"], shape(f["geometry"])) for f in json.load(open(a.powiaty))["features"]]
    nazwa_pow = {f["properties"]["terc"]: f["properties"]["name"] for f in json.load(open(a.powiaty))["features"]}
    def powiat(lat, lon):
        p = Point(lon, lat)
        for t, g in pow_geom:
            if g.contains(p):
                return t
        return None
    # herby: istniejący klucz po nazwie (rezerwy → herb 1. drużyny)
    hn = open(os.path.join(ROOT, "src", "data", "herbyNazwy.ts"), encoding="utf-8").read()
    herb_po_nazwie = dict(re.findall(r'^\s*"([^"]+)":\s*"([^"]+)"', hn, flags=re.M))
    herby_dir = os.path.join(ROOT, "assets", "herby")
    import herby as H  # scripts/wojewodztwa/herby.py
    from collections import Counter
    licznik = Counter()
    geocache_f = os.path.join(a.cache, "nominatim.json")
    geocache = json.load(open(geocache_f)) if os.path.exists(geocache_f) else {}
    nowe_herby, wsp, ligi_out, braki = [], {}, {}, []
    tabele = {}
    for _, _, _, ppn, ligi in GRUPY:
        for nazwa, sciezka in ligi:
            if not sciezka or nazwa in tabele:
                continue
            url = f"{BASE}/{sciezka}/"
            h = pobierz(url, os.path.join(a.cache, sciezka.replace("/", "_") + ".html"), sieci)
            if not h:
                sys.exit(f"brak strony {url}")
            tabele[nazwa] = (url, druzyny(h.decode("utf-8", "replace")), ppn)
    # pierwsze zespoły w nowych grupach (dla herbów rezerw)
    crest = {n: c for (_, d, _) in tabele.values() for c, n in d if c != "0"}
    for nazwa, (url, dr, ppn) in tabele.items():
        kluby = []
        for cid, n in dr:
            m = baza = miasto(n)
            # położenie miejscowości w powiatach podokręgu
            # kandydaci: miejscowości (nie szczyty/cieki) w powiatach podokręgu; pierwszeństwo: miasto/wieś > część wsi, potem kolejność
            kand = []
            for zi, zap in enumerate((f"{m}, województwo małopolskie, Polska", f"{m}, Polska")):
                if zap not in geocache and sieci:
                    q = urllib.parse.urlencode({"q": zap, "format": "json", "limit": 10, "countrycodes": "pl"})
                    try:
                        with urllib.request.urlopen(urllib.request.Request(f"https://nominatim.openstreetmap.org/search?{q}", headers={"User-Agent": UA}), timeout=30) as r:
                            geocache[zap] = json.loads(r.read())
                    except Exception:
                        pass
                    time.sleep(1.1)
                    json.dump(geocache, open(geocache_f, "w"), ensure_ascii=False)
                for ri, res in enumerate(geocache.get(zap, [])):
                    if n in FILTR and FILTR[n] not in res.get("display_name", ""):
                        continue
                    ranga = RANGA.get(res.get("addresstype"))
                    if ranga is None:
                        continue
                    lat, lon = float(res["lat"]), float(res["lon"])
                    pw = powiat(lat, lon)
                    if pw and pw[:4] in POW[ppn]:
                        kand.append((ranga, zi, ri, (round(lat, 4), round(lon, 4))))
            wyb = min(kand)[3] if kand else None
            if wyb and n in FILTR:
                m = f"{baza} ({FILTR[n].replace('gmina ', 'gm. ')})"
            elif wyb and n in ROZROZNIJ:
                m = f"{baza} (pow. {nazwa_pow[powiat(*wyb)]})"
            if wyb:
                if m in wsp and abs(wsp[m][0] - wyb[0]) + abs(wsp[m][1] - wyb[1]) > 0.06:
                    braki.append(f"{n} ({m}, PPN {ppn}): ta sama nazwa miejscowości, inne położenie — dopisz do ROZROZNIJ")
                wsp[m] = wsp.get(m, wyb)
            else:
                braki.append(f"{n} ({m}, PPN {ppn})")
            # herb
            herb = None
            if cid != "0":
                png = os.path.join(herby_dir, f"{cid}.png")
                if os.path.exists(png):
                    herb = cid
                else:
                    b = pobierz(f"https://regiowyniki.pl/static/flags/{cid}.jpg", os.path.join(a.cache, f"herb_{cid}.jpg"), sieci)
                    if b and not H.jest_zaslepka(b, licznik):
                        licznik[__import__("hashlib").md5(b).hexdigest()] += 1
                        im = H.wytnij(b)
                        if im is not None:
                            H.zapisz(im, png); herb = cid; nowe_herby.append(cid)
            if not herb and n in HERBY_INNE:
                import herby_tlo as HT
                url_h, _, tol = HERBY_INNE[n]
                klucz_h = "hb-malopolskie-" + re.sub(r"[^a-z0-9]+", "-", n.lower().translate(str.maketrans("ąćęłńóśźż", "acelnoszz"))).strip("-")
                png = os.path.join(herby_dir, f"{klucz_h}.png")
                if not os.path.exists(png):
                    b = pobierz(url_h, os.path.join(a.cache, klucz_h + os.path.splitext(url_h)[1]), sieci)
                    im = (HT.bez_tla(b, tol) or H.wytnij(b)) if b else None
                    if im is not None:
                        H.zapisz(im, png); nowe_herby.append(klucz_h)
                if os.path.exists(png):
                    herb = klucz_h
            if not herb:
                glowny = " ".join(t for t in n.split() if t not in ("II", "III", "IV"))
                if glowny != n:
                    c = crest.get(glowny) or herb_po_nazwie.get(glowny)
                    if c and (os.path.exists(os.path.join(herby_dir, f"{c}.png")) or not c.isdigit()):
                        herb = c
            kluby.append({"nazwa": n, "skrot": skrot(n), "miasto": m, **({"herb": herb} if herb else {})})
        ligi_out[nazwa] = (url, kluby)
    # ——— zapis TS ———
    esc = lambda s: s.replace("\\", "\\\\").replace('"', '\\"')
    L = ["// WYGENEROWANE: python3 -I scripts/przynaleznosc/mzpn_grupy.py — klasy A i B podokręgów MZPN 2026/27, których brakowało",
         "// w danych gry (prawdziwe składy grup z regiowyniki.pl, adresy w polu `zrodlo`). Herby: regiowyniki.pl (assets/herby/<id>.png,",
         "// proces scripts/wojewodztwa/herby.py). Współrzędne miejscowości: OpenStreetMap Nominatim (© OSM, ODbL), sprawdzone w powiatach PPN.",
         "// Ścieżki budowane w src/data/malopolska.ts: okręgówka ścieżki-rodzica → klasa A → klasa B.",
         "import type { KlubDane } from \"./kluby\";",
         "",
         "export interface GrupaPpn { nazwa: string; zrodlo?: string; kluby: KlubDane[] }",
         "export interface SciezkaPpn { id: string; nazwa: string; rodzic: string; ppn: string; ligi: GrupaPpn[] }",
         "",
         "const G: Record<string, GrupaPpn> = {"]
    for nazwa, (url, kluby) in ligi_out.items():
        L.append(f'  "{esc(nazwa)}": {{ nazwa: "{esc(nazwa)}", zrodlo: "{url}", kluby: [')
        for k in kluby:
            h = f', herb: "{k["herb"]}"' if "herb" in k else ""
            L.append(f'    {{ nazwa: "{esc(k["nazwa"])}", skrot: "{esc(k["skrot"])}", miasto: "{esc(k["miasto"])}"{h} }},')
        L.append("  ] },")
    L.append("};")
    L.append("")
    L.append("/** Nowe ścieżki Małopolski (klasa B już w danych — `null`: weź grupę z danych ścieżki-rodzica o tej nazwie). */")
    L.append("export const SCIEZKI_PPN: SciezkaPpn[] = [")
    for sid, sn, rodzic, ppn, ligi in GRUPY:
        el = ", ".join(f'G["{esc(n)}"]' if s else f'{{ nazwa: "{esc(n)}", kluby: [] }}' for n, s in ligi)
        L.append(f'  {{ id: "{sid}", nazwa: "{esc(sn)}", rodzic: "{rodzic}", ppn: "{esc(ppn)}", ligi: [{el}] }},')
    L.append("];")
    L.append("")
    L.append("/** Współrzędne miejscowości klubów nowych grup (województwo małopolskie). */")
    L.append("export const MIASTA_PPN: Record<string, [number, number]> = {")
    znane = set(re.findall(r'miasto: "([^"]+)"', open(os.path.join(ROOT, "src", "data", "malopolska.ts"), encoding="utf-8").read()))
    for m in sorted(wsp):
        if m in znane:
            continue  # współrzędne już w grze (src/data/miasta*.ts)
        L.append(f'  "{esc(m)}": [{wsp[m][0]}, {wsp[m][1]}],')
    L.append("};")
    open(os.path.join(ROOT, "src", "data", "malopolskaPpn.ts"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    # herby.ts — wpisy require() dla nowych herbów
    hp = os.path.join(ROOT, "src", "data", "herby.ts")
    ht = open(hp, encoding="utf-8").read()
    dopisz = [c for c in sorted(set(nowe_herby) | {k.get("herb") for (_, ks) in ligi_out.values() for k in ks if k.get("herb", "").isdigit() or k.get("herb", "").startswith("hb-malopolskie-")}) if f'"{c}": require' not in ht]
    if dopisz:
        i = ht.index("\n};\n")
        ht = ht[:i] + "".join(f'\n  "{c}": require("../../assets/herby/{c}.png"),' for c in dopisz) + ht[i:]
        open(hp, "w", encoding="utf-8").write(ht)
    print(f"grup: {len(ligi_out)}, klubów: {sum(len(k) for _, k in ligi_out.values())}, nowych herbów: {len(nowe_herby)}, wpisów herby.ts: {len(dopisz)}, miejscowości: {len(wsp)}")
    print("bez herbu:", ", ".join(k["nazwa"] for _, ks in ligi_out.values() for k in ks if "herb" not in k))
    if braki:
        print("BRAK POŁOŻENIA:\n  " + "\n  ".join(braki))


if __name__ == "__main__":
    main()
