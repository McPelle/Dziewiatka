#!/usr/bin/env python3
"""
Prawdziwy wzrost i waga zawodników I i II ligi (kadry z assets/rostery-pelne.json).

Źródło: 90minut.pl — strona kariery zawodnika (kariera.php?id=…), wiersz „Wzrost / waga”.
Kadry klubów: kadra.php (runda jesienna i wiosenna bieżącego sezonu), id klubów ze „Skarbu”
I i II ligi (skarb.php?id_rozgrywki=…).

Zasady (wspólne dla budowy-realnej):
  * tylko publiczne strony dostępne zwykłym HTTP bez JS/logowania/captcha; uczciwy User-Agent,
    odstęp między zapytaniami (domyślnie 2 s), pamięć podręczna w scripts/budowa-realna/.cache/
    (gitignorowana) — ponowne uruchomienie nie obciąża serwisu;
  * dopasowanie zawodnika: TEN SAM KLUB + TA SAMA DATA URODZENIA + zbliżone imię/nazwisko
    (transliteracja). Wpis trafia do wyniku tylko przy jednoznacznym dopasowaniu;
  * brak pola = brak danych (gra generuje z DNA). Nic nie zgadujemy.

Uruchomienie (z katalogu gra-menedzer):
  python3 scripts/budowa-realna/ligi-90minut.py            # pobiera (z pamięcią podręczną) i zapisuje
                                                           # assets/budowa-realna/i-liga.json, ii-liga.json
  python3 scripts/budowa-realna/ligi-90minut.py --odswiez  # ignoruje pamięć podręczną kadr (nowe transfery)
  python3 scripts/budowa-realna/ligi-90minut.py --klub="Odra Opole"   # tylko jeden klub (test)
  --bez-uzupelnien  bez drugiej rundy (wyszukiwarka 90minut + Wikipedia przez ekstraklasa.py)
  --bez-wiki        druga runda bez Wikipedii
Raport pokrycia: scripts/budowa-realna/.cache/raport-ligi.txt (i na stdout).
"""
import hashlib, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, urllib.error
from difflib import SequenceMatcher

KAT = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.abspath(os.path.join(KAT, "..", ".."))
CACHE = os.path.join(KAT, ".cache", "90minut")
ROSTERY = os.path.join(GRA, "assets", "rostery-pelne.json")
KLUBY_TS = os.path.join(GRA, "src", "data", "kluby.ts")
WYJ = os.path.join(GRA, "assets", "budowa-realna")
BAZA = "http://www.90minut.pl"  # serwis działa tylko po HTTP
UA = "Dziewiatka-dane/1.0 (prywatny projekt gry menedzerskiej; pobieranie jednorazowe z pamiecia podreczna)"
ODSTEP = 2.0
SEZON = 109  # 2026/2027 w numeracji 90minut
ROZGRYWKI = {2: 14676, 3: 14677}  # I liga, II liga 2026/27
ROZGRYWKI_INNE = [14675]  # Ekstraklasa — gdyby klub z gry grał realnie wyżej
PLIK_WYJ = {2: "i-liga.json", 3: "ii-liga.json"}

# nazwa w grze → nazwa (lub fragment) w 90minut, gdy się różnią
ALIASY = {
    "Bruk-Bet Termalica Nieciecza": ["Bruk-Bet Termalica Nieciecza", "Termalica"],
    "Podbeskidzie Bielsko-Biała": ["Podbeskidzie"],
    "Śląsk II Wrocław": ["Śląsk II Wrocław", "Śląsk Wrocław II"],
    "Legia II Warszawa": ["Legia II Warszawa", "Legia Warszawa II"],
    "Resovia": ["Resovia", "Resovia Rzeszów"],
    "Sokół Kleczew": ["Sokół Kleczew"],
    "Pogoń Grodzisk Mazowiecki": ["Pogoń Grodzisk Mazowiecki", "Pogoń Grodzisk Maz."],
}

ODSWIEZ = "--odswiez" in sys.argv
UZUPELNIJ = "--bez-uzupelnien" not in sys.argv
BEZ_WIKI = "--bez-wiki" in sys.argv
_eks = []
sys.path.insert(0, KAT)
from kluby_ligi import ZRODLA as ZRODLA_KLUBOW  # noqa: E402  oficjalne strony klubów (i jedna strona kibiców)


