#!/usr/bin/env python3
"""POTWIERDZANIE STADIONÓW PRZYBLIŻONYCH (paczka 5 „Stadion i baza”, 9.12).

Kluby z flagą `przyblizony` w `scripts/stadiony/dane/obiekty.json` (obiekt wybrany „najbliższe duże boisko w miejscowości”
albo profil przy centrum) — próba znalezienia PRAWDZIWEGO obiektu klubu w OpenStreetMap innymi drogami niż pipeline:

  1. adres z danych gry (90minut / regiowyniki → `krajowe-adresy.ts`, `regionalne-adresy.ts`) geokodowany z numerem domu
     (Nominatim, polityka OSMF: ≤ 1 zapytanie/s, cache na dysku) → boisko, którego obrys albo obiekt sportowy ma ten adres
     (`addr:street` + `addr:housenumber`), albo jedno boisko wyraźnie najbliżej punktu adresu (≤ 300 m);
  2. obiekt klubu w Nominatim (`class=club` — siedziba klubu sportowego zwykle stoi przy boisku, `leisure=stadium/pitch/
     sports_centre`) po nazwie stadionu i nazwie klubu, w oknie miejscowości → boisko ≤ 200 m;
  3. nazwa OSM: jedno duże boisko w promieniu 6 km, którego nazwa / operator / klub / obiekt nadrzędny zawiera wyróżniające
     słowo nazwy klubu (≥ 4 litery, bez słów typu „KS”, „Sparta”, gdy w okolicy jest kilka takich klubów);
  4. wieś z adresu stadionu (albo małe miasto z nazwy klubu, np. „Piast Czchów”): jedyne pełnowymiarowe boisko ≤ 1,5 km
     od jej środka — w mieście takie „jedyne boisko przy centrum” niczego nie dowodzi, więc miasta są pomijane.

Wynik:
  • znalezione boisko = to samo, które już ma klub → POTWIERDZENIE (flaga `przyblizony` zdjęta, typ `potwierdzony_<droga>`),
    geometria i otoczenie bez zmian (bez sieci);
  • inne, wolne boisko → przebudowa obiektu klubu przez `obiekty.przetworz` (prawdziwa geometria, trybuny, otoczenie OSM);
  • nic jednoznacznego → bez zmian; powód trafia do raportu `scripts/stadiony-dane/przyblizone_raport.md`.

  python3 scripts/stadiony-dane/przyblizone.py [--sucho] [--kluby "Iskra Tarnów" …]

Sieć: moduł `siec.py` pipeline'u (ogólny User-Agent bez danych osobowych, czekanie przy 429/504), bez obchodzenia blokad.
Źródło danych: © autorzy OpenStreetMap (ODbL) — tylko w skryptach, gra nie pokazuje źródeł.
"""
import argparse, json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TU)
import obiekty as OB  # noqa: E402  (ustawia ścieżkę pipeline'u i analizę boisk „football”)
from obiekty import buduj, lokalizacja, siec, log, duze  # noqa: E402

P_RAPORT = os.path.join(TU, "przyblizone_raport.md")
SLABE_DOD = {"klub", "sportowy", "sportowa", "stadion", "boisko", "gminny", "gminna", "miejski", "miejska", "orlik", "ludowy"}


def adres_klucz(ul, nr):
    if not ul: return None
    return f"{lokalizacja.norm(ul).split()[-1]}|{lokalizacja.norm(nr or '')}"


