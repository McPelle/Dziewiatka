"""Nakładka danych młodzieżówek (łatka 1.4): prawdziwi trenerzy, sztaby i zawodnicy kadr U-21 … U-15 z .dane/mlodziez_sztaby.json
(mlodziez_sztaby.py: protokoły meczowe i zgłoszenia UEFA, kadry turniejów FIFA, Wikidane) na wynik buduj.py.

Wołane z buduj.py (`naloz(wynik, kadry)`) tuż przed zapisem plików. Samodzielnie — na już wygenerowanych plikach gry
(bez pełnego .dane/ z Wikipedii):  python3 -I mlodziez_nakladka.py --na-danych   (czyta i nadpisuje kraje.ts i kadry.ts).

Kolejność źródeł trenera kategorii (pierwsze trafienie wygrywa; ta sama osoba z kilku źródeł — scalamy datę ur. i źródła):
  1. UEFA, protokół NAJNOWSZEGO meczu kadry (sezon 2026/27: el. ME U-21 2027, el. ME U-19/U-17 2027; ME U-19/U-17 2026) — trener prowadzący;
  2. FIFA, kadra MŚ U-17 Katar 2026 (XI–XII 2026) — trener główny (Role 0) i asystenci (Role 1);
  3. dotychczasowy trener z infoboksu en.wikipedii (już w danych);
  4. Wikidane: P286 bez daty końca, z datą początku od 2022 r. (starsze, nieaktualizowane wpisy pomijamy);
  5. FIFA, kadra MŚ U-20 Chile 2025 (IX–X 2025) — tylko gdy nic nowszego;
  6. inne wersje językowe Wikipedii (mlodziez_trenerzy_iw.py) — artykuł edytowany od 2025 r., bez sprzeczności z nowszą edycją.
W Europie kadra MŚ U-17 2026 (rocznik 2009) to w sezonie 2026/27 kadra U-18 — tam trafia jej trener.
Kadra A: tylko luka (infoboks „Vacant”) → trener z protokołu najnowszego meczu Ligi Narodów 2026/27.
Nowa kategoria powstaje tylko wtedy, gdy źródło potwierdza drużynę (trener z protokołu/kadry turnieju albo zawodnicy z kadry turnieju).
Zawodnicy: protokoły i zgłoszenia UEFA, kadry turniejów FIFA → mlodziez.oczysc (roczniki sezonu 2026/27, bez dubli, do 23 w kategorii).
Nic nie zgadujemy: brak w źródłach = trener/zawodnicy z generatora gry."""
import json, os, re, sys, unicodedata
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mlodziez

TU = os.path.dirname(os.path.abspath(__file__))
B = os.environ.get("RZ_DANE") or os.path.join(TU, ".dane")
GRA = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D = os.path.join(GRA, "src", "data", "reprezentacje-zagraniczne")
KAT = ["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"]
MLODZ = KAT[1:]
U_KOD = {"KOS": "KVX"}
U_POZ = {"GOALKEEPER": "BR", "DEFENDER": "OBR", "MIDFIELDER": "POM", "FORWARD": "NAP"}
F_POZ = {0: "BR", 1: "OBR", 2: "POM", 3: "NAP"}
WD_OD = "2022-01-01"   # Wikidane: tylko trenerzy z datą objęcia od 2022 r.
IW_OD = "2025-01-01"   # inne Wikipedie: tylko artykuły edytowane od 2025 r.
LACINKA = re.compile(r"[A-Za-zÀ-ɏḀ-ỿ' .\-]+")
WAKAT = re.compile(r"vacante?|vakant|vago|à pourvoir|sin (?:entrenador|técnico)|nicht besetzt|brak|yok|kosong|bỏ trống", re.I)
F_ROLA = {0: "Selekcjoner", 1: "Asystent selekcjonera"}
ISO3_FIFA = dict(mlodziez.ISO_FIFA)


def bez(x):
    return "".join(c for c in unicodedata.normalize("NFD", x or "") if unicodedata.category(c) != "Mn").lower().strip()


def wielkie(t):
    return t.upper() == t and any(c.isalpha() for c in t)


