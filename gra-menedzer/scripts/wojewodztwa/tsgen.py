"""Etap „ts”: wpięcie województw w grę. Z dane/<woj>/model.json + konfig/<woj>.json generuje:
  src/data/<plik>.ts              — kluby i ścieżki województwa (format identyczny jak opolskie.ts / slaskie.ts),
  src/data/sciezkiGen.ts          — ścieżki wszystkich wygenerowanych województw (wpięte w data/sciezki.ts),
  src/data/wojewodztwaGen.ts      — rejestr: ZPN, regulaminy awansów, kalendarz, nazwy oficjalne, media, puchar, zmiany,
  src/data/wojewodztwaGenDane.ts  — dane klubów: barwy, stroje, rok założenia, pojemność, przydomek, herb, współrzędne,
  src/data/herbyGen.ts            — require() nowych herbów (assets/herby/<id>.png),
oraz jednorazowo dopisuje „haki” (kilka linii) w plikach gry — idempotentnie (znacznik „wojewodztwaGen”)."""
import json, os, re, glob
from wspolne import GRA, DANE, KONFIG, log, wczytaj_json, slug, norm

KAT_ZM = {"IV": "IV", "V": "V", "OKR": "OKR", "A": "A", "B": "B", "C": "C"}
III = {
    "I": ('import { III_LIGA_GR1 } from "./iii-liga-gr1";', '{ nazwa: "Betclic 3. Liga, gr. I", kluby: III_LIGA_GR1 }'),
    "II": ('import { III_LIGA_GR2 } from "./pomorskie";', '{ nazwa: "Betclic 3. Liga, gr. II", kluby: III_LIGA_GR2 }'),
    "III": ('import { III_LIGA_GR3 } from "./iii-liga-gr3";', '{ nazwa: "Betclic 3. Liga, gr. III", kluby: III_LIGA_GR3 }'),
    "IV": ('import { MALOPOLSKA_REGIONY } from "./malopolska";', 'MALOPOLSKA_REGIONY[0].ligi[3]'),
}
J = lambda v: json.dumps(v, ensure_ascii=False)
NAGLOWEK = "// WYGENEROWANE przez scripts/wojewodztwa/generuj.py — nie edytuj ręcznie (zmiany: konfig/<woj>.json lub dane źródłowe, potem ponowne uruchomienie).\n"


def gotowe():
    """[(konfig, model)] województw, które przeszły etap „model”."""
    out = []
    for p in sorted(glob.glob(os.path.join(KONFIG, "*.json"))):
        if os.path.basename(p).startswith("_"):
            continue
        kf = wczytaj_json(p)
        m = wczytaj_json(os.path.join(DANE, os.path.basename(p)[:-5], "model.json"))
        if m and kf.get("wpiete", True):
            out.append((kf, m))
    return out


def skrot(nazwa, zajete):
    sl = [w for w in re.split(r"[\s\-]+", re.sub(r"\([^)]*\)", "", nazwa)) if w and not re.fullmatch(r"(II|III|IV|\d+)", w)]
    s = "".join(w[0] for w in sl if w[0].isalpha()).upper()[:4] or "KS"
    b, i = s, 2
    while s in zajete:
        s = f"{b}{i}"; i += 1
    zajete.add(s)
    return s


