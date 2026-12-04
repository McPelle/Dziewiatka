#!/usr/bin/env python3
"""Rozbudowa prawdziwych obiektów klubów z OpenStreetMap (dane ODbL, © autorzy OpenStreetMap) — dopełnienie pipeline'u
scripts/stadiony (jego moduły są tylko IMPORTOWANE, bez zmian; zapis do tych samych plików: dane/obiekty.json,
dane/status.json, pamięć .cache/raw → src/data/stadionyOsm.ts, src/data/otoczenieOsm.ts, dane/raport.txt).

  python3 scripts/stadiony-dane/obiekty.py --wszystko          # trzy kroki poniżej + przekodowanie i raport
  python3 scripts/stadiony-dane/obiekty.py --wspolne           # klub na cudzym stadionie (WSPOLNE_STADIONY w ksztaltyStadionow.ts)
  python3 scripts/stadiony-dane/obiekty.py --orliki            # klub „na orliku”: pełnowymiarowe boisko obok
  python3 scripts/stadiony-dane/obiekty.py --nieznalezione     # kluby bez obiektu: boisko po ulicy / miejscowości z adresu
  python3 scripts/stadiony-dane/obiekty.py --przyblizone       # reszta: obiekt przybliżony w miejscowości klubu (każdy klub ma obiekt)
  python3 scripts/stadiony-dane/obiekty.py --trybuny           # trybuny z dodatkowych znaczników OSM (bez sieci)
  python3 scripts/stadiony-dane/obiekty.py --pobierz-trybuny   # odśwież .cache/trybuny_pl.json (Overpass, 15 kafli)

Zasady: tylko jednoznaczne trafienia, inaczej klub zostaje bez zmian (gra ma obiekt z profilu / otoczenie z DNA).
Sieć jak w pipeline (siec.py: ogólny User-Agent bez danych osobowych, limit na host, czekanie przy 429/504) — i dodatkowa
przerwa ≥ 2 s między zapytaniami Overpass tego skryptu.

1. ORLIKI — w obiekty.json boisko < 60 × 35 m (orlik, boisko szkolne, „pitch” narysowany fragmentem), a mecze ligowe
   seniorów wymagają boiska co najmniej 90 × 45 m (Przepisy gry, art. 1). Jeśli w promieniu 450 m od punktu lokalizacji jest
   DOKŁADNIE JEDNO duże boisko piłkarskie z OSM (leisure=pitch, sport=soccer albo bez sportu, > 4000 m², dłuższy bok ≥ 85 m)
   albo jedno wyraźnie najbliższe (drugie ≥ 2× dalej) — to ono jest obiektem klubu (typ `boisko_pelnowymiarowe`).
   Ten sam krok dla klubów z „obiektem z profilu” (pewna lokalizacja, a boiska nie znaleziono — zwykle sport=football,
   którego analiza pipeline'u nie liczyła): jedyne duże boisko w 300 m (typ `boisko_obok_profilu`).
2. NIEZNALEZIONE — klub bez obiektu, ale z adresem/stadionem w danych gry:
   a) ULICA: ulica z adresu („Grabińska 3b, Łódź”) w OSM (highway z tą nazwą do 8 km od miejscowości) → duże boisko
      ≤ 150 m od tej ulicy, jedyne (typ `ulica_osm`);
   b) MIEJSCOWOŚĆ Z ADRESU („Wołucza 14”, „Rudnik Szlachecki 38”): węzeł place o tej nazwie ≤ 25 km od klubu → jedyne
      duże boisko, którego najbliższą miejscowością jest właśnie ona, ≤ 1,5 km (typ `miejscowosc_adresu_osm`);
   c) NAZWA STADIONU / KLUBU w nazwie lub operatorze boiska, obejmującego leisure=stadium/sports_centre (typ `nazwa_osm2`).
3. TRYBUNY — kluby z boiskiem, ale bez trybun w obiekty.json. Dowody w danych OSM wokół boiska:
   building=roof wzdłuż linii bocznej lub bramkowej (0–22 m od linii, dłuższy bok ≥ 12 m i ≥ 2,2× krótszy — zadaszona
   trybuna/wiata dla widzów), budynek o nazwie „Trybuna…”, building=grandstand/stadium/stand, leisure=bleachers
   i man_made=grandstand także jako PUNKTY (pipeline liczył tylko obrysy). Trybuna zapisuje się z polem `zr`
   (skąd wiadomo) — i jest powtarzalnie odtwarzana po każdym przebiegu pipeline'u.
"""
import argparse, json, math, os, re, sys, time

