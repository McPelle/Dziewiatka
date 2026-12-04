#!/usr/bin/env python3
"""Scalanie potwierdzonych uzupełnień (minut90.py, wikidane.py → propozycje.json) do słowników gry — TYLKO pola, których
klubowi nadal brakuje (lista z testera: npx tsx scripts/stadiony-dane/tester.ts --braki <plik>), bez nadpisywania.

  python3 -I scripts/stadiony-dane/scal.py <braki.json> <propozycje.json> [<propozycje2.json> …] [--sucho]

Pola: zalozenie → src/data/zalozenie.ts, pojemnosc → src/data/pojemnosci.ts, stadion/adres → src/data/regionalne-adresy.ts.
Zapis przez scal.wstaw z audytu województw (dopisanie na końcu słownika, URL źródła w komentarzu, klucze istniejące
pomijane). Odrzucenia z przeglądu: ODRZUC poniżej (z powodem). Barwy z kart pomijamy — to inny etap (scal.py audytu).
"""
import json, os, re, sys

TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "audyt-wojewodztw"))
import scal as sa  # noqa: E402

sa.NAGLOWEK = "  // uzupełnienia potwierdzone — grudzień 2026 (scripts/stadiony-dane: 90minut.pl / Wikidane; źródło przy wpisie)"
ODRZUC = {
    # (klub, pole): powód — przegląd ręczny
}
def czysc_stadion(v):
    """Bez dopisków w nawiasie („(nazwa od 2004)”, „(otwarty w 1966 roku)”); sam dopisek → brak nazwy."""
    v = re.sub(r"\s*\([^)]*\)\s*$", "", (v or "").strip()).strip()
    if not v or v.startswith("(") or '"' in v or "\\" in v or len(v) < 8 or v in ("Boisko Sportowe", "Stadion Sportowy"): return None  # urwane cudzysłowem / ogólne
    return v


def czysc_adres(v):
    """Karta podaje czasem dwa adresy: „… (klub), … (stadion)” → adres stadionu/boiska; sam „(klub)/(biuro)” → siedziba."""
    v = (v or "").replace(";", ",").strip()
    m = re.search(r"([^()]*?)\s*\((stadion|boisko)\)", v)
    if m: v = m.group(1)
    v = re.sub(r"\s*\((klub|biuro|siedziba)\)", "", v).strip(" ,")
    return v if v and "(" not in v else None


POLE_BRAKU = {"zalozenie": "rok", "pojemnosc": "pojemnosc", "stadion": "stadion", "adres": "adres"}


def main():
    sucho = "--sucho" in sys.argv
    pliki = [a for a in sys.argv[1:] if not a.startswith("--")]
    braki = {b["nazwa"]: set(b["brak"]) for b in json.load(open(pliki[0], encoding="utf-8"))}
    zal, poj, adr = [], [], []
    for plik in pliki[1:]:
        for n, v in sorted(json.load(open(plik, encoding="utf-8")).items()):
            q = json.dumps(n, ensure_ascii=False); br = braki.get(n, set())
            for pole, x in v.items():
                if pole not in POLE_BRAKU or POLE_BRAKU[pole] not in br or (n, pole) in ODRZUC: continue
                if pole == "zalozenie" and not any(k == n for k, _ in zal): zal.append((n, f"  {q}: {x['v']}, // {x['zr']}"))
                if pole == "pojemnosc" and not any(k == n for k, _ in poj): poj.append((n, f"  {q}: {x['v']}, // {x['zr']}"))
            st = v.get("stadion") if "stadion" in br else None
            ad = v.get("adres") if "adres" in br else None
            if st: st = {**st, "v": czysc_stadion(st["v"])} if czysc_stadion(st["v"]) else None
            if ad: ad = {**ad, "v": czysc_adres(ad["v"])} if czysc_adres(ad["v"]) else None
            if (st or ad) and not any(k == n for k, _ in adr):
                czesci = ([f"stadion: {json.dumps(st['v'].strip(), ensure_ascii=False)}"] if st else []) + ([f"adres: {json.dumps(sa.czysc_adres(ad['v']), ensure_ascii=False)}"] if ad else [])
                adr.append((n, f"  {q}: {{ {', '.join(czesci)} }}, // {(st or ad)['zr']}"))
    print("rok założenia:", sa.wstaw("zalozenie.ts", "ZALOZENIE_KLUBOW", zal, sucho))
    print("pojemność:", sa.wstaw("pojemnosci.ts", "POJEMNOSC_KLUBOW", poj, sucho))
    # wstaw() dla REGIONALNE_DANE dopisuje nazwę stadionu do wpisu z samym adresem — wymaga pola stadion w linii
    print("stadion/adres:", sa.wstaw("regionalne-adresy.ts", "REGIONALNE_DANE", [x for x in adr if "stadion:" in x[1]], sucho)
          + sa.wstaw("regionalne-adresy.ts", "REGIONALNE_DANE", [x for x in adr if "stadion:" not in x[1]], sucho))
    if sucho:
        for _, l in zal + poj + adr: print(l)


if __name__ == "__main__":
    main()
