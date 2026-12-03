"""Parser publicznych stron 90minut.pl (archiwum sezonów): indeks rozgrywek regionalnych województwa, tabele końcowe
lig (IV liga → klasa C, także III/II/I liga i Ekstraklasa) oraz finały Pucharu Polski na szczeblu ZPN.

Dostęp: zwykłe HTTP (strony w ISO-8859-2), bez logowania, uczciwy User-Agent, odstęp między zapytaniami, pamięć
podręczna (gzip) — przerwanie niczego nie psuje, ponowne uruchomienie korzysta z pamięci. Blokady (403/429) nie są
obchodzone: po kilku próbach strona jest pomijana i trafia do raportu pokrycia.
"""
import gzip, hashlib, html, os, re, time, urllib.error, urllib.request

B = "http://www.90minut.pl"
UA = "DziewiatkaArchiwumSezonow/1.0 (archiwum tabel do gry hobbystycznej; zapytania z opoznieniem i pamiecia podreczna)"
ODSTEP = 1.3
_ost = [0.0]
STATYSTYKA = {"siec": 0, "cache": 0, "bledy": 0}

# numeracja sezonów 90minut: 2025/26 → 107, 2024/25 → 105, … (co 2); 2026/27 → 109
def id_sezonu(rok: int) -> int:
    return 2 * rok - 3943

# id okręgu 90minut (ligireg-N.html) → województwo gry
OKREGI = {
    "dolnośląskie": 16, "kujawsko-pomorskie": 1, "lubelskie": 2, "lubuskie": 3, "łódzkie": 4, "małopolskie": 5,
    "mazowieckie": 6, "opolskie": 7, "podkarpackie": 8, "podlaskie": 9, "pomorskie": 10, "śląskie": 11,
    "świętokrzyskie": 12, "warmińsko-mazurskie": 13, "wielkopolskie": 14, "zachodniopomorskie": 15,
}
ZPN_NAZWA = {
    "dolnośląskie": "Dolnośląski ZPN", "kujawsko-pomorskie": "Kujawsko-Pomorski ZPN", "lubelskie": "Lubelski ZPN",
    "lubuskie": "Lubuski ZPN", "łódzkie": "Łódzki ZPN", "małopolskie": "Małopolski ZPN", "mazowieckie": "Mazowiecki ZPN",
    "opolskie": "Opolski ZPN", "podkarpackie": "Podkarpacki ZPN", "podlaskie": "Podlaski ZPN", "pomorskie": "Pomorski ZPN",
    "śląskie": "Śląski ZPN", "świętokrzyskie": "Świętokrzyski ZPN", "warmińsko-mazurskie": "Warmińsko-Mazurski ZPN",
    "wielkopolskie": "Wielkopolski ZPN", "zachodniopomorskie": "Zachodniopomorski ZPN",
}

# kategoria rozgrywek (bez nazw sponsorów — gra nie używa prawdziwych marek)
KATEGORIE = [
    (r"\bEkstraklasa\b", "E", "Ekstraklasa"), (r"\bIII liga\b", "3", "III liga"), (r"\bII liga\b", "2", "II liga"),
    (r"\bI liga\b", "1", "I liga"), (r"\bIV liga\b", "IV", "IV liga"), (r"\bV liga\b", "V", "V liga"),
    (r"\b(Klasa|Liga) okręgowa\b", "OKR", None), (r"\bKlasa A\b", "A", "Klasa A"), (r"\bKlasa B\b", "B", "Klasa B"),
    (r"\bKlasa C\b", "C", "Klasa C"),
]
POMIN = re.compile(r"kobiet|junior|młodzi|trampkar|orlik|żak|U-?\d|baraż|Puchar|Superpuchar|halow|futsal|oldboj|rezerw|CLJ|Centralna Liga|Młodzieżowa|seniorów 35|weteran", re.I)


