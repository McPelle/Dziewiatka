"""Polskie opisy ostatniego powołania kadr zagranicznych (pole `powolanie`) z angielskiego zdania z Wikipedii
(„The following players were called up for the … matches against X and Y on 12 and 15 November 2026”).
Tłumaczenie szablonami: rodzaj (mecze towarzyskie / rozgrywki / turniej / zgrupowanie / szeroka kadra),
nazwa rozgrywek (słownik), rywale (polskie nazwy krajów), daty (polskie miesiące). Gdy czegoś nie da się
przetłumaczyć — ten element pomijamy (żadnego angielskiego w grze). Test: python3 -I powolania.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kraje_rz import kraje

MIES = {"January": "stycznia", "February": "lutego", "March": "marca", "April": "kwietnia", "May": "maja", "June": "czerwca", "July": "lipca",
        "August": "sierpnia", "September": "września", "October": "października", "November": "listopada", "December": "grudnia"}
MIES_M = {"January": "styczeń", "February": "luty", "March": "marzec", "April": "kwiecień", "May": "maj", "June": "czerwiec", "July": "lipiec",
          "August": "sierpień", "September": "wrzesień", "October": "październik", "November": "listopad", "December": "grudzień"}
ALIAS = {"Bosnia": "Bośnia i Hercegowina", "Turkiye": "Turcja", "Türkiye": "Turcja", "Turkey": "Turcja", "Czechia": "Czechy", "Czech Republic": "Czechy",
         "Ivory Coast": "Wybrzeże Kości Słoniowej", "Côte d'Ivoire": "Wybrzeże Kości Słoniowej", "DR Congo": "DR Konga", "Congo DR": "DR Konga",
         "Congo": "Kongo", "USA": "USA", "United States": "USA", "Korea Republic": "Korea Południowa", "South Korea": "Korea Południowa",
         "North Korea": "Korea Północna", "Korea DPR": "Korea Północna", "Republic of Ireland": "Irlandia", "Ireland": "Irlandia", "Cape Verde": "Republika Zielonego Przylądka",
         "Guadeloupe": "Gwadelupa", "Martinique": "Martynika", "French Guiana": "Gujana Francuska", "Saint Martin": "Saint-Martin", "Sint Maarten": "Sint Maarten",
         "Bonaire": "Bonaire", "Réunion": "Reunion", "Mayotte": "Majotta", "Zanzibar": "Zanzibar", "Kiribati": "Kiribati", "Tuvalu": "Tuvalu",
         "Iran": "Iran", "IR Iran": "Iran", "China PR": "Chiny", "China": "Chiny", "Chinese Taipei": "Tajwan", "Eswatini": "Eswatini", "Swaziland": "Eswatini",
         "Macedonia": "Macedonia Północna", "Kyrgyz Republic": "Kirgistan", "Vietnam": "Wietnam", "Syria": "Syria", "Palestine": "Palestyna",
         "Gambia": "Gambia", "The Gambia": "Gambia", "São Tomé": "Wyspy Świętego Tomasza i Książęca", "Brunei": "Brunei", "Timor-Leste": "Timor Wschodni",
         "East Timor": "Timor Wschodni", "UAE": "Zjednoczone Emiraty Arabskie", "Hong Kong": "Hongkong", "Macau": "Makau", "Russia": "Rosja", "Curacao": "Curaçao"}
NAZWY = dict(ALIAS)
for k in kraje():
    NAZWY.setdefault(k["en"], k["pl"])
NAZWY_RE = re.compile(r"\b(" + "|".join(sorted(map(re.escape, NAZWY), key=len, reverse=True)) + r")\b(?:\s*(?:U-?\d\d|Under-\d\d|U\d\d))?(\s*\(twice\))?")

# rozgrywki: (regex, nazwa po polsku — mianownik); kolejność: najpierw bardziej szczegółowe
ROZ = [
    (r"UEFA Nations League\s*([A-D])?", lambda m: "Liga Narodów UEFA" + (f" (dywizja {m.group(1)})" if m.group(1) else "")),
    (r"CONCACAF Nations League\s*(A|B|C|Play-in)?", lambda m: "Liga Narodów CONCACAF" + ({"Play-in": " (baraż)"}.get(m.group(1) or "", f" (dywizja {m.group(1)})" if m.group(1) else ""))),
    (r"FIFA (U-?\d\d) World Cup", lambda m: "mistrzostwa świata " + m.group(1).replace("U", "U-").replace("--", "-")),
    (r"(?:FIFA )?World Cup", "mistrzostwa świata"),
    (r"(?:UEFA )?European (?:Under-|U-?)(\d\d) Championship|Under-(\d\d) Euro|(?:UEFA )?Euro U-?(\d\d)|Under (\d\d) Elite League", lambda m: ("Liga Elitarna U-" if "Elite" in m.group(0) else "mistrzostwa Europy U-") + next(g for g in m.groups() if g)),
    (r"UEFA Euro|European [Cc]hampionship", "mistrzostwa Europy"),
    (r"(U-?\d\d) Africa Cup of Nations", lambda m: "Puchar Narodów Afryki " + re.sub(r"U-?", "U-", m.group(1))),
    (r"Africa(?:n)? Cup of Nations", "Puchar Narodów Afryki"),
    (r"African Nations Championship", "mistrzostwa Afryki (CHAN)"),
    (r"AFC (U-?\d\d) Asian Cup", lambda m: "Puchar Azji " + re.sub(r"U-?", "U-", m.group(1))),
    (r"(?:AFC )?Asian Cup", "Puchar Azji"),
    (r"Asian Games", "igrzyska azjatyckie"),
    (r"South American (U-?\d\d) Championship|Sudamericano (U-?\d\d)", lambda m: "mistrzostwa Ameryki Południowej " + re.sub(r"U-?", "U-", m.group(1) or m.group(2))),
    (r"Copa Am[ée]rica", "Copa América"),
    (r"CONCACAF (U-?\d\d) Championship", lambda m: "mistrzostwa CONCACAF " + re.sub(r"U-?", "U-", m.group(1))),
    (r"(?:CONCACAF )?Gold Cup", "Złoty Puchar CONCACAF"),
    (r"OFC (U-?\d\d) (?:Championship|Men's Championship)", lambda m: "mistrzostwa Oceanii " + re.sub(r"U-?", "U-", m.group(1))),
    (r"OFC Nations Cup", "Puchar Narodów Oceanii"),
    (r"Olympic|Olympics", "turniej olimpijski"),
    (r"Pacific Games", "Igrzyska Pacyfiku"),
    (r"Arab Cup", "Puchar Arabski"), (r"Gulf Cup", "Puchar Zatoki Perskiej"),
    (r"EAFF E-1", "mistrzostwa Azji Wschodniej (EAFF)"),
    (r"Maurice Revello Tournament|Toulon Tournament", "turniej im. Maurice'a Revello"),
    (r"FIFA Series", "turniej FIFA Series"),
    (r"Victory Shield", "turniej Victory Shield"), (r"Tournament of Four|Dörtlü Turnuva", "turniej czterech drużyn"),
    (r"\b(COSAFA|CECAFA|UNAF|WAFF|SAFF|AFF|CAFA|CFU|UNCAF|WAFU|CEMAC|CJSOI|ASEAN)\b[^.,;]*?(U-?\d\d)?\s*(?:Championship|Cup|Tournament|Youth Championship|Qualifiers|games)?",
     lambda m: f"turniej {m.group(1)}" + (" " + re.sub(r"U-?", "U-", m.group(2)) if m.group(2) else "")),
    (r"(?:\b[A-Z][\w'’-]+ )+(?:International )?(?:Football )?(?:Tournament|Cup)", "turniej międzynarodowy"),
]


def _rok(t, m0):
    """Rok/sezon tuż przed nazwą rozgrywek (2026–27 → 2026/27) albo tuż po."""
    przed = re.search(r"(\d{4})(?:[–-](\d{2,4}))?\s*$", t[:m0.start()].rstrip())
    if przed and m0.start() - przed.end() < 3:
        return przed.group(1) + (f"/{przed.group(2)[-2:]}" if przed.group(2) else "")
    po = re.match(r"\s*(\d{4})\b", t[m0.end():])
    return po.group(1) if po else ""


def rozgrywki(t):
    out = []
    for wz, pl in ROZ:
        for m in re.finditer(wz, t):
            if any(a < m.end() and m.start() < b for a, b, _ in out):
                continue
            n = pl(m) if callable(pl) else pl
            rok = _rok(t, m)
            kwal = re.match(r"\s*(?:\d{4}\s*)?(?:Group [A-L]\s*)?(?:elite round\s*)?(qualif\w*|qualifiers|preliminary)", t[m.end():], re.I) or re.search(r"qualif\w*\s*$", t[:m.start()], re.I)
            runda = re.match(r"[^.;]{0,40}?\b(elite round|first round|Round (\d)|Group ([A-L]))", t[m.end():], re.I)
            n += f" {rok}" if rok else ""
            dop = (["eliminacje"] if kwal else []) + ([{"elite round": "runda elitarna", "first round": "1. runda"}.get(runda.group(1).lower(), f"{runda.group(2)}. runda" if runda.group(2) else f"grupa {runda.group(3)}")] if runda else [])
            if dop:
                n += " (" + ", ".join(dop) + ")"
            out.append((m.start(), m.end(), n))
    return [n for _, _, n in sorted(out)]


def rywale(t):
    i = t.find("against")
    if i < 0:
        return []
    seg = re.sub(r"\b(?:in|at) [A-Z][\w-]+(?: [A-Z][\w-]+)*, [A-Z][\w ]+", "", t[i + 7:])   # „in Valencia, Spain” — miejsce, nie rywal
    out = []
    for m in NAZWY_RE.finditer(seg):
        # pomiń „in San Marino” (miejsce rozgrywania), „by coach …”
        if re.search(r"\b(?:in|at|held in|by)\s+$", seg[:m.start()]):
            continue
        n = NAZWY[m.group(1)] + (" (dwukrotnie)" if m.group(2) else "")
        if n not in out:
            out.append(n)
    return out


_DZ = r"\d{1,2}(?:st|nd|rd|th)?"
_MS = "|".join(MIES)


def daty(t):
    """Fragment z datami → po polsku („11, 14 i 17 listopada 2026”, „25 lipca – 9 sierpnia 2026”, „listopad 2026”)."""
    t = re.sub(r"\bbetween (" + _DZ + r"(?: (?:" + _MS + r"))?(?: \d{4})?) and ", r"between \1 – ", t)
    m = re.search(r"\b(" + _MS + r")\s*(?:-|–|/|and)\s*(" + _MS + r")\s+(\d{4})", t)
    if m and not re.search(r"\d\s+(?:" + _MS + ")", t):
        return f"{MIES_M[m.group(1)]}–{MIES_M[m.group(2)]} {m.group(3)}"
    t = re.sub(r"(" + _MS + r") (\d{1,2})\b(?!\s*,?\s*\d{4})", r"\2 \1", t)            # „November 12 and 15” → „12 November and 15”? (amerykański zapis)
    m = re.search(r"((?:" + _DZ + r"(?:\s+(?:" + _MS + r"))?(?:\s+\d{4})?\s*(?:,|and|to|–|-|&)\s*)*" + _DZ + r"\s+(?:" + _MS + r")(?:\s+\d{4})?)", t)
    if m:
        s = m.group(1)
        s = re.sub(r"(\d)(?:st|nd|rd|th)\b", r"\1", s)
        s = re.sub(r"\s*\band\b\s*", " i ", s)
        s = re.sub(r"\s*\bto\b\s*|\s*[–-]\s*", " – ", s)
        s = re.sub(r"\s*&\s*", " i ", s)
        for a, b in MIES.items():
            s = re.sub(r"\b%s\b" % a, b, s)
        rok = re.search(r"\d{4}", s)
        if not rok:
            po = re.match(r"\s*,?\s*(\d{4})", t[m.end():])
            if po:
                s += " " + po.group(1)
        return re.sub(r"\s+", " ", s).strip(" ,")
    m = re.search(r"\b(?:in )?(" + _MS + r")\s+(\d{4})", t)
    if m:
        return f"{MIES_M[m.group(1)]} {m.group(2)}"
    return ""


def lista(x):
    return x[0] if len(x) == 1 else ", ".join(x[:-1]) + " i " + x[-1]


def powolanie_pl(t):
    if not t:
        return t
    t = re.sub(r"\[https?://\S*|\{\{cite.*|https?://\S+", "", t).strip()
    t = re.sub(r"\s*Caps and goals.*$", "", t)
    roz, ryw, dt = rozgrywki(t), rywale(t), daty(t)
    tow = re.search(r"\bfriendl\w*|\bfriendy\b", t, re.I)
    obóz = re.search(r"training camp|summer camp|\bcamp\b", t, re.I)
    szeroka = re.search(r"preliminary|provisional", t, re.I)
    tour = re.search(r"\btour\b", t, re.I)
    czesci = []
    if tow:
        czesci.append("mecz towarzyski" if re.search(r"\bfriendly (?:match|game)\b(?! and)|\bfriendly against\b|\bas friendly\b", t, re.I) and len(ryw) <= 1 and not re.search(r"matches|friendlies|games", t, re.I) else "mecze towarzyskie")
    czesci += [r for r in roz if r not in czesci]
    if obóz:
        czesci.append("zgrupowanie szkoleniowe")
    if tour and not czesci:
        czesci.append("tournée")
    if not czesci:
        czesci.append("mecze reprezentacji" if ryw else "ostatnie powołanie")
    s = ("Szeroka kadra: " if szeroka else "Powołanie: ") + lista(czesci)
    if ryw:
        s += " — rywale: " + lista(ryw)
    if dt:
        s += f" ({dt})"
    return s + "."


if __name__ == "__main__":
    import json
    from wspolne import B
    P = json.load(open(f"{B}/parsed.json"))
    v = sorted({d.get("powolanie") for k in P.values() for d in k["kat"].values() if d.get("powolanie")})
    ang = re.compile(r"\b(the|and|for|against|on|players|called|matches|between|qualification|Championship|Cup|League|round|respectively|in|of)\b")
    zle = 0
    for x in v:
        p = powolanie_pl(x)
        if ang.search(p):
            zle += 1
        if "-v" in sys.argv or ang.search(p):
            print(x[:200], "\n   →", p)
    print(f"opisów: {len(v)} · z angielskimi słowami: {zle}")
    sys.exit(1 if zle else 0)