def plik_woj(kf, m):
    st = kf["stala"]
    linie = [NAGLOWEK]
    zr = kf.get("zrodlaOpis", "")
    linie.append(f"// Województwo {kf['woj'].upper()} — piramida IV liga → {kf.get('najnizsza', 'klasa B')} (sezon 2026/2027). Składy grup: tabele regiowyniki.pl\n"
                 f"// (stan z dnia pobrania); stadiony i adresy: protokoły meczów domowych regiowyniki.pl; zawodnicy generowani.{(' ' + zr) if zr else ''}\n"
                 f"// Przydział grup (niższa → wyższa): {kf.get('przydzialOpis', 'nazwa podokręgu i położenie klubów (patrz komentarz na końcu pliku)')}.\n")
    linie.append('import { type KlubDane, type Sciezka } from "./kluby";\nimport { GORA_KRAJOWA } from "./pomorskie";\n')
    imp, wyr = III[kf["iiiLiga"]]
    if "./pomorskie" in imp:
        linie[-1] = 'import { type KlubDane, type Sciezka } from "./kluby";\nimport { GORA_KRAJOWA, III_LIGA_GR2 } from "./pomorskie";\n'
    else:
        linie.append(imp + "\n")
    linie.append("\nconst k = (nazwa: string, miasto: string, skrot: string, stadion?: string, adres?: string, herb?: string): KlubDane =>\n"
                 "  ({ nazwa, skrot, miasto, ...(stadion ? { stadion } : {}), ...(adres ? { adres } : {}), ...(herb ? { herb } : {}) });\n")
    zm = {}
    licz = {}
    for kl, l in m["ligi"].items():
        n = licz[l["kat"]] = licz.get(l["kat"], 0) + 1
        zm[kl] = f"{st}_{l['kat']}_{n}" if sum(1 for x in m["ligi"].values() if x["kat"] == l["kat"]) > 1 else f"{st}_{l['kat']}"
        zajete = set()
        linie.append(f"\n// {l['nazwa']} ({l['liczba']}) — {l['url']}\nexport const {zm[kl]}: KlubDane[] = [\n")
        for fid in l["druzyny"]:
            c = m["kluby"][fid]
            arg = [J(c["nazwa"]), J(c["miasto"] or ""), J(skrot(c["nazwa"], zajete))]
            ogon = [J(c["stadion"]) if c.get("stadion") else "undefined", J(c["adres"]) if c.get("adres") else "undefined", J(c["herb"]) if c.get("herb") else "undefined"]
            while ogon and ogon[-1] == "undefined":
                ogon.pop()
            linie.append(f"  k({', '.join(arg + ogon)}),\n")
        linie.append("];\n")
    iv = next(k for k, l in m["ligi"].items() if l["kat"] == "IV")
    linie.append(f"\nconst GORA = [...GORA_KRAJOWA, {wyr}, {{ nazwa: {J(m['ligi'][iv]['nazwa'])}, kluby: {zm[iv]} }}];\n")
    nazwy_sc = []
    for i, sc in enumerate(m["sciezki"], 1):
        v = f"{st}_S{i}"
        nazwy_sc.append(v)
        reszta = "".join(f"    {{ nazwa: {J(m['ligi'][x]['nazwa'])}, kluby: {zm[x]} }},\n" for x in sc["ligi"][1:])
        linie.append(f"export const {v}: Sciezka = {{\n  id: {J(sc['id'])}, nazwa: {J(sc['nazwa'])},\n  ligi: [...GORA,\n{reszta}  ],\n}};\n")
    linie.append("\n// Przydział grup 2026/27 (niższa → wyższa) i podstawa przydziału:\n")
    for k, (r, z) in m["rodzic"].items():
        linie.append(f"// {m['ligi'][k]['nazwa']} → {m['ligi'][r]['nazwa']}  [{z}]\n")
    for o in kf.get("regulyOpis", []):
        linie.append(f"// {o}\n")
    linie.append(f"// [Ekstra↔I, I↔II, II↔III, III↔IV, IV↔…]\nconst WYMIANA = {J(kf.get('wymiana', [3, 3, 2, 2, 2, 2, 1, 1]))};\n")
    linie.append(f"export const {st}_REGIONY: Sciezka[] = [{', '.join(nazwy_sc)}].map((sc) => ({{ ...sc, wymiana: WYMIANA }}));\n")
    return "".join(linie)


# ——— kalendarz z terminów regiowyniki (start rundy jesiennej i wiosennej) ———
MIES = {"sty": 1, "lut": 2, "mar": 3, "kwi": 4, "maj": 5, "cze": 6, "lip": 7, "sie": 8, "wrz": 9, "paź": 10, "lis": 11, "gru": 12}


