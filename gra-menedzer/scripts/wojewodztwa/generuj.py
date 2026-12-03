#!/usr/bin/env python3
"""GENERATOR WOJEWÓDZTW — zbiera prawdziwe dane rozgrywek i klubów województwa i wpina je do gry „Dziewiątka”.

  python3 scripts/wojewodztwa/generuj.py --woj swietokrzyskie                 # wszystkie etapy (wznawialnie)
  python3 scripts/wojewodztwa/generuj.py --woj swietokrzyskie --etap kluby    # jeden etap
  python3 scripts/wojewodztwa/generuj.py --wpnij                               # tylko przebuduj pliki gry ze wszystkich województw

Etapy (kolejno): struktura → kluby → geo → wiki → herby → stroje → model → ts → walidacja (+ opcjonalnie stadiony3d).
Wyniki pośrednie i pamięć podręczna: scripts/wojewodztwa/dane/<woj>/ (przerwanie niczego nie psuje).
Szczegóły i zasady źródeł: scripts/wojewodztwa/README.md.
"""
import argparse, glob, json, math, os, re, subprocess, sys
from collections import Counter, defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, KATALOG, DANE, katalog_woj, konfig, log, norm, pobierz, slug, wczytaj_json, zapisz_json, bez_ogonkow
import regio, geo, wiki, herby as herbylib

ETAPY = ["struktura", "kluby", "geo", "wiki", "wikimiasta", "futbolowo", "europlan", "kibice", "herby", "stroje", "model", "ts", "walidacja"]
POZIOMY = ["IV", "V", "OKR", "A", "B", "C"]
RZYM = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6, "VII": 7, "VIII": 8, "IX": 9, "X": 10, "XI": 11, "XII": 12, "XIII": 13, "XIV": 14, "XV": 15, "XVI": 16, "XVII": 17, "XVIII": 18, "XIX": 19, "XX": 20}


def P(woj, n):
    return os.path.join(katalog_woj(woj), n)


def cache(woj):
    return os.path.join(katalog_woj(woj), "cache")


# ——————————————————————————————————————— 1. STRUKTURA ———————————————————————————————————————
def etap_struktura(woj, kf, odswiez=False):
    c = cache(woj)
    ind = regio.indeks(kf["regio"], c)
    if not ind:
        sys.exit("Brak indeksu rozgrywek regiowyniki.pl — sprawdź pole „regio” w konfiguracji.")
    ligi, puchary = [], []
    for r in ind:
        d = regio.liga(r["url"], c)
        if not d:
            log("  ! brak strony", r["url"]); continue
        czesci = [x.strip() for x in d["tytul"].split("|")]
        etyk = czesci[-1] if czesci else r["grupa"]
        wpis = {**r, "tytul": d["tytul"], "etykieta": etyk, "rundy": d["rundy"], "terminy": d["terminy"]}
        if r["kat"] == "PP":
            puchary.append(wpis)
        else:
            wpis["druzyny"] = d["druzyny"]; wpis["liczba"] = len(d["druzyny"])
            wpis["mecze"] = len(d["mecze"])
            ligi.append(wpis)
        log(f"  {r['kat']:>3} {etyk:<40} {len(d.get('druzyny', [])):>3} drużyn")
    zapisz_json(P(woj, "struktura.json"), {"zrodlo": f"regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/{kf['regio']}/", "ligi": ligi, "puchary": puchary})
    log(f"struktura: {len(ligi)} grup ligowych, {len(puchary)} rozgrywek pucharowych, {sum(l['liczba'] for l in ligi)} miejsc w tabelach")


# ——————————————————————————————————————— 2. KLUBY (stadion, adres, pojemność) ———————————————————————————————————————
def etap_kluby(woj, kf, odswiez=False):
    c = cache(woj)
    st = wczytaj_json(P(woj, "struktura.json"))
    kl = wczytaj_json(P(woj, "kluby.json"), {})
    stadiony = wczytaj_json(P(woj, "stadiony.json"), {})
    for l in st["ligi"]:
        d = regio.liga(l["url"], c)
        mecze = d["mecze"] if d else []
        for t in l["druzyny"]:
            k = kl.setdefault(t["id"], {"id": t["id"], "nazwaZrodlo": t["nazwa"], "ligi": []})
            if l["url"] not in k["ligi"]:
                k["ligi"].append(l["url"])
            if "stadion" in k and not odswiez:
                continue
            dom = [m for m in mecze if m["dom"] == t["id"]]
            dom.sort(key=lambda m: (not m["rozegrany"], -int(m["id"])))  # najpierw ostatni rozegrany mecz domowy
            info = None
            for m in dom[:3]:
                info = regio.mecz(m["url"], c)
                if info and info.get("stadion"):
                    k["meczZrodlo"] = m["url"]; break
            if not info or not info.get("stadion"):
                k["stadion"] = None
                continue
            k.update({"stadion": info["stadion"], "stadionId": info["stadionId"], "miejscowoscStadionu": info["miejscowosc"], "ulica": info["ulica"]})
            sid = info["stadionId"]
            if sid not in stadiony:
                stadiony[sid] = regio.stadion(info["stadionUrl"], c) or {}
                stadiony[sid]["url"] = info["stadionUrl"]
        zapisz_json(P(woj, "kluby.json"), kl); zapisz_json(P(woj, "stadiony.json"), stadiony)
        log(f"  {l['etykieta']}: {sum(1 for t in l['druzyny'] if kl[t['id']].get('stadion'))}/{len(l['druzyny'])} ze stadionem")
    log(f"kluby: {len(kl)} drużyn, {len(stadiony)} obiektów")


# ——————————————————————————————————————— 3. GEO (miejscowość klubu + współrzędne) ———————————————————————————————————————
NIEMIEJSCOWOSCI = {"ks", "lks", "gks", "mks", "uks", "luks", "gls", "lzs", "kp", "fc", "sks", "ts", "rks", "mlks", "glks", "ap", "akademia", "sp", "zks", "oks", "pks", "wks", "cks", "kks"}


def kandydaci_miejscowosci(nazwa):
    """Końcówki nazwy klubu, które mogą być miejscowością: „Orlęta Spała” → [Spała]; „Wisła Nowe Miasto n/P” → kilka."""
    s = re.sub(r"\([^)]*\)", "", nazwa)
    s = re.sub(r"\b(II|III|IV|V)\b|\b(18|19|20)\d\d\b|\b\d+\b", " ", s)
    s = s.replace("n/", "nad ").replace("n.", "nad ")
    sl = [w for w in re.split(r"\s+", s.strip()) if w]
    out = []
    for n in (3, 2, 1, 4):
        if len(sl) > n - 1 and n <= len(sl):
            kand = " ".join(sl[-n:])
            if n < len(sl) or len(sl) == 1:
                if kand.lower() not in NIEMIEJSCOWOSCI and kand[0].isupper():
                    out.append(kand)
    return out


def _czysc_miejscowosc(m):
    m = (m or "").strip().strip(",")
    m = re.sub(r"^(m\.|wieś|gm\.)\s*", "", m)
    return m