def ekstraklasa_mod():
    """Moduł agenta Ekstraklasy (ekstraklasa.py): wyszukiwarka 90minut + Wikipedia — używamy go do uzupełnień."""
    if not _eks:
        sys.path.insert(0, KAT)
        import ekstraklasa  # noqa: E402  (z tego samego katalogu; ma własny cache w scripts/budowa-realna/cache/)
        _eks.append(ekstraklasa)
    return _eks[0]


def uzupelnij(r, klub, szukaj_90):
    """Druga runda dla zawodnika bez danych: wyszukiwarka 90minut (tylko gdy nie było go w kadrze sezonu)
    + Wikipedia z wcześniej pobranej paczki (WIKI). Każdy kandydat po zgodnej dacie urodzenia i nazwisku."""
    e = ekstraklasa_mod()
    d = e.data_z(r[3]) if r[3] else None
    if not d:
        return []
    z = {"imie": r[0], "nazwisko": r[1], "data": d, "dataTxt": r[3], "wzrostGra": r[9] or None, "klub": klub,
         "klucz": f"{r[0]} {r[1]}|{r[3]}", "kand": []}
    if szukaj_90:
        e.zrodlo_90minut(z)
    for jez in ("pl", "en"):
        for tytul, tx in WIKI.get((jez, f"{r[0]} {r[1]}"), []):
            if e._wiki_data(tx, jez) != d or not e.pasuje_nazwisko(z, tytul):
                continue
            w, k = e._wiki_budowa(tx, jez)
            url = f"https://{jez}.wikipedia.org/wiki/" + urllib.parse.quote(tytul.replace(" ", "_"))
            e.przypisz([z], d, tytul, w, k, url, "wiki-" + jez)
            break
    return z["kand"]


WIKI: dict = {}


def wiki_paczka(nazwiska):
    """Wikipedia pl/en: artykuły o DOKŁADNYCH tytułach „Imię Nazwisko” i „Imię Nazwisko (piłkarz)” /
    „(footballer)” — po 50 tytułów w jednym zapytaniu API (zamiast wyszukiwania per zawodnik; szanuje limity)."""
    if BEZ_WIKI or not nazwiska:
        return
    e = ekstraklasa_mod()
    for jez, dop in (("pl", " (piłkarz)"), ("en", " (footballer)")):
        tyt = {}
        for n in nazwiska:
            for t in (n, n + dop):
                tyt[t] = n
        lista = sorted(tyt)
        for i in range(0, len(lista), 50):
            r = e.wiki_api(jez, {"action": "query", "prop": "revisions", "rvprop": "content", "rvslots": "main",
                                 "titles": "|".join(lista[i:i + 50]), "redirects": "1"})
            if not r:
                continue
            q = r.get("query", {})
            mapa = {t: t for t in lista[i:i + 50]}
            for x in q.get("normalized", []):
                mapa[x["to"]] = mapa.get(x["from"], x["from"])
            for x in q.get("redirects", []):
                mapa[x["to"]] = mapa.get(x["from"], x["from"])
            for pg in q.get("pages", []):
                try:
                    tx = pg["revisions"][0]["slots"]["main"]["content"]
                except (KeyError, IndexError, TypeError):
                    continue
                zrodlowy = mapa.get(pg["title"], pg["title"])
                n = tyt.get(zrodlowy)
                if n:
                    WIKI.setdefault((jez, n), []).append((pg["title"], tx))
TYLKO = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--klub=")), None)
_ostatni = [0.0]


def pobierz(sciezka, trwale=True):
    """GET z pamięcią podręczną. trwale=False → odświeżane przy --odswiez."""
    os.makedirs(CACHE, exist_ok=True)
    plik = os.path.join(CACHE, hashlib.sha1(sciezka.encode()).hexdigest()[:20] + ".html")
    if os.path.exists(plik) and (trwale or not ODSWIEZ):
        return open(plik, encoding="utf-8").read()
    czekaj = ODSTEP - (time.time() - _ostatni[0])
    if czekaj > 0:
        time.sleep(czekaj)
    req = urllib.request.Request(BAZA + sciezka, headers={"User-Agent": UA})
    for proba in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                tekst = r.read().decode("iso-8859-2", errors="replace")
            break
        except urllib.error.HTTPError as e:
            _ostatni[0] = time.time()
            if e.code in (403, 429, 503):
                print(f"  blokada/limit {e.code} dla {sciezka} — pomijam", file=sys.stderr)
                return ""
            if proba == 2:
                return ""
        except Exception as e:
            if proba == 2:
                print(f"  błąd {e} dla {sciezka}", file=sys.stderr)
                return ""
            time.sleep(5)
    _ostatni[0] = time.time()
    with open(plik, "w", encoding="utf-8") as f:
        f.write(tekst)
    return tekst


