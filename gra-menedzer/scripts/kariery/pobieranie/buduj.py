"""Budowa danych prawdziwych karier (src/data/karieryRealne.ts) ze wszystkich zebranych źródeł + raport pokrycia.

  python3 scripts/kariery/pobieranie/buduj.py

Wejście (scripts/kariery/.dane/, z etapów pobierania): m90.json (strony kariery 90minut), m90_wystepy*.json (występy
w sezonach), wiki.json (Wikidane P54 + infoboksy pl/en), reprezentanci.json (reprezentanci Polski A); dawne
assets/kariery-realne.json i assets/kadry-realne.json — tylko awaryjnie (gdy żadne źródło nie ma danych).

Kolejność źródeł: ścieżka klubowa (kluby, sezony, rundy) — 90minut; liczby meczów/goli/czystych kont — występy 90minut
(mecz po meczu), potem wiersze kariery 90minut (najwyższe ligi), potem infoboks pl → en → Wikidane; wypożyczenia —
jawne oznaczenia w infoboksach („(wyp.)”, „(loan)”) i Wikidanych (P1642), w przeciwnym razie wzorzec A → B → A (krótki
pobyt w innym klubie pomiędzy okresami w klubie macierzystym). Gra w rezerwach/Młodej Ekstraklasie = „rezerwy” w ramach
etapu klubu (nie osobny etap, nie wypożyczenie). Sezon 2026/27 nie wchodzi do liczb — gra rozgrywa go sama.
Żadne źródło nie trafia do tekstów gry (zasada „żadnych źródeł w UI”) — jest tylko w raporcie.
"""
from __future__ import annotations

import glob, json, os, re, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import infoboks, m90, siec  # noqa: E402

GRA = siec.GRA
DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
WYJ = os.path.join(GRA, "src", "data", "karieryRealne.ts")
RAPORT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "raport-pokrycia.txt")
START = 2026            # sezon startowy gry (2026/27) — jego mecze liczy gra
LIGI = {"Ekstraklasa": "E", "I liga": "1L", "II liga": "2L", "III liga": "3L"}
CENTRALNE = {"Ekstraklasa", "I liga", "II liga"}
PUCHARY = {"PP", "SP", "LM", "LE", "LK", "LKE", "bar.", "PI", "PE"}


# ───────────── nazwy klubów ─────────────

def rodzina(n: str) -> str:
    n = re.sub(r"\(\s*(rezerwy|juniorzy|ME|PE)\s*\)", " ", n or "")
    n = re.sub(r"\([^)]*(piłk|klub|sekcj|football|soccer|club|sport|futbol|fußball|calcio)[^)]*\)", " ", n, flags=re.I)
    n = re.sub(r"^Jong\s+", "", n, flags=re.I)
    n = re.sub(r"\s+(II|III|2|B|U-?\d{2}|Castilla|Atl[eè]tic|Primavera|Reserves|Akademia|Akatemia)(?=\s|$)", " ", n, flags=re.I)
    return " ".join(n.split()).lower()


def fam(n: str) -> str:
    """Klucz rodziny klubu: rdzeń nazwy bez rezerw, słowa posortowane (zmiany szyku: „Termalica Bruk-Bet” = „Bruk-Bet Termalica”)."""
    return " ".join(sorted(m90.norm(rodzina(n)).split()))


STOP = {"fc", "sc", "sv", "bv", "vfb", "vfl", "ks", "mks", "gks", "cf", "ac", "afc", "cd", "ud", "sd", "rcd", "fk", "nk", "hnk", "sk",
        "tsv", "fsv", "club", "de", "the", "calcio", "ss", "as", "us", "if", "bk", "ik", "aik", "fotbal", "futbol", "football",
        "sad", "cp", "kp", "ssa", "spolka", "akcyjna", "osp", "bvb", "rsc", "kv", "kaa", "krc", "pfc", "ofk", "sv", "e.v", "ev"}


def tokeny(f: str) -> frozenset:
    return frozenset(t for t in re.sub(r"[().,'\-]", " ", f).split() if t not in STOP and not t.isdigit() and len(t) > 1)


def zgodne(a: str, b: str) -> bool:
    """Ta sama rodzina klubu mimo różnych zapisów źródeł („BV Borussia 1909 II (Dortmund)” = „Borussia Dortmund II”):
    zbiór znaczących słów jednej nazwy zawiera się w drugiej (a nie samo wspólne słowo: Wisła Kraków ≠ Wisła Płock)."""
    if a == b:
        return True
    ta, tb = tokeny(a), tokeny(b)
    return bool(ta) and bool(tb) and (ta <= tb or tb <= ta)


def rezerwy(n: str) -> bool:
    return bool(re.search(r"^Jong\s|\s(II|III|2|B|Castilla|Atl[eè]tic|Reserves|Akatemia)(\s|$)", n or "", re.I))


def slot_rok(sl: int) -> int:
    return sl // 2 + (sl % 2)


def wczytaj_wystepy():
    w = {}
    for p in sorted(glob.glob(os.path.join(DANE, "m90_wystepy*.json"))):
        for k, v in json.load(open(p, encoding="utf-8")).items():
            w.setdefault(k, {}).update(v)
    return w


# ───────────── ścieżka z 90minut ─────────────

