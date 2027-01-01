#!/usr/bin/env python3
"""Dopełnienie danych klubów europejskich PO buduj.py — poprawki i braki potwierdzone ręcznie w otwartych źródłach.

  python3 -I dopelnij.py [--sucho]          # z katalogu scripts/kluby-europejskie (KE_DANE jak w pozostałych skryptach)

Wejście: dopelnienia.json (w repo, obok skryptu) — dla id klubu pola do ustawienia, każde ze źródłem w „zr”:
  stadion, miasto, pojemnosc, przydomek, barwy, trener ({imie, nazwisko}) → src/data/kluby-europejskie/uzupelnienia.ts (zastępują wartość: to POPRAWKI, np. miasto
      „Anfield” → „Liverpool”, stadion „Andorra Football Federation stadiums” → „Estadi Nacional”);
  stroje ({sezon, domowy, wyjazdowy, trzeci, bramkarz[]}, „zr” = lista, „data” = dzień sprawdzenia) → uzupelnienia.ts (tylko brakujące komplety;
      klub z baza.ts bez rekordu dostaje nowy wiersz);
  lat, lon, adresStadionu   → szczegoly.ts (tylko gdy brak);
  oraz z KE_DANE/osm_euro.json (osm.py uruchomiony dla nowych współrzędnych): układ obiektu → szczegoly.uklad,
      otoczenie → otoczenie.ts (tylko kluby, które go nie mają).
  oraz dopelnienia_kadry.json (kadry_uefa.py — aktualne zgłoszenia UEFA 2026/27): kadry.ts — dopisani zgłoszeni, puste pola
      istniejących wierszy, usunięte wiersze z błędnej mapy klub ↔ clubId; źródło z datą → uzupelnienia.ts „zrodla”.
Kolejność przy pełnej przebudowie: buduj.py → osm.py <wejście z dopelnienia.json> → kadry_uefa.py → dopelnij.py.
Idempotentny: drugi przebieg nic nie zmienia. Pliki gry zapisywane bez zmiany formatu (wiersz = jeden klub).
"""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
B = os.environ.get("KE_DANE") or os.path.join(TU, ".dane")
G = os.environ.get("GRA") or os.path.abspath(os.path.join(TU, "..", ".."))
D = os.path.join(G, "src", "data", "kluby-europejskie")
UKLAD = ("boisko", "trybuny", "bieznia", "maszty")