TU = os.path.dirname(os.path.abspath(__file__))
ST = os.path.join(TU, "..", "stadiony")
sys.path.insert(0, ST)
import buduj, lokalizacja, siec  # noqa: E402
from siec import log  # noqa: E402

# sport=football na polskich boiskach to piłka nożna (tak samo liczy lokalizacja.kandydaci); analiza.py pipeline'u
# przyjmowała tylko „soccer” — w tym procesie oba (bez zmiany pliku pipeline'u)
import analiza  # noqa: E402
analiza.pilkarskie = lambda t: t.get("leisure") == "pitch" and (not t.get("sport") or any(x in t.get("sport", "") for x in ("soccer", "football")))

CACHE = os.path.join(TU, ".cache"); os.makedirs(CACHE, exist_ok=True)
P_TRYB = os.path.join(CACHE, "trybuny_pl.json")
P_DZIENNIK = os.path.join(TU, "dziennik.json")  # co zmieniono (do testera i raportu)
_ost = [0.0]


def overpass(zap, timeout=200):
    d = time.time() - _ost[0]
    if d < 2.0: time.sleep(2.0 - d)
    for proba in range(4):
        js = siec.overpass_json(zap, timeout=timeout)
        _ost[0] = time.time()
        if js is not None: return js
        time.sleep(20 * (proba + 1))
    return None


def xy(lat, lon, lat0, lon0): return ((lon - lon0) * 111320 * math.cos(math.radians(lat0)), (lat - lat0) * 110540)


def duze(b): return b["id"] and b["pole"] > 4000 and dlugosc(b["pts"]) >= 85


def dlugosc(pts):
    if len(pts) < 3: return 0
    la0, lo0 = pts[0]
    p = [xy(a, b, la0, lo0) for a, b in pts]
    return max(math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]) for i in range(len(p)) for j in range(i + 1, len(p))) / 1.15  # przekątna → dłuższy bok (≈)


def wybierz(kand, lat, lon, maks):
    """Jedno boisko w promieniu albo jedno wyraźnie najbliższe (drugie ≥ 2× dalej)."""
    bl = sorted(((lokalizacja.odl(lat, lon, b["c"][0], b["c"][1]), b) for b in kand), key=lambda x: x[0])
    bl = [x for x in bl if x[0] <= maks]
    if len(bl) == 1 or len(bl) >= 2 and bl[1][0] >= 2 * max(bl[0][0], 40): return bl[0][1]
    return None


