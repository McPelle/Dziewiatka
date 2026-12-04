"""Czyszczenie wieku kadr młodzieżowych (U-21 … U-15) dla sezonu startowego gry — wołane z buduj.py po zebraniu kadr kraju.

Zasady (regulaminy UEFA/FIFA, PZPN; źródła niżej, w grze NIE wyświetlane):
  • rocznik U-X w sezonie Y/Y+1 = urodzeni od 1.01.(Y+1−X) — U-20/U-19/U-18/U-17/U-16/U-15 (ME U-19 2027: od 1.01.2008, ME U-17 2027:
    od 1.01.2010, MŚ U-20 2027: od 1.01.2007; turnieje rozwojowe UEFA U-16/U-15 — rocznik roku kalendarzowego);
  • U-21: cykl dwuletni ME U-21 — eliminacje startujące w roku C (nieparzysty) → urodzeni od 1.01.(C−21) (ME U-21 2027: od 1.01.2004);
  • zawodnik może grać w STARSZEJ kategorii (granica jest tylko od góry).
  Ta sama reguła w silniku: src/engine/generatorReprezentacji/dane.ts (KADRY[kat].rocznik) i src/engine/reprezentacjeZagraniczne/roczniki.ts.
  Źródła: https://en.wikipedia.org/wiki/2027_UEFA_European_Under-21_Championship_qualification (od 1.01.2004),
  https://en.wikipedia.org/wiki/2027_UEFA_European_Under-19_Championship (od 1.01.2008),
  https://en.wikipedia.org/wiki/2027_UEFA_European_Under-17_Championship_qualification (od 1.01.2010),
  https://en.wikipedia.org/wiki/2027_FIFA_U-20_World_Cup, https://en.wikipedia.org/wiki/2026_FIFA_U-17_World_Cup (od 1.01.2009 — turniej
  19.11–13.12.2026, ostatni dla rocznika 2009), https://documents.uefa.com (regulaminy ME U-21/U-19/U-17, art. „Player eligibility”).

Postępowanie:
  1. zawodnik z datą i za stary → przechodzi do najbliższej starszej kategorii kraju, w której mieści się rocznikiem (U-17 → U-18/U-19 → …),
     jeśli jest tam miejsce; inaczej wypada;
  2. zawodnik bez daty → rocznik z powołania (rok i kategoria rozgrywek z opisu powołania albo data stanu kadry); jeśli mieści się
     w kategorii — zostaje jako „rocznik zgodny z kategorią (data nieznana)”: w danych data = sam rok „RRRR”; inaczej wypada;
     kadra przestarzała (mediana roczników zawodników z datą za stara) — zawodnicy bez daty wypadają;
  3. uzupełnienie z prawdziwych źródeł (zawodnicy właściwego rocznika): zgłoszenia UEFA (ME U-19/U-17 2026 i 2027 — po roczniku)
     i Wikidane (P54: występy w kadrze młodzieżowej kraju, mlodziez_wd.py) — do CEL zawodników;
  4. braki do ~20 uzupełnia SILNIK generowanymi zawodnikami właściwego rocznika (roczniki.ts) — nie tutaj (nie wymyślamy danych)."""
import re