def segmenty_90(k: dict):
    """Senior: lista segmentów {f, nazwy, sloty, rez_sloty}; junior: [(nazwa, od, do)], rodzina akademii."""
    sen, jun = [], []
    for w in k["wiersze"]:
        nazwa = re.sub(r"\(\s*(juniorzy|ME|rezerwy|PE)\s*\)\s*$", "", w["klub"]).strip()
        if w["dop"] == "juniorzy":
            jun.append((nazwa, w["rok"]))
            continue
        if not w["rok"] or not re.search(r"\w", nazwa) or re.fullmatch(r"(?i)(bez klubu|wolny zawodnik|brak klubu|zawieszony)", nazwa):
            continue  # „-” = bez klubu (przerwa w karierze), nie etap
        sl = [2 * w["rok"]] if w["runda"] == "j" else [2 * w["rok"] + 1] if w["runda"] == "w" else [2 * w["rok"], 2 * w["rok"] + 1]
        rz = w["dop"] in ("ME", "rezerwy", "PE") or rezerwy(nazwa)
        for s in sl:
            sen.append({"sl": s, "f": fam(nazwa), "nazwa": nazwa, "rez": rz, "kraj": w["kraj"], "m": w["m"], "g": w["g"], "runda": w["runda"]})
    segs = []
    for x in sen:
        if segs and segs[-1]["f"] == x["f"] and x["sl"] >= segs[-1]["sloty"][-1]:
            s = segs[-1]
        else:
            s = {"f": x["f"], "nazwy": [], "sloty": [], "rez_sl": set(), "wiersze": [], "kraj": x["kraj"]}
            segs.append(s)
        if x["sl"] not in s["sloty"]:
            s["sloty"].append(x["sl"])
        if x["rez"]:
            s["rez_sl"].add(x["sl"])
        if not x["rez"] or not s["nazwy"]:
            s["nazwy"].append(x["nazwa"])
        s["wiersze"].append(x)
    # juniorzy: kolejne lata w tym samym klubie → jeden wpis
    jw = []
    for nazwa, rok in jun:
        if jw and fam(jw[-1][0]) == fam(nazwa):
            if rok:
                jw[-1][1] = jw[-1][1] or rok
                jw[-1][2] = rok
        else:
            jw.append([nazwa, rok, rok])
    akademia = fam(jw[-1][0]) if jw else None
    return segs, jw, akademia


def oznacz_wypozyczenia(segs, akademia, jawne, wlasne=()):
    """jawne: lista (rodzina, od, do) wypożyczeń z infoboksów/Wikidanych. Ustawia seg['wyp'] i seg['wl'] (rodzina właściciela)."""
    n = len(segs)
    krotki = lambda s: len(s["sloty"]) <= 4
    for s in segs:
        s["wyp"] = False
    # 1) jawne oznaczenia
    for s in segs:
        od, do = slot_rok(s["sloty"][0]), slot_rok(s["sloty"][-1])
        for f, a, b in jawne:
            if zgodne(f, s["f"]) and a is not None and a <= do + 1 and (b if b is not None else 9999) >= od - 1 and krotki(s) is not None:
                s["wyp"] = True
    # 2) wzorzec A → (krótkie B…) → A — A nie może być samo wypożyczeniem, a B nie może być w infoboksie etapem własnym
    def wlasny_wg_infoboksu(x):
        od, do = slot_rok(x["sloty"][0]), slot_rok(x["sloty"][-1])
        return any(zgodne(f, x["f"]) and a is not None and a <= do and (b if b is not None else 9999) >= od for f, a, b in wlasne)
    for i in range(n):
        if segs[i]["wyp"]:
            continue
        for j in range(i + 2, n):
            if segs[j]["f"] == segs[i]["f"]:
                srodek = segs[i + 1:j]
                if all(krotki(x) and x["f"] != segs[i]["f"] and not wlasny_wg_infoboksu(x) for x in srodek) and sum(len(x["sloty"]) for x in srodek) <= 6:
                    for x in srodek:
                        x["wyp"] = True
                        x["wl"] = segs[i]["f"]
                break
    # 3) krótkie pobyty przed pierwszym seniorskim etapem w klubie, którego akademię kończył
    if akademia:
        pierwszy = next((i for i, s in enumerate(segs) if s["f"] == akademia), None)
        if pierwszy:
            if all(krotki(x) and x["f"] != akademia for x in segs[:pierwszy]) and sum(len(x["sloty"]) for x in segs[:pierwszy]) <= 6:
                for x in segs[:pierwszy]:
                    x["wyp"] = True
                    x["wl"] = akademia
    # właściciel jawnych wypożyczeń bez wzorca = poprzedni etap własny (albo akademia)
    for i, s in enumerate(segs):
        if s["wyp"] and not s.get("wl"):
            prev = next((x for x in reversed(segs[:i]) if not x["wyp"]), None)
            s["wl"] = prev["f"] if prev else akademia
            if not s["wl"] or s["wl"] == s["f"]:
                s["wyp"] = False


# ───────────── statystyki ─────────────