def tytul(t):
    """„ALCOCER” → „Alcocer”, „O'NEILL” → „O'Neill”, „DE LA CRUZ” → „De La Cruz” (segmenty po myślniku i apostrofie)."""
    return re.sub(r"[^\W\d_]+", lambda m: m.group(0)[:1].upper() + m.group(0)[1:].lower(), t)


def dziel_fifa(n):
    """FIFA zapisuje nazwisko WIELKIMI literami: „Jose ALCOCER”. Całość wielkimi (kilka wyrazów) → niejednoznaczne → None."""
    cz = (n or "").split()
    if not cz:
        return None
    if len(cz) == 1:
        return "", tytul(cz[0]) if wielkie(cz[0]) else cz[0]
    wk = [wielkie(c) and len(re.sub(r"\W", "", c)) > 1 for c in cz]
    if all(wk) or not any(wk):
        return None
    i = wk.index(True)
    if not all(wk[i:]):   # „ALCOCER Jose” (nazwisko na początku) — też poprawne, inaczej niejednoznaczne
        j = len(wk) - 1 - wk[::-1].index(True)
        if all(wk[:j + 1]) and not any(wk[j + 1:]):
            return " ".join(cz[j + 1:]), tytul(" ".join(cz[:j + 1]))
        return None
    return " ".join(cz[:i]), tytul(" ".join(cz[i:]))


def u_dziel(z):
    """Imię / nazwisko z internationalName; granica wg nazwiska na koszulce (jak buduj.py)."""
    n = z.get("internationalName") or ""
    sh = (z.get("nationalShirtName") or z.get("clubShirtName") or "").strip()
    cz = n.split()
    if sh and len(cz) > 1:
        for i in range(1, len(cz)):
            if bez(" ".join(cz[i:])) == bez(sh):
                return " ".join(cz[:i]), " ".join(cz[i:])
    return (" ".join(cz[:-1]), cz[-1]) if len(cz) > 1 else ("", n)


def ta_sama(a, b):
    """Ta sama osoba: zgodne nazwisko (bez znaków diakrytycznych; nazwisko złożone; różnica transliteracji — Eyyubov/Eyubov)
    i zgodne imię (pierwsza litera albo zdrobnienie zawarte w pełnym imieniu — Tony/Anthony)."""
    from difflib import SequenceMatcher
    na, nb = bez(a.get("nazwisko")), bez(b.get("nazwisko"))
    if not na or not nb:
        return False
    zn = na == nb or na in nb.split() or nb in na.split() or (len(na) > 4 and len(nb) > 4 and (na.startswith(nb) or nb.startswith(na))) \
        or (len(na) > 4 and SequenceMatcher(None, na, nb).ratio() >= 0.85)
    ia, ib = bez(a.get("imie")), bez(b.get("imie"))
    return zn and (not ia or not ib or ia[0] == ib[0] or ia in ib or ib in ia)


SMIEC = re.compile(r"^(vacant|tba|tbd|n/?a|unknown|none|to be (?:confirmed|announced|appointed)|caretaker|interim)\b|\bvacant\b|\bto be confirmed\b", re.I)
# kolejność imię/nazwisko odwrócona w źródle (węgierski zapis „Nazwisko Imię” w polach firstName/lastName protokołu UEFA)
ZAMIANA = {("HUN", "Gerliczki", "Máté")}


def popraw_nazwe(o, kod=""):
    """Porządki w imieniu i nazwisku: tytuły (Dr.), dopiski kategorii („U19/U20:”), wielkość liter Mc…, odwrócona kolejność."""
    for k in ("imie", "nazwisko"):
        v = re.sub(r"^\s*U-?\d\d(?:\s*/\s*U-?\d\d)*\s*:\s*", "", o.get(k) or "")
        v = re.sub(r"^(?:Dr|Prof|Mr)\.?\s+", "", v.strip())
        v = re.sub(r",?\s+(?:Sr|Jr|Snr|Jnr)\.?$", "", v.strip())
        v = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m.group(1).upper(), v)
        o[k] = v.strip()
    if not o["nazwisko"] and o["imie"]:
        cz = o["imie"].split()
        o["imie"], o["nazwisko"] = (" ".join(cz[:-1]), cz[-1]) if len(cz) > 1 else ("", cz[0])
    if (kod, o["imie"], o["nazwisko"]) in ZAMIANA:
        o["imie"], o["nazwisko"] = o["nazwisko"], o["imie"]
    return o