def etap_geo(woj, kf, odswiez=False):
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json"))
    gw = wczytaj_json(P(woj, "geo.json"), {})
    wn = kf["woj"]
    pam = {}

    def g(nazwa, blisko=None):
        k = (nazwa, tuple(blisko) if blisko else None)
        if k not in pam:
            pam[k] = geo.szukaj(nazwa, wn, c, blisko)
        return pam[k]

    for fid, k in kl.items():
        if fid in gw and not odswiez:
            continue
        ms = _czysc_miejscowosc(k.get("miejscowoscStadionu"))
        # miejscowość z obiektu (np. „Opole-Czarnowąsy” → „Czarnowąsy” gdy nazwa klubu ją zawiera)
        gs = None
        if ms:
            gs = g(ms) or (g(ms.split("-")[-1]) if "-" in ms else None)
        wybor, zr = None, ""
        nz = k["nazwaZrodlo"]
        if ms and norm(ms) in norm(nz):
            wybor, zr = (ms, gs), "obiekt=nazwa"
        else:
            for kand in kandydaci_miejscowosci(nz):
                gk = g(kand, [gs["lat"], gs["lon"]] if gs else None)
                if gk and (not gs or geo.km([gs["lat"], gs["lon"]], [gk["lat"], gk["lon"]]) <= 20):
                    wybor, zr = (gk["nazwa"] if norm(gk["nazwa"]) == norm(kand) else kand, gk), "nazwa klubu"
                    break
            if not wybor and ms:
                wybor, zr = (ms, gs), "obiekt"
        if wybor and wybor[1]:
            gw[fid] = {"miasto": wybor[0], "lat": wybor[1]["lat"], "lon": wybor[1]["lon"], "zrodlo": zr, "powiat": wybor[1].get("powiat", ""),
                       "niejednoznaczne": bool(wybor[1].get("niejednoznaczne"))}
        elif wybor:
            gw[fid] = {"miasto": wybor[0], "lat": None, "lon": None, "zrodlo": zr + " (bez współrzędnych)"}
        else:
            gw[fid] = {"miasto": None, "zrodlo": "brak"}
        zapisz_json(P(woj, "geo.json"), gw)
    # druga runda: miejscowości o powtarzających się nazwach — wybór najbliższej środka grupy (pozostałe kluby grupy)
    st = wczytaj_json(P(woj, "struktura.json"))
    for l in st["ligi"]:
        pew = [gw[t["id"]] for t in l["druzyny"] if (gw.get(t["id"]) or {}).get("lat") and not gw[t["id"]].get("niejednoznaczne")]
        if not pew:
            continue
        sr = [sum(x["lat"] for x in pew) / len(pew), sum(x["lon"] for x in pew) / len(pew)]
        for t in l["druzyny"]:
            v = gw.get(t["id"]) or {}
            if v.get("niejednoznaczne") and v.get("miasto"):
                r = geo.szukaj(v["miasto"], wn, c, sr)
                if r:
                    v.update({"lat": r["lat"], "lon": r["lon"], "niejednoznaczne": False, "rozstrzygniete": "najbliżej środka grupy"})
    # trzecia runda: klub daleko od reszty grupy (>40 km od mediany) — ta sama nazwa wsi gdzie indziej w województwie
    for l in st["ligi"]:
        pts = sorted([(gw[t_["id"]]["lat"], gw[t_["id"]]["lon"]) for t_ in l["druzyny"] if (gw.get(t_["id"]) or {}).get("lat")])
        if len(pts) < 4:
            continue
        med = [sorted(p[0] for p in pts)[len(pts) // 2], sorted(p[1] for p in pts)[len(pts) // 2]]
        for t_ in l["druzyny"]:
            v = gw.get(t_["id"]) or {}
            if v.get("lat") and v.get("miasto") and geo.km(med, [v["lat"], v["lon"]]) > 40:
                r = geo.szukaj(v["miasto"], wn, c, med)
                if r and geo.km(med, [r["lat"], r["lon"]]) < geo.km(med, [v["lat"], v["lon"]]) - 15:
                    v.update({"lat": r["lat"], "lon": r["lon"], "rozstrzygniete": "bliżej grupy (ta sama nazwa wsi)"})
    zapisz_json(P(woj, "geo.json"), gw)
    ok = sum(1 for v in gw.values() if v.get("lat"))
    log(f"geo: {ok}/{len(kl)} klubów z miejscowością i współrzędnymi")


# ——————————————————————————————————————— 4. WIKIPEDIA ———————————————————————————————————————
def etap_wiki(woj, kf, odswiez=False):
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json"))
    gw = wczytaj_json(P(woj, "geo.json"), {})
    ww = wczytaj_json(P(woj, "wiki.json"), {})
    tytuly = []
    for kat in kf.get("wikiKategorie", []):
        tytuly += wiki.czlonkowie_kategorii(kat, c, glebokosc=1)
    po_kluczu = {}
    for t in tytuly:
        po_kluczu.setdefault(wiki.klucz_tytulu(t), t)
    log(f"wiki: {len(tytuly)} artykułów w kategoriach")
    for fid, k in kl.items():
        if fid in ww and not odswiez:
            continue
        t = wiki.dopasuj(k["nazwaZrodlo"], (gw.get(fid) or {}).get("miasto") or "", po_kluczu)
        if not t:
            ww[fid] = {}; continue
        tekst = wiki.raw(t, c)
        inf = wiki.infobox(tekst)
        if not inf.get("pojemnosc"):
            pt = wiki.pojemnosc_z_tekstu(tekst)
            if pt:
                inf["pojemnosc"] = pt; inf["pojemnoscZ"] = t + " (sekcja o stadionie)"
        if inf.get("stadionArtykul") and not inf.get("pojemnosc"):
            p = wiki.pojemnosc_stadionu(inf["stadionArtykul"], c)
            if p:
                inf["pojemnosc"] = p; inf["pojemnoscZ"] = inf["stadionArtykul"]
        inf["artykul"] = t
        ww[fid] = inf
        zapisz_json(P(woj, "wiki.json"), ww)
        log(f"  {k['nazwaZrodlo']} ← {t}: " + ", ".join(x for x in ("rokZalozenia", "barwyHex", "pojemnosc", "przydomek", "stroje") if x in inf))
    zapisz_json(P(woj, "wiki.json"), ww)
    log(f"wiki: {sum(1 for v in ww.values() if v)} klubów z artykułem")


# ——————————————————————————————————————— 4a. WIKIPEDIA — artykuły miejscowości (rok założenia, stadion klubu) ———————————————————————————————————————
def etap_wikimiasta(woj, kf, odswiez=False):
    """Dla klubów bez artykułu: artykuł o miejscowości na pl.wikipedia (sekcja o sporcie) — zdanie z nazwą klubu
    i „założony/powstał … RRRR” → rok założenia; „boisko/stadion … na N miejsc” → pojemność. Tylko artykuły
    o miejscowości w danym województwie."""
    import wiki as wk, futbolowo as fb
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json")); gw = wczytaj_json(P(woj, "geo.json"), {}); ww = wczytaj_json(P(woj, "wiki.json"), {})
    out = wczytaj_json(P(woj, "wikimiasta.json"), {}) if not odswiez else {}
    for fid, k in kl.items():
        if fid in out or (ww.get(fid) or {}).get("rokZalozenia"):
            continue
        miasto = (gw.get(fid) or {}).get("miasto")
        if not miasto:
            out[fid] = {}; continue
        tx = None
        for tyt in (miasto, f"{miasto} (województwo {kf['woj']})"):
            r = wk.raw(tyt, c)
            if r and f"województw{'o' if True else ''}" in r and kf["woj"][:-2] in r and not r.lstrip().lower().startswith("#patrz") and "{{Ujednoznacznienie" not in r:
                tx = r; break
        if not tx:
            out[fid] = {}; continue
        s = wk._czysc(tx).replace("&nbsp;", " ")
        baza = re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k["nazwaZrodlo"])
        slowa = [w for w in fb.klucz(baza).split() if w not in set(fb.klucz(miasto).split())] or fb.klucz(baza).split()
        wynik = {}
        for zd in re.split(r"(?<=[.;])\s+", s):
            zn = fb.klucz(zd)
            if not re.search(r"klub|piłk|sport", zd, re.I):
                continue
            if not (set(fb.klucz(baza).split()) - set(fb.klucz(miasto).split())):
                if fb.klucz(baza) not in zn:  # nazwa bez wyróżnika („KS Tarłów”) — wymagamy pełnej nazwy w zdaniu
                    continue
            elif not all(w in zn.split() or any(x.startswith(w[:5]) for x in zn.split()) for w in slowa[:2]):
                continue
            r1 = re.search(r"(?:założ\w*|powsta\w*|utworzon\w*|zarejestrowan\w*)\D{0,60}?\b(19[0-9]\d|20[01]\d)\b|\b(19[0-9]\d|20[01]\d)\b\D{0,30}?(?:założ\w*|powsta\w*)", zd)
            if r1 and "rok" not in wynik and int(r1.group(1) or r1.group(2)) >= 1890:
                wynik["rok"] = int(r1.group(1) or r1.group(2)); wynik["cytat"] = zd[:240]
        if wynik:
            wynik["artykul"] = miasto
        out[fid] = wynik
        zapisz_json(P(woj, "wikimiasta.json"), out)
    zapisz_json(P(woj, "wikimiasta.json"), out)
    log(f"wikimiasta: rok założenia z artykułów miejscowości dla {sum(1 for v in out.values() if v.get('rok'))} klubów")


# ——————————————————————————————————————— 4b. FUTBOLOWO (strony klubów: data powstania, barwy, herb) ———————————————————————————————————————
def etap_futbolowo(woj, kf, odswiez=False):
    import futbolowo as fb
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json"))
    fw = wczytaj_json(P(woj, "futbolowo.json"), {}) if not odswiez else {}
    znane = wczytaj_json(P(woj, "futbolowo_id.json"), {})
    sprawdzone = set(znane.get("_strony", []))
    alias = kf.get("nazwyFutbolowo", {})  # nazwa w tabeli → nazwa na futbolowo (inna nazwa sponsorska/historyczna)
    klucze = {fid: fb.klucz(alias.get(k["nazwaZrodlo"], k["nazwaZrodlo"])) for fid, k in kl.items()}
    for fid, k in kl.items():
        if fb.szukaj_klucza(klucze[fid], znane) or fw.get(fid):
            continue
        for sub in fb.subdomeny(k["nazwaZrodlo"], ""):
            if sub in sprawdzone:
                continue
            sprawdzone.add(sub)
            tab = fb.tabela(sub, c)
            if tab is None:
                continue
            for cid, nm in tab.items():
                znane.setdefault(fb.klucz(nm), [cid, sub])
            break
        znane["_strony"] = sorted(sprawdzone)
        zapisz_json(P(woj, "futbolowo_id.json"), znane)
    for fid, k in kl.items():
        if fw.get(fid):
            continue
        z = fb.szukaj_klucza(klucze[fid], znane)
        if not z:
            fw[fid] = {}; continue
        pr = fb.profil(z[0], z[1], c) or {}
        if pr and not fb.zgodne(fb.klucz(pr.get("nazwa", "")), klucze[fid]):
            pr = {}
        fw[fid] = pr
        zapisz_json(P(woj, "futbolowo.json"), fw)
    zapisz_json(P(woj, "futbolowo.json"), fw)
    log(f"futbolowo: {sum(1 for v in fw.values() if v)} profili (rok {sum(1 for v in fw.values() if v.get('rok'))}, barwy {sum(1 for v in fw.values() if len(v.get('barwy', [])) >= 2)}, herb {sum(1 for v in fw.values() if v.get('herb'))})")


# ——————————————————————————————————————— 4c. EUROPLAN (stadiony: pojemność, nawierzchnia, oświetlenie) ———————————————————————————————————————
def europlan_obiekt(e):
    """Nazwa obiektu z karty europlan (pierwsza część adresu)."""
    return e.get("obiekt") or None


def etap_europlan(woj, kf, odswiez=False):
    """Obiekt klubu na europlan-online.de: wyszukiwarka po miejscowości klubu, dopasowanie po nazwie klubu
    (słowo nazwy inne niż miejscowość musi się zgadzać); karta obiektu → pojemność (wg związku), nawierzchnia, oświetlenie."""
    import europlan as ep, futbolowo as fb
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json")); gw = wczytaj_json(P(woj, "geo.json"), {})
    out = wczytaj_json(P(woj, "europlan.json"), {}) if not odswiez else {}
    for fid, k in kl.items():
        if out.get(fid):
            continue
        baza = re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k["nazwaZrodlo"])
        miasto = (gw.get(fid) or {}).get("miasto") or k.get("miejscowoscStadionu") or ""
        if not miasto:
            out[fid] = {}; continue
        mt = set(fb.klucz(miasto).split())
        nasz = set(fb.klucz(baza).split()) - mt
        traf = None
        pre = lambda s: {w[:5] for w in s}  # „Ożarów” ~ „w Ożarowie” (odmiana)
        for r in ep.szukaj(miasto, c):
            ich = set(fb.klucz(r["klub"]).split())
            if not (fb.klucz(miasto) and pre(mt) <= pre(ich)):
                continue
            reszta = {w for w in ich if w[:5] not in pre(mt)}
            if (nasz and pre(nasz) <= pre(reszta)) or (not nasz and not reszta):  # wszystkie wyróżniki naszej nazwy (KKP ≠ Korona Kielce)
                traf = r; break
        if not traf:
            out[fid] = {}; continue
        st = ep.stadion(traf["url"], c) or {}
        st.pop("okolica", None)
        out[fid] = {**st, "klub": traf["klub"], "url": traf["url"]}
        zapisz_json(P(woj, "europlan.json"), out)
    zapisz_json(P(woj, "europlan.json"), out)
    log(f"europlan: {sum(1 for v in out.values() if v)} obiektów, z pojemnością {sum(1 for v in out.values() if v.get('pojemnosc'))}")