def norm(s):
    s = s.replace("ł", "l").replace("Ł", "L").replace("ø", "o").replace("đ", "d").replace("ß", "ss")
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r"[^a-z ]", " ", s).split()


def translit(t):
    """Ujednolica popularne warianty transliteracji (polska vs angielska)."""
    t = " ".join(t)
    for a, b in [("szcz", "shch"), ("sz", "sh"), ("cz", "ch"), ("w", "v"), ("j", "y"), ("kh", "ch"),
                 ("ij", "iy"), ("yi", "y"), ("iy", "y"), ("ii", "i"), ("ks", "x"), ("dz", "dz")]:
        t = t.replace(a, b)
    return t


def podobne(a, b):
    na, nb = norm(a), norm(b)
    if not na or not nb:
        return 0.0
    # nazwisko = ostatni człon; porównujemy zbiór członów i całość
    r1 = SequenceMatcher(None, translit(na), translit(nb)).ratio()
    # wspólny człon liczy się tylko, gdy nie jest to samo imię (pierwszy człon po obu stronach) — „Dawid X” ≠ „Dawid Y”
    pary = [(i, x, j, y) for i, x in enumerate(na) for j, y in enumerate(nb) if i > 0 or j > 0]
    r2 = 1.0 if any(x == y for i, x, j, y in pary) else 0.0
    r3 = max([SequenceMatcher(None, translit([x]), translit([y])).ratio() for i, x, j, y in pary] or [0.0])
    return max(r1, 0.9 * r2, 0.85 * r3 if r3 > 0.8 else 0)


MIESIACE = {"stycznia": 1, "lutego": 2, "marca": 3, "kwietnia": 4, "maja": 5, "czerwca": 6, "lipca": 7,
            "sierpnia": 8, "września": 9, "października": 10, "listopada": 11, "grudnia": 12}


def tekst(h):
    t = re.sub(r"<script.*?</script>", " ", h, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t).replace("&nbsp;", " ")
    return re.sub(r"\s+", " ", t)


def profil(pid):
    url = f"/kariera.php?id={pid}"
    t = tekst(pobierz(url))
    m = re.search(r"Imię (.+?) Nazwisko (.+?) Kraj", t)
    d = re.search(r"Data urodzenia (\d{1,2}) (\w+) (\d{4})", t)
    if not m:
        return None
    wynik = {"imie": m.group(1).strip(), "nazwisko": m.group(2).strip(), "url": BAZA + url}
    if d and d.group(2) in MIESIACE:
        wynik["data"] = f"{int(d.group(1)):02d}.{MIESIACE[d.group(2)]:02d}.{d.group(3)}"
    ww = re.search(r"Wzrost / waga ([0-9 ?-]*)\s*cm\s*/\s*([0-9 ?-]*)\s*kg", t)
    if ww:
        w, k = ww.group(1).strip(), ww.group(2).strip()
        if w.isdigit() and 150 <= int(w) <= 215:
            wynik["w"] = int(w)
        if k.isdigit() and 50 <= int(k) <= 120:
            wynik["k"] = int(k)
    else:
        w1 = re.search(r"Wzrost (\d{3}) cm", t)
        k1 = re.search(r"Waga (\d{2,3}) kg", t)
        if w1 and 150 <= int(w1.group(1)) <= 215:
            wynik["w"] = int(w1.group(1))
        if k1 and 50 <= int(k1.group(1)) <= 120:
            wynik["k"] = int(k1.group(1))
    return wynik