SEZON = 2026   # jesień sezonu startowego gry (2026/27)
KOL = ["U15", "U16", "U17", "U18", "U19", "U20", "U21", "A"]
CEL = 23       # maks. zawodników kategorii po uzupełnieniu prawdziwymi
MIES = {m: i + 1 for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"])}
ISO_FIFA = {"DEU": "GER", "NLD": "NED", "CHE": "SUI", "PRT": "POR", "HRV": "CRO", "GRC": "GRE", "DNK": "DEN", "BGR": "BUL", "XKX": "KVX", "ARE": "UAE",
            "SAU": "KSA", "ZAF": "RSA", "DZA": "ALG", "CHL": "CHI", "URY": "URU", "PRY": "PAR", "CRI": "CRC", "HND": "HON", "GTM": "GUA", "MYS": "MAS",
            "VNM": "VIE", "PHL": "PHI", "SGP": "SIN", "TWN": "TPE", "KWT": "KUW", "OMN": "OMA", "AGO": "ANG", "ZMB": "ZAM", "ZWE": "ZIM", "GIN": "GUI",
            "PSE": "PLE", "BGD": "BAN", "NPL": "NEP", "KHM": "CAM", "MMR": "MYA", "LKA": "SRI", "TZA": "TAN", "TGO": "TOG", "NER": "NIG", "GMB": "GAM",
            "MRT": "MTN", "COG": "CGO", "CAF": "CTA", "TCD": "CHA", "MDG": "MAD", "BWA": "BOT", "LSO": "LES", "HTI": "HAI", "TTO": "TRI", "PRI": "PUR",
            "GRD": "GRN", "BHS": "BAH", "SVN": "SVN", "IRL": "IRL", "LVA": "LVA", "GBR": ""}
POZ_WD = [("goalkeeper", "BR"), ("back", "OBR"), ("defender", "OBR"), ("sweeper", "OBR"), ("midfield", "POM"), ("winger", "POM"), ("playmaker", "POM"),
          ("forward", "NAP"), ("striker", "NAP")]


def najstarszy(kat, rJ=SEZON):
    """Najstarszy dopuszczony rocznik kategorii w sezonie rJ/rJ+1 (A — brak granicy)."""
    if kat == "A":
        return None
    if kat == "U21":
        return (rJ if rJ % 2 == 1 else rJ - 1) - 21
    return rJ + 1 - int(kat[1:])


def kohorta(kat, rok):
    """Czy rocznik `rok` jest NAJSTARSZYM właściwym dla kategorii (do przydziału zawodników z innych źródeł)."""
    L = najstarszy(kat)
    if kat == "U21":
        return L <= rok < najstarszy("U20")
    return rok == L


def rocznik_z_opisu(powolanie, stan, kat):
    """Rocznik (najstarszy uprawniony) kadry opisanej powołaniem / datą stanu — albo None."""
    x = int(kat[1:])
    t = powolanie or ""
    m = re.search(r"(20\d\d)[^.]{0,60}?(?:Under-?\s?|U-?)(\d\d)\b", t, re.I) or re.search(r"(?:Under-?\s?|U-?)(\d\d)\b[^.]{0,40}?(20\d\d)", t, re.I)
    if m:
        y, xx = (int(m.group(1)), int(m.group(2))) if len(m.group(1)) == 4 else (int(m.group(2)), int(m.group(1)))
        if re.search(r"Elite League|Development|friendl|tournament in", t, re.I) and not re.search(r"Championship|World Cup|Cup\b|Games", t):
            pass
        else:
            if xx == 21 and re.search(r"European Under-21", t, re.I):
                return y - 23
            return y - xx
    for s in (t, stan or ""):
        m = re.search(r"(?:(\d{1,2})\s+)?(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d\d)", s, re.I)
        if m:
            mies, rok = MIES[m.group(2).lower()], int(m.group(3))
            rJ = rok if mies >= 7 else rok - 1
            return najstarszy(kat, rJ)
    return None


def klucz(w):
    import unicodedata
    b = lambda x: "".join(c for c in unicodedata.normalize("NFD", x or "") if unicodedata.category(c) != "Mn").lower().strip()
    if w[4] and len(w[4]) == 10:   # nazwisko + pełna data (ta sama osoba z różnych źródeł bywa z innym zapisem imienia)
        return b(w[3]) + "|" + w[4]
    return (b(w[2]).split(" ")[0] if w[2] else "") + "|" + b(w[3]) + "|" + (w[4] or "")


def wd_wiersz(o):
    """Osoba z mlodziez_wd.json → wiersz kadry (WierszZ)."""
    imie, nazw = o.get("imie") or "", o.get("nazwisko") or ""
    n = o.get("nazwa") or ""
    if not nazw or nazw not in n:
        cz = n.split()
        imie, nazw = (" ".join(cz[:-1]), cz[-1]) if len(cz) > 1 else ("", n)
    elif not imie or imie not in n:
        imie = n.replace(nazw, "").strip()
    poz = ""
    for p in o.get("poz", []):
        for k, v in POZ_WD:
            if k in p.lower():
                poz = poz or v
    kl = [k for k in o.get("kluby", []) if not k[3] and k[0] and not re.fullmatch(r"Q\d+", k[0])]
    kl.sort(key=lambda k: k[2] or "", reverse=True)
    klub, kod = (kl[0][0], ISO_FIFA.get(kl[0][1], kl[0][1])) if kl else ("", "")
    return [0, poz, imie, nazw, o["dataUr"], klub, kod, 0, 0, -1, -1, 0]


def oczysc(kraj_kod, kadry_kraju, kat_info, zrodla_dod):
    """kadry_kraju: {kat: [wiersz]} (modyfikowane w miejscu). kat_info: {kat: (powolanie, stan)}.
    zrodla_dod: lista (wiersz, kat_zrodla_lub_None, opis) — prawdziwi zawodnicy z UEFA/Wikidanych do uzupełnień.
    Zwraca statystyki i zbiór kategorii, których kadra była przestarzała."""
    st = {"za_starzy": 0, "bez_daty": 0, "awans": 0, "wypadli": 0, "rocznik_zgodny": 0, "uzupelnieni": 0}
    istn = [k for k in KOL if k in kadry_kraju or k in kat_info]
    for k in istn:
        kadry_kraju.setdefault(k, [])
    nowe = {k: [] for k in istn}
    do_awansu = []
    przestarzale = set()
    for kat in istn:
        L = najstarszy(kat)
        ws = kadry_kraju[kat]
        if L is None:
            nowe[kat] = list(ws)
            continue
        lata = sorted(int(w[4][:4]) for w in ws if w[4])
        stara = bool(lata) and lata[len(lata) // 2] < L
        r_op = rocznik_z_opisu(*(kat_info.get(kat) or ("", "")), kat)
        for w in ws:
            if not w[3]:   # wiersz bez nazwiska (pusty szablon w źródle)
                st["wypadli"] += 1; continue
            if w[4]:
                if int(w[4][:4]) >= L:
                    nowe[kat].append(w)
                else:
                    st["za_starzy"] += 1; do_awansu.append((kat, w))
            else:
                st["bez_daty"] += 1
                if not stara and r_op is not None and r_op >= L:
                    nowe[kat].append(w[:4] + [str(r_op)] + w[5:]); st["rocznik_zgodny"] += 1
                else:
                    st["wypadli"] += 1
        if stara or sum(1 for w in ws if w[4] and int(w[4][:4]) < L) > len(ws) / 2:
            przestarzale.add(kat)
    zajete = {klucz(w) for k in istn for w in nowe[k]}
    # 1. awans przerośniętych do najbliższej starszej kategorii z miejscem
    for kat, w in do_awansu:
        rok = int(w[4][:4])
        for k2 in KOL[KOL.index(kat) + 1:]:
            if k2 not in nowe:
                continue
            L2 = najstarszy(k2)
            if k2 == "A" and SEZON - rok > 23:
                break   # do kadry A tylko świeżo po U-21; stare listy — wypadają
            if (L2 is None or rok >= L2) and len(nowe[k2]) < (26 if k2 == "A" else CEL) and klucz(w) not in zajete:
                nowe[k2].append(list(w[:9]) + [-1, -1, 0]); zajete.add(klucz(w)); st["awans"] += 1
                break
        else:
            st["wypadli"] += 1
    # 2. uzupełnienie prawdziwymi zawodnikami właściwego rocznika (UEFA, Wikidane)
    for w, kat_zr, _ in zrodla_dod:
        if not w[4] or klucz(w) in zajete:
            continue
        rok = int(w[4][:4])
        cel = None
        for k in istn:   # kategoria, której to najstarszy rocznik; brak takiej kadry → najbliższa starsza, w której się mieści
            if k != "A" and kohorta(k, rok):
                cel = k; break
        if cel is None:
            for k in istn:
                if k != "A" and najstarszy(k) <= rok:
                    cel = k; break
        if cel is None and kat_zr in nowe and kat_zr != "A" and najstarszy(kat_zr) <= rok:
            cel = kat_zr
        if cel and len(nowe[cel]) < CEL:
            nowe[cel].append(w); zajete.add(klucz(w)); st["uzupelnieni"] += 1
    POZ = ["BR", "OBR", "POM", "NAP", ""]
    for k in istn:
        if k != "A":
            nowe[k].sort(key=lambda w: (POZ.index(w[1]) if w[1] in POZ else 4, w[0] or 99))
        kadry_kraju[k] = nowe[k]
    return st, przestarzale