# ——————————————————————————————————————— 4d. KIBICE (grupy, zgody/kosy/układy, derby) ———————————————————————————————————————
def etap_kibice(woj, kf, odswiez=False):
    """Kibice klubów województwa, powiązani z resztą gry: 1) relacje zapisane już w danych gry u klubów innych województw
    (zgody/kosy w data/grupyKibicow.ts i data/relacjeKibicow.ts) — dopisujemy je symetrycznie po stronie nowego klubu;
    2) sekcje „Derby…”/„Kibice” artykułów pl.wikipedia (pary klubów wymienionych w sekcji „Derby X”);
    3) ręczne uzupełnienia ze źródłami z konfiguracji („kibiceRecznie”). Nazwy grup tylko na flagi — bez incydentów."""
    import wiki as wk
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json")); ww = wczytaj_json(P(woj, "wiki.json"), {})
    gk = open(os.path.join(GRA, "src/data/grupyKibicow.ts"), encoding="utf-8").read()
    maja = set(re.findall(r'\n "([^"]+)": \{', gk))  # kluby, które już mają własny wpis (dane ręczne)
    nasze = {re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k["nazwaZrodlo"]) for k in kl.values()} - maja
    rk = open(os.path.join(GRA, "src/data/relacjeKibicow.ts"), encoding="utf-8").read()
    grupy, relacje, derby, zr = {}, [], [], []
    for m in re.finditer(r'\n "([^"]+)": \{(.*?)\n \}', gk, re.S):
        y = m.group(1)
        for sek, v in re.findall(r'"(zgody|kosy)": \[([^\]]*)\]', m.group(2)):
            for x in re.findall(r'"([^"]+)"', v):
                if x in nasze and y not in nasze:
                    grupy.setdefault(x, {}).setdefault(sek, [])
                    if y not in grupy[x][sek]:
                        grupy[x][sek].append(y)
    for a, b, typ in re.findall(r'"a": "([^"]+)",\s*"b": "([^"]+)",\s*"typ": "(\w+)"', rk):
        for x, y in ((a, b), (b, a)):
            if x in nasze:
                sek = "kosy" if typ == "kosa" else "zgody"
                grupy.setdefault(x, {}).setdefault(sek, [])
                if y not in grupy[x][sek]:
                    grupy[x][sek].append(y)
    # relacje symetryczne (para jeszcze niezapisana) — z danych klubu drugiej strony
    for x, g in grupy.items():
        for sek, typ in (("zgody", "zgoda"), ("kosy", "kosa")):
            for y in g.get(sek, []):
                relacje.append({"a": y, "b": x, "typ": typ, "nazwa": f"{'Zgoda' if typ == 'zgoda' else 'Kosa'} {y} – {x}"})
    zr.append("relacje: dane kibiców klubów innych województw w grze (grupyKibicow.ts / relacjeKibicow.ts)")
    # derby z Wikipedii
    znane = nasze | maja
    for v in {v.get("artykul") for v in ww.values() if v}:
        if not v:
            continue
        a_kl = next((re.sub(r"\s+(II|III|IV)(?=\s|$)", "", k["nazwaZrodlo"]) for f, k in kl.items() if (ww.get(f) or {}).get("artykul") == v), None)
        tx = wk.raw(v, c) or ""
        for m in re.finditer(r"==+\s*(Derby[^=]*)==+\n(.*?)(?=\n==[^=]|\Z)", tx, re.S):
            tytul = m.group(1).strip(); s = wk._czysc(m.group(2))
            for y in sorted(znane):
                if y != a_kl and len(y) > 6 and re.sub(r"\s+\(.*", "", y) in s:
                    derby.append({"a": a_kl, "b": y, "nazwa": tytul if tytul != "Derby" else f"Derby {a_kl} – {y}"})
            # „Kibice obu klubów są ze sobą zwaśnieni” → kosa
        zr.append(f"derby: pl.wikipedia — {v}")
    for k, g in (kf.get("kibiceRecznie") or {}).get("grupy", {}).items():
        grupy.setdefault(k, {}).update(g)
    derby += (kf.get("kibiceRecznie") or {}).get("derby", [])
    zr += (kf.get("kibiceRecznie") or {}).get("zrodla", [])
    wynik = {"grupy": grupy, "relacje": relacje, "derby": derby, "afiliacje": (kf.get("kibiceRecznie") or {}).get("afiliacje", {}), "zrodla": zr}
    zapisz_json(P(woj, "kibice.json"), wynik)
    log(f"kibice: {len(grupy)} klubów z relacjami (zgody/kosy z innymi województwami), {len(relacje)} relacji, {len(derby)} derby")