def dopasuj_klubowe(r, klubowe, kadra):
    """Rekord ze strony klubu dla zawodnika r: data urodzenia + nazwisko; bez daty — wiek ±1 i pełne imię+nazwisko;
    bez daty i wieku — praktycznie identyczne imię i nazwisko, jednoznaczne w kadrze klubu."""
    pelne = f"{r[0]} {r[1]}"
    traf = []
    for o in klubowe:
        sim = podobne(pelne, o["nazwa"])
        if o.get("data"):
            ok = o["data"] == r[3] and sim >= 0.7
        elif o.get("wiek") is not None:
            ok = sim >= 0.85 and r[3] and abs(wiek(r[3]) - o["wiek"]) <= 1
        else:
            ok = sim >= 0.95 and sum(1 for x in kadra if podobne(f"{x[0]} {x[1]}", o["nazwa"]) >= 0.95) == 1
        if ok:
            traf.append(o)
    if len(traf) > 1:  # bliźniacy — rozstrzyga imię
        traf = [o for o in traf if norm(r[0])[:1] and norm(r[0])[0] in norm(o["nazwa"])]
    return traf[0] if len(traf) == 1 else None


def wiek(d):
    dd, mm, rr = (int(x) for x in d.split("."))
    dzis = time.localtime()
    return dzis.tm_year - rr - ((dzis.tm_mon, dzis.tm_mday) < (mm, dd))


def kluby_gry():
    src = open(KLUBY_TS, encoding="utf-8").read()
    out = {}
    for poz in (2, 3):
        blok = re.search(rf"\n  {poz}: \[(.*?)\n  \]", src, re.S).group(1)
        out[poz] = re.findall(r'k\("([^"]+)"', blok)
    return out


def id_klubow():
    mapa = {}
    for rid in list(ROZGRYWKI.values()) + ROZGRYWKI_INNE:
        h = pobierz(f"/skarb.php?id_rozgrywki={rid}", trwale=False)
        for kid, nazwa in re.findall(r'skarb\.php\?id_sezon=\d+&id_klub=(\d+)" class="main"><img[^>]*alt="([^"]+)"', h):
            mapa.setdefault(nazwa, kid)
    return mapa


def znajdz_id(nazwa, mapa):
    for kand in ALIASY.get(nazwa, [nazwa]):
        if kand in mapa:
            return mapa[kand], kand
    najl = max(mapa, key=lambda n: SequenceMatcher(None, norm(n) and " ".join(norm(n)), " ".join(norm(nazwa))).ratio())
    r = SequenceMatcher(None, " ".join(norm(najl)), " ".join(norm(nazwa))).ratio()
    return (mapa[najl], najl) if r >= 0.85 else (None, None)