def kalendarz(m):
    out = {}
    for kl, l in m["ligi"].items():
        dat = []
        for t in l.get("terminy", []):
            x = re.match(r"(\d\d) ([a-zśźćńłóęą]{3})", t)
            if x and x.group(2) in MIES:
                dat.append((MIES[x.group(2)], int(x.group(1))))
        jes = [d for d in dat if d[0] >= 7]
        wio = [d for d in dat if d[0] <= 6]
        if jes:
            z = out.setdefault(l["kat"], {"jesien": [], "wiosna": []})
            z["jesien"].append(min(jes))
            if wio:
                z["wiosna"].append(min(wio))
    # Start szczebla = mediana startów grup (audyt 4.12.2026: wcześniej decydowała pierwsza grupa w modelu, np. klasa B
    # lubelska startowała 12.09, choć 8 z 9 grup gra od 21–29.08; scripts/audyt-wojewodztw/zgodnosc.ts sprawdza to samo).
    med = lambda xs: sorted(xs)[(len(xs) - 1) // 2] if xs else None  # noqa: E731
    return {k: {"jesien": med(v["jesien"]), "wiosna": med(v["wiosna"])} for k, v in out.items()}


TYP_KAL = {  # typowy rytm szczebla (urlopy/przygotowania) — jak w kalendarzach ZPN innych województw
    "IV": {"urlopLato": 28, "urlopZima": 64, "przygLato": 30, "przygZima": 52},
    "V": {"urlopLato": 28, "urlopZima": 64, "przygLato": 30, "przygZima": 52},
    "OKR": {"urlopLato": 30, "urlopZima": 66, "przygLato": 30, "przygZima": 50},
    "A": {"urlopLato": 35, "urlopZima": 74, "przygLato": 28, "przygZima": 47},
    "B": {"urlopLato": 42, "urlopZima": 98, "przygLato": 28, "przygZima": 42},
    "C": {"urlopLato": 42, "urlopZima": 98, "przygLato": 28, "przygZima": 42},
}
WZOR_KAT = {"IV": "iv liga {p}", "V": "v liga — {p}", "OKR": "okręgowa — {p}", "A": "klasa a — {p}", "B": "klasa b — {p}", "C": "klasa c — {p}"}


def re_js(s):
    return s.replace("/", "\\/")


def pp_domyslny(kf, m):
    """Regulamin pucharu, gdy ZPN go nie udostępnia: struktura z regiowyniki.pl (puchary OZPN/podokręgów → etap wojewódzki)."""
    podokr = [p for p in m.get("puchary", []) if not re.search(r"ZPN$", p["url"].rstrip("/").split("/")[-1])]
    kat = {l["kat"] for l in m["ligi"].values()}
    warstwy = [["NZ", "C", "B"] if "C" in kat else ["NZ", "B"], ["A"], ["OKR"]] + ([["V"]] if "V" in kat else []) + [["IV", "III"]]
    return {"obow": ["III", "IV", "OKR"], "dobr": ["A", "B"] + (["C"] if "C" in kat else []), "nz": True,
            "etapI": "podokreg" if podokr else "woj", "kwotaInne": 1, **({} if podokr else {"rozmiarII": 16}),
            "warstwy": warstwy, "rundyII": ["1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"], "dogI": False, "dogIIod": 3,
            "nazwaEtapuI": "etap podokręgów (OZPN)" if podokr else "rundy wstępne",
            "zrodlo": f"{kf['zpn']['mian']}: struktura pucharu z regiowyniki.pl ({len(podokr)} pucharów podokręgów → etap wojewódzki); szczegóły regulaminu PP nieustalone"}


# Media regionu w grze są WYMYŚLONE (zasada gry: żadnych prawdziwych mediów ani marek). Konfiguracja „media” musi mieć
# nazwy fikcyjne; znane prawdziwe marki zatrzymują generator. Brak „media” → nazwy fikcyjne z przymiotnika województwa.
PRAWDZIWE_MEDIA = re.compile(r"\bTVP|Polsat|Canal\+|Eleven|Polskie Radio|\bRMF\b|Radio ZET|Echo Dnia|\bNowiny\b|nowiny24|"
                             r"Dziennik (Łódzki|Wschodni|Bałtycki|Zachodni|Polski|Elbląski)|Gazeta (Krakowska|Pomorska|Olsztyńska|Lubuska|Wrocławska|Wyborcza|Codzienna)|"
                             r"Głos (Szczeciński|Wielkopolski|Pomorza|Koszaliński)|Kurier (Poranny|Lubelski|Szczeciński)|Nowa Trybuna|Tygodnik Siedlecki|"
                             r"Super Express|\bFakt\b|Przegląd Sportowy|Sport\.pl|Weszło|Meczyki|Kronika Tygodnia|"
                             r"Radio (Kraków|Gdańsk|Szczecin|Olsztyn|Białystok|Zachód|Opole|Wrocław|Katowice|Łódź|Lublin|Poznań|Kielce|Rzeszów|Koszalin|Piekary|Eska|Maryja)|\bPiK\b|\bRDC\b", re.I)


def media_gry(kf):
    m = kf.get("media") or {
        "gazeta": f"{kf['przym'].capitalize()} Gazeta Boiskowa", "tv": f"{kf['przym'].capitalize()} Telewizja Boiskowa",
        "radio": f"Radio Boisko {kf['etykieta']}", "portal": f"boiska-{slug(kf['etykieta'])}.pl"}
    zle = [v for v in m.values() if PRAWDZIWE_MEDIA.search(v)]
    if zle:
        raise SystemExit(f"konfig/{kf['plik']}.json „media”: prawdziwe media {zle} — wpisz nazwy wymyślone (zasada gry)")
    return m


def rejestr(lista):
    L = [NAGLOWEK, "// Rejestr województw dodanych generatorem (bez importów modułów gry — bezpieczny dla cykli). Wpięty w: engine/zpn.ts,\n"
         "// engine/regiony.ts, engine/kalendarz.ts, engine/regulyZpn.ts, engine/region.ts, engine/ppZpn.ts, engine/zmiany.ts,\n"
         "// data/nazwyLigOficjalne.ts, ui/NowaGra.tsx, ui/PrzegladLig.tsx (haki opisane w scripts/wojewodztwa/README.md).\n"]
    kody = [kf["kod"] for kf, _ in lista]
    reg = [kf["region"] for kf, _ in lista]
    L.append(f"export type KodZpnGen = {' | '.join(J(k) for k in kody) or 'never'};\n")
    L.append(f"export type RegionZpnGen = {' | '.join(J(r) for r in reg) or 'never'};\n")
    L.append("export interface WojGen { woj: string; prefiks: string; etykieta: string; kod: KodZpnGen; region: RegionZpnGen; najnizsza: string; barwy: [string, string]; sasiad?: string; sasiadNazwa?: [string, string]; zawody?: string[]; praca?: string[] }\n")
    L.append("export const WOJ_GEN: WojGen[] = [\n")
    for kf, _ in lista:
        L.append(f"  {{ woj: {J(kf['woj'])}, prefiks: {J(kf['prefiks'])}, etykieta: {J(kf['etykieta'])}, kod: {J(kf['kod'])}, region: {J(kf['region'])}, najnizsza: {J(kf.get('najnizsza', 'klasa B'))}, barwy: {J(kf.get('barwyWoj', ['#1b4b86', '#f2f2f2']))}{', sasiad: ' + J(kf['sasiad']) if kf.get('sasiad') else ''}{''.join(f', {x}: ' + J(kf[x]) for x in ('sasiadNazwa', 'zawody', 'praca') if kf.get(x))} }},\n")
    L.append("];\n\n")
    # ZPN
    L.append("/** Dane ZPN w formacie engine/zpn.ts (DaneZpn). Źródła regulaminów w komentarzach; braki — w raporcie generatora. */\n")
    L.append("export const ZPN_GEN = {\n")
    for kf, _ in lista:
        z = dict(kf["zpn"]); zr = z.pop("zrodlo", "")
        wz = kf.get("wzorLigi") or f"(liga|—) {kf['przym']}"
        pola = ", ".join(f"{k}: {J(v)}" for k, v in z.items())
        L.append(f"  // {zr}\n  {kf['kod']}: {{ kod: {J(kf['kod'])} as const, region: {J(kf['region'])} as const, woj: {J(kf['woj'])}, prefiksy: [{J(kf['prefiks'])}], wzorLigi: /{re_js(wz)}/i, {pola} }},\n")
    L.append("};\n\n")
    # kalendarz
    L.append("/** Kalendarz szczebli: start jesieni/wiosny z terminarzy regiowyniki.pl 2026/27 (mediana startów grup szczebla); urlopy/przygotowania — typowy rytm szczebla. */\n")
    L.append("export const KAL_GEN: { re: RegExp; k: { startJesien: [number, number]; startWiosna: [number, number]; urlopLato: number; urlopZima: number; przygLato: number; przygZima: number } }[] = [\n")
    for kf, m in lista:
        for kat, d in kalendarz(m).items():
            wio = d["wiosna"] or ((3, 7) if kat in ("IV", "V", "OKR") else (3, 21))
            t = TYP_KAL[kat]
            L.append(f"  {{ re: /{re_js(WZOR_KAT[kat].format(p=kf['przym']))}/i, k: {{ startJesien: [{d['jesien'][0]}, {d['jesien'][1]}], startWiosna: [{wio[0]}, {wio[1]}], urlopLato: {t['urlopLato']}, urlopZima: {t['urlopZima']}, przygLato: {t['przygLato']}, przygZima: {t['przygZima']} }} }},{'' if d['wiosna'] else ' // wiosna 2027 jeszcze bez terminarza — typowy start'}\n")
    L.append("];\n\n")
    # reguły
    L.append("type Baraz = { od: number; do: number; format: \"mecz\" | \"dwumecz\" | \"turniej\"; dogrywka: boolean; uczestnikow: number; awansuje: number; vsWyzsza?: \"przedostatni\" | \"pierwszySpadkowy\" | \"ostatniUtrzymany\" | [number, number] };\n")
    L.append("type Regula = { awans: number; spadekMin: number; opis: string; baraz?: Baraz; uzupelnienie?: \"utrzymanie\"; zmniejszaAwansWyzej?: boolean };\n")
    L.append("/** Regulaminy awansów/spadków (klucz `KOD:górna>dolna`, jak w engine/regulyZpn.ts). */\n")
    L.append("export const REGULY_GEN: Record<string, { domyslna: Regula; podokregi?: [RegExp, Regula][] }> = {\n")
    for kf, _ in lista:
        for k, v in kf.get("reguly", {}).items():
            pod = v.get("podokregi")
            reg_ = {x: v[x] for x in ("awans", "spadekMin", "opis", "baraz", "uzupelnienie", "zmniejszaAwansWyzej") if x in v}
            s = f"  {J(kf['kod'] + ':' + k)}: {{ domyslna: {J(reg_)}"
            if pod:
                s += ", podokregi: [" + ", ".join(f"[/{re_js(p['wzor'])}/, {J({x: p[x] for x in ('awans', 'spadekMin', 'opis', 'baraz', 'uzupelnienie', 'zmniejszaAwansWyzej') if x in p})}]" for p in pod) + "]"
            L.append(s + " },\n")
    L.append("};\n\n")
    # nazwy oficjalne
    L.append("/** Oficjalne nazwy rozgrywek (sponsor tytularny, numeracja grup) — wg komunikatów ZPN wskazanych w konfiguracji. */\n")
    L.append("export const NAZWY_GEN: Record<string, string> = {\n")
    for kf, m in lista:
        for kl, l in m["ligi"].items():
            ofic = (kf.get("nazwyOficjalne") or {}).get(f"{kl}") or (kf.get("nazwyOficjalne") or {}).get(l["kat"])
            if ofic:
                L.append(f"  {J(l['nazwa'])}: {J(ofic.replace('{et}', l['et']).replace('{nr}', str(l.get('nr', ''))))},\n")
    L.append("};\n\n")
    for kf, m in lista:
        kf["media"] = media_gry(kf)
        if not kf.get("pp"):
            kf["pp"] = pp_domyslny(kf, m)
        if not kf.get("zmianyTab"):
            z = kf["zpn"]["zmiany"]
            kf["zmianyTab"] = {**z, "zrodlo": kf["zpn"].get("zrodlo", "")[:120]}
    for nazwa, pole, typ in (("MEDIA_GEN", "media", "{ gazeta: string; tv: string; radio: string; portal: string }"),
                             ("BRANZE_GEN", "branze", "string[]"), ("PP_GEN", "pp", "any"), ("ZMIANY_GEN", "zmianyTab", "any"),
                             ("ZMIANY_PUCHAR_GEN", "zmianyPuchar", "any"), ("GWARA_GEN", "gwara", "string[]")):
        L.append(f"export const {nazwa}: Record<string, {typ}> = {{\n")
        for kf, _ in lista:
            if kf.get(pole):
                L.append(f"  {kf['kod']}: {J(kf[pole])},\n")
        L.append("};\n")
    return "".join(L)


def dane_klubow(lista):
    D = {"BARWY": {}, "STROJE": {}, "BARWY_HERB": {}, "ZALOZENIE": {}, "POJEMNOSC": {}, "PRZYDOMKI": {}, "HERB_NAZWY": {}, "MIASTA_WOJ": {}}
    for kf, m in lista:
        for c in m["kluby"].values():
            n = c["nazwa"]
            if c.get("barwy"): D["BARWY"][n] = c["barwy"]
            elif c.get("barwyHerbu"): D["BARWY_HERB"][n] = c["barwyHerbu"]
            if c.get("stroje"): D["STROJE"][n] = c["stroje"]
            if c.get("rok"): D["ZALOZENIE"][n] = c["rok"]
            if c.get("pojemnosc") and c["pojemnosc"] >= 50: D["POJEMNOSC"][n] = c["pojemnosc"]
            if c.get("przydomek") and len(c["przydomek"]) < 40: D["PRZYDOMKI"][n] = c["przydomek"].split(";")[0].strip()
            if c.get("herb"): D["HERB_NAZWY"][n] = c["herb"]
            if c.get("lat") and c.get("miasto"): D["MIASTA_WOJ"][f"{kf['woj']}|{c['miasto']}"] = [c["lat"], c["lon"]]
    L = [NAGLOWEK, "// Dane klubów województw z generatora (fakty publiczne): barwy i stroje — infoboksy pl.wikipedia, a gdy brak — dwa\n"
         "// dominujące kolory herbu; rok założenia i przydomek — pl.wikipedia; pojemność — karty obiektów regiowyniki.pl / pl.wikipedia;\n"
         "// herb — regiowyniki.pl; współrzędne miejscowości — OpenStreetMap Nominatim (© OSM, ODbL). Uzupełniają (nie nadpisują) dane ręczne.\n"]
    typy = {"BARWY": "[string, string]", "STROJE": "{ nazwa: string; baza: string; dodatek: string; wzor: \"jednolity\" | \"pasy\" | \"rekaw\"; spodenki?: string; getry?: string }[]",
            "BARWY_HERB": "[string, string]", "ZALOZENIE": "number", "POJEMNOSC": "number", "PRZYDOMKI": "string", "HERB_NAZWY": "string", "MIASTA_WOJ": "[number, number]"}
    for k, v in D.items():
        L.append(f"export const {k}_GEN: Record<string, {typy[k]}> = {{\n")
        for n in sorted(v):
            L.append(f"  {J(n)}: {J(v[n])},\n")
        L.append("};\n")
    # kibice (tylko potwierdzone w źródłach — konfiguracja „kibice”): grupy na flagi, zgody/kosy, derby, patronat (obozy)
    G, R, Dz, A = {}, [], [], {}
    for kf, _ in lista:
        kb = wczytaj_json(os.path.join(DANE, kf["plik"], "kibice.json")) or kf.get("kibice") or {}
        G.update(kb.get("grupy", {})); R += kb.get("relacje", []); Dz += kb.get("derby", []); A.update(kb.get("afiliacje", {}))
    L.append("/** Kibice województw z generatora — grupy (tylko flagi/opis trybun, nigdy incydenty), relacje, derby, patronat. Źródła: konfig/<woj>.json „kibice.zrodla”. */\n")
    L.append("export const GRUPY_KIBICOW_GEN: Record<string, { trybuna?: string[]; ultras?: string[]; chuligani?: string[]; fanklub?: string[]; zgody?: string[]; kosy?: string[]; flagi?: string[] }> = " + J(G) + ";\n")
    L.append("export const RELACJE_KIBICOW_GEN: { a: string; b: string; typ: \"zgoda\" | \"uklad\" | \"kosa\"; nazwa?: string }[] = " + J(R) + ";\n")
    L.append("export const DERBY_GEN: { a: string; b: string; nazwa: string }[] = " + J(Dz) + ";\n")
    L.append("export const AFILIACJE_GEN: Record<string, string> = " + J(A) + ";\n")
    L.append("/** Dokłada elementy listy, których jeszcze nie ma (porównanie par a–b bez kolejności). */\n"
             "export function dolozPary<T extends { a: string; b: string }>(cel: T[], zrodlo: T[]): void { for (const x of zrodlo) if (!cel.some((y) => (y.a === x.a && y.b === x.b) || (y.a === x.b && y.b === x.a))) cel.push(x); }\n")
    L.append("/** Uzupełnia słownik o brakujące klucze (dane ręczne mają pierwszeństwo). */\n"
             "export function uzupelnij<T>(cel: Record<string, T>, zrodlo: Record<string, T>): void { for (const k in zrodlo) if (!(k in cel)) cel[k] = zrodlo[k]; }\n")
    return "".join(L)


def herby_gen(lista):
    ist = open(os.path.join(GRA, "src/data/herby.ts"), encoding="utf-8").read()
    juz = set(re.findall(r'^\s*"([^"]+)": require', ist, re.M))
    klucze = sorted({c["herb"] for _, m in lista for c in m["kluby"].values() if c.get("herb") and c["herb"] not in juz},
                    key=lambda x: (len(x), x))
    L = [NAGLOWEK, "// Herby klubów z regiowyniki.pl (tło usunięte, jak w scripts/dane/wytnij-herby.py) — tylko pliki, których nie ma w herby.ts.\n",
         'import type { ImageSourcePropType } from "react-native";\n\nexport const HERBY_GEN: Record<string, ImageSourcePropType> = {\n']
    for k in klucze:
        if os.path.exists(os.path.join(GRA, "assets/herby", f"{k}.png")):
            L.append(f'  "{k}": require("../../assets/herby/{k}.png"),\n')
    L.append("};\n")
    return "".join(L)


def sciezki_gen(lista):
    L = [NAGLOWEK, 'import type { Sciezka } from "./kluby";\n']
    for kf, _ in lista:
        L.append(f'import {{ {kf["stala"]}_REGIONY }} from "./{kf["plik"]}";\n')
    L.append(f"\nexport const SCIEZKI_GEN: Sciezka[] = [{', '.join('...' + kf['stala'] + '_REGIONY' for kf, _ in lista)}];\n")
    return "".join(L)


def zapisz(rel, tresc):
    p = os.path.join(GRA, rel)
    stara = open(p, encoding="utf-8").read() if os.path.exists(p) else None
    if stara != tresc:
        open(p, "w", encoding="utf-8").write(tresc)
        log(f"  zapisano {rel} ({len(tresc) // 1024} KB)")


# ——— haki w plikach gry (jednorazowo, idempotentnie) ———
HAKI = [
    ("src/data/sciezki.ts", 'import { SCIEZKI_GEN } from "./sciezkiGen";',
     [(r"(\.\.\.SLA_REGIONY, )?SCIEZKA_DOMYSLNA\]", lambda m: (m.group(1) or "") + "...SCIEZKI_GEN, SCIEZKA_DOMYSLNA]")]),
]


def wstaw_import(t, imp):
    if imp in t:
        return t
    i = 0
    for m in re.finditer(r"^import .*?;\s*$", t, re.M):
        i = m.end()
    return t[:i] + "\n" + imp + t[i:] if i else imp + "\n" + t


def hak(rel, imp, zmiany, dopisz=None):
    p = os.path.join(GRA, rel)
    t = open(p, encoding="utf-8").read()
    if "wojewodztwaGen" in t or "sciezkiGen" in t or "herbyGen" in t:
        return
    t2 = wstaw_import(t, imp) if imp else t
    for wz, na in zmiany:
        t3 = re.sub(wz, na, t2, count=1, flags=re.S)
        if t3 == t2:
            log(f"  ! hak {rel}: nie znaleziono wzorca {wz!r} — wstaw ręcznie (README)")
            return
        t2 = t3
    if dopisz:
        t2 = t2.rstrip("\n") + "\n" + dopisz + "\n"
    open(p, "w", encoding="utf-8").write(t2)
    log(f"  hak: {rel}")


def haki():
    G = '// Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen'
    hak("src/data/sciezki.ts", 'import { SCIEZKI_GEN } from "./sciezkiGen";', [(r"SCIEZKA_DOMYSLNA\];", "...SCIEZKI_GEN, SCIEZKA_DOMYSLNA];")])
    hak("src/engine/regiony.ts", 'import { WOJ_GEN } from "../data/wojewodztwaGen";',
        [(r'(\["Małopolska", "małopolskie"\])\];', r'\1, ...WOJ_GEN.map((w): [string, Woj] => [w.prefiks, w.woj as Woj])]; ' + G.replace("// ", "// "))])
    hak("src/engine/zpn.ts", 'import { ZPN_GEN, type KodZpnGen, type RegionZpnGen } from "../data/wojewodztwaGen";',
        [(r'(export type KodZpn = [^;]*);', r'\1 | KodZpnGen;'), (r'(export type RegionZpn = [^;]*);', r'\1 | RegionZpnGen;'),
         (r'export const ZPN: Record<KodZpn, DaneZpn> = \{', 'export const ZPN: Record<KodZpn, DaneZpn> = {\n  ...(ZPN_GEN as Record<KodZpnGen, DaneZpn>), ' + G),
         (r'const KOLEJNOSC: KodZpn\[\] = \[', 'const KOLEJNOSC: KodZpn[] = [...(Object.keys(ZPN_GEN) as KodZpnGen[]), ')])
    hak("src/engine/types.ts", 'import type { RegionZpnGen } from "../data/wojewodztwaGen";',
        [(r'(export interface SedziaOsoba \{[^}]*?region: "centralny"[^;]*?)(; fifa\?)', r'\1 | RegionZpnGen\2')])
    hak("src/engine/kalendarz.ts", 'import { KAL_GEN } from "../data/wojewodztwaGen";',
        [(r'(const KAL: \{ re: RegExp; k: KalSzczebla \}\[\] = \[)', r'\1\n  ...KAL_GEN, ' + G)])
    hak("src/engine/regulyZpn.ts", 'import { REGULY_GEN } from "../data/wojewodztwaGen";',
        [(r'(const REGULY: Record<string, \{ domyslna: RegulaGranicy; podokregi\?: \[RegExp, RegulaGranicy\]\[\] \}> = \{)', r'\1\n  ...REGULY_GEN, ' + G)])
    hak("src/data/nazwyLigOficjalne.ts", 'import { NAZWY_GEN } from "./wojewodztwaGen";',
        [(r'(export const NAZWY_OFICJALNE: Record<string, string> = \{)', r'\1\n ...NAZWY_GEN, ' + G)])
    hak("src/engine/region.ts", 'import { MEDIA_GEN, BRANZE_GEN } from "../data/wojewodztwaGen";',
        [(r'(export const MEDIA_REGIONU: Record<string, MediaRegionu> = \{)', r'\1\n  ...MEDIA_GEN, ' + G),
         (r'(export const BRANZE_REGIONU: Record<string, string\[\]> = \{)', r'\1\n  ...BRANZE_GEN, ' + G)])
    hak("src/engine/ppZpn.ts", 'import { PP_GEN } from "../data/wojewodztwaGen";',
        [(r'(export const PP_ZPN: Record<string, RegPP> = \{)', r'\1\n  ...(PP_GEN as Record<string, RegPP>), ' + G)])
    hak("src/engine/zmiany.ts", 'import { ZMIANY_GEN, ZMIANY_PUCHAR_GEN } from "../data/wojewodztwaGen";',
        [(r'(const TAB: Record<string, \{[^\n]*\}> = \{)', r'\1\n  ...ZMIANY_GEN, ' + G),
         (r'(const PUCHAR_ZPN: Record<string, \{[^\n]*\}> = \{)', r'\1\n  ...ZMIANY_PUCHAR_GEN, ' + G)])
    hak("src/engine/realia.ts", 'import { GWARA_GEN } from "../data/wojewodztwaGen";',
        [(r'(const GWARA: Record<string, string\[\]> = \{)', r'\1\n  ...GWARA_GEN, ' + G)])
    hak("src/ui/NowaGra.tsx", 'import { WOJ_GEN } from "../data/wojewodztwaGen";',
        [(r'(const BARWY_WOJ: Record<string, \[string, string\]> = \{)', r'\1\n  ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.barwy])), ' + G),
         (r'(const KLUCZ_WOJ: Record<string, string> = \{)', r'\1 ...Object.fromEntries(WOJ_GEN.map((w) => [w.etykieta, w.woj])),'),
         (r'(const najnizsza = \(label: string\) => )\(', r'\1WOJ_GEN.find((w) => w.etykieta === label)?.najnizsza ?? ('),
         (r'(const WOJ_LABEL: Record<string, string> = \{)', r'\1\n  ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])), ' + G)])
    hak("src/ui/PrzegladLig.tsx", 'import { WOJ_GEN } from "../data/wojewodztwaGen";',
        [(r'(const WOJ = \[[^\]]*)\];', r'\1, ...WOJ_GEN.map((w) => w.prefiks)];'),
         (r'(const WOJ_ETYK: Record<string, string> = \{)', r'\1 ...Object.fromEntries(WOJ_GEN.map((w) => [w.prefiks, w.etykieta])),')])
    hak("src/engine/swiat.ts", 'import { WOJ_GEN } from "../data/wojewodztwaGen";',
        [(r'(const sasiad: Record<string, string> = \{)', r'\1 ...Object.fromEntries(WOJ_GEN.filter((w) => w.sasiad).map((w) => [w.woj, w.sasiad as string])),')])
    hak("src/engine/realia5.ts", 'import { WOJ_GEN } from "../data/wojewodztwaGen";',
        [(r'(const SASIAD: Partial<Record<string, \[string, string\]>> = \{)', r'\1\n  ...Object.fromEntries(WOJ_GEN.filter((w) => w.sasiadNazwa).map((w) => [w.kod, w.sasiadNazwa as [string, string]])), ' + G)])
    hak("src/engine/generatorSwiata/slowniki.ts", 'import { WOJ_GEN } from "../../data/wojewodztwaGen";',
        [(r'(export const ZAWODY_REGION: Record<string, string\[\]> = \{)', r'\1\n  ...Object.fromEntries(WOJ_GEN.filter((w) => w.zawody).map((w) => [w.woj, w.zawody as string[]])), ' + G)])
    hak("src/engine/generatorKarier/biografia.ts", 'import { WOJ_GEN } from "../../data/wojewodztwaGen";',
        [(r'(const PRACA_REG: Record<string, string\[\]> = \{)', r'\1\n  ...Object.fromEntries(WOJ_GEN.filter((w) => w.praca).map((w) => [w.woj, w.praca as string[]])), ' + G)])
    # słowniki danych klubów: uzupełnienie brakujących kluczy (dane ręczne mają pierwszeństwo)
    for rel, nazwa, gen in (("src/data/barwy.ts", "BARWY_KLUBOW", "BARWY_GEN"), ("src/data/zalozenie.ts", "ZALOZENIE_KLUBOW", "ZALOZENIE_GEN"),
                            ("src/data/pojemnosci.ts", "POJEMNOSC_KLUBOW", "POJEMNOSC_GEN"), ("src/data/przydomki.ts", "PRZYDOMKI", "PRZYDOMKI_GEN"),
                            ("src/data/herbyNazwy.ts", "HERB_PO_NAZWIE", "HERB_NAZWY_GEN"), ("src/data/miastaWoj.ts", "MIASTA_WOJ", "MIASTA_WOJ_GEN")):
        hak(rel, f'import {{ {gen}, uzupelnij }} from "./wojewodztwaGenDane";', [], dopisz=f"uzupelnij({nazwa}, {gen}); {G}")
    hak("src/data/stroje.ts", 'import { STROJE_GEN, BARWY_HERB_GEN, uzupelnij } from "./wojewodztwaGenDane";', [],
        dopisz=f"uzupelnij(STROJE_KLUBOW, STROJE_GEN); uzupelnij(BARWY_Z_HERBU, BARWY_HERB_GEN); {G}")
    hak("src/data/grupyKibicow.ts", 'import { GRUPY_KIBICOW_GEN, uzupelnij } from "./wojewodztwaGenDane";', [], dopisz=f"uzupelnij(GRUPY_KIBICOW, GRUPY_KIBICOW_GEN); {G}")
    hak("src/data/relacjeKibicow.ts", 'import { RELACJE_KIBICOW_GEN, dolozPary } from "./wojewodztwaGenDane";', [], dopisz=f"dolozPary(RELACJE_KIBICOW, RELACJE_KIBICOW_GEN); {G}")
    hak("src/data/derby.ts", 'import { DERBY_GEN, AFILIACJE_GEN, dolozPary, uzupelnij } from "./wojewodztwaGenDane";', [], dopisz=f"dolozPary(DERBY, DERBY_GEN); uzupelnij(AFILIACJE, AFILIACJE_GEN); {G}")
    hak("src/data/herby.ts", 'import { HERBY_GEN } from "./herbyGen";', [], dopisz=f"for (const k in HERBY_GEN) if (!(k in HERBY)) HERBY[k] = HERBY_GEN[k]; {G}")
    # miasta: nazwa bez województwa (gdy nie ma jej jeszcze w MIASTA) — współrzędne z generatora
    hak("src/data/miasta.ts", 'import { MIASTA_WOJ_GEN } from "./wojewodztwaGenDane";', [],
        dopisz=f'for (const [k, v] of Object.entries(MIASTA_WOJ_GEN)) {{ const m = k.slice(k.indexOf("|") + 1); if (!(m in MIASTA)) MIASTA[m] = v; }} {G}')


def etap_ts(woj, kf, odswiez=False):
    lista = gotowe()
    if not lista:
        log("brak województw z gotowym modelem"); return
    for k, m in lista:
        zapisz(f"src/data/{k['plik']}.ts", plik_woj(k, m))
    zapisz("src/data/sciezkiGen.ts", sciezki_gen(lista))
    zapisz("src/data/wojewodztwaGen.ts", rejestr(lista))
    zapisz("src/data/wojewodztwaGenDane.ts", dane_klubow(lista))
    zapisz("src/data/herbyGen.ts", herby_gen(lista))
    haki()
    log(f"ts: wpięto {len(lista)} województw: " + ", ".join(k["woj"] for k, _ in lista))