def przetworz(k, obiekty, status, nowy, po, dz, powod):
    n = k["nazwa"]; raw = os.path.join(buduj.RAW, buduj.klucz(n) + ".json")
    stary = obiekty.get(n); wolne = bool(nowy.get("wolne")); obiekty[n] = nowy  # przetworz_klub zdejmuje „wolne” z tego słownika
    if os.path.exists(raw): os.replace(raw, raw + ".stary")
    try: st = buduj.przetworz_klub(k, obiekty, status, 1, "overpass", True, po)
    except Exception as e: st = "blad"; log("wyjątek", n, str(e)[:100])
    if st == "ok" and nowy.get("osm") and str(obiekty.get(n, {}).get("boisko", {}).get("osm")) != str(nowy["osm"]): st = "inne_boisko"  # analiza wybrała inne boisko
    if st != "ok" or ("boisko" not in obiekty.get(n, {}) and not (wolne and obiekty.get(n, {}).get("profil"))):
        if stary is None: obiekty.pop(n, None)
        else: obiekty[n] = stary
        if os.path.exists(raw + ".stary"): os.replace(raw + ".stary", raw)
        log("bez zmian (nie udało się pobrać/obrysować):", n); return False
    if os.path.exists(raw + ".stary"): os.remove(raw + ".stary")
    status[n] = "ok"
    if nowy.get("przyblizony"): obiekty[n]["przyblizony"] = True; obiekty[n]["typ"] = nowy["typ"]
    b = obiekty[n].get("boisko") or {"dl": 0, "sz": 0}
    dz.append({"klub": n, "krok": powod, "typ": nowy["typ"], "boisko": [b["dl"], b["sz"]], "osm": b.get("osm"), "przed": (stary or {}).get("boisko", {}).get("dl")})
    log("✓", powod, n, f"{b['dl']}×{b['sz']} m", nowy.get("zapytanie", ""))
    return True


# ——— 1. orliki ———
def orliki(kluby, obiekty, status, po, dz):
    for k in kluby:
        n = k["nazwa"]; o = obiekty.get(n, {}); b = o.get("boisko")
        profil = bool(o.get("profil")) and not b and "lat" in o  # „obiekt z profilu”: boiska nie znaleziono (np. sport=football)
        if o.get("dziedziczy") or not (profil or b and (b["dl"] < 60 or b["sz"] < 35)): continue
        b = b or {"dl": 0, "sz": 0}
        # punkt lokalizacji (adres/obiekt) bywa do ~400 m od boiska, które pipeline wybrał z wycinka ±300 m — szukamy w 450 m
        kc = lokalizacja.kandydaci(o["lat"], o["lon"], 600)
        if not kc: continue
        kand = [x for x in kc[0] if duze(x) and x["id"] != str(b.get("osm"))]
        w = wybierz(kand, o["lat"], o["lon"], 300 if profil else 450)
        if not w: log("orlik — brak jednoznacznego dużego boiska obok:", n, f"{b['dl']}×{b['sz']}"); continue
        nowy = {"lat": w["c"][0], "lon": w["c"][1], "osm": w["id"], "typ": "boisko_obok_profilu" if profil else "boisko_pelnowymiarowe", "pewnosc": "dobra",
                "zapytanie": (f"przy {o.get('zapytanie', '')}" if profil else f"obok {b['dl']}×{b['sz']} m: {o.get('zapytanie', '')}")[:80]}
        przetworz(k, obiekty, status, nowy, po, dz, "profil" if profil else "orlik")


# ——— 2. nieznalezione ———
def ulica_numer(adres):
    a = re.sub(r"\d\d-\d\d\d", "", lokalizacja.czysc_adres(adres or ""))
    a = re.sub(r"^(ul\.|al\.|os\.|pl\.)\s*", "", a.strip(), flags=re.I)
    cz = [c.strip() for c in a.split(",") if c.strip()]
    if not cz: return None, None, None
    m = re.match(r"^(.*?[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ.])\s+(\d+\w*(?:/\d+)?)$", cz[0])
    if m: return m.group(1).strip(), m.group(2), (cz[1] if len(cz) > 1 else None)
    return cz[0], None, (cz[1] if len(cz) > 1 else None)