# ——————————————————————————————————————— 5. HERBY ———————————————————————————————————————
def istniejace_herby():
    t = open(os.path.join(GRA, "src/data/herby.ts"), encoding="utf-8").read()
    s = set(re.findall(r'^\s*"([^"]+)": require', t, re.M))
    g = os.path.join(GRA, "src/data/herbyGen.ts")
    if os.path.exists(g):
        s |= {"GEN:" + x for x in re.findall(r'^\s*"([^"]+)": require', open(g, encoding="utf-8").read(), re.M)}
    return s


def etap_herby(woj, kf, odswiez=False):
    """Herb: 1) strona klubu na futbolowo.pl (herb do 500 px), 2) tabela regiowyniki.pl (100 px). Zaślepki odrzucane
    (ten sam obraz u ≥3 drużyn, jednolity kwadrat); białe tło wycinane, PNG 256 px → assets/herby/<id>.png."""
    import hashlib
    c = cache(woj)
    kl = wczytaj_json(P(woj, "kluby.json"))
    fw = wczytaj_json(P(woj, "futbolowo.json"), {})
    hw = wczytaj_json(P(woj, "herby.json"), {}) if not odswiez else {}
    kand = {}
    for fid in kl:
        lst = []
        for u in (fw.get(fid) or {}).get("herb", []):
            b = pobierz(u, c, binarny=True)
            if b and len(b) > 500:
                lst.append((u, b)); break
        b = pobierz(regio.herb_url(fid), c, binarny=True)
        if b:
            lst.append((regio.herb_url(fid), b))
        kand[fid] = lst
    licz = Counter(hashlib.md5(b).hexdigest() for lst in kand.values() for _, b in lst)
    ist = istniejace_herby()
    for fid, k in kl.items():
        if fid in hw and hw[fid].get("status") in ("nowy", "istnieje", "duplikat"):
            continue
        plik = os.path.join(GRA, "assets/herby", f"{fid}.png")
        if fid in ist:
            hw[fid] = {"status": "istnieje", "klucz": fid}; continue
        wynik = None
        for u, b in kand.get(fid, []):
            if herbylib.jest_zaslepka(b, licz):
                continue
            try:
                im = herbylib.wytnij(b)
            except Exception:
                im = None
            if im is not None:
                wynik = (u, im); break
        if not wynik:
            hw[fid] = {"status": "brak" if not kand.get(fid) else "zaslepka"}; continue
        herbylib.zapisz(wynik[1], plik)
        hw[fid] = {"status": "nowy", "klucz": fid, "zrodlo": wynik[0], "kolory": herbylib.dominujace(wynik[1])}
    # ten sam obraz herbu u różnych klubów (poza rezerwami tego samego klubu) = błąd źródła → bez herbu
    md = {}
    for fid, v in hw.items():
        if v.get("status") == "nowy":
            pl = os.path.join(GRA, "assets/herby", f"{v['klucz']}.png")
            if os.path.exists(pl):
                md.setdefault(hashlib.md5(open(pl, "rb").read()).hexdigest(), []).append(fid)
    rdzen = lambda n: re.sub(r"\s+(II|III|IV)(?=\s|$)", "", n)
    for h_, fids in md.items():
        if len({rdzen(kl[f]["nazwaZrodlo"]) for f in fids}) > 1:
            for f in fids:
                hw[f] = {"status": "duplikat", "opis": "ten sam obraz u różnych klubów: " + ", ".join(kl[x]["nazwaZrodlo"] for x in fids)}
    zapisz_json(P(woj, "herby.json"), hw)
    cnt = Counter(v["status"] for v in hw.values())
    zr = Counter("futbolowo" if "futbolowo" in v.get("zrodlo", "") else "regiowyniki" for v in hw.values() if v["status"] == "nowy")
    log(f"herby: {dict(cnt)}; źródła nowych: {dict(zr)}")


