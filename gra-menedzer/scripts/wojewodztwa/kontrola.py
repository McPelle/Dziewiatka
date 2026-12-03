#!/usr/bin/env python3
"""Dodatkowy etap „kontrola” (po „model” i „minut90.py --scal”, przed „ts”; nie zmienia rdzenia generuj.py) —
poprawki pewne i mechaniczne wykryte weryfikatorem spójności (scripts/spojnosc):

  python3 scripts/wojewodztwa/kontrola.py --woj lodzkie

1. Herby-zaślepki: ten sam obraz (MD5 pliku PNG) u ≥ 3 różnych klubów (poza rezerwami jednego klubu) = obrazek
   zastępczy serwisu, nie herb → herb usunięty z modelu, w herby.json status „zaslepka”, plik PNG skasowany
   (tylko plik utworzony przez generator dla tego województwa; herbów z src/data/herby.ts nie ruszamy).
   Herb bez przezroczystego tła (≥ 3 kryte rogi) też jest zgłaszany jako zaślepka (gra pokaże herb generowany).
2. Barwy: opis z karty 90minut.pl („żółto-zielono-czarne”) ma pierwszeństwo przed kolorami z futbolowo.pl, gdy się
   nie zgadzają (futbolowo podaje kolory strony, na której wisi profil — np. profil klubu na stronie innego klubu).
3. Pojemność nierealna dla szczebla (klasa A/B/C > 8 000, okręgowa > 15 000 — np. szkółka grająca przy dużym
   stadionie) — pojemność usunięta (amatorski klub gra na bocznym boisku, nie na stadionie głównym).
4. Drużyna (ten sam id źródła) w dwóch grupach — zostaje w grupie, w której rozegrała mecze.
"""
import argparse, hashlib, json, os, re, sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import GRA, katalog_woj, log, wczytaj_json, zapisz_json

REZ = re.compile(r"\s+(II|III|IV)(?=\s|$)")
LIMIT = {"A": 8000, "B": 8000, "C": 8000, "OKR": 15000}