class Staty:
    def __init__(self, wyst_all):
        self.centralne = set()
        for sez in wyst_all.values():
            for S, druz in sez.items():
                for t, rozg in druz.items():
                    if CENTRALNE & set(rozg):
                        self.centralne.add((int(S), fam(t)))

    def sezon(self, S, f, wyst, k90, sezony_wyst, nazwa_gl):
        """Statystyki rodziny klubu f w sezonie S → dict albo None (nieznane)."""
        wynik = {"m": 0, "g": 0, "ck": 0, "rm": 0, "rg": 0, "pm": 0, "pg": 0, "liga": None, "znane": False}
        w = wyst.get(str(S))
        if w is not None:
            for t, rozg in w.items():
                if fam(t) != f:
                    continue
                wynik["znane"] = True
                rz = rezerwy(t)
                for r, (m, g, ck) in rozg.items():
                    if r == "ME" or (rz and r in LIGI):
                        wynik["rm"] += m; wynik["rg"] += g
                    elif r in LIGI:
                        wynik["m"] += m; wynik["g"] += g; wynik["ck"] += ck
                        wynik["liga"] = wynik["liga"] or LIGI[r]
                    else:
                        wynik["pm"] += m; wynik["pg"] += g
            if wynik["znane"]:
                return wynik
        # wiersze kariery (najwyższe ligi: liczby podane)
        rows = [x for x in k90["wiersze"] if x["rok"] == S and x["dop"] != "juniorzy" and fam(re.sub(r"\(\s*\w+\s*\)\s*$", "", x["klub"])) == f]
        gl = [x for x in rows if not (x["dop"] in ("ME", "rezerwy", "PE") or rezerwy(x["klub"]))]
        if gl and all(x["m"] is not None for x in gl):
            wynik["m"] = sum(x["m"] for x in gl); wynik["g"] = sum(x["g"] or 0 for x in gl)
            wynik["ck"] = None  # brak meczów → czyste konta nieznane
            wynik["liga"] = "E" if gl[0]["kraj"] in ("Polska", "") else gl[0]["kraj"]
            wynik["znane"] = True
            return wynik
        # brak strony występów: klub w lidze centralnej → zawodnik nie zagrał (0); inaczej nieznane
        if (S, f) in self.centralne and (w is not None or not any(2010 + (i - 77) // 2 == S for i in sezony_wyst)):
            wynik["znane"] = True
            wynik["liga"] = None
            return wynik
        return None


def wiki_dorobek(wk: dict | None, f: str, od: int, do: int | None, wyp: bool = False):
    """Suma meczów/goli z infoboksu dla rodziny f w latach od–do (pl, potem en). (m, g, rm, rg, akt) albo None."""
    if not wk:
        return None
    for jez in ("pl", "en"):
        ib = wk.get("ib_" + jez)
        if not ib:
            continue
        m = g = rm = rg = 0
        traf = False
        for r in ib["kluby"]:
            if r.get("m") is None or not zgodne(fam(r.get("klub", "")), f):
                if not (r.get("m") is not None and zgodne(fam(r.get("tekst", "")), f)):
                    continue
            a, b = r["od"], r["do"] if r["do"] is not None else 9999
            if a is None or a > (do if do is not None else 9999) + 1 or b < od - 1:
                continue
            if bool(r.get("wyp")) != wyp:
                continue  # wypożyczenie liczone tylko do etapu wypożyczenia (i odwrotnie)
            traf = True
            if r.get("pod") and not r.get("wyp") or rezerwy(r.get("tekst", "")):
                rm += r["m"]; rg += r.get("g") or 0
            else:
                m += r["m"]; g += r.get("g") or 0
        if traf:
            return m, g, rm, rg, ib.get("akt"), jez
    return None


# ───────────── reprezentacje ─────────────

def kraje_kody():
    t = open(os.path.join(GRA, "src", "data", "reprezentacje-zagraniczne", "kraje.ts"), encoding="utf-8").read()
    s = t[t.index('JSON.parse("') + 12:t.rindex('")')]
    d = json.loads(json.loads('"' + s + '"'))
    kod = {v["kod"]: k for k, v in d.items()}
    en = {v["en"]: k for k, v in d.items()}
    kod.update({"POL": "Polska", "ENG": "Anglia", "SCO": "Szkocja", "WAL": "Walia", "NIR": "Irlandia Północna"})
    en.update({"Poland": "Polska"})
    return kod, en


def druzyna_kadry(r: dict, kod, en) -> str | None:
    if r.get("kod"):
        kraj = kod.get(r["kod"])
        if not kraj:
            return None
        rodz = (r.get("rodzaj") or "").replace(" ", "")
        m = re.search(r"U-?(\d{2})", rodz)
        if m:
            return f"{kraj} U-{m.group(1)}"
        if rodz in ("", "A"):
            return kraj
        if re.search(r"olimp", rodz, re.I):
            return f"{kraj} olimpijska"
        return None
    t = r.get("tekst", "")
    m = re.match(r"(.+?)\s+(?:national\s+)?(?:under-|U-?)(\d{2})", t, re.I)
    if m and m.group(1).strip() in en:
        return f"{en[m.group(1).strip()]} U-{m.group(2)}"
    base = re.sub(r"\s+national.*$", "", t).strip()
    if base in en:
        return en[base] if not re.search(r"\bB\b|olympic", t, re.I) else None
    return None


TURNIEJE_PL = [
    (r"Uczestnicy Mistrzostw Świata w Piłce Nożnej (\d{4})", "MŚ {}"),
    (r"Uczestnicy Mistrzostw Europy w Piłce Nożnej (\d{4})", "Euro {}"),
    (r"Uczestnicy Mistrzostw Europy U-?21 w Piłce Nożnej (\d{4})", "ME U-21 {}"),
    (r"Uczestnicy Mistrzostw Świata U-?20 w Piłce Nożnej (\d{4})", "MŚ U-20 {}"),
    (r"Uczestnicy Mistrzostw Europy U-?19 w Piłce Nożnej (\d{4})", "ME U-19 {}"),
    (r"Uczestnicy Mistrzostw Europy U-?17 w Piłce Nożnej (\d{4})", "ME U-17 {}"),
    (r"Uczestnicy Mistrzostw Świata U-?17 w Piłce Nożnej (\d{4})", "MŚ U-17 {}"),
    (r"Uczestnicy Copa América (\d{4})", "Copa América {}"),
    (r"Uczestnicy Pucharu Narodów Afryki (\d{4})", "PNA {}"),
    (r"Piłkarze na Letnich Igrzyskach Olimpijskich (\d{4})", "IO {}"),
]
TURNIEJE_EN = [
    (r"(\d{4}) FIFA World Cup players", "MŚ {}"), (r"UEFA Euro (\d{4}) players", "Euro {}"),
    (r"(\d{4}) UEFA European Under-21 Championship players", "ME U-21 {}"),
    (r"(\d{4}) FIFA U-20 World Cup players", "MŚ U-20 {}"), (r"(\d{4}) UEFA European Under-19 Championship players", "ME U-19 {}"),
    (r"(\d{4}) UEFA European Under-17 Championship players", "ME U-17 {}"), (r"(\d{4}) FIFA U-17 World Cup players", "MŚ U-17 {}"),
    (r"(\d{4}) Copa América players", "Copa América {}"), (r"(\d{4}) Africa Cup of Nations players", "PNA {}"),
    (r"Footballers at the (\d{4}) Summer Olympics", "IO {}"),
]


def turnieje(wk) -> list[str]:
    out = []
    for jez, wzory in (("pl", TURNIEJE_PL), ("en", TURNIEJE_EN)):
        x = (wk.get(jez) or {}).get("x") or ""
        for wz, fmt in wzory:
            for r in re.findall(wz, x):
                t = fmt.format(r)
                if t not in out:
                    out.append(t)
    return sorted(out, key=lambda t: (t[-4:], t))


def kategoria_turnieju(t: str) -> str:
    m = re.search(r"U-(\d{2})", t)
    return f"U-{m.group(1)}" if m else ("olimpijska" if t.startswith("IO") else "A")


# ───────────── główna budowa ─────────────

def znane_nazwy():
    """Nazwy klubów, dla których gra ma herb albo barwy (dane herbów + kluby świata): {zbiór słów: {nazwy}}."""
    out = defaultdict(set)
    zrodla = [("src/data/herbyZagraniczne.ts", r'^\s*\["([^"]+)",'), ("src/data/herbyNazwy.ts", r'^\s*"([^"]+)":'),
              ("src/data/kluby.ts", r'k\("([^"]+)"')]
    for plik, wz in zrodla:
        try:
            tekst = open(os.path.join(GRA, plik), encoding="utf-8").read()
        except OSError:
            continue
        for n in re.findall(wz, tekst, re.M):
            out[tokeny(fam(n)) | ({"__rez"} if rezerwy(n) else set())].add(n)
    return out


def ujednolic(n: str, znane) -> str:
    """Nazwa z 90minut/Wikipedii → nazwa znana grze (herb/barwy), gdy to JEDNOZNACZNIE ten sam klub (identyczny zbiór
    znaczących słów, np. „US Salernitana 1919” = „Salernitana”); inaczej bez zmian."""
    if not n:
        return n
    klucz = tokeny(fam(n)) | ({"__rez"} if rezerwy(n) else set())
    kand = znane.get(frozenset(klucz)) if klucz else None
    if not kand or n in kand:
        return n
    return next(iter(kand)) if len(kand) == 1 else n


def main():
    global ZNANE
    ZNANE = {frozenset(k): v for k, v in znane_nazwy().items()}
    rostery = json.load(open(os.path.join(GRA, "assets", "rostery-pelne.json"), encoding="utf-8"))
    m90d = json.load(open(os.path.join(DANE, "m90.json"), encoding="utf-8"))
    wyst_all = wczytaj_wystepy()
    wiki = json.load(open(os.path.join(DANE, "wiki.json"), encoding="utf-8")) if os.path.exists(os.path.join(DANE, "wiki.json")) else {}
    rep = json.load(open(os.path.join(DANE, "reprezentanci.json"), encoding="utf-8")) if os.path.exists(os.path.join(DANE, "reprezentanci.json")) else {}
    rep_po_id = {x["id90"]: x for x in rep.values()}
    stare_k = json.load(open(os.path.join(GRA, "assets", "kariery-realne.json"), encoding="utf-8"))
    stare_n = json.load(open(os.path.join(GRA, "assets", "kadry-realne.json"), encoding="utf-8"))
    kod, en = kraje_kody()
    staty = Staty(wyst_all)
    for wk in wiki.values():
        if wk.get("pl") and wk["pl"].get("x"):
            wk["ib_pl"] = infoboks.pl(wk["pl"]["x"])
        if wk.get("en") and wk["en"].get("x"):
            wk["ib_en"] = infoboks.en(wk["en"]["x"])

    # nazwy klubów: rodzina → nazwa w grze (kluby z kadr gry) albo najnowsza nazwa ze źródła
    nazwa_gry = {fam(k): k for k in rostery if not rezerwy(k)}
    for k in rostery:
        nazwa_gry.setdefault(fam(k), k)
    najnowsza = {}
    for k in m90d.values():
        for w in k["wiersze"]:
            if w["rok"] and w["dop"] != "juniorzy":
                n = re.sub(r"\(\s*\w+\s*\)\s*$", "", w["klub"]).strip()
                if not rezerwy(n):
                    f = fam(n)
                    if w["rok"] >= najnowsza.get(f, (0, ""))[0]:
                        najnowsza[f] = (w["rok"], n)
    def nazwa(f, alt):
        return nazwa_gry.get(f) or najnowsza.get(f, (0, alt))[1] or alt

    wynik, raport = {}, []
    pokr = defaultdict(Counter)
    poziom_klubu = {}
    src = open(os.path.join(GRA, "src", "data", "kluby.ts"), encoding="utf-8").read()
    for poz in (1, 2, 3):
        blok = re.search(rf"\n  {poz}: \[(.*?)\n  \]", src, re.S)
        for k in re.findall(r'k\("([^"]+)"', blok.group(1) if blok else ""):
            poziom_klubu[k] = poz
    widziani = set()
    for klub, lista in rostery.items():
        lp = poziom_klubu.get(klub, 3)
        for r in lista:
            klucz = f"{r[0]} {r[1]}|{r[3]}"
            if klucz in widziani:
                continue
            widziani.add(klucz)
            bramkarz = r[2] == "BR"
            k90 = m90d.get(klucz)
            wk = wiki.get(klucz) or {}
            wyst = wyst_all.get(klucz, {})
            etapy, jun, zrodlo, uwagi = [], [], None, []
            # jawne wypożyczenia: infoboksy + Wikidane (P1642 = wypożyczenie)
            jawne = []
            for jez in ("pl", "en"):
                ib = wk.get("ib_" + jez)
                if ib:
                    for x in ib["kluby"]:
                        if x.get("wyp"):
                            jawne.append((fam(x.get("klub") or x.get("tekst")), x["od"], x["do"]))
            for e in wk.get("p54", []):
                if e.get("acq") and e["acq"].endswith(("Q2914547", "Q1149757")) and e.get("od"):
                    jawne.append((fam(e.get("pl") or e.get("en") or ""), int(e["od"][:4]), int(e["do"][:4]) if e.get("do") else None))

            if k90 and any(w["dop"] != "juniorzy" and w["rok"] for w in k90["wiersze"]):
                zrodlo = "90minut"
                segs, jw, akad = segmenty_90(k90)
                jun = [[nazwa(fam(n), n), a, b] for n, a, b in jw]
                wlasne = [(fam(x.get("klub") or x.get("tekst")), x["od"], x["do"]) for jz in ("pl", "en") for x in (wk.get("ib_" + jz) or {}).get("kluby", [])
                          if not x.get("wyp") and not x.get("pod") and not rezerwy(x.get("tekst") or "")]
                oznacz_wypozyczenia(segs, akad, jawne, wlasne)
                # podział bloku „wypożyczenie → transfer definitywny” wg infoboksu (np. Chrobry 2022–23 wyp., 2023– definitywnie)
                ib = wk.get("ib_pl") or wk.get("ib_en")
                if ib:
                    nowe = []
                    for s in segs:
                        start = slot_rok(s["sloty"][0])
                        rz = [x for x in ib["kluby"] if zgodne(fam(x.get("klub") or x.get("tekst")), s["f"]) and not x.get("pod") and not x.get("wyp") and x["od"] is not None and x["od"] > start]
                        wy = [x for x in ib["kluby"] if zgodne(fam(x.get("klub") or x.get("tekst")), s["f"]) and x.get("wyp") and x["od"] is not None and x["od"] <= start]
                        if wy and rz:
                            gr = min(x["od"] for x in rz)
                            a = [sl for sl in s["sloty"] if sl // 2 < gr]
                            b = [sl for sl in s["sloty"] if sl // 2 >= gr]
                            if a and b:
                                s1 = dict(s, sloty=a, wyp=True, rez_sl={x for x in s["rez_sl"] if x in a})
                                prev = next((x for x in reversed(nowe) if not x["wyp"]), None)
                                s1["wl"] = s.get("wl") or (prev["f"] if prev else akad)
                                if s1["wl"] and s1["wl"] != s["f"]:
                                    nowe.append(s1)
                                    nowe.append(dict(s, sloty=b, wyp=False, wl=None, rez_sl={x for x in s["rez_sl"] if x in b}))
                                    continue
                        nowe.append(s)
                    segs = nowe
                # etapy: segmenty własne tej samej rodziny przedzielone tylko wypożyczeniami → jeden etap
                grupy = []
                for s in segs:
                    if s["wyp"]:
                        grupy.append({"typ": "wyp", "segs": [s]})
                        continue
                    ost = next((g for g in reversed(grupy) if g["typ"] == "wl"), None)
                    miedzy = grupy[grupy.index(ost) + 1:] if ost else []
                    if ost and ost["segs"][0]["f"] == s["f"] and all(g["typ"] == "wyp" for g in miedzy):
                        ost["segs"].append(s)
                    else:
                        grupy.append({"typ": "wl", "segs": [s]})
                ostatni_sl = max(sl for s in segs for sl in s["sloty"])
                for g in grupy:
                    f = g["segs"][0]["f"]
                    sl = sorted(x for s in g["segs"] for x in s["sloty"])
                    od, do = slot_rok(sl[0]), slot_rok(sl[-1])
                    nazwy = [n for s in g["segs"] for n in s["nazwy"]]
                    e = {"f": f, "k": nazwa(f, nazwy[-1]), "od": od, "do": do, "sl": sl, "wyp": g["typ"] == "wyp", "kraj": g["segs"][0]["kraj"]}
                    if e["wyp"]:
                        e["wl_f"] = g["segs"][0].get("wl")
                    etapy.append(e)
                # etap właściciela obejmuje jego wypożyczenia (kontrakt trwa także po ostatnim powrocie)
                for e in etapy:
                    if e["wyp"] and e.get("wl_f"):
                        wl = next((x for x in reversed(etapy) if not x["wyp"] and x["f"] == e["wl_f"] and x["od"] <= e["od"]), None)
                        if wl and wl["do"] is not None and e["do"] is not None and wl["do"] < e["do"]:
                            wl["do"] = e["do"]
                        if not wl:  # wypożyczenie z akademii przed pierwszym seniorskim etapem → kontrakt od początku wypożyczenia
                            wl = next((x for x in etapy if not x["wyp"] and x["f"] == e["wl_f"] and x["od"] > e["od"]), None)
                            if wl:
                                wl["od"] = e["od"]
                # obecny klub: etap obejmujący sezon 2026/27 w klubie z gry → otwarty
                for e in etapy:
                    if max(e["sl"]) >= 2 * START and e["sl"][-1] == ostatni_sl and (e["f"] == fam(klub)):
                        e["do"] = None
                # statystyki
                for e in etapy:
                    sezony = sorted({x // 2 for x in e["sl"] if x // 2 < START})
                    sumy = Counter()
                    nieznane, wiersze_s = [], []
                    for S in sezony:
                        st = staty.sezon(S, e["f"], wyst, k90, k90["sezony_wyst"], e["k"])
                        if st is None:
                            nieznane.append(S)
                            continue
                        for a in ("m", "g", "rm", "rg", "pm", "pg"):
                            sumy[a] += st[a] or 0
                        if bramkarz:
                            if st["ck"] is None:
                                sumy["ck_niez"] += 1
                            else:
                                sumy["ck"] += st["ck"]
                        if st["m"] or st["rm"] or st["pm"]:
                            wiersze_s.append([S, st["liga"] or "", st["m"], st["g"], st["ck"] if bramkarz else -1, st["rm"], st["rg"]])
                    e["s"] = wiersze_s
                    e["m"], e["g"] = sumy["m"], sumy["g"]
                    if sumy["rm"]:
                        e["r"] = [sumy["rm"], sumy["rg"]]
                    if bramkarz and sezony:
                        e["ck"] = sumy["ck"] if not sumy["ck_niez"] and not nieznane else None
                    e["zr"] = "90minut-wystepy" if sezony and not nieznane else None
                    if nieznane:
                        wd = wiki_dorobek(wk, e["f"], e["od"], e["do"] if e["do"] is not None else START, bool(e["wyp"]))
                        if wd and wd[0] >= e["m"]:
                            m_, g_, rm_, rg_, akt, jez = wd
                            if e["do"] is None and akt and akt >= f"{START}-08-01":
                                # infoboks zaktualizowany w trakcie sezonu 2026/27 — odejmij jego mecze (gra liczy je sama)
                                s26 = staty.sezon(START, e["f"], wyst, k90, k90["sezony_wyst"], e["k"])
                                if s26 is not None:
                                    m_ = max(e["m"], m_ - s26["m"]); g_ = max(e["g"], g_ - s26["g"])
                                else:
                                    uwagi.append(f"{e['k']}: liczby z infoboksu ({akt}) mogą obejmować początek sezonu 2026/27")
                            e["m"], e["g"] = m_, g_
                            if rm_ and not e.get("r"):
                                e["r"] = [rm_, rg_]
                            e["zr"] = f"wiki-{jez}"
                            e["ck"] = None if bramkarz else e.get("ck")
                        elif e["m"] or len(nieznane) < len(sezony):
                            e["cz"] = 1
                            e["zr"] = "90minut-czesciowe"
                            uwagi.append(f"{e['k']} {e['od']}–{e['do'] or ''}: brak liczb za sezony {', '.join(f'{x}/{(x + 1) % 100:02d}' for x in nieznane)}")
                        else:
                            e["bez"] = 1
                            e["zr"] = "brak"
                            uwagi.append(f"{e['k']} {e['od']}–{e['do'] or ''}: brak liczb meczów w dostępnych źródłach")
                    if not sezony:
                        e["zr"] = "start-gry"
            elif wk.get("ib_pl") or wk.get("ib_en") or wk.get("p54"):
                ib = wk.get("ib_pl") or wk.get("ib_en")
                if ib and ib["kluby"]:
                    zrodlo = "wiki-pl" if wk.get("ib_pl") else "wiki-en"
                    akt = ib.get("akt")
                    for x in ib["kluby"]:
                        f = fam(x.get("klub") or x.get("tekst"))
                        if x.get("pod") and not x.get("wyp"):
                            wl = next((e for e in reversed(etapy) if not e["wyp"]), None)
                            if wl and (wl["f"] == f or rezerwy(x.get("tekst", ""))):
                                if x.get("m") is not None:
                                    wl.setdefault("r", [0, 0]); wl["r"][0] += x["m"]; wl["r"][1] += x.get("g") or 0
                                continue
                        e = {"f": f, "k": nazwa(f, x.get("tekst") or x.get("klub")), "od": x["od"], "do": x["do"], "wyp": bool(x.get("wyp") or x.get("pod")),
                             "m": x.get("m"), "g": x.get("g"), "zr": zrodlo, "s": []}
                        if e["m"] is None:
                            e["bez"] = 1; e["m"] = 0; e["g"] = 0
                        if e["wyp"]:
                            wl = next((y for y in reversed(etapy) if not y["wyp"]), None)
                            e["wl_f"] = wl["f"] if wl else None
                        etapy.append(e)
                    if etapy and etapy[-1]["do"] is None and akt and akt >= f"{START}-08-01" and fam(klub) == etapy[-1]["f"]:
                        uwagi.append(f"{etapy[-1]['k']}: liczby z infoboksu ({akt}) mogą obejmować początek sezonu 2026/27")
                else:
                    zrodlo = "wikidane"
                    for x in sorted(wk.get("p54", []), key=lambda e: e.get("od") or "9"):
                        lab = x.get("pl") or x.get("en") or ""
                        if re.search(r"reprezentacja|national", lab, re.I) or not x.get("od"):
                            continue
                        f = fam(lab)
                        e = {"f": f, "k": nazwa(f, lab), "od": int(x["od"][:4]), "do": int(x["do"][:4]) if x.get("do") else None,
                             "wyp": bool(x.get("acq") and x["acq"].endswith(("Q2914547", "Q1149757"))), "zr": zrodlo, "s": [],
                             "m": int(float(x["m"])) if x.get("m") else 0, "g": int(float(x["g"])) if x.get("g") else 0}
                        if not x.get("m"):
                            e["bez"] = 1
                        etapy.append(e)
            elif klucz in stare_k:
                zrodlo = "dawna-baza"
                for x in stare_k[klucz]:
                    f = fam(x["klub"])
                    wl = next((e for e in reversed(etapy) if not e["wyp"]), None)
                    if wl and wl["f"] == f and wl["k"] != x["klub"]:
                        if x.get("mecze"):
                            wl.setdefault("r", [0, 0]); wl["r"][0] += x["mecze"]; wl["r"][1] += x.get("gole") or 0
                        continue
                    e = {"f": f, "k": nazwa(f, x["klub"]), "od": x["od"], "do": x["do"], "wyp": bool(x.get("wyp")) and not (wl and wl["f"] == f),
                         "m": x.get("mecze"), "g": x.get("gole"), "zr": zrodlo, "s": []}
                    if e["m"] is None:
                        e["bez"] = 1; e["m"] = 0; e["g"] = 0
                    etapy.append(e)
            # kariera reprezentacyjna
            kadry = {}
            ib_pl, ib_en = wk.get("ib_pl"), wk.get("ib_en")
            for ib, jez in ((ib_pl, "pl"), (ib_en, "en")):
                if not ib:
                    continue
                for x in ib["kadry"]:
                    d = druzyna_kadry(x, kod, en)
                    if not d or x.get("m") is None or d in kadry:
                        continue
                    kadry[d] = {"d": d, "od": x["od"], "do": x["do"], "m": x["m"], "g": x.get("g") or 0, "zr": f"wiki-{jez}", "akt": ib.get("akt_r") or ib.get("akt")}
            for x in stare_n.get(klucz, []):
                if x["druzyna"] not in kadry:
                    kadry[x["druzyna"]] = {"d": x["druzyna"], "od": x.get("od"), "do": x.get("do"), "m": x["mecze"], "g": x.get("gole") or 0, "zr": "dawna-baza"}
            if k90 and k90["id"] in rep_po_id:
                rp = rep_po_id[k90["id"]]
                m_, g_ = rp["m"] or 0, rp["g"] or 0
                # mecze reprezentacji w sezonie 2026/27 (po starcie gry) — odjąć (gra rozgrywa je sama)
                w26 = wyst.get(str(START), {})
                po = sum(v[0] for t, rz in w26.items() if fam(t) == fam("Polska") for v in rz.values())
                pg = sum(v[1] for t, rz in w26.items() if fam(t) == fam("Polska") for v in rz.values())
                if rp.get("ostatni") and rp["ostatni"] >= f"{START}-07-01" and str(START) not in wyst:
                    uwagi.append("reprezentacja A: brak listy meczów 2026/27 do odjęcia")
                m_, g_ = max(0, m_ - po), max(0, g_ - pg)
                e = {"d": "Polska", "od": int(rp["debiut"][:4]) if rp.get("debiut") else None, "do": None, "m": m_, "g": g_, "zr": "90minut-reprezentanci"}
                if rp.get("debiut") and rp["debiut"] < f"{START}-07-01":
                    e["deb"] = ".".join(reversed(rp["debiut"].split("-"))) + (f" vs {rp['rywal']}" if rp.get("rywal") else "")
                if m_ > 0:
                    kadry["Polska"] = e
                elif "Polska" in kadry and kadry["Polska"].get("zr") != "90minut-reprezentanci":
                    del kadry["Polska"]  # debiut dopiero po starcie gry — gra może go „powtórzyć”
            tur = turnieje(wk) if wk else []
            for t in tur:
                kat = kategoria_turnieju(t)
                for d, e in kadry.items():
                    if (kat == "A" and not re.search(r"U-\d|olimp", d)) or (kat != "A" and d.endswith(kat)):
                        e.setdefault("t", []).append(t)
            for d, e in list(kadry.items()):
                if e.get("od") and e.get("do") and e["do"] < e["od"]:
                    e["do"] = e["od"]
            # zapis
            wyj = {"e": []}
            for e in etapy:
                x = {"k": ujednolic(e["k"], ZNANE), "od": e["od"], "do": e["do"]}
                if e.get("bez"):
                    x["bez"] = 1
                else:
                    x["m"], x["g"] = e.get("m") or 0, e.get("g") or 0
                if e.get("ck") is not None and bramkarz and not e.get("bez"):
                    x["ck"] = e["ck"]
                if e.get("wyp"):
                    x["w"] = 1
                    if e.get("wl_f"):
                        wl = next((y for y in etapy if not y["wyp"] and zgodne(y["f"], e["wl_f"])), None)
                        if wl:
                            x["z"] = wl["k"]
                        else:  # właściciel spoza etapów: nazwa z gry albo z infoboksu/Wikidanych (nie klucz rodziny)
                            alt = next((r.get("tekst") or r.get("klub") for jz in ("pl", "en") for r in (wk.get("ib_" + jz) or {}).get("kluby", [])
                                        if zgodne(fam(r.get("klub") or r.get("tekst") or ""), e["wl_f"])), None) \
                                or next((r.get("pl") or r.get("en") for r in wk.get("p54", []) if zgodne(fam(r.get("pl") or r.get("en") or ""), e["wl_f"])), None)
                            x["z"] = nazwa_gry.get(e["wl_f"]) or najnowsza.get(e["wl_f"], (0, None))[1] or alt \
                                or next((j[0] for j in jun if zgodne(fam(j[0]), e["wl_f"])), None) or e["wl_f"].title()
                if e.get("r"):
                    x["r"] = e["r"]
                if e.get("cz"):
                    x["cz"] = 1
                if e.get("s"):
                    x["s"] = e["s"]
                wyj["e"].append(x)
            for x in wyj["e"]:
                if x.get("z"):
                    x["z"] = ujednolic(x["z"], ZNANE)
            if jun:
                wyj["j"] = [[ujednolic(j[0], ZNANE), j[1], j[2]] for j in jun if j[0]]
            if kadry:
                wyj["n"] = [{k: v for k, v in e.items() if k in ("d", "od", "do", "m", "g", "deb", "t")} for e in sorted(kadry.values(), key=lambda e: (0 if not re.search(r"U-|olimp", e["d"]) else 1, -int((re.search(r"U-(\d+)", e["d"]) or [0, 99])[1])))]
            if wyj["e"] or wyj.get("n"):
                wynik[klucz] = wyj
            # pokrycie
            pokr[lp]["zawodnicy"] += 1
            pokr[lp][f"zrodlo:{zrodlo or 'brak'}"] += 1
            if wyj["e"]:
                pelne = all(not x.get("bez") and not x.get("cz") for x in wyj["e"])
                pokr[lp]["staty-pelne" if pelne else "staty-czesciowe"] += 1
            if kadry:
                pokr[lp]["z-reprezentacja"] += 1
            if bramkarz:
                pokr[lp]["bramkarze"] += 1
                if wyj["e"] and all("ck" in x for x in wyj["e"] if x["od"] < START):
                    pokr[lp]["bramkarze-ck-pelne"] += 1
            if not zrodlo:
                uwagi.insert(0, "brak profilu w źródłach (juniorzy bez seniorskich występów albo zawodnik spoza baz)")
            if uwagi:
                raport.append(f"{klucz} [{klub}] — " + "; ".join(uwagi))
    # zapis TS (jedna linia JSON.parse — tsc i parser JS)
    js = json.dumps(wynik, ensure_ascii=False, separators=(",", ":"))
    with open(WYJ, "w", encoding="utf-8") as f:
        f.write("// WYGENEROWANE: scripts/kariery/pobieranie/buduj.py — nie edytować ręcznie (opis: scripts/kariery/README.md).\n")
        f.write("// Prawdziwe kariery klubowe i reprezentacyjne zawodników Ekstraklasy, I i II ligi (stan przed sezonem 2026/27).\n")
        f.write("// Etap: k klub, od/do (lata; do=null — obecny), m/g mecze/gole ligowe (brak = nieznane, bez=1), ck czyste konta,\n")
        f.write("// w=1 wypożyczenie z klubu z, r=[mecze, gole] w rezerwach tego klubu, cz=1 dane niepełne, s=[sezon, liga, m, g, ck, rez m, rez g].\n")
        f.write("// j: kluby juniorskie [klub, od, do]; n: reprezentacje {d, od, do, m, g, deb „DD.MM.RRRR vs rywal”, t turnieje}.\n")
        f.write('import type { KarieraRealna } from "./karieryRealneTypy";\n\n')
        f.write("export const KARIERY_REALNE: Record<string, KarieraRealna> = JSON.parse(" + json.dumps(js, ensure_ascii=False) + ");\n")
    # raport
    with open(RAPORT, "w", encoding="utf-8") as f:
        f.write("RAPORT POKRYCIA PRAWDZIWYCH KARIER (scripts/kariery/pobieranie/buduj.py)\n\n")
        for lp in sorted(pokr):
            c = pokr[lp]
            n = c["zawodnicy"]
            f.write(f"Poziom {lp} ({['', 'Ekstraklasa', 'I liga', 'II liga'][lp]}): {n} zawodników\n")
            for k, v in sorted(c.items()):
                if k != "zawodnicy":
                    f.write(f"  {k}: {v} ({100 * v / max(1, n):.1f}%)\n")
        f.write(f"\nZAWODNICY Z UWAGAMI ({len(raport)}):\n" + "\n".join(raport) + "\n")
    siec.log(f"[buduj] zapisano {len(wynik)} karier → {WYJ} ({len(js) // 1024} KB); raport: {RAPORT}")


if __name__ == "__main__":
    main()