# ——————————————————————————————————————— 6. STROJE / BARWY ———————————————————————————————————————
def _hex(v):
    v = v.strip().lstrip("#")
    return "#" + v.lower() if re.fullmatch(r"[0-9A-Fa-f]{6}", v) else None


KOLORY_SLOW = [("biał", "#ffffff"), ("czerwon", "#d7141a"), ("niebiesk", "#0057b8"), ("zielon", "#1b8a3a"), ("żółt", "#ffd700"),
               ("czarn", "#000000"), ("granat", "#1e2a50"), ("pomarańcz", "#f39200"), ("bordo", "#7b1e2e"), ("fiolet", "#6a2c91"),
               ("złot", "#d4af37"), ("srebr", "#c0c0c0"), ("błękit", "#5aa9e6"), ("szar", "#808080"), ("brąz", "#7b4a1e"),
               ("amarant", "#c4153a"), ("seledyn", "#9fd8a0"), ("różow", "#e85a9b"), ("kremow", "#f3e5c0")]


def barwy_z_opisu(opis):
    """„biało-niebieskie” → ['#ffffff', '#0057b8'] (kolejność jak w opisie; odcienie przybliżone)."""
    znal = []
    s = opis.lower()
    for m in re.finditer(r"[a-ząćęłńóśźż]+", s):
        for rdzen, hx in KOLORY_SLOW:
            if m.group(0).startswith(rdzen) and hx not in znal:
                znal.append(hx)
    return znal[:2] if len(znal) >= 2 else None


def etap_stroje(woj, kf, odswiez=False):
    """Barwy: z infoboksu Wikipedii (barwa1/barwa2); stroje: komplety z infoboksu (koszulka/spodenki/getry);
    gdy brak — dwa dominujące kolory herbu (BARWY_Z_HERBU: gra buduje z nich komplety)."""
    kl = wczytaj_json(P(woj, "kluby.json")); ww = wczytaj_json(P(woj, "wiki.json"), {}); hw = wczytaj_json(P(woj, "herby.json"), {})
    fbw = wczytaj_json(P(woj, "futbolowo.json"), {})
    out = {}
    for fid in kl:
        w, h = ww.get(fid) or {}, hw.get(fid) or {}
        r = {}
        if len(w.get("barwyHex", [])) >= 2:
            r["barwy"] = w["barwyHex"][:2]; r["barwyZ"] = "pl.wikipedia: " + w["artykul"]
        elif w.get("barwy") and barwy_z_opisu(w["barwy"]):
            r["barwy"] = barwy_z_opisu(w["barwy"]); r["barwyZ"] = f"pl.wikipedia: {w['artykul']} („{w['barwy']}”; odcienie przybliżone wg opisu)"
        stroje = []
        for i, s in enumerate(w.get("stroje", [])[:2]):
            baza = _hex(s.get("koszulka", "")) or _hex(s.get("lewareka", ""))
            if not baza:
                continue
            dod = _hex(s.get("lewareka", "")) if _hex(s.get("lewareka", "")) and _hex(s.get("lewareka", "")) != baza else (_hex(s.get("spodenki", "")) or baza)
            st = {"nazwa": "Domowy" if i == 0 else "Wyjazdowy", "baza": baza, "dodatek": dod, "wzor": "pasy" if "pas" in s.get("paski_kos", "") else "jednolity"}
            if _hex(s.get("spodenki", "")): st["spodenki"] = _hex(s["spodenki"])
            if _hex(s.get("skarpety", "")): st["getry"] = _hex(s["skarpety"])
            stroje.append(st)
        def bliski(a, b):
            x = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; y = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
            return sum(abs(x[i] - y[i]) for i in range(3)) < 150
        barwy_ = r.get("barwy") or (w.get("barwyHex") or [])[:2]
        if barwy_:  # komplet bez żadnej z barw klubu = błędnie odczytany szablon stroju → pomijamy
            stroje = [s_ for s_ in stroje if any(bliski(s_["baza"], b) or bliski(s_["dodatek"], b) for b in barwy_)]
        if stroje:
            r["stroje"] = stroje; r["strojeZ"] = "pl.wikipedia (infoboks): " + w["artykul"]
        f = (fbw.get(fid) or {})
        if "barwy" not in r and len(f.get("barwy", [])) >= 2:
            r["barwy"] = f["barwy"][:2]; r["barwyZ"] = "futbolowo.pl (profil klubu, „Barwy”): " + f["url"]
        if "barwy" not in r and h.get("kolory"):
            r["barwyHerbu"] = h["kolory"]
        if r:
            out[fid] = r
    zapisz_json(P(woj, "stroje.json"), out)
    log(f"stroje: barwy {sum('barwy' in v for v in out.values())}, komplety {sum('stroje' in v for v in out.values())}, barwy z herbu {sum('barwyHerbu' in v for v in out.values())}")


# ——————————————————————————————————————— 7. MODEL (hierarchia grup, nazwy, ścieżki) ———————————————————————————————————————
def zrzut_gry(odswiez=False):
    plik = os.path.join(DANE, "_zrzut_gry.json")
    if odswiez or not os.path.exists(plik):
        subprocess.run(["npx", "tsx", os.path.join(KATALOG, "zrzut-gry.ts"), plik], cwd=GRA, check=True)
    return wczytaj_json(plik)


def etykieta_grupy(l, kf):
    """„Kielce I”, „Jarosław II (Przemyśl)”, „gr. I” (gdy grupa to tylko numer)."""
    e = l["etykieta"].strip()
    e = re.sub(r"\s*\(\s*grupa\s+([IVX]+)\s*\)", "", e, flags=re.I)  # „Łódź (grupa I)” → „Łódź”
    e = re.sub(rf"^{re.escape(kf['przym'])}\s*", "", e, flags=re.I).strip()
    if re.fullmatch(r"[IVX]+", e):
        return "gr. " + e
    if not e:
        return ""
    return e


def nazwa_ligi(kat, et, kf, jedna):
    pr = kf["przym"]
    if kat == "IV":
        return f"IV liga {pr}"
    nm = {"V": "V liga", "OKR": "Klasa okręgowa", "A": "Klasa A", "B": "Klasa B", "C": "Klasa C"}[kat]
    if jedna and kat in ("V", "OKR"):
        return f"{nm} — {pr}"
    return f"{nm} — {pr} ({et})" if et else f"{nm} — {pr}"