def rogi_kryte(plik):
    try:
        import numpy as np
        from PIL import Image
        a = np.array(Image.open(plik).convert("RGBA"))[:, :, 3]
        return sum(1 for r in (a[:4, :4], a[:4, -4:], a[-4:, :4], a[-4:, -4:]) if r.mean() > 200)
    except Exception:
        return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--woj", required=True)
    a = ap.parse_args()
    d = katalog_woj(a.woj)
    m = wczytaj_json(os.path.join(d, "model.json")); hw = wczytaj_json(os.path.join(d, "herby.json"), {})
    mn = wczytaj_json(os.path.join(d, "minut90.json"), {})
    reczne = set(re.findall(r'^\s*"([^"]+)": require', open(os.path.join(GRA, "src/data/herby.ts"), encoding="utf-8").read(), re.M))
    # 1. zaślepki
    po_md5 = defaultdict(set)
    for fid, c in m["kluby"].items():
        h = c.get("herb")
        p = os.path.join(GRA, "assets/herby", f"{h}.png") if h else None
        if h and h not in reczne and os.path.exists(p):
            po_md5[hashlib.md5(open(p, "rb").read()).hexdigest()].add(fid)
    usun = set()
    for md5, fids in po_md5.items():
        baz = {REZ.sub("", m["kluby"][f]["nazwaZrodlo"]) for f in fids}
        if len(baz) >= 3:
            usun |= fids
    for fid, c in m["kluby"].items():
        h = c.get("herb")
        if h and h not in reczne and fid not in usun and (hw.get(fid) or {}).get("status") == "nowy":
            if rogi_kryte(os.path.join(GRA, "assets/herby", f"{h}.png")) >= 3:
                usun.add(fid)
    for fid in usun:
        h = m["kluby"][fid].pop("herb", None); m["kluby"][fid].pop("herbZ", None)
        if fid in hw:
            hw[fid] = {"status": "zaslepka", "uwaga": "kontrola: obraz zastępczy (wspólny dla wielu klubów) albo tło bez przezroczystości"}
        p = os.path.join(GRA, "assets/herby", f"{h}.png")
        if h and h == fid and h not in reczne and os.path.exists(p):
            os.remove(p)
    for c in m["kluby"].values():  # rezerwy z herbem usuniętej zaślepki 1. drużyny
        h = c.get("herb")
        if h and h not in reczne and not os.path.exists(os.path.join(GRA, "assets/herby", f"{h}.png")) and not os.path.exists(os.path.join(GRA, "assets/herby", f"{h}.webp")):
            c.pop("herb", None); c.pop("herbZ", None)
    # 1b. „barwy z herbu” tylko z prawdziwego herbu: po usunięciu zaślepki (szare „?” → #303030/#707070) kolory obrazu
    #     zastępczego nie są barwami klubu — gra dobierze barwy jak dla klubu bez danych. Rezerwy: kolory herbu 1. drużyny.
    po_n = {c["nazwaZrodlo"]: c for c in m["kluby"].values()}
    bez_bh = 0
    for c in m["kluby"].values():
        if not c.get("barwyHerbu"):
            continue
        baza = po_n.get(REZ.sub("", c["nazwaZrodlo"]))
        if c.get("herb") or (baza is not None and baza is not c and baza.get("herb")):
            continue
        c.pop("barwyHerbu", None); bez_bh += 1
    # 2. barwy: 90minut > futbolowo przy niezgodności
    from generuj import barwy_z_opisu
    zm_b = 0
    for fid, c in m["kluby"].items():
        k90 = (mn.get(fid) or {}).get("karta") or {}
        b90 = barwy_z_opisu(k90.get("barwy", "")) if k90.get("barwy") else None
        if b90 and str(c.get("barwyZ", "")).startswith("futbolowo") and set(b90) != set(c.get("barwy") or []):
            c["barwy"] = b90; c["barwyZ"] = f"90minut.pl: {k90['url']} („{k90['barwy']}”; odcienie przybliżone wg opisu; futbolowo.pl podawało inne)"; zm_b += 1
    # 3. pojemność nierealna dla szczebla (obiekt innego klubu)
    kat = {}
    for l in m["ligi"].values():
        for f in l["druzyny"]:
            kat[f] = l["kat"]
    zm_p = 0
    for fid, c in m["kluby"].items():
        lim = LIMIT.get(kat.get(fid, ""))
        if lim and (c.get("pojemnosc") or 0) > lim:
            c["pojemnosc"] = None; c["pojemnoscZ"] = None; zm_p += 1
    # 4. ta sama drużyna (ten sam id) w dwóch grupach — zostaje grupa, w której drużyna rozegrała mecze (druga to
    #    pozostałość tabeli źródła z 0 meczów, np. wycofana drużyna)
    st = wczytaj_json(os.path.join(d, "struktura.json"))
    mecze = {(f"{l['katalog']}/{l['grupa']}", t["id"]): t.get("mecze", 0) for l in st["ligi"] for t in l["druzyny"]}
    gdzie = defaultdict(list)
    for kl_, l in m["ligi"].items():
        for f in l["druzyny"]:
            gdzie[f].append(kl_)
    dubl = 0
    for f, gr in gdzie.items():
        if len(gr) < 2:
            continue
        zostaw = max(gr, key=lambda g: mecze.get((g, f), 0))
        for g in gr:
            if g != zostaw and mecze.get((g, f), 0) == 0:
                m["ligi"][g]["druzyny"].remove(f); m["ligi"][g]["liczba"] = len(m["ligi"][g]["druzyny"]); dubl += 1
    zapisz_json(os.path.join(d, "model.json"), m); zapisz_json(os.path.join(d, "herby.json"), hw)
    log(f"kontrola: herby-zaślepki {len(usun)}, barwy z herbu-zaślepki usunięte {bez_bh}, barwy 90minut zamiast futbolowo {zm_b}, pojemność nierealna usunięta {zm_p}, drużyna w dwóch grupach {dubl}")


if __name__ == "__main__":
    main()