def nieznalezione(kluby, obiekty, status, po, dz):
    ma = set(buduj.koduj.wczytaj_otoczenie())
    for k in kluby:
        n = k["nazwa"]
        if n in ma or (obiekty.get(n, {}).get("dziedziczy") and obiekty[n]["dziedziczy"] in ma): continue
        if os.path.exists(os.path.join(buduj.RAW, buduj.klucz(n) + ".json")): continue
        gps = k.get("gps")
        if not gps or not (k.get("adres") or k.get("stadion")): continue
        ul, nr, miej = ulica_numer(k.get("adres"))
        kc = lokalizacja.kandydaci(gps[0], gps[1], 9000)
        if not kc: continue
        boiska, _, miejsca = kc
        wiel = [b for b in boiska if duze(b)]
        w, typ, q = None, None, None
        # c) nazwa stadionu/klubu w nazwach obiektu OSM
        kt, ks = lokalizacja.tokeny(k, lokalizacja.miejscowosc(k)[0])
        silne = [t for t in kt + ks if t not in lokalizacja.SLABE and len(t) >= 5]
        traf = [b for b in wiel if any(lokalizacja.pasuje(t, b["nazwy"]) for t in silne)]
        if len(traf) == 1: w, typ, q = traf[0], "nazwa_osm2", traf[0]["nazwy"][:60]
        # a) ulica z adresu
        if not w and ul and len(lokalizacja.norm(ul)) >= 4 and not re.match(r"^\d", ul):
            nazwa = ul.split()[-1] if len(ul.split()) > 1 and ul.split()[0].lower() in ("gen.", "ks.", "św.", "im.") else ul
            zap = f'[out:json][timeout:60];way["highway"]["name"~"{re.escape(nazwa)}$",i](around:8000,{gps[0]},{gps[1]});out geom tags;'
            js = overpass(zap)
            pkt = []
            for e in (js or {}).get("elements", []):
                if miej and lokalizacja.norm(miej) not in lokalizacja.norm(e.get("tags", {}).get("addr:city", "") + " " + miej): pass
                pkt += [(g["lat"], g["lon"]) for g in e.get("geometry") or [] if g]
            if pkt:
                bl = [b for b in wiel if min(lokalizacja.odl(b["c"][0], b["c"][1], a, c) for a, c in pkt) < 150]
                if len(bl) == 1: w, typ, q = bl[0], "ulica_osm", ul
        # b) miejscowość z adresu (wieś, przysiółek)
        if not w:
            kand_m = [x for x in ([ul] if ul and not nr is None else []) + ([miej] if miej else []) + ([ul] if ul and nr is None else []) if x]
            for nazwa in kand_m:
                mm = [m for m in miejsca if lokalizacja.norm(m[2]) == lokalizacja.norm(nazwa) and m[3] in ("village", "hamlet", "town", "suburb", "isolated_dwelling")
                      and lokalizacja.odl(gps[0], gps[1], m[0], m[1]) < 25000]
                if len(mm) != 1: continue
                m0 = mm[0]; kc2 = lokalizacja.kandydaci(m0[0], m0[1], 1500)
                if not kc2: continue
                nasze = [b for b in kc2[0] if duze(b) and b["miejsce"] and lokalizacja.norm(b["miejsce"][2]) == lokalizacja.norm(m0[2])
                         and lokalizacja.odl(m0[0], m0[1], b["c"][0], b["c"][1]) < 1500]
                if len(nasze) == 1: w, typ, q = nasze[0], "miejscowosc_adresu_osm", nazwa; break
        if not w: log("nadal brak:", n, "|", k.get("stadion"), "|", k.get("adres")); continue
        przetworz(k, obiekty, status, {"lat": w["c"][0], "lon": w["c"][1], "osm": w["id"], "typ": typ, "pewnosc": "dobra", "zapytanie": q}, po, dz, "nieznaleziony")