def _tokeny(s):
    s = bez_ogonkow(s).lower()
    return set(re.findall(r"[a-z]+", s)) - {"gr", "grupa", "i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"}


def _rzym(s):
    m = re.findall(r"\b([IVX]+)\b", s)
    return m[-1] if m else ""


def etap_model(woj, kf, odswiez=False):
    st = wczytaj_json(P(woj, "struktura.json")); kl = wczytaj_json(P(woj, "kluby.json")); gw = wczytaj_json(P(woj, "geo.json"), {})
    ww = wczytaj_json(P(woj, "wiki.json"), {}); hw = wczytaj_json(P(woj, "herby.json"), {}); sw = wczytaj_json(P(woj, "stroje.json"), {})
    stadiony = wczytaj_json(P(woj, "stadiony.json"), {})
    zr = zrzut_gry()
    obce = {n: v for n, v in zr["kluby"].items() if v["woj"] and v["woj"] != kf["woj"]}
    pomin = set(kf.get("pominGrupy", []))
    grupy = [l for l in st["ligi"] if f"{l['katalog']}/{l['grupa']}" not in pomin]
    po_kat = defaultdict(list)
    for l in grupy:
        po_kat[l["kat"]].append(l)
    # nazwy lig w grze
    for kat, ls in po_kat.items():
        for l in ls:
            l["et"] = kf.get("etykiety", {}).get(f"{l['katalog']}/{l['grupa']}") or etykieta_grupy(l, kf)
            l["nazwa"] = nazwa_ligi(kat, l["et"], kf, len(ls) == 1)
    # kluby (nazwa w grze, miejscowość, skrót)
    kluby = {}
    uzyte_nazwy = set()
    for fid, k in kl.items():
        g = gw.get(fid) or {}
        nazwa = kf.get("nazwy", {}).get(k["nazwaZrodlo"], k["nazwaZrodlo"]).strip()
        miasto = kf.get("miasta", {}).get(k["nazwaZrodlo"]) or g.get("miasto") or k.get("miejscowoscStadionu") or ""
        if miasto and (miasto != g.get("miasto") or not g.get("lat")):
            gg = geo.szukaj(miasto, kf["woj"], cache(woj))  # ręczna miejscowość z konfiguracji → współrzędne OSM
            if gg:
                g = {**g, "miasto": miasto, "lat": gg["lat"], "lon": gg["lon"]}
        kolizja = obce.get(nazwa)
        if kolizja or nazwa in uzyte_nazwy:
            nazwa = f"{nazwa} ({miasto})" if miasto and miasto not in nazwa else f"{nazwa} ({kf['etykieta']})"
        uzyte_nazwy.add(nazwa)
        s = stadiony.get(k.get("stadionId") or "", {})
        ul = re.sub(r"\s*[-–]\s*$", "", (k.get("ulica") or s.get("ulica") or "").strip())
        mst = (k.get("miejscowoscStadionu") or "").strip()
        if re.fullmatch(r"\d+[a-zA-Z]?(/\d+)?", ul) and mst:
            adres = f"{mst} {ul}"  # wieś bez ulic: „Pawłów 89”
        else:
            adres = ", ".join(x for x in (ul, mst) if x)
        w = dict(ww.get(fid) or {})
        if re.search(r"\s(II|III|IV)(\s|$)", k["nazwaZrodlo"]):
            w.pop("pojemnosc", None)  # rezerwy często grają na innym boisku niż pierwsza drużyna
        fb = (wczytaj_json(P(woj, "futbolowo.json"), {}) or {}).get(fid) or {}
        wm = (wczytaj_json(P(woj, "wikimiasta.json"), {}) or {}).get(fid) or {}
        if not w.get("rokZalozenia") and wm.get("rok"):
            w["rokZalozenia"] = wm["rok"]; w["rokZ"] = f"pl.wikipedia: {wm['artykul']} („{wm['cytat'][:80]}…”)"
        if not w.get("rokZalozenia") and fb.get("rok") and 1890 <= fb["rok"] < 2009:
            w["rokZalozenia"] = fb["rok"]; w["rokZ"] = "futbolowo.pl: " + fb["url"]
        ep_ = (wczytaj_json(P(woj, "europlan.json"), {}) or {}).get(fid) or {}
        if re.search(r"\s(II|III|IV)(\s|$)", k["nazwaZrodlo"]) and ep_.get("klub") and not re.search(r"\b(II|III|IV)\b", ep_["klub"]):
            pass  # obiekt pierwszej drużyny — rezerwy zwykle grają tam samo, ale pojemność bierzemy tylko z protokołu
        kluby[fid] = {
            "id": fid, "nazwa": nazwa, "nazwaZrodlo": k["nazwaZrodlo"], "kolizja": bool(kolizja), "miasto": miasto,
            "lat": g.get("lat"), "lon": g.get("lon"), "stadion": k.get("stadion") or (ep_.get("klub") and (europlan_obiekt(ep_) or None)), "adres": adres or ep_.get("adres") or None,
            "pojemnosc": s.get("pojemnosc") or ep_.get("pojemnosc") or w.get("pojemnosc"),
            "oswietlenie": ep_.get("oswietlenie") or s.get("oswietlenie") or None, "nawierzchnia": ep_.get("nawierzchnia") or None, "pojemnoscZ": ("regiowyniki.pl: " + s["url"]) if s.get("pojemnosc") else ("europlan-online.de (pojemność wg związku): " + ep_["url"]) if ep_.get("pojemnosc") else (("pl.wikipedia: " + (w.get("pojemnoscZ") or w.get("artykul", ""))) if w.get("pojemnosc") else None),
            "wymiary": s.get("wymiary") if re.search(r"\d", s.get("wymiary") or "") else None, "rok": w.get("rokZalozenia"), "przydomek": w.get("przydomek"), "wiki": w.get("artykul"),
            "herb": (hw.get(fid) or {}).get("klucz"), **({k2: v for k2, v in (sw.get(fid) or {}).items()}),
        }
    # drużyny brakujące w regiowyniki, a obecne w oficjalnym terminarzu ZPN (konfiguracja „dodatkoweDruzyny”)
    for g_kl, lst in (kf.get("dodatkoweDruzyny") or {}).items():
        l = next((x for x in grupy if f"{x['katalog']}/{x['grupa']}" == g_kl), None)
        if not l:
            continue
        for d in lst:
            fid = "zpn-" + slug(d["nazwa"])
            gg = geo.szukaj(d["miasto"], kf["woj"], cache(woj)) or {}
            kluby[fid] = {"id": fid, "nazwa": d["nazwa"], "nazwaZrodlo": d["nazwa"], "kolizja": False, "miasto": d["miasto"],
                          "lat": gg.get("lat"), "lon": gg.get("lon"), "stadion": d.get("stadion"), "adres": d.get("adres"),
                          "pojemnosc": None, "pojemnoscZ": None, "wymiary": None, "rok": None, "przydomek": None, "wiki": None,
                          "herb": (hw.get(fid) or {}).get("klucz"), "zrodlo": d.get("zrodlo")}  # herb dopisany przez scripts/herby-logotypy
            kl.setdefault(fid, {"nazwaZrodlo": d["nazwa"]})
            if not any(t_["id"] == fid for t_ in l["druzyny"]):
                l["druzyny"].append({"id": fid, "nazwa": d["nazwa"]})
            l["liczba"] = len(l["druzyny"])
    # ten sam obiekt (id obiektu z protokołów regiowyniki) → ta sama pojemność (np. rezerwy na stadionie pierwszej drużyny)
    po_obiekcie = {}
    for fid, c in kluby.items():
        sid = kl[fid].get("stadionId")
        if sid and c.get("pojemnosc"):
            po_obiekcie.setdefault(sid, (c["pojemnosc"], c["pojemnoscZ"]))
    for fid, c in kluby.items():
        sid = kl[fid].get("stadionId")
        if not c.get("pojemnosc") and sid in po_obiekcie:
            c["pojemnosc"], z0 = po_obiekcie[sid]
            c["pojemnoscZ"] = f"ten sam obiekt co inny klub ({z0})"
    # drużyny rezerw („Neptun II Końskie”) dziedziczą herb, barwy i rok założenia pierwszej drużyny (ten sam klub);
    # nazwa rezerw = nazwa pierwszego zespołu + „II” („Legion II Pilzno” → „KS Legion II Pilzno”, gdy 1. zespół to „KS Legion Pilzno”)
    import futbolowo as _fb
    po_nazwie = {c["nazwaZrodlo"]: c for c in kluby.values()}
    po_kluczu = {}
    for c in kluby.values():
        if not re.search(r"\s(II|III|IV)(\s|$)", c["nazwaZrodlo"]):
            po_kluczu.setdefault(_fb.klucz(c["nazwaZrodlo"]), []).append(c)
    for c in kluby.values():
        m_ = re.search(r"\s(II|III|IV)(?=\s|$)", c["nazwaZrodlo"])
        if not m_:
            continue
        baza = re.sub(r"\s+(II|III|IV)(?=\s|$)", "", c["nazwaZrodlo"])
        p1 = po_nazwie.get(baza)
        if not p1 and len(po_kluczu.get(_fb.klucz(baza), [])) == 1:
            p1 = po_kluczu[_fb.klucz(baza)][0]
            rz = m_.group(1); n1 = p1["nazwaZrodlo"]
            mia = c.get("miasto") or ""
            nowa = (n1[: n1.rfind(mia)].rstrip() + f" {rz} " + mia) if mia and n1.endswith(mia) else f"{n1} {rz}"
            if nowa not in {x["nazwa"] for x in kluby.values()}:
                c["nazwa"] = nowa; c["nazwaZ"] = f"nazwa jak 1. zespół ({n1}) + {rz}"
        c["rok"] = p1.get("rok") if p1 else None  # rok założenia tylko po pierwszym zespole (ten sam klub)
        gra = zr["kluby"].get(baza) or {}
        if not c.get("herb"):
            h = (p1 or {}).get("herb") or gra.get("herb")
            if h:
                c["herb"] = h; c["herbZ"] = f"herb pierwszej drużyny ({baza})"
        for pole in ("barwy", "barwyHerbu", "stroje", "przydomek"):
            if p1 and p1.get(pole) and not c.get(pole):
                c[pole] = p1[pole]
    # nazwa obiektu „… w <Miejscowość>” — zawsze miejscownik (odmiana jak w grze); gdy niepewna — bez miejscowości
    mianowniki = sorted({mm.group(1) for c in kluby.values() if c.get("stadion") for mm in [re.search(r"\bwe? ([A-ZŁŚŻŹĆ][\wąćęłńóśźż-]*(?: [A-ZŁŚŻŹĆ][\wąćęłńóśźż-]*)?)\s*$", c["stadion"])] if mm})
    if mianowniki:
        import tempfile
        wej = tempfile.mktemp(suffix=".json"); wyj = tempfile.mktemp(suffix=".json")
        json.dump(mianowniki, open(wej, "w", encoding="utf-8"), ensure_ascii=False)
        subprocess.run(["npx", "tsx", os.path.join(KATALOG, "odmiana.ts"), wej, wyj], cwd=GRA, check=True)
        ms = json.load(open(wyj, encoding="utf-8"))
        miasta_kl = {c["miasto"] for c in kluby.values()}
        for c in kluby.values():
            st_ = c.get("stadion") or ""
            mm = re.search(r"\b(we?) ([A-ZŁŚŻŹĆ][\wąćęłńóśźż-]*(?: [A-ZŁŚŻŹĆ][\wąćęłńóśźż-]*)?)\s*$", st_)
            if not mm or mm.group(2) not in miasta_kl:
                continue  # już w miejscowniku (np. „w Zarzeczu”) albo nie nazwa miejscowości
            f_ = ms.get(mm.group(2))
            c["stadion"] = (st_[: mm.start()] + ("we " if re.match(r"[WwFf][^aeiouyąęó]", f_) else "w ") + f_) if f_ else st_[: mm.start()].rstrip(" ,-")
    # centroidy grup
    def centr(l):
        pts = [(kluby[t["id"]]["lat"], kluby[t["id"]]["lon"]) for t in l["druzyny"] if kluby[t["id"]].get("lat")]
        if not pts:
            return None
        return [sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)]
    for l in grupy:
        l["centrum"] = centr(l)
    # hierarchia: każda grupa niższa → dokładnie jedna grupa wyższa (najbliższy istniejący szczebel)
    rodzic = {}
    obecne = [p for p in POZIOMY if po_kat.get(p)]
    przyp = kf.get("przypisanie", {})
    for i, kat in enumerate(obecne[1:], 1):
        gora = po_kat[obecne[i - 1]]
        for l in po_kat[kat]:
            klucz = f"{l['katalog']}/{l['grupa']}"
            if klucz in przyp:
                cel = next(g for g in gora if f"{g['katalog']}/{g['grupa']}" == przyp[klucz]); zr_ = "konfiguracja (regulamin ZPN)"
            elif len(gora) == 1:
                cel, zr_ = gora[0], "jedyna grupa szczebla"
            else:
                def ocena(g):
                    tl, tg = _tokeny(l["et"]), _tokeny(g["et"])
                    wsp = len(tl & tg)
                    same = l["et"] == g["et"] and bool(tl)  # same numery grup („gr. I”) różnych szczebli nie są powiązane
                    rz = _rzym(l["et"]) == _rzym(g["et"]) and wsp > 0
                    d = geo.km(l["centrum"], g["centrum"]) if l.get("centrum") and g.get("centrum") else 999
                    # ten sam podokręg (wspólne słowo nazwy) ma pierwszeństwo, potem odległość klubów
                    return (-int(same), -wsp, -int(rz), d)
                cel = min(gora, key=ocena)
                o = ocena(cel)
                zr_ = "ta sama nazwa grupy" if o[0] else ("nazwa podokręgu + numer/odległość" if o[1] else "położenie klubów (najbliższa grupa)")
            rodzic[klucz] = (f"{cel['katalog']}/{cel['grupa']}", zr_)
    # ścieżki: od każdej grupy bez dzieci w górę do IV ligi
    klucz_l = {f"{l['katalog']}/{l['grupa']}": l for l in grupy}
    maja_dzieci = {v[0] for v in rodzic.values()}
    sciezki = []
    for kk, l in klucz_l.items():
        if kk in maja_dzieci or l["kat"] == "IV" and len(klucz_l) > 1:
            continue
        lan = [kk]
        while lan[-1] in rodzic:
            lan.append(rodzic[lan[-1]][0])
        lan.reverse()
        if klucz_l[lan[0]]["kat"] != "IV":
            log("  ! łańcuch nie dochodzi do IV ligi:", lan); continue
        sciezki.append(lan)
    sciezki.sort(key=lambda s: [POZIOMY.index(klucz_l[x]["kat"]) for x in s] + [klucz_l[s[-1]]["nazwa"]])
    sciezki.sort(key=lambda s: klucz_l[s[-1]]["nazwa"])
    # nazwa ścieżki: „<Prefiks> — <etykieta najniższej grupy>” (unikalna); gdy grupy są tylko numerowane („gr. III”) —
    # „<Prefiks> — <podokręg> / klasa B gr. III”: podokręg = najbliższa siedziba okręgu ZPN (konfiguracja zpn.okregi, OSM)
    siedziby = {}
    for o in (kf.get("zpn") or {}).get("okregi", []):
        g = geo.szukaj(o.replace(" Wlkp.", " Wielkopolski"), kf["woj"], cache(woj))
        if g:
            siedziby[o] = [g["lat"], g["lon"]]
    sc_out, uzyte = [], Counter()
    for s in sciezki:
        dol = klucz_l[s[-1]]
        et = dol["et"]
        if et.startswith("gr."):
            # podokręg ZPN grupy z konfiguracji (`podokregi`: klucz grupy → podokręg wg ZPN) ma pierwszeństwo przed odległością
            pk = (kf.get("podokregi") or {}).get(s[-1])
            nazwana = pk or next((klucz_l[x]["et"] for x in reversed(s) if klucz_l[x]["et"] and not klucz_l[x]["et"].startswith("gr.") and klucz_l[x]["kat"] != "IV"), None)
            if not nazwana and siedziby and dol.get("centrum"):
                nazwana = min(siedziby, key=lambda o: geo.km(siedziby[o], dol["centrum"]))
            kl_ = {"A": "klasa A", "B": "klasa B", "C": "klasa C", "OKR": "okręgowa", "V": "V liga"}.get(dol["kat"], "")
            et = f"{nazwana} / {kl_} {et}" if nazwana else f"{kl_} {et}"
        et = et.strip() or dol["nazwa"]
        nz = f"{kf['prefiks']} — {et}"
        uzyte[nz] += 1
        if uzyte[nz] > 1:
            nz += f" {uzyte[nz]}"
        sc_out.append({"id": f"{kf['plik']}-{slug(et)}", "nazwa": nz, "ligi": s})
    model = {
        "woj": kf["woj"], "ligi": {k: {"kat": l["kat"], "nazwa": l["nazwa"], "et": l["et"], "nr": RZYM.get((re.findall(r"(?:^|_)([IVX]+)(?=_|$)", l["grupa"]) or [""])[-1], ""), "url": l["url"], "liczba": l["liczba"],
                                       "druzyny": [t["id"] for t in l["druzyny"]], "terminy": l.get("terminy", [])[:40], "rundy": l.get("rundy", [])[:40]}
                                   for k, l in klucz_l.items()},
        "rodzic": rodzic, "sciezki": sc_out, "kluby": kluby,
        "puchary": [{"etykieta": p["etykieta"], "url": p["url"], "rundy": p["rundy"], "terminy": p["terminy"]} for p in st["puchary"]],
    }
    zapisz_json(P(woj, "model.json"), model)
    log(f"model: {len(klucz_l)} grup, {len(sc_out)} ścieżek, {len(kluby)} klubów, kolizje nazw: {sum(1 for k in kluby.values() if k['kolizja'])}")
    for k, (r, z) in rodzic.items():
        log(f"   {klucz_l[k]['nazwa']} → {klucz_l[r]['nazwa']}  [{z}]")
    # uzupełnienia (90minut + Wikidata + kontrola) nakładane po każdym przebudowaniu modelu — inaczej giną
    import uzupelnienia
    uzupelnienia.zastosuj(woj)