def czysc_osoby(r, st):
    """Usuwa z danych wpisy-zaślepki z infoboksów („Vacant”, „TBD”, „unknown”…) — to nie są osoby; poprawia zapis nazw."""
    for kat, x in r["kategorie"].items():
        t = x.get("trener")
        if t:
            popraw_nazwe(t, r["kod"])
            if SMIEC.search((t["imie"] + " " + t["nazwisko"]).strip()) or not t["nazwisko"]:
                del x["trener"]; st["zaslepki"] += 1
        przed = len(x["sztab"])
        x["sztab"] = [popraw_nazwe(o, r["kod"]) for o in x["sztab"]]
        x["sztab"] = [o for o in x["sztab"] if o["nazwisko"] and not SMIEC.search((o["imie"] + " " + o["nazwisko"]).strip())]
        st["zaslepki"] += przed - len(x["sztab"])


def naloz(wynik, kadry, dane=None):
    p = f"{B}/mlodziez_sztaby.json"
    if dane is None:
        if not os.path.exists(p):
            print("mlodziez_nakladka: brak", p, "— pomijam")
            return {}
        dane = json.load(open(p))
    kod_pl = {r["kod"]: r["kraj"] for r in wynik.values()}
    kod_pl.update({"KOS": kod_pl.get("KVX", "Kosowo")})
    st = {"zaslepki": 0, "trener_nowy": 0, "trener_zmiana": 0, "trener_potw": 0, "sztab_dod": 0, "kat_nowa": 0, "zaw_dod": 0, "data_ur": 0}

    def osoba(rola, imie, nazw, kraj_kod=None, data=None):
        o = popraw_nazwe({"rola": rola, "imie": imie, "nazwisko": nazw}, kod_biez[0])
        kk = U_KOD.get(kraj_kod or "", kraj_kod or "")
        if kk and kod_pl.get(kk):
            o["kraj"] = kod_pl[kk]
        if data and re.fullmatch(r"\d{4}-\d{2}-\d{2}", data) and data[:4] > "1930":
            o["dataUr"] = data
        return o

    def osoba_wd(w):
        """Osoba z elementu Wikidanych: imię P735 / nazwisko P734 zawarte w etykiecie, inaczej ostatni wyraz = nazwisko."""
        im = next((x for x in w.get("imiona") or [] if x and x in w["nazwa"]), None)
        nzw = next((x for x in w.get("nazwiska") or [] if x and x in w["nazwa"]), None)
        if nzw and im is None:
            im = w["nazwa"].replace(nzw, "").strip()
        if not nzw:
            cz = w["nazwa"].split()
            im, nzw = (" ".join(cz[:-1]), cz[-1]) if len(cz) > 1 else ("", w["nazwa"])
        ob = [ISO3_FIFA.get(x, x) for x in w.get("obywatelstwo") or [] if x]
        return osoba("Selekcjoner", im or "", nzw, ob[0] if len(ob) == 1 else None, w.get("dataUr"))

    IW = dane.get("inne_wiki") or {}
    UT = dane.get("uefa_trenerzy") or {}
    FI = dane.get("fifa") or {}
    WT = (dane.get("wd") or {}).get("trenerzy") or {}
    UZG = dane.get("uefa_zgloszenia") or []
    UDR = dane.get("uefa_druzyny") or {}
    UZA = dane.get("uefa_zawodnicy") or {}
    UTYP = {"NATIONAL_MEN_U21": "U21", "NATIONAL_MEN_U19": "U19", "NATIONAL_MEN_U17": "U17"}

    kod_biez = [""]
    for r in wynik.values():
        kod = r["kod"]
        kraj = r["kraj"]
        kod_biez[0] = kod
        czysc_osoby(r, st)
        if kod == "POL":   # kadry PZPN ma osobny generator (generatorReprezentacji) — nie ruszamy
            continue
        kand_zaw = []      # (wiersz, kat, opis)
        for kat in MLODZ:
            kandydaci = []   # (osoba, [źródła], sztab[], pewnosc)
            # 1. UEFA — protokół najnowszego meczu
            lu = sorted(UT.get(f"{kod}|{kat}") or [], key=lambda e: e["data"])
            if lu and lu[-1]["data"] >= "2026-07-01":
                e = lu[-1]
                g = next((o for o in e["osoby"] if o["rola"] == "Selekcjoner"), None)
                if g:
                    asy = [osoba(o["rola"], o["imie"], o["nazwisko"], o.get("krajKod")) for o in e["osoby"] if o is not g and o["rola"] != "Selekcjoner"]
                    kandydaci.append((osoba("Selekcjoner", g["imie"], g["nazwisko"], g.get("krajKod")), [e["url"]], asy, "uefa"))
            # 2./5. FIFA — kadra turnieju
            fk = kat
            if r["konf"] == "UEFA" and kat in ("U17", "U18"):
                # MŚ U-17 2026 (XI 2026) gra rocznik 2009 — w sezonie 2026/27 to w Europie kadra U-18 (U-17 UEFA = rocznik 2010, el. ME U-17 2027)
                fk = {"U17": "-", "U18": "U17"}[kat]
            for e in sorted(FI.get(f"{kod}|{fk}") or [], key=lambda e: e["kiedy"], reverse=True):
                aktualna = e["kiedy"] >= "2026-07"
                if not aktualna and kat != "U20":
                    continue
                gl = next((o for o in e["oficjele"] if o["rola"] == 0), None)
                if not gl:
                    continue
                nz = dziel_fifa(gl["nazwa"])
                if not nz:
                    continue
                szt = []
                for o in e["oficjele"]:
                    if o is gl or o["rola"] not in F_ROLA:
                        continue
                    d2 = dziel_fifa(o["nazwa"])
                    if d2:
                        szt.append(osoba(F_ROLA[o["rola"]], d2[0], d2[1], o.get("krajKod"), o.get("dataUr")))
                kandydaci.append((osoba("Selekcjoner", nz[0], nz[1], gl.get("krajKod"), gl.get("dataUr")), [e["url"] + f" ({e['roz']})"], szt,
                                  "fifa" if aktualna else "fifa_stara"))
                break
            # 4. Wikidane
            w = WT.get(f"{kod}|{kat}")
            wd_os = None
            if w and w.get("nazwa"):
                wd_os = (osoba_wd(w), [f"https://www.wikidata.org/wiki/{w['qid']} (P286 w https://www.wikidata.org/wiki/{w['druzyna']}" + (f", od {w['od']})" if w.get("od") else ")")],
                         [], "wd")
            # 4a. inne wersje językowe Wikipedii — pole trenera infoboksu (artykuł edytowany od 2025 r.)
            iw_os = None
            iw_l = [e for e in sorted(IW.get(f"{kod}|{kat}") or [], key=lambda e: e["edycja"], reverse=True) if e["edycja"] >= IW_OD and not WAKAT.search(e["tekst"] or "")]
            for i_, e in enumerate(iw_l):
                if e.get("osoba") and e["osoba"].get("nazwa") and LACINKA.fullmatch(e["osoba"]["nazwa"]):
                    o_ = osoba_wd(e["osoba"])
                elif LACINKA.fullmatch(e["tekst"] or "") and 2 <= len(e["tekst"].split()) <= 5 and not SMIEC.search(e["tekst"]) and not WAKAT.search(e["tekst"]):
                    cz = e["tekst"].split()
                    o_ = osoba("Selekcjoner", " ".join(cz[:-1]), cz[-1])
                else:
                    continue
                # nowsza edycja innej wersji językowej podaje kogoś innego (albo nazwisko w innym alfabecie, którego nie porównamy) → niepewne, pomijamy
                if any(not (x.get("osoba") and ta_sama(osoba_wd(x["osoba"]), o_)) and not (LACINKA.fullmatch(x["tekst"] or "") and x["tekst"].split()
                       and ta_sama({"imie": " ".join(x["tekst"].split()[:-1]), "nazwisko": x["tekst"].split()[-1]}, o_)) for x in iw_l[:i_]):
                    break
                iw_os = (o_, [e["url"] + f" (infoboks, edycja {e['edycja']})"] + ([f"https://www.wikidata.org/wiki/{e['osoba']['qid']}"] if e.get("osoba") else []), [], "iw")
                break
            x = r["kategorie"].get(kat)
            stary = x.get("trener") if x else None
            # wybór
            wybor = None
            for k_ in kandydaci:
                if k_[3] in ("uefa", "fifa"):
                    wybor = k_; break
            if not wybor and stary:
                wybor = None   # zostaje infoboks en.wikipedii
            elif not wybor and wd_os and (w.get("od") or "") >= WD_OD:
                wybor = wd_os
            elif not wybor:
                wybor = next((k_ for k_ in kandydaci if k_[3] == "fifa_stara"), None) or iw_os
            if not wybor and not stary:
                continue
            if x is None:
                # kategorii nie ma w grze, a źródło potwierdza drużynę z aktualnym trenerem (protokół UEFA, kadra FIFA,
                # element Wikidanych z trenerem od 2022 r.) → tworzymy ją (zawodnicy: prawdziwi z kadr turniejów, braki — generator)
                if not wybor:
                    continue
                x = {"sztab": [], "stadiony": [], "pole": [], "turnieje": [], "zawodnikow": 0, "zrodla": []}
                r["kategorie"][kat] = x
                st["kat_nowa"] += 1
            if wybor:
                nowy = wybor[0]
                # ta sama osoba w innych źródłach → data ur., źródła
                for inny in [k_ for k_ in kandydaci + [o_ for o_ in (wd_os, iw_os) if o_] if k_ is not wybor]:
                    if ta_sama(nowy, inny[0]):
                        if not nowy.get("dataUr") and inny[0].get("dataUr"):
                            nowy["dataUr"] = inny[0]["dataUr"]; st["data_ur"] += 1
                        if not nowy.get("kraj") and inny[0].get("kraj"):
                            nowy["kraj"] = inny[0]["kraj"]
                        wybor[1].extend(u for u in inny[1] if u not in wybor[1])
                        for s_ in inny[2]:
                            if not any(ta_sama(s_, o) for o in wybor[2]):
                                wybor[2].append(s_)
                if stary and ta_sama(stary, nowy):
                    for k2 in ("dataUr", "kraj"):
                        if not stary.get(k2) and nowy.get(k2):
                            stary[k2] = nowy[k2]
                    st["trener_potw"] += 1
                else:
                    if stary:
                        st["trener_zmiana"] += 1
                        x["sztab"] = [o for o in x["sztab"] if not ta_sama(o, nowy)]
                    else:
                        st["trener_nowy"] += 1
                    x["trener"] = nowy
                x["zrodla"].extend(u for u in wybor[1] if u not in x["zrodla"])
                for s_ in wybor[2]:
                    if not any(ta_sama(s_, o) for o in x["sztab"]) and not ta_sama(s_, x["trener"]):
                        x["sztab"].append(s_); st["sztab_dod"] += 1
            if x.get("trener") and not x["trener"].get("dataUr") and wd_os and ta_sama(x["trener"], wd_os[0]) and wd_os[0].get("dataUr"):
                x["trener"]["dataUr"] = wd_os[0]["dataUr"]; st["data_ur"] += 1
                x["zrodla"].extend(u for u in wd_os[1] if u not in x["zrodla"])
        # zawodnicy z kadr turniejów FIFA (data ur., pozycja, wzrost) — przydział wg rocznika niżej
        for kat in MLODZ:
            for e in FI.get(f"{kod}|{kat}") or []:
                for z in e["zawodnicy"]:
                    nz = dziel_fifa(z["nazwa"])
                    if not nz or not z.get("dataUr"):
                        continue
                    kand_zaw.append(([int(z.get("nr") or 0), F_POZ.get(z.get("poz"), ""), nz[0], nz[1], z["dataUr"], "", "",
                                      int(z["wzrost"]) if 140 < (z.get("wzrost") or 0) < 215 else 0, int(z["waga"]) if 45 < (z.get("waga") or 0) < 125 else 0, -1, -1, 0],
                                     kat, e["url"]))
        # zawodnicy UEFA: zgłoszenia (odświeżone) i protokoły meczowe
        for z in UZG:
            t = UDR.get(z.get("nationalTeamId") or "")
            if not t or U_KOD.get(t.get("teamCode"), t.get("teamCode")) != kod or t.get("teamTypeDetail") not in UTYP or not z.get("birthDate"):
                continue
            im, nz = u_dziel(z)
            kl = UDR.get(z.get("clubId") or "")
            kand_zaw.append(([int(z.get("nationalJerseyNumber") or 0), U_POZ.get(z.get("nationalFieldPosition") or z.get("fieldPosition"), ""), im, nz, z["birthDate"],
                              kl["internationalName"] if kl else "", U_KOD.get(kl["countryCode"], kl["countryCode"]) if kl else "",
                              z.get("height") if 140 < (z.get("height") or 0) < 215 else 0, z.get("weight") if 45 < (z.get("weight") or 0) < 125 else 0, -1, -1, 0],
                             UTYP[t["teamTypeDetail"]], "https://comp.uefa.com/v2/players"))
        for z in UZA.values():
            for kk, kat_, data in z.get("_kat") or []:
                if kk != kod:
                    continue
                im, nz = u_dziel(z)
                kand_zaw.append(([int(z.get("nationalJerseyNumber") or 0), U_POZ.get(z.get("nationalFieldPosition") or z.get("fieldPosition"), ""), im, nz, z["birthDate"], "", "",
                                  0, 0, -1, -1, 0], kat_, "https://match.uefa.com/v5/matches (protokoły meczów)"))
                break
        # kategorie potwierdzone tylko kadrą turnieju (bez trenera) — tworzymy, gdy turniej jest aktualny (kadra FIFA 2026)
        for kat in MLODZ:
            if kat in r["kategorie"]:
                continue
            e = next((e for e in FI.get(f"{kod}|{kat}") or [] if e["kiedy"] >= "2026-07"), None)
            if e and e["zawodnicy"]:
                r["kategorie"][kat] = {"sztab": [], "stadiony": [], "pole": [], "turnieje": [], "zawodnikow": 0, "zrodla": [e["url"] + f" ({e['roz']})"]}
                st["kat_nowa"] += 1
        # kadra A bez selekcjonera (infoboks: „Vacant”) → trener z protokołu najnowszego meczu Ligi Narodów 2026/27 (także tymczasowy)
        xa = r["kategorie"].get("A")
        lu = sorted(UT.get(f"{kod}|A") or [], key=lambda e: e["data"])
        if xa is not None and not xa.get("trener") and lu and lu[-1]["data"] >= "2026-09-01":
            g = next((o for o in lu[-1]["osoby"] if o["rola"] == "Selekcjoner"), None)
            if g:
                xa["trener"] = osoba("Selekcjoner", g["imie"], g["nazwisko"], g.get("krajKod"))
                xa["sztab"] = [o for o in xa["sztab"] if not ta_sama(o, xa["trener"])]
                xa["zrodla"].append(lu[-1]["url"]); st["trener_A"] = st.get("trener_A", 0) + 1
        r["kategorie"] = {k: r["kategorie"][k] for k in KAT if k in r["kategorie"]}
        # przydział zawodników wg rocznika sezonu 2026/27 (mlodziez.oczysc: bez dubli, do 23 w kategorii)
        if kand_zaw:
            kk_ = kadry.setdefault(kraj, {})
            # ten sam zawodnik już w kadrze (imię i nazwisko, ten sam rocznik), ale z inną datą (Wikipedia/Wikidane: często 1 stycznia
            # albo literówka) → data, wzrost i klub z oficjalnej kadry UEFA/FIFA; dzięki temu oczysc() nie doda go drugi raz
            idx = {}
            for ws in kk_.values():
                for w in ws:
                    idx.setdefault((bez(w[2]), bez(w[3]), w[4][:4]), []).append(w)
            for w_, _, _ in kand_zaw:
                for w in idx.get((bez(w_[2]), bez(w_[3]), w_[4][:4]), []):
                    if w[4] != w_[4] and len(w_[4]) == 10:
                        w[4] = w_[4]; st["data_popr"] = st.get("data_popr", 0) + 1
                    for i_ in (5, 6, 7, 8):
                        if not w[i_] and w_[i_]:
                            w[i_] = w_[i_]
            przed = {c: len(v) for c, v in kk_.items()}
            info = {c: ("", "") for c in r["kategorie"]}
            mlodziez.oczysc(kod, kk_, info, kand_zaw)
            zr_zaw = {}
            for w_, kat_, opis in kand_zaw:
                zr_zaw.setdefault(mlodziez.klucz(w_), opis)
            for c in list(kk_):
                if c not in r["kategorie"]:
                    if not kk_[c]:
                        del kk_[c]
                    continue
                dod = len(kk_[c]) - przed.get(c, 0)
                if dod > 0:
                    st["zaw_dod"] += dod
                    x = r["kategorie"][c]
                    for w_ in kk_[c]:
                        u = zr_zaw.get(mlodziez.klucz(w_))
                        if u and not any(z_.startswith(u.split(" ")[0]) for z_ in x["zrodla"]):
                            x["zrodla"].append(u)
                r["kategorie"][c]["zawodnikow"] = len(kk_[c])
            if not kk_:
                del kadry[kraj]
        # porządki w kadrach młodzieżowych kraju: ten sam zawodnik (imię, nazwisko, data) dwa razy w młodzieżówkach → zostaje w najmłodszej
        # kategorii, w której jest (gra w starszej to osobne powołanie, a w grze jedna osoba = jedno id i DNA); data ur. z przyszłości
        # (błąd źródła, np. 2026 zamiast 2008) → wiersz odpada
        kk_ = kadry.get(kraj) or {}
        widz = set()
        for c in reversed(MLODZ):
            if c not in kk_:
                continue
            nowe = []
            for w in kk_[c]:
                kl = (bez(w[2]), bez(w[3]), w[4])
                if kl in widz or (w[4][:4].isdigit() and int(w[4][:4]) > mlodziez.SEZON - 13):
                    st["dubel_usun"] = st.get("dubel_usun", 0) + 1
                    continue
                widz.add(kl); nowe.append(w)
            kk_[c] = nowe
            if c in r["kategorie"]:
                r["kategorie"][c]["zawodnikow"] = len(nowe)
    return st