# ——— 4. przybliżone (polecenie: KAŻDY klub ma obiekt) ———
def przyblizone(kluby, obiekty, status, po, dz):
    """Kluby, których obiektu nie da się potwierdzić: obiekt PRZYBLIŻONY w miejscowości klubu (pole `przyblizony` w
    obiekty.json — tylko wewnętrznie). 1) środek miejscowości (węzeł place z kafli OSM / Nominatim, zapas: współrzędne z gry);
    2) najbliższe duże boisko piłkarskie z OSM ≤ 3 km od środka (najpierw takie, którego najbliższą miejscowością jest ta),
    jeszcze NIEPRZYPISANE innemu klubowi → prawdziwa geometria i otoczenie (typ `przyblizony_boisko`); 3) inaczej wolne
    miejsce przy centrum: otoczenie z OSM + obiekt z profilu (typ `przyblizony_profil`)."""
    ma = set(buduj.koduj.wczytaj_otoczenie())
    zajete = {str(o.get("boisko", {}).get("osm")) for o in obiekty.values() if o.get("boisko")}
    for k in kluby:
        n = k["nazwa"]
        if n in ma or os.path.exists(os.path.join(buduj.RAW, buduj.klucz(n) + ".json")): continue
        baza = lokalizacja.baza_rezerw(n)
        if baza and (baza in ma or os.path.exists(os.path.join(buduj.RAW, buduj.klucz(baza) + ".json"))) and buduj.gra_znajdzie_rezerwy(n, baza): continue
        miasto, blisko = lokalizacja.miejscowosc(k)
        try: pm = lokalizacja.punkt_miejscowosci(k, miasto, blisko)
        except siec.NominatimNiedostepny: pm = None
        sr = (pm[0], pm[1]) if pm else (tuple(k["gps"]) if k.get("gps") else None)
        if not sr: log("przybliżony — brak położenia miejscowości:", n); continue
        kc = lokalizacja.kandydaci(sr[0], sr[1], 3000)
        nowy = None
        if kc:
            nm = lokalizacja.norm(miasto)
            wolne = [b for b in kc[0] if duze(b) and b["id"] not in zajete and lokalizacja.odl(sr[0], sr[1], b["c"][0], b["c"][1]) < 3000]
            wolne.sort(key=lambda b: (not (b["miejsce"] and lokalizacja.norm(b["miejsce"][2]) == nm), lokalizacja.odl(sr[0], sr[1], b["c"][0], b["c"][1])))
            if wolne:
                w = wolne[0]; zajete.add(w["id"])
                nowy = {"lat": w["c"][0], "lon": w["c"][1], "osm": w["id"], "typ": "przyblizony_boisko", "pewnosc": "przyblizona", "przyblizony": True, "zapytanie": miasto}
        if not nowy:
            nowy = {"lat": sr[0], "lon": sr[1], "typ": "przyblizony_profil", "pewnosc": "przyblizona", "przyblizony": True, "wolne": True, "zapytanie": miasto}
        if not przetworz(k, obiekty, status, nowy, po, dz, "przyblizony") and nowy.get("osm"):
            nowy = {"lat": sr[0], "lon": sr[1], "typ": "przyblizony_profil", "pewnosc": "przyblizona", "przyblizony": True, "wolne": True, "zapytanie": miasto}
            przetworz(k, obiekty, status, nowy, po, dz, "przyblizony")


# ——— 0. wspólne obiekty (klub gra na cudzym stadionie; pary w src/data/ksztaltyStadionow.ts → WSPOLNE_STADIONY) ———
def wspolne_pary():
    t = open(os.path.join(TU, "..", "..", "src", "data", "ksztaltyStadionow.ts"), encoding="utf-8").read()
    m = re.search(r"WSPOLNE_STADIONY[^=]*=\s*(\{[^}]*\})", t)
    return json.loads(m.group(1)) if m else {}


