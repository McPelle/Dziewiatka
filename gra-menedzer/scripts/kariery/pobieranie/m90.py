"""90minut.pl: kadry klubów (2026/27), strony kariery (kariera.php) i występów w sezonie (wystepy.php).

Strona kariery: wiersze „sezon (runda j/w) — klub (kraj, juniorzy/ME/rezerwy) — mecze — bramki” (mecze i bramki 90minut
podaje dla najwyższych lig; dla pozostałych pola są puste). Strona występów sezonu: każdy mecz (rozgrywki, gospodarze,
wynik, goście, minuty, kartki, gole) + podsumowanie per drużyna i rozgrywki — z niej liczymy mecze/gole w I i II lidze,
a bramkarzom czyste konta (pełny mecz bez straconego gola).
Serwis działa tylko po HTTP. Odstęp 1,6 s, pamięć podręczna (siec.py).
"""
from __future__ import annotations

import html, re, unicodedata, urllib.parse
from difflib import SequenceMatcher

import siec

BAZA = "http://www.90minut.pl"
SEZON_90 = 109  # 2026/27 w numeracji 90minut (id_sezon nieparzyste: 77 = 2010/11, +2 na sezon)
ROZGRYWKI = {1: 14675, 2: 14676, 3: 14677}  # Ekstraklasa, I liga, II liga 2026/27
MIESIACE = {"stycznia": 1, "lutego": 2, "marca": 3, "kwietnia": 4, "maja": 5, "czerwca": 6, "lipca": 7,
            "sierpnia": 8, "września": 9, "października": 10, "listopada": 11, "grudnia": 12}
ALIASY = {
    "Bruk-Bet Termalica Nieciecza": ["Bruk-Bet Termalica Nieciecza", "Termalica Bruk-Bet Nieciecza"],
    "Podbeskidzie Bielsko-Biała": ["Podbeskidzie Bielsko-Biała"],
    "Śląsk II Wrocław": ["Śląsk II Wrocław", "Śląsk Wrocław II"],
    "Legia II Warszawa": ["Legia II Warszawa", "Legia Warszawa II"],
    "Resovia": ["Resovia", "Resovia Rzeszów"],
    "Pogoń Grodzisk Mazowiecki": ["Pogoń Grodzisk Mazowiecki", "Pogoń Grodzisk Maz."],
}


def rok_sezonu_90(id_sezon: int) -> int:
    return 2010 + (id_sezon - 77) // 2


def get(sciezka: str, post: bytes | None = None) -> str:
    return siec.pobierz(BAZA + sciezka, post=post, kodowanie="iso-8859-2") or ""


def norm(s: str) -> str:
    s = (s or "").replace("ł", "l").replace("Ł", "L").replace("ø", "o").replace("đ", "d").replace("ß", "ss")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return " ".join(re.sub(r"[^a-z ]", " ", s).split())


def podobne(a: str, b: str) -> float:
    na, nb = norm(a), norm(b)
    if not na or not nb:
        return 0.0
    r1 = SequenceMatcher(None, na, nb).ratio()
    ta, tb = na.split(), nb.split()
    wsp = set(ta[1:] + ta[-1:]) & set(tb[1:] + tb[-1:])
    return max(r1, 0.9 if wsp else 0.0)


def txt(h: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", h))).strip()


# ───────────── kluby i kadry ─────────────

def id_klubow() -> dict[str, str]:
    mapa: dict[str, str] = {}
    for rid in ROZGRYWKI.values():
        h = get(f"/skarb.php?id_rozgrywki={rid}")
        for kid, nazwa in re.findall(r'skarb\.php\?id_sezon=\d+&id_klub=(\d+)" class="main"><img[^>]*alt="([^"]+)"', h):
            mapa.setdefault(html.unescape(nazwa), kid)
    return mapa


def znajdz_klub(nazwa: str, mapa: dict[str, str]) -> str | None:
    for k in ALIASY.get(nazwa, [nazwa]):
        if k in mapa:
            return mapa[k]
    if not mapa:
        return None
    najl = max(mapa, key=lambda n: SequenceMatcher(None, norm(n), norm(nazwa)).ratio())
    return mapa[najl] if SequenceMatcher(None, norm(najl), norm(nazwa)).ratio() >= 0.85 else None


def kadra(kid: str) -> list[dict]:
    """Zawodnicy z kadr jesień+wiosna 2026/27 i wiosny 2025/26: id, imię i nazwisko, data ur. (DD.MM.RR)."""
    out, widz = [], set()
    for sciezka in (f"/kadra.php?id_sezon={SEZON_90}&jesien=1&id_klub={kid}", f"/kadra.php?id_sezon={SEZON_90}&wiosna=1&id_klub={kid}"):
        h = get(sciezka)
        for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h, re.S):
            m = re.search(r'href="/kariera\.php\?id=(\d+)"[^>]*>(.*?)</a>', row, re.S)
            if not m or m.group(1) in widz:
                continue
            widz.add(m.group(1))
            d = re.search(r"(\d{2})\.(\d{2})\.(\d{2})\b", txt(row))
            out.append({"id": m.group(1), "nazwa": txt(m.group(2)), "dob": d.group(0) if d else ""})
    return out