def js(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def rozne(a, b):
    """Suma różnic kanałów dwóch barw #rrggbb."""
    return sum(abs(int(a[i:i + 2], 16) - int(b[i:i + 2], 16)) for i in (1, 3, 5))


def popraw_rekawy(r, d):
    """Białe „rękawy” z Wikipedii to przeważnie białe TŁO obrazka rękawa (kity_klas.py liczył cały prostokąt): z 35 sprawdzonych w sklepach klubów prawdziwe były 2.
    Zostają tylko potwierdzone zdjęciem (dopelnienia.json). Zwraca liczbę usuniętych."""
    zdj, n = ((d.get("stroje") or {}).get("v") or {}), 0
    st = r.get("stroje") or {}
    for k, x in [(k, st.get(k)) for k in ("domowy", "wyjazdowy", "trzeci")] + [("bramkarz", x) for x in st.get("bramkarz") or []]:
        if x and x.get("wzor") == "rekawy" and not zdj.get(k) and rozne(x.get("kolor2") or "#000000", "#ffffff") < 90:
            del x["wzor"]; n += 1
    return n


def bez_znacznika(r):
    """Zdejmuje znacznik zdj ze strojów (oznacz_zdjecia nakłada go na nowo po wszystkich zmianach)."""
    for x in (r.get("stroje") or {}).values():
        for y in x if isinstance(x, list) else [x]:
            if isinstance(y, dict): y.pop("zdj", None)


def oznacz_zdjecia(r, d, zgodne):
    """zdj: 1 — strój potwierdzony zdjęciem: wpis z dopelnienia.json (chyba że ma „zdj”: 0) albo zgodny ze sklepem klubu (potwierdzone.json). Liczy to scripts/stroje-komplet/licznik.ts."""
    st, v = r.get("stroje") or {}, (d.get("stroje") or {}).get("v") or {}
    for k in ("domowy", "wyjazdowy", "trzeci"):
        if st.get(k) and (k in zgodne or (v.get(k) and v[k].get("zdj", 1))): st[k]["zdj"] = 1
    for x, z in zip(st.get("bramkarz") or [], v.get("bramkarz") or []):
        if x["koszulka"] == z["koszulka"] and z.get("zdj", 1): x["zdj"] = 1


def dopisz_stroje(r, d):
    """Komplety z dopelnienia.json — sprawdzone na zdjęciach zastępują odczytane z Wikipedii (domowy, wyjazdowy, trzeci, bramkarskie). Zwraca liczbę dopisanych."""
    w = d.get("stroje")
    if not w: return 0
    st, n = r.get("stroje") or {"sezon": w["v"]["sezon"]}, 0
    for k in ("domowy", "wyjazdowy", "trzeci", "bramkarz"):
        nowy = w["v"].get(k); stary = st.get(k)
        if not nowy: continue
        nowy = [{a: b for a, b in y.items() if a != "zdj"} for y in nowy] if isinstance(nowy, list) else {a: b for a, b in nowy.items() if a != "zdj"}
        # strój sprawdzony na zdjęciu ma pierwszeństwo; części, których zdjęcie nie pokazuje („model”), zostają z danych tego samego sezonu
        if k != "bramkarz" and stary and nowy.get("model") and not stary.get("model") and "2026" in (stary.get("opis") or st.get("sezon") or ""):
            # część w barwie starej koszulki (Wikipedia: czysta #ff0000) dostaje barwę koszulki ze zdjęcia; stara koszulka zupełnie inna = inny strój, jego spodenki nie pasują
            if rozne(stary["koszulka"], nowy["koszulka"]) < 200:
                nowy = {a: ((nowy["koszulka"] if rozne(stary[a], stary["koszulka"]) < 90 else stary[a]) if a in nowy["model"] and stary.get(a) else b) for a, b in nowy.items() if a != "model"}
        if not stary or (stary != nowy and (k != "bramkarz" or len(nowy) >= len(stary))): st[k] = nowy; n += len(nowy) if k == "bramkarz" else 1
    if n:
        if "2026" in ((st.get("domowy") or {}).get("opis") or "") or "domowy" not in st: st["sezon"] = w["v"]["sezon"]
        r["stroje"] = st
        for z in w["zr"]:
            z = f"{z} — stroje, {w['data']}"
            if z not in r.setdefault("zrodla", []): r["zrodla"].append(z)
    return n


def main():
    sucho = "--sucho" in sys.argv
    dop = {k: v for k, v in json.load(open(os.path.join(TU, "dopelnienia.json"), encoding="utf-8")).items() if not k.startswith("_")}
    zgodne = {k: v for k, v in json.load(open(os.path.join(TU, "potwierdzone.json"), encoding="utf-8")).items() if not k.startswith("_")}
    osm = json.load(open(os.path.join(B, "osm_euro.json"), encoding="utf-8")) if os.path.exists(os.path.join(B, "osm_euro.json")) else {}
    zm = {"stadion": 0, "miasto": 0, "pojemnosc": 0, "lat": 0, "adresStadionu": 0, "uklad": 0, "otoczenie": 0}

    # uzupelnienia.ts — wiersz „  {…},”
    p = os.path.join(D, "uzupelnienia.ts"); wiersze = open(p, encoding="utf-8").read().split("\n"); znane = set()
    for i, l in enumerate(wiersze):
        if not l.strip().startswith('{"id"'): continue
        r = json.loads(l.strip().rstrip(",")); znane.add(r["id"]); d = dop.get(r["id"]); bez_znacznika(r)
        n = popraw_rekawy(r, d or {})
        if n: zm["rekawy"] = zm.get("rekawy", 0) + n; wiersze[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
        if not d:
            if r["id"] in zgodne: oznacz_zdjecia(r, {}, zgodne[r["id"]]); wiersze[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
            continue
        # sesja 7 (24.12.2026): trener pierwszej drużyny — cały obiekt zastępowany (nowa osoba: bez danych poprzednika)
        if "trener" in d and r.get("trener") != d["trener"]["v"]:
            r["trener"] = d["trener"]["v"]; zm["trener"] = zm.get("trener", 0) + 1
            if d["trener"]["zr"] not in r.setdefault("zrodla", []): r["zrodla"].append(d["trener"]["zr"])
        for pole in ("stadion", "miasto", "pojemnosc", "przydomek", "barwy"):
            if pole in d and r.get(pole) != d[pole]["v"]:
                r[pole] = d[pole]["v"]; zm[pole] = zm.get(pole, 0) + 1
                if d[pole]["zr"] not in r.setdefault("zrodla", []): r["zrodla"].append(d[pole]["zr"])
        zm["stroje"] = zm.get("stroje", 0) + dopisz_stroje(r, d)
        oznacz_zdjecia(r, d, zgodne.get(r["id"], []))
        wiersze[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
    nowe = []  # klub z bazy (baza.ts) bez rekordu uzupełnień: sam komplet strojów ze źródłem
    for k in dop:
        if k not in znane and "stroje" in dop[k] and f'["{k}",' in open(os.path.join(D, "baza.ts"), encoding="utf-8").read():
            r = {"id": k, "zrodla": []}; zm["stroje"] = zm.get("stroje", 0) + dopisz_stroje(r, dop[k]); oznacz_zdjecia(r, dop[k], zgodne.get(k, [])); nowe.append("  " + js(r) + ","); znane.add(k)
    if nowe:
        j = next(i for i in range(len(wiersze) - 1, -1, -1) if wiersze[i].strip().startswith('{"id"'))
        if not wiersze[j].rstrip().endswith(","): wiersze[j] += ","
        wiersze[j + 1:j + 1] = nowe
    if not sucho: open(p, "w", encoding="utf-8").write("\n".join(wiersze))
    for k in dop:
        if k not in znane: print("  ! nieznany klub w dopelnienia.json:", k)

    # szczegoly.ts — wiersz „  "id": {…},”
    p = os.path.join(D, "szczegoly.ts"); wiersze = open(p, encoding="utf-8").read().split("\n")
    for i, l in enumerate(wiersze):
        m = re.match(r'(\s*)("[^"]+"): (\{.*\})(,?)$', l)
        if not m: continue
        kid = json.loads(m.group(2)); s = json.loads(m.group(3)); d = dop.get(kid, {}); o = osm.get(kid, {})
        if "lat" in d and s.get("lat") is None:
            s["lat"], s["lon"] = d["lat"]["v"], d["lon"]["v"]; zm["lat"] += 1
        if "adresStadionu" in d and not s.get("adresStadionu"):
            s["adresStadionu"] = d["adresStadionu"]["v"]; zm["adresStadionu"] += 1
        if kid in dop and o.get("uklad") and not s.get("uklad"):
            s["uklad"] = {a: o["uklad"][a] for a in UKLAD if a in o["uklad"]}; zm["uklad"] += 1
        if kid in dop:
            for pole, x in d.items():
                if pole != "stroje" and isinstance(x, dict) and x.get("zr") and x["zr"] not in s.setdefault("zrodlaDod", []): s["zrodlaDod"].append(x["zr"])
        wiersze[i] = m.group(1) + m.group(2) + ": " + js(s) + m.group(4)
    if not sucho: open(p, "w", encoding="utf-8").write("\n".join(wiersze))

    # otoczenie.ts — dopisanie brakujących wpisów przed „};”
    p = os.path.join(D, "otoczenie.ts"); t = open(p, encoding="utf-8").read()
    jest = set(re.findall(r'^\s*("[^"]+"): "', t, re.M)); nowe = []
    for kid in sorted(dop):
        if js(kid) not in jest and osm.get(kid, {}).get("ot"):
            nowe.append(f"  {json.dumps(kid)}: {json.dumps(osm[kid]['ot'])},"); zm["otoczenie"] += 1
    if nowe and not sucho:
        i = t.rstrip().rfind("};")
        open(p, "w", encoding="utf-8").write(t[:i] + "\n".join(nowe) + "\n" + t[i:])
    kadry_uefa(sucho, zm)
    print("dopełnienia:", zm, "(sucho)" if sucho else "")


POLA_KADRY = {"dataUr": 2, "kraj": 3, "pozS": 5, "numer": 6, "wzrost": 7, "waga": 8}


def kadry_uefa(sucho, zm):
    """dopelnienia_kadry.json → kadry.ts (wiersz = jeden klub) + źródło w uzupelnienia.ts. Idempotentne."""
    pk = os.path.join(TU, "dopelnienia_kadry.json")
    if not os.path.exists(pk): return
    dk = json.load(open(pk, encoding="utf-8")); zmienione = set()
    p = os.path.join(D, "kadry.ts"); wiersze = open(p, encoding="utf-8").read().split("\n"); jest = set()
    for i, l in enumerate(wiersze):
        m = re.match(r'(\s*)("[^"]+"): (\[.*\])(,?)$', l)
        if not m: continue
        kid = json.loads(m.group(2)); jest.add(kid); d = dk.get(kid)
        if not d: continue
        rows = json.loads(m.group(3)); przed = js(rows)
        usun = set(d.get("usun", []))
        rows = [r for r in rows if f"{r[1]}|{r[2]}" not in usun]
        for r in rows:
            for pole, v in d.get("uzupelnij", {}).get(f"{r[1]}|{r[2]}", {}).items():
                if not r[POLA_KADRY[pole]]: r[POLA_KADRY[pole]] = v
        klucze = {(r[1], r[2]) for r in rows}
        rows += [r for r in d.get("dopisz", []) if (r[1], r[2]) not in klucze]
        rows.sort(key=lambda r: (["BR", "OBR", "POM", "NAP"].index(r[4]), r[6] or 999))
        if js(rows) != przed:
            zm["kadry"] = zm.get("kadry", 0) + 1; zmienione.add(kid)
        wiersze[i] = m.group(1) + m.group(2) + ": " + js(rows) + m.group(4)
    for kid in dk:
        if kid not in jest and dk[kid].get("dopisz"): print("  ! klub bez wiersza w kadry.ts (pominięty):", kid)
    if not sucho: open(p, "w", encoding="utf-8").write("\n".join(wiersze))
    # źródło z datą (klub, którego kadrę zmieniono teraz albo wcześniej); zły clubId z pierwszej budowy — usunięty
    p = os.path.join(D, "uzupelnienia.ts"); wiersze = open(p, encoding="utf-8").read().split("\n")
    for i, l in enumerate(wiersze):
        if not l.strip().startswith('{"id"'): continue
        r = json.loads(l.strip().rstrip(",")); d = dk.get(r["id"])
        if not d or not (d.get("dopisz") or d.get("uzupelnij") or d.get("usun")): continue
        zr = f"{d['zr']} — stan {d['data']}"
        zrodla = [z for z in r.get("zrodla", []) if not (z.startswith("https://comp.uefa.com/v2/players (zgłoszenia UEFA 2026/27, clubId=")
                                                        and f"clubId={d['clubId']})" not in z)]
        if zr not in zrodla: zrodla.append(zr)
        if zrodla != r.get("zrodla"):
            r["zrodla"] = zrodla; zm["zrodlaKadr"] = zm.get("zrodlaKadr", 0) + 1
        wiersze[i] = "  " + js(r) + ("," if l.rstrip().endswith(",") else "")
    if not sucho: open(p, "w", encoding="utf-8").write("\n".join(wiersze))


if __name__ == "__main__":
    main()