# ——————————————————————————————————————— 8. TS (wpięcie w grę) ———————————————————————————————————————
from tsgen import etap_ts  # noqa: E402
from walidacja import etap_walidacja  # noqa: E402


def etap_mapa(woj, kf, odswiez=False):
    """Mapa Polski i podokręgi ZPN (scripts/mapa/pobierz.sh: pobiera brakujące dane do MAPA_DANE i buduje src/ui/zasoby)."""
    d = os.environ.get("MAPA_DANE", os.path.join(DANE, "_mapa"))
    log("uruchamiam: bash scripts/mapa/pobierz.sh", d)
    subprocess.run(["bash", "scripts/mapa/pobierz.sh", d], cwd=GRA)


def etap_stadiony3d(woj, kf, odswiez=False):
    cmd = ["python3", "scripts/stadiony/buduj.py", "--woj", kf["woj"], "--max-minut", str(kf.get("stadionyMinut", 60))]
    log("uruchamiam:", " ".join(cmd))
    subprocess.run(cmd, cwd=GRA)


FUN = {"struktura": etap_struktura, "kluby": etap_kluby, "geo": etap_geo, "wiki": etap_wiki, "futbolowo": etap_futbolowo, "wikimiasta": etap_wikimiasta, "europlan": etap_europlan, "kibice": etap_kibice, "herby": etap_herby,
       "stroje": etap_stroje, "model": etap_model, "ts": etap_ts, "walidacja": etap_walidacja, "stadiony3d": etap_stadiony3d, "mapa": etap_mapa}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", help="nazwa pliku konfiguracji z konfig/ (np. swietokrzyskie)")
    ap.add_argument("--wszystkie", action="store_true", help="wszystkie etapy łącznie ze stadionami 3D (OSM) i mapą podokręgów")
    ap.add_argument("--etap", action="append", choices=ETAPY + ["stadiony3d", "mapa"], help="etap(y) do uruchomienia (domyślnie wszystkie)")
    ap.add_argument("--od", choices=ETAPY, help="uruchom od tego etapu do końca")
    ap.add_argument("--odswiez", action="store_true", help="pobierz ponownie (ignoruj wyniki etapu)")
    ap.add_argument("--wpnij", action="store_true", help="przebuduj tylko pliki gry ze wszystkich gotowych województw")
    a = ap.parse_args()
    if a.wpnij:
        etap_ts(None, None); return
    if not a.woj:
        ap.error("podaj --woj")
    kf = konfig(a.woj)
    etapy = a.etap or (ETAPY[ETAPY.index(a.od):] if a.od else ETAPY)
    if a.wszystkie:
        etapy = [e for e in ETAPY if e != "walidacja"] + ["stadiony3d", "mapa", "ts", "walidacja"]
    for e in etapy:
        log(f"=== {a.woj}: {e}")
        FUN[e](a.woj, kf, a.odswiez)


if __name__ == "__main__":
    main()