def wspolne(kluby, obiekty, status, dz):
    """Otoczenie i układ obiektu gospodarza pod nazwą klubu-najemcy; dotychczasowy (własny) obiekt najemcy przechodzi na jego
    rezerwy, jeśli nie mają własnych danych (gra sięga po dane „X” dla „X II” — tak nie trafiłyby na swój stadion)."""
    import shutil
    nazwy = {k["nazwa"]: k for k in kluby}
    for n, g in wspolne_pary().items():
        if n not in nazwy or obiekty.get(n, {}).get("wspolny") == g: continue
        rg = os.path.join(buduj.RAW, buduj.klucz(g) + ".json")
        if g not in obiekty or not os.path.exists(rg): log("wspólny obiekt — brak danych gospodarza:", g); continue
        rn = os.path.join(buduj.RAW, buduj.klucz(n) + ".json"); stary = obiekty.get(n)
        for r, kr in nazwy.items():
            if lokalizacja.baza_rezerw(r) != n or not stary or not os.path.exists(rn): continue
            rr = os.path.join(buduj.RAW, buduj.klucz(r) + ".json")
            if os.path.exists(rr) and not obiekty.get(r, {}).get("dziedziczy"): continue  # rezerwy mają własny obiekt
            d = json.load(open(rn, encoding="utf-8")); d["nazwa"] = r; d["poziom"] = kr["poziom"]
            json.dump(d, open(rr, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
            obiekty[r] = {**{x: v for x, v in stary.items() if x not in ("dziedziczy",)}, "typ": "rezerwy_obiekt_klubu", "zapytanie": f"dawny obiekt: {n}"}
            status[r] = "ok"; dz.append({"klub": r, "krok": "wspolny", "typ": "rezerwy_obiekt_klubu"}); log("✓ rezerwy na dawnym obiekcie:", r)
        d = json.load(open(rg, encoding="utf-8")); d["nazwa"] = n; d["poziom"] = nazwy[n]["poziom"]
        json.dump(d, open(rn, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
        obiekty[n] = {**{x: v for x, v in obiekty[g].items() if x not in ("dziedziczy", "gmina_niezgodna")}, "typ": "wspolny_obiekt", "wspolny": g, "zapytanie": g}
        status[n] = "ok"; dz.append({"klub": n, "krok": "wspolny", "typ": "wspolny_obiekt", "gospodarz": g}); log("✓ wspólny obiekt:", n, "→", g)


# ——— 3. trybuny ———
def pobierz_trybuny():
    el = {}
    for la in (49, 51, 53):
        for lo in (14, 16, 18, 20, 22):
            b = f"{la},{lo},{la + 2},{lo + 2.2}"
            zap = f'''[out:json][timeout:240];(
nwr["building"~"^(grandstand|stadium|stand)$"]({b});nwr["leisure"="bleachers"]({b});nwr["man_made"="grandstand"]({b});
nwr["building:part"="grandstand"]({b});nwr["building"]["name"~"[Tt]rybun"]({b});nwr["amenity"="grandstand"]({b}););out geom tags;'''
            js = overpass(zap, timeout=300)
            log("trybuny OSM", b, None if js is None else len(js["elements"]))
            for e in (js or {}).get("elements", []): el[(e["type"], e["id"])] = e
    json.dump(list(el.values()), open(P_TRYB, "w"))


def bok_trybuny(u, v, lp, L, W):
    if abs(v) >= W / 2 - 2 and abs(u) <= L / 2 + 5:
        return ("S" if v < 0 else "N"), (max(p[0] for p in lp) - min(p[0] for p in lp)) / L
    return ("W" if u < 0 else "E"), (max(p[1] for p in lp) - min(p[1] for p in lp)) / W


def pole(p):
    return abs(sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))) / 2


def trybuny(kluby, obiekty, dz):
    """Dodatkowe trybuny. Najpierw usuwa wcześniejsze dodatki (pole `zr`), więc przebieg jest powtarzalny."""
    tryb = json.load(open(P_TRYB)) if os.path.exists(P_TRYB) else []
    # punkty/obrysy z Overpass w siatce 0,01° (szybkie wyszukiwanie)
    siatka = {}
    for e in tryb:
        g = [(x["lat"], x["lon"]) for x in e.get("geometry") or [] if x] if e["type"] == "way" else [(e["lat"], e["lon"])] if e["type"] == "node" else []
        if e["type"] == "relation":
            for m in e.get("members", []):
                if m.get("role", "outer") in ("outer", "") and m.get("geometry"): g += [(x["lat"], x["lon"]) for x in m["geometry"] if x]
        if not g: continue
        c = (sum(a for a, _ in g) / len(g), sum(b for _, b in g) / len(g))
        siatka.setdefault((round(c[0], 2), round(c[1], 2)), []).append((e, g))
    ile = 0
    for k in kluby:
        n = k["nazwa"]; o = obiekty.get(n)
        if not o or "boisko" not in o or o.get("dziedziczy"): continue
        if o.get("trybuny") and any(t.get("zr") for t in o["trybuny"]): o["trybuny"] = [t for t in o["trybuny"] if not t.get("zr")]
        if o.get("trybuny"): continue
        L, W = o["boisko"]["dl"], o["boisko"]["sz"]
        if L < 60: continue
        nowe = []
        # a) surowe dane otoczenia (budynki w układzie boiska: x wzdłuż osi, z = −v)
        raw = os.path.join(buduj.RAW, buduj.klucz(n) + ".json")
        if os.path.exists(raw):
            d = json.load(open(raw, encoding="utf-8"))
            if d.get("boisko"):
                for bu in d["b"]:
                    lp = [(p[0], -p[1]) for p in bu["p"]]
                    xs = [p[0] for p in lp]; vs = [p[1] for p in lp]
                    cu, cv = sum(xs) / len(xs), sum(vs) / len(vs)
                    du, dv = max(xs) - min(xs), max(vs) - min(vs)
                    if abs(cu) < L / 2 - 2 and abs(cv) < W / 2 - 2: continue  # obrys całej „misy” (środek na boisku) — nie jedna trybuna
                    naz = re.search(r"trybun", bu.get("n") or "", re.I)
                    przy_boku = abs(cu) < L / 2 + 5 and W / 2 - 4 < abs(cv) < W / 2 + 22 and du >= 12 and du >= 2.2 * max(dv, 1)
                    przy_bramce = abs(cv) < W / 2 + 5 and L / 2 - 4 < abs(cu) < L / 2 + 22 and dv >= 12 and dv >= 2.2 * max(du, 1)
                    if bu["t"] == "roof" and (przy_boku or przy_bramce) or naz and math.hypot(cu, cv) < max(L, W) * 0.9 or bu["t"] in ("grandstand", "stadium", "stand") and abs(cu) < L / 2 + 40 and abs(cv) < W / 2 + 40:
                        bok, ext = bok_trybuny(cu, cv, lp, L, W)
                        nowe.append({"bok": bok, "d": round(min(1, ext), 2), "pole": round(pole(lp)), "dach": bu["t"] == "roof" or bool(re.search(r"zadasz", bu.get("n") or "", re.I)) or bool(bu.get("rs")),
                                     "zr": "roof" if bu["t"] == "roof" else "nazwa" if naz else "budynek"})
        # b) punkty i obrysy trybun z całej Polski (Overpass), w układzie boiska jak w analiza.py
        ang = math.radians(o["boisko"]["kat"]); ca, sa = math.cos(ang), math.sin(ang)
        for di in (-0.01, 0, 0.01):
            for dj in (-0.01, 0, 0.01):
                for e, g in siatka.get((round(o["lat"] + di, 2), round(o["lon"] + dj, 2)), []):
                    lp = []
                    for a, b in g:
                        x, y = xy(a, b, o["lat"], o["lon"]); lp.append((x * ca + y * sa, -x * sa + y * ca))
                    cu, cv = sum(p[0] for p in lp) / len(lp), sum(p[1] for p in lp) / len(lp)
                    if abs(cu) > L / 2 + 40 or abs(cv) > W / 2 + 40 or (abs(cu) < L / 2 - 2 and abs(cv) < W / 2 - 2): continue
                    if any(abs(t["_c"][0] - cu) < 8 and abs(t["_c"][1] - cv) < 8 for t in nowe if "_c" in t): continue
                    t = e.get("tags", {})
                    if len(lp) >= 3: bok, ext = bok_trybuny(cu, cv, lp, L, W); pl = round(pole(lp))
                    else: bok, ext = bok_trybuny(cu, cv, lp, L, W); ext, pl = 0.25, 120  # punkt: krótka trybuna (ok. ćwierć boku)
                    nowe.append({"bok": bok, "d": round(max(0.15, min(1, ext)), 2), "pole": pl, "_c": (cu, cv),
                                 "dach": t.get("covered") == "yes" or t.get("roof:shape") not in (None, "flat") or "roof" in t.get("building", ""),
                                 "zr": "osm_punkt" if len(lp) < 3 else "osm_obrys"})
        for t in nowe: t.pop("_c", None)
        if nowe:
            o["trybuny"] = nowe; ile += 1
            dz.append({"klub": n, "krok": "trybuny", "boki": sorted({t["bok"] for t in nowe}), "zr": sorted({t["zr"] for t in nowe}), "dach": any(t["dach"] for t in nowe)})
    log(f"trybuny: dodane dla {ile} klubów")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--wszystko", action="store_true"); ap.add_argument("--orliki", action="store_true")
    ap.add_argument("--nieznalezione", action="store_true"); ap.add_argument("--trybuny", action="store_true")
    ap.add_argument("--pobierz-trybuny", action="store_true"); ap.add_argument("--wspolne", action="store_true"); ap.add_argument("--przyblizone", action="store_true"); ap.add_argument("--kluby", nargs="+")
    a = ap.parse_args()
    obiekty = buduj.wczytaj(buduj.P_OBIEKTY, {}); status = buduj.wczytaj(buduj.P_STATUS, {})
    kluby = buduj.lista_klubow(); po = {k["nazwa"]: k for k in kluby}
    if a.kluby: kluby = [po[n] for n in a.kluby if n in po]
    kluby.sort(key=lambda k: (k["poziom"], k["nazwa"]))
    dz = json.load(open(P_DZIENNIK, encoding="utf-8")) if os.path.exists(P_DZIENNIK) else []
    dz = [x for x in dz if not (x["krok"] == "trybuny" and (a.trybuny or a.wszystko))]
    if a.pobierz_trybuny or (a.wszystko and not os.path.exists(P_TRYB)): pobierz_trybuny()
    if a.wspolne or a.wszystko: wspolne(buduj.lista_klubow(), obiekty, status, dz)
    try:
        if a.orliki or a.wszystko: orliki(kluby, obiekty, status, po, dz)
        if a.nieznalezione or a.wszystko: nieznalezione(kluby, obiekty, status, po, dz)
        if a.przyblizone or a.wszystko: przyblizone(kluby, obiekty, status, po, dz)
    except KeyboardInterrupt: log("przerwano — zapisuję")
    if a.trybuny or a.wszystko: trybuny(buduj.lista_klubow() if a.kluby else kluby, obiekty, dz)
    buduj.zapisz_json(buduj.P_STATUS, status); buduj.zapisz_json(buduj.P_OBIEKTY, obiekty)
    json.dump(dz, open(P_DZIENNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    wsz = buduj.lista_klubow() if a.kluby else kluby; nazwy = {k["nazwa"] for k in wsz}
    n_, razem, rozm = buduj.koduj_wszystko(nazwy)
    ks, ob = buduj.koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
    nb = buduj.raport(wsz, obiekty, status, razem, rozm, ks, ob)
    log(f"GOTOWE: otoczenie {razem}, kształty trybun {ks}, obiekty {ob}; nieznalezione {nb}")


if __name__ == "__main__":
    main()