def pobierz(url: str, cache: str, proby=4):
    """GET z pamięcią podręczną (gzip). Zwraca tekst (z ISO-8859-2) albo None."""
    k = hashlib.sha1(url.encode()).hexdigest()
    plik = os.path.join(cache, k[:2], k + ".html.gz")
    if os.path.exists(plik):
        STATYSTYKA["cache"] += 1
        with gzip.open(plik, "rb") as f:
            return f.read().decode("iso-8859-2", "replace")
    if os.path.exists(plik + ".brak"):
        return None
    for proba in range(proby):
        dt = time.time() - _ost[0]
        if dt < ODSTEP:
            time.sleep(ODSTEP - dt)
        _ost[0] = time.time()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "pl"})
            with urllib.request.urlopen(req, timeout=45) as r:
                b = r.read()
            STATYSTYKA["siec"] += 1
            os.makedirs(os.path.dirname(plik), exist_ok=True)
            with gzip.open(plik, "wb") as f:
                f.write(b)
            return b.decode("iso-8859-2", "replace")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                os.makedirs(os.path.dirname(plik), exist_ok=True)
                open(plik + ".brak", "w").write("404")
                return None
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(8 * (proba + 1))
                continue
            STATYSTYKA["bledy"] += 1
            print(f"  ! {e.code} {url} — pomijam (bez obchodzenia blokad)", flush=True)
            return None
        except Exception as e:
            print(f"  ! sieć {url}: {e}", flush=True)
            time.sleep(5 * (proba + 1))
    STATYSTYKA["bledy"] += 1
    return None