def main():
    rostery = json.load(open(ROSTERY, encoding="utf-8"))
    kl = kluby_gry()
    mapa = id_klubow()
    raport = []
    suma = {"zaw": 0, "w": 0, "k": 0}
    for poz in (2, 3):
        wynik = {}
        sciezka_wyj = os.path.join(WYJ, PLIK_WYJ[poz])
        if TYLKO and os.path.exists(sciezka_wyj):
            wynik = json.load(open(sciezka_wyj, encoding="utf-8"))
        raport.append(f"\n=== {'I liga' if poz == 2 else 'II liga'} ===")
        for klub in kl[poz]:
            if TYLKO and klub != TYLKO:
                continue
            kadra = rostery.get(klub, [])
            kid, nazwa90 = znajdz_id(klub, mapa)
            if not kid:
                raport.append(f"{klub}: brak klubu w 90minut — pominięty (0/{len(kadra)})")
                continue
            ids = []
            for runda in ("jesien", "wiosna"):
                h = pobierz(f"/kadra.php?id_sezon={SEZON}&{runda}=1&id_klub={kid}", trwale=False)
                for pid in re.findall(r'href="/kariera\.php\?id=(\d+)"', h):
                    if pid not in ids:
                        ids.append(pid)
            profile = [p for p in (profil(pid) for pid in ids) if p]
            klubowe, rodzaj_klubu = [], None
            if klub in ZRODLA_KLUBOW:
                fn, rodzaj_klubu = ZRODLA_KLUBOW[klub]
                try:
                    klubowe = fn(kadra)
                except Exception as e:  # strona klubu zmieniła układ — nie przerywamy całości
                    raport.append(f"   strona klubu: błąd {e!r}")
            n_w = n_k = 0
            braki = []
            zrodla = {}
            if UZUPELNIJ:
                wiki_paczka([f"{r[0]} {r[1]}" for r in kadra])
            for r in kadra:
                imie, nazw, data = r[0], r[1], r[3]
                pelne = f"{imie} {nazw}".strip()
                kand = [p for p in profile if p.get("data") == data]
                kand = [(podobne(pelne, f"{p['imie']} {p['nazwisko']}"), p) for p in kand]
                kand = [x for x in kand if x[0] >= 0.7]
                if len(kand) > 1:  # np. bliźniacy w jednym klubie — rozstrzyga imię
                    im = [x for x in kand if norm(imie)[:1] and norm(imie)[0] in norm(x[1]["imie"])]
                    kand = im if len(im) == 1 else kand
                p = kand[0][1] if len(kand) == 1 else {}
                # kandydaci w kolejności pierwszeństwa: (źródło, w, k, url)
                lista = []
                ko = dopasuj_klubowe(r, klubowe, kadra)
                if ko and rodzaj_klubu == "klub":
                    lista.append(("klub", ko.get("w"), ko.get("k"), ko["url"]))
                if p:
                    lista.append(("90minut", p.get("w"), p.get("k"), p["url"]))
                if UZUPELNIJ and not (any(c[1] for c in lista) and any(c[2] for c in lista)):
                    # nie było w kadrze sezonu → szukaj w 90minut; był, ale bez danych → tylko Wikipedia
                    for c in uzupelnij(r, klub, szukaj_90=not p):
                        lista.append((c["zr"], c.get("w"), c.get("k"), c["url"]))
                if ko and rodzaj_klubu == "kibice":
                    lista.append(("kibice", ko.get("w"), ko.get("k"), ko["url"]))
                wpis = {}
                for zr, w, k, url in lista:
                    if w and "w" not in wpis:
                        wpis["w"], wpis["zw"] = w, url
                        zrodla[zr] = zrodla.get(zr, 0) + 1
                    if k and "k" not in wpis:
                        wpis["k"], wpis["zk"] = k, url
                ws = {zr: w for zr, w, k, url in lista if w}
                if ws and max(ws.values()) - min(ws.values()) >= 5:
                    # duża rozbieżność między źródłami → wzrost niepewny: pomijamy (gra wygeneruje z DNA)
                    raport.append(f"   sprzeczne źródła wzrostu: {pelne} {data}: {ws} → POMINIĘTO (różnica ≥ 5 cm)")
                    wpis.pop("w", None); wpis.pop("zw", None)
                elif ws and max(ws.values()) - min(ws.values()) >= 3:
                    raport.append(f"   sprzeczne źródła wzrostu: {pelne} {data}: {ws} → wybrano {wpis['w']}")
                n_w += "w" in wpis; n_k += "k" in wpis
                if not wpis:
                    braki.append(pelne + (" (niejednoznaczne)" if len(kand) > 1 else " (jest w 90minut, bez wzrostu/wagi)" if p else " (nie znaleziono)"))
                    continue
                if "k" not in wpis:
                    braki.append(pelne + " (tylko wzrost)")
                if "w" not in wpis:
                    braki.append(pelne + " (tylko waga)")
                if "w" in wpis and r[9] and abs(r[9] - wpis["w"]) >= 3:
                    raport.append(f"   różnica wzrostu: {pelne} {data}: źródło {wpis['w']} cm [gra miała {r[9]} cm]")
                wynik[f"{pelne}|{data}"] = wpis
            suma["zaw"] += len(kadra); suma["w"] += n_w; suma["k"] += n_k
            raport.append(f"{klub} (90minut: {nazwa90}, id {kid}): wzrost {n_w}/{len(kadra)}, waga {n_k}/{len(kadra)}; źródła wzrostu {zrodla}")
            if braki:
                raport.append("   braki: " + "; ".join(braki))
            print(f"{klub}: wzrost {n_w}/{len(kadra)}, waga {n_k}/{len(kadra)}", flush=True)
        os.makedirs(WYJ, exist_ok=True)
        with open(sciezka_wyj, "w", encoding="utf-8") as f:
            json.dump(dict(sorted(wynik.items())), f, ensure_ascii=False, indent=1)
            f.write("\n")
    raport.append(f"\nRAZEM: {suma['zaw']} zawodników, wzrost {suma['w']}, waga {suma['k']}")
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    open(os.path.join(KAT, ".cache", "raport-ligi.txt"), "w", encoding="utf-8").write("\n".join(raport) + "\n")
    print("\n".join(raport))


if __name__ == "__main__":
    main()