def szukaj(fraza: str) -> list[tuple[str, str]] | None:
    try:
        b = fraza.encode("iso-8859-2")
    except UnicodeEncodeError:
        b = norm(fraza).encode()
    body = b"tekst=" + urllib.parse.quote_from_bytes(b).encode() + b"&submit=zawodnik"
    h = get("/szukaj.php", post=body)
    if "więcej niż 100 rezultatów" in h:
        return None
    return [(i, txt(n)) for i, n in re.findall(r'kariera\.php\?id=(\d+)"[^>]*>(.*?)</a>', h, re.S)]


# ───────────── strona kariery ─────────────

def kariera(pid: str) -> dict | None:
    h = get(f"/kariera.php?id={pid}")
    if not h or "Data urodzenia" not in h:
        return None
    t = txt(h)
    wyn: dict = {"id": pid}
    m = re.search(r"Imię (.+?) Nazwisko (.+?) (?:Przydomek|Kraj)", t)
    if m:
        wyn["imie"], wyn["nazwisko"] = m.group(1).strip(), m.group(2).strip()
    d = re.search(r"Data urodzenia (\d{1,2}) (\w+) (\d{4})", t)
    if d and d.group(2) in MIESIACE:
        wyn["dob"] = f"{int(d.group(1)):02d}.{MIESIACE[d.group(2)]:02d}.{d.group(3)}"
    p = re.search(r"Pozycja (bramkarz|obrońca|pomocnik|napastnik)", t)
    wyn["bramkarz"] = bool(p and p.group(1) == "bramkarz")
    wiersze = []
    i = h.find('color="#FFFFFF">sezon')
    j = h.find("</table>", i)
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h[i:j], re.S)[1:]:
        tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(tds) < 4:
            continue
        sez = txt(tds[0])
        if sez.startswith("liga polska") or sez.startswith("razem"):
            continue
        ms = re.match(r"(\d{4})/(\d{2})(?: \((j|w)\))?", sez)
        kraj = re.search(r'<img[^>]*title="([^"]*)"', tds[1])
        kl = re.search(r'id_klub=(\d+)[^"]*"[^>]*>(.*?)</a>', tds[1], re.S)
        nazwa = txt(kl.group(2)) if kl else txt(tds[1])
        dop = re.search(r"\(\s*(juniorzy|ME|rezerwy|PE)\s*\)\s*$", nazwa)
        if dop:
            nazwa = nazwa[: dop.start()].strip()
        mecze, gole = txt(tds[2]), txt(tds[3])
        wiersze.append({
            "rok": int(ms.group(1)) if ms else None, "runda": ms.group(3) if ms else None,
            "klub": nazwa, "kid": kl.group(1) if kl else None, "kraj": kraj.group(1) if kraj else "",
            "dop": dop.group(1) if dop else "",
            "m": int(mecze) if mecze.isdigit() else None, "g": int(gole) if gole.isdigit() else None,
        })
    wyn["wiersze"] = wiersze
    wyn["sezony_wyst"] = sorted({int(x) for x in re.findall(r"wystepy\.php\?id=%s&id_sezon=(\d+)" % pid, h)})
    return wyn


# ───────────── występy w sezonie ─────────────

def wystepy(pid: str, id_sezon: int, bramkarz: bool) -> dict | None:
    """{druzyna: {rozgrywki: [mecze, gole, czyste_konta]}} — liczone z listy meczów sezonu."""
    h = get(f"/wystepy.php?id={pid}&id_sezon={id_sezon}")
    if not h:
        return None
    i = h.find('color="#FFFFFF">rozgrywki')
    if i < 0:
        return {}
    j = h.find("</table>", i)
    wyn: dict = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", h[i:j], re.S):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", row, re.S)
        if len(tds) < 9:
            continue
        minuty = txt(tds[6])
        if not re.match(r"\d+-\d+", minuty):
            continue  # nie zagrał (ławka) — nie liczymy
        rozg = txt(tds[1]).split(",")[0].strip()
        dom_nasz = "<u>" in tds[2]
        druz = txt(tds[2] if dom_nasz else tds[4])
        w = re.match(r"(\d+)-(\d+)", txt(tds[3]))
        gole = tds[8].count("goal.gif")
        e = wyn.setdefault(druz, {}).setdefault(rozg, [0, 0, 0])
        e[0] += 1
        e[1] += gole
        if bramkarz and w:
            stracone = int(w.group(2)) if dom_nasz else int(w.group(1))
            od, do = (int(x) for x in minuty.split("-")[:2])
            if stracone == 0 and od <= 1 and do >= 90:
                e[2] += 1
    return wyn