def txt(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()


def kategoria(tytul: str):
    """(kod, nazwa ligi bez sponsora, grupa) albo None dla rozgrywek spoza archiwum."""
    if POMIN.search(tytul):
        return None
    for wz, kod, nazwa in KATEGORIE:
        m = re.search(wz, tytul)
        if m:
            nz = nazwa or m.group(0)
            g = re.search(r"grupa:\s*(.+)$", tytul)
            return kod, nz, (g.group(1).strip() if g else "")
    return None


def indeks_woj(woj: str, rok: int, cache: str):
    """Lista lig województwa w sezonie: [{id, kod, liga, grupa, tytul}]."""
    t = pobierz(f"{B}/ligireg.php?id_sezon={id_sezonu(rok)}&id_okreg={OKREGI[woj]}", cache)
    return _lista_lig(t or "", rok)


def indeks_centralny(rok: int, cache: str):
    out = []
    t = pobierz(f"{B}/archsezon.php?id_sezon={id_sezonu(rok)}", cache) or ""
    for l in _lista_lig(t, rok):
        if l["kod"] in ("E", "1", "2"):
            out.append(l)
    t = pobierz(f"{B}/ligireg.php?poziom=4&id_sezon={id_sezonu(rok)}", cache) or ""
    for lid, gr in re.findall(r'<a href="/liga/1/liga(\d+)\.html" class="main">(I|II|III|IV)</a>', t):
        out.append({"id": int(lid), "kod": "3", "liga": "III liga", "grupa": gr, "tytul": f"III liga {rok}/{rok + 1}, grupa: {gr}"})
    widz, wyn = set(), []
    for l in out:
        if l["id"] not in widz:
            widz.add(l["id"]); wyn.append(l)
    return wyn


def _lista_lig(t: str, rok: int):
    sez = f"{rok}/{rok + 1}"
    out, widz = [], set()
    for lid, tyt in re.findall(r'href="/liga/1/liga(\d+)\.html"[^>]*class="main"[^>]*>([^<]+)<', t):
        tyt = txt(tyt)
        if sez not in tyt or lid in widz:
            continue
        k = kategoria(tyt)
        if not k:
            continue
        widz.add(lid)
        out.append({"id": int(lid), "kod": k[0], "liga": k[1], "grupa": k[2], "tytul": tyt})
    return out


_KOLOR = re.compile(r'<tr align="center" bgcolor="(#\w+)">\s*<td><b>(\d+)\.</b></td>(.*?)</tr>', re.S)


def tabela(lid: int, cache: str):
    """Tabela końcowa: [{poz, nazwa, id, m, pkt, z, r, p, bz, bs, kolor}] (pierwsza tabela strony = RAZEM)."""
    t = pobierz(f"{B}/liga/1/liga{lid}.html", cache)
    if not t:
        return None
    a = t.find("POCZĄTEK TABELI")
    b = t.find("KONIEC TABELI", a)
    if a < 0 or b < 0:
        return []
    seg = t[a:b]
    wiersze = []
    for kolor, poz, reszta in _KOLOR.findall(seg):
        tds = re.findall(r"<td[^>]*>(.*?)</td>", reszta, re.S)
        if len(tds) < 7:
            continue
        nm = re.search(r'id_klub=(\d+)[^"]*"[^>]*>([^<]+)</a>', tds[0])
        nazwa = txt(nm.group(2)) if nm else txt(tds[0])
        liczby = [txt(x) for x in tds[1:7]]
        def n(x):
            m = re.search(r"-?\d+", x)
            return int(m.group(0)) if m else None
        br = re.match(r"(\d+)\s*-\s*(\d+)", liczby[5])
        wiersze.append({"poz": int(poz), "nazwa": nazwa, "id": int(nm.group(1)) if nm else None,
                        "m": n(liczby[0]), "pkt": n(liczby[1]), "z": n(liczby[2]), "r": n(liczby[3]), "p": n(liczby[4]),
                        "bz": int(br.group(1)) if br else None, "bs": int(br.group(2)) if br else None, "kolor": kolor.upper()})
    return wiersze


def puchary_woj(woj: str, rok: int, cache: str):
    """Finał Pucharu Polski na szczeblu ZPN (nie podokręgów): {id, nazwa, zwyciezca, finalista, wynik} albo None."""
    t = pobierz(f"{B}/polcups.php?id_sezon={id_sezonu(rok)}", cache) or ""
    zpn = ZPN_NAZWA[woj]
    sez = f"{rok}/{rok + 1}"
    for lid, tyt in re.findall(r'href="/liga/1/liga(\d+)\.html"[^>]*class="main"[^>]*>([^<]+)<', t):
        tyt = txt(tyt)
        if sez in tyt and re.search(rf"grupa:\s*{re.escape(zpn)}\s*$", tyt) and "Puchar Polski" in tyt:
            f = final(int(lid), cache)
            return {"id": int(lid), "nazwa": f"Puchar Polski {sez} — {zpn}", **(f or {})}
    return None


def final(lid: int, cache: str):
    t = pobierz(f"{B}/liga/1/liga{lid}.html", cache)
    if not t:
        return None
    j = max(t.rfind("<u>Finał"), t.rfind("<u>FINAŁ"))
    if j < 0:
        return None
    seg = t[j:j + 3000]
    m = re.search(r'<td nowrap valign="top" width="180">(.*?)</td>\s*<td[^>]*><b>([^<]*)</b></td>\s*<td nowrap valign="top" width="180">(.*?)</td>', seg, re.S)
    if not m:
        return None
    a, wynik, b = m.group(1), txt(m.group(2)), m.group(3)
    ua, ub = "<u>" in a, "<u>" in b
    na, nb = txt(a), txt(b)
    if not (ua or ub):  # bez podkreślenia: rozstrzyga wynik (bez karnych)
        w = re.match(r"(\d+)-(\d+)$", wynik)
        if not w or w.group(1) == w.group(2):
            return {"wynik": wynik, "druzyny": [na, nb]}
        ua = int(w.group(1)) > int(w.group(2))
    koniec = seg.find("</table>", m.end())
    reszta = seg[m.end():koniec if koniec > 0 else None]
    karne = re.search(r"<b>\s*k\.\s*(\d+)\s*-\s*(\d+)\s*</b>", reszta)
    dogr = re.search(r"po dogr|pd\.|dogrywce", reszta)
    odwr = lambda x: "-".join(reversed(x.split("-"))) if re.fullmatch(r"\d+-\d+", x) else x
    w = wynik if ua else odwr(wynik)  # wynik z perspektywy zdobywcy
    if karne:
        w += f", k. {karne.group(1)}-{karne.group(2)}" if ua else f", k. {karne.group(2)}-{karne.group(1)}"
    elif dogr:
        w += " po dogr."
    return {"zwyciezca": na if ua else nb, "finalista": nb if ua else na, "wynik": w, "wynikZrodlo": f"{na} {wynik} {nb}"}