def przez_adres(k, srodek, zajete, obecny):
    """1. Adres z numerem domu: boisko z tym adresem w OSM albo jedno wyraźnie najbliższe."""
    ul, nr, miej = OB.ulica_numer(k.get("adres"))
    if not k.get("adres"): return "brak adresu w danych klubu"
    if not ul or not nr: return "adres bez numeru domu"
    miasto = miej or k.get("miasto") or ""
    q = f"{ul} {nr}, {miasto}".strip(", ")
    try: r = siec.nominatim(q, srodek, okno=1.5)
    except siec.NominatimNiedostepny: return "geokoder niedostępny"
    r = [x for x in r if lokalizacja.odl(srodek[0], srodek[1], float(x["lat"]), float(x["lon"])) < 20000]
    if not r: return "geokoder nie zna adresu"
    p = (float(r[0]["lat"]), float(r[0]["lon"]))
    kc = lokalizacja.kandydaci(p[0], p[1], 700)
    if not kc: return "brak danych OSM wokół adresu"
    wiel = [b for b in kc[0] if duze(b) and (b["id"] not in zajete or b["id"] == obecny)]
    if not wiel: return "brak pełnowymiarowego boiska ≤ 700 m od adresu"
    ak = adres_klucz(ul, nr)
    traf = [b for b in wiel if ak in b.get("adresy", set()) and lokalizacja.odl(p[0], p[1], b["c"][0], b["c"][1]) < 700]
    if len(traf) == 1: return traf[0], "adres_osm", q
    w = OB.wybierz(wiel, p[0], p[1], 300)
    if w: return w, "adres_najblizej", q
    blisko = sum(1 for b in wiel if lokalizacja.odl(p[0], p[1], b["c"][0], b["c"][1]) <= 300)
    return f"{blisko} boiska ≤ 300 m od adresu — niejednoznaczne" if blisko else "najbliższe boisko > 300 m od adresu"


def przez_obiekt(k, srodek, zajete, obecny):
    """2. Obiekt sportowy / siedziba klubu w Nominatim po nazwie stadionu i klubu (okno miejscowości)."""
    pyt = []
    miasto = k.get("miasto") or ""
    if k.get("stadion") and k["stadion"] != k["nazwa"]: pyt.append(f"{k['stadion']} {miasto}".strip())
    pyt.append(k["nazwa"] if miasto and miasto in k["nazwa"] else f"{k['nazwa']} {miasto}".strip())
    for q in pyt:
        try: r = siec.nominatim(q, srodek, okno=1.0)
        except siec.NominatimNiedostepny: return "geokoder niedostępny"
        sp = [x for x in r if (x.get("class") == "leisure" and x.get("type") in ("stadium", "pitch", "sports_centre")) or (x.get("class") == "club" and x.get("type") in ("sport", "football"))]
        for x in sp:
            p = (float(x["lat"]), float(x["lon"]))
            if lokalizacja.odl(srodek[0], srodek[1], p[0], p[1]) > 15000: continue
            kc = lokalizacja.kandydaci(p[0], p[1], 400)
            if not kc: continue
            wiel = [b for b in kc[0] if duze(b) and (b["id"] not in zajete or b["id"] == obecny)]
            w = OB.wybierz(wiel, p[0], p[1], 200)
            if w: return w, "obiekt_nominatim", q
    return "brak obiektu sportowego ani siedziby klubu w geokoderze"


def przez_nazwe(k, srodek, zajete, obecny):
    """3. Wyróżniające słowo nazwy klubu w nazwach obiektu OSM (jedno duże boisko w 6 km)."""
    miasto = lokalizacja.miejscowosc(k)[0]
    kt, ks = lokalizacja.tokeny(k, miasto)
    silne = [t for t in kt + ks if t not in lokalizacja.SLABE and t not in SLABE_DOD and len(t) >= 4]
    if not silne: return "nazwa klubu bez wyróżniającego słowa"
    kc = lokalizacja.kandydaci(srodek[0], srodek[1], 6000)
    if not kc: return "brak danych OSM w okolicy"
    wiel = [b for b in kc[0] if duze(b) and (b["id"] not in zajete or b["id"] == obecny) and lokalizacja.odl(srodek[0], srodek[1], b["c"][0], b["c"][1]) < 6000]
    traf = [b for b in wiel if any(lokalizacja.pasuje(t, b["nazwy"]) for t in silne)]
    if len(traf) == 1: return traf[0], "nazwa_osm", traf[0]["nazwy"][:60]
    return f"{len(traf)} boiska z nazwą „{silne[0]}” — niejednoznaczne" if traf else f"żadne boisko w OSM nie nosi nazwy z „{'/'.join(silne[:2])}”"