# ——— tryb samodzielny: na wygenerowanych plikach gry ———
NAGL = "// WYGENEROWANE przez scripts/reprezentacje-zagraniczne/buduj.py — nie edytuj ręcznie (README tamże).\n"
js = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))


def wczytaj_ts(plik):
    t = open(f"{D}/{plik}", encoding="utf-8").read()
    return json.loads(json.loads(re.search(r"JSON\.parse\((\".*\")\);", t, re.S).group(1)))


def zapisz_kraje(wynik):
    with open(f"{D}/kraje.ts", "w", encoding="utf-8") as f:
        f.write(NAGL + "// Reprezentacje rywali: federacja, ranking FIFA, historia, bilans z Polską, sztaby, stadiony, stroje, emblemat (ładowane LENIWIE).\n")
        f.write('import type { ReprezentacjaZ } from "./typy";\n\n')
        f.write("// dane jako JSON (szybsze dla kompilatora TypeScript i parsera JS niż wielki literał obiektu)\n")
        f.write("export const REPREZENTACJE: Record<string, ReprezentacjaZ> = JSON.parse(" + js(js(wynik)) + ");\n")


def zapisz_kadry(kadry):
    with open(f"{D}/kadry.ts", "w", encoding="utf-8") as f:
        f.write(NAGL + "// Kadry reprezentacji rywali (en.wikipedia „Current squad” + Wikidane: wzrost/waga). Wiersz: WierszZ (typy.ts). Ładowane LENIWIE.\n")
        f.write('import type { KatZ, WierszZ } from "./typy";\n\n')
        f.write("export const KADRY_Z: Record<string, Partial<Record<KatZ, WierszZ[]>>> = JSON.parse(" + js(js(kadry)) + ");\n")


if __name__ == "__main__":
    if "--na-danych" not in sys.argv:
        print(__doc__)
        sys.exit(0)
    wynik, kadry = wczytaj_ts("kraje.ts"), wczytaj_ts("kadry.ts")
    print(naloz(wynik, kadry))
    if "--sucho" not in sys.argv:
        zapisz_kraje(wynik); zapisz_kadry(kadry)
        print("zapisano kraje.ts i kadry.ts")