def przez_miejscowosc(k, srodek, zajete, obecny):
    """4. Wieś z adresu stadionu („Sportowa 40, Zarzecze”, „Bielska 1A, Bujaków”) albo małe miasto z nazwy klubu: jedno pełnowymiarowe boisko ≤ 1,5 km od środka tej miejscowości."""
    miej = lokalizacja.miejscowosc_z_adresu(k.get("adres"), k.get("miasto") or "") or OB.ulica_numer(k.get("adres"))[2]
    if not miej: return "adres nie wskazuje innej miejscowości"
    try: r = siec.nominatim(miej, srodek, okno=0.5)
    except siec.NominatimNiedostepny: return "geokoder niedostępny"
    r = [x for x in r if x.get("class") in ("place", "boundary") and lokalizacja.odl(srodek[0], srodek[1], float(x["lat"]), float(x["lon"])) < 25000]
    if not r: return f"geokoder nie zna miejscowości „{miej}”"
    typ = r[0].get("addresstype") or r[0].get("type")  # granice administracyjne: rodzaj w addresstype
    if typ not in ("village", "hamlet") and not (typ == "town" and lokalizacja.norm(miej) in lokalizacja.norm(k["nazwa"])):
        return f"„{miej}” to miasto — jedno boisko przy centrum nie dowodzi, że to boisko klubu"
    p = (float(r[0]["lat"]), float(r[0]["lon"]))
    kc = lokalizacja.kandydaci(p[0], p[1], 1500)
    if not kc: return "brak danych OSM w miejscowości"
    wiel = [b for b in kc[0] if duze(b) and (b["id"] not in zajete or b["id"] == obecny) and lokalizacja.odl(p[0], p[1], b["c"][0], b["c"][1]) <= 1500]
    if len(wiel) == 1: return wiel[0], "miejscowosc_adresu", miej
    return f"{len(wiel)} boiska w „{miej}” — niejednoznaczne" if wiel else f"w „{miej}” brak pełnowymiarowego boiska w OSM"


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--sucho", action="store_true"); ap.add_argument("--kluby", nargs="+")
    a = ap.parse_args()
    obiekty = buduj.wczytaj(buduj.P_OBIEKTY, {}); status = buduj.wczytaj(buduj.P_STATUS, {})
    kluby = buduj.lista_klubow(); po = {k["nazwa"]: k for k in kluby}
    cele = [n for n, o in obiekty.items() if o.get("przyblizony") and n in po and (not a.kluby or n in a.kluby)]
    zajete = {str(o.get("boisko", {}).get("osm")) for o in obiekty.values() if o.get("boisko")}
    dz = json.load(open(OB.P_DZIENNIK, encoding="utf-8")) if os.path.exists(OB.P_DZIENNIK) else []
    wyn = []
    log(f"przybliżonych: {len(cele)}")
    for n in sorted(cele):
        k, o = po[n], obiekty[n]
        obecny = str(o.get("boisko", {}).get("osm")) if o.get("boisko") else None
        srodek = (o["lat"], o["lon"]) if "lat" in o else tuple(k.get("gps") or (0, 0))
        if k.get("gps"): srodek = tuple(k["gps"]) if lokalizacja.odl(srodek[0], srodek[1], k["gps"][0], k["gps"][1]) > 8000 else srodek
        traf, powody = None, []
        for droga in (przez_adres, przez_obiekt, przez_nazwe, przez_miejscowosc):
            try: traf = droga(k, srodek, zajete, obecny)
            except Exception as e: powody.append(f"{droga.__name__.replace('przez_', '')}: wyjątek {str(e)[:60]}"); traf = None; continue
            if isinstance(traf, tuple): break
            powody.append(f"{droga.__name__.replace('przez_', '')}: {traf}"); traf = None
        if not traf:
            wyn.append({"klub": n, "wynik": "bez zmian", "typ": o.get("typ"), "adres": k.get("adres") or "", "stadion": k.get("stadion") or "", "powod": "; ".join(powody)})
            log("—", n); continue
        w, droga, q = traf
        if obecny and w["id"] == obecny:
            wyn.append({"klub": n, "wynik": "potwierdzony", "typ": o.get("typ"), "droga": droga, "zapytanie": q})
            log("✓ potwierdzony", n, droga, q)
            if not a.sucho:
                o.pop("przyblizony", None); o["typ"] = "potwierdzony_" + droga; o["pewnosc"] = "dobra"
                dz.append({"klub": n, "krok": "przyblizony_potwierdzony", "typ": o["typ"], "boisko": [o["boisko"]["dl"], o["boisko"]["sz"]], "osm": obecny})
            continue
        wyn.append({"klub": n, "wynik": "nowy obiekt", "typ": o.get("typ"), "droga": droga, "zapytanie": q, "osm": w["id"]})
        log("→ nowy obiekt", n, droga, q, w["id"])
        if a.sucho: continue
        nowy = {"lat": w["c"][0], "lon": w["c"][1], "osm": w["id"], "typ": "zamiast_przyblizonego_" + droga, "pewnosc": "dobra", "zapytanie": q[:80]}
        if OB.przetworz(k, obiekty, status, nowy, po, dz, "przyblizony_zastapiony"):
            zajete.add(w["id"]); zajete.discard(obecny)
        else: wyn[-1]["wynik"] = "bez zmian (nie udało się obrysować)"
    if not a.sucho:
        buduj.zapisz_json(buduj.P_STATUS, status); buduj.zapisz_json(buduj.P_OBIEKTY, obiekty)
        json.dump(dz, open(OB.P_DZIENNIK, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
        nazwy = {k["nazwa"] for k in kluby}
        n_, razem, rozm = buduj.koduj_wszystko(nazwy)
        ks, ob = buduj.koduj.zapisz_ksztalty({k: v for k, v in obiekty.items() if k in nazwy})
        buduj.raport(kluby, obiekty, status, razem, rozm, ks, ob)
    zostalo = sum(1 for o in obiekty.values() if o.get("przyblizony"))
    with open(P_RAPORT, "w", encoding="utf-8") as f:
        f.write(f"# Stadiony przybliżone — potwierdzanie z OSM\n\nPrzed: {len(cele)}. Potwierdzone: {sum(1 for x in wyn if x['wynik'] == 'potwierdzony')}. "
                f"Zastąpione prawdziwym obiektem: {sum(1 for x in wyn if x['wynik'] == 'nowy obiekt')}. Zostało przybliżonych: {zostalo}.\n\n")
        f.write("Powody „bez zmian” (po kolei dla dróg: adres → obiekt → nazwa → miejscowość) mówią, czego zabrakło w OSM lub w danych klubu. "
                "Takie kluby zostają przy obiekcie przybliżonym (najbliższe duże boisko w miejscowości / profil przy centrum) — "
                "w grze wyglądają wiarygodnie, ale to nie jest ich prawdziwe boisko; zwykle to kluby amatorskie lub akademie "
                "grające na wynajmowanych orlikach i boiskach szkolnych, których OSM nie przypisuje żadnemu klubowi.\n\n")
        f.write("| klub | wynik | droga / powód | zapytanie / adres |\n|---|---|---|---|\n")
        for x in wyn: f.write(f"| {x['klub']} | {x['wynik']} | {x.get('droga') or x.get('powod', '')} | {x.get('zapytanie') or (x.get('adres', '') + ' ' + x.get('stadion', '')).strip()} |\n")
    log(f"GOTOWE: zostało przybliżonych {zostalo}; raport {P_RAPORT}")


if __name__ == "__main__":
    main()
