#!/usr/bin/env python3
"""Pokrycie ORYGINALNYMI herbami drużyn województw generowanych (scripts/wojewodztwa/dane/<woj>/).

  python3 scripts/herby-logotypy/pokrycie.py [woj ...] [--braki] [--json plik]

Liczy każdą drużynę z tabel (struktura.json: IV liga → … → najniższa klasa, także rezerwy i drużyny dopisane z terminarzy ZPN).
Drużyna ma herb, gdy: herby.json ma status „nowy”/„istnieje” albo — dla rezerw — herb ma pierwsza drużyna (w tym województwie
lub w danych gry: _zrzut_gry.json). Jakość: „ostry” = źródło ≥ 256 px (futbolowo, baza ZPN, Wikipedia, strona klubu),
„100px” = tabela regiowyniki.pl (oryginał, ale mały).
"""
import json, os, re, sys
from collections import defaultdict

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "wojewodztwa"))
from wspolne import DANE, GRA, slug, wczytaj_json

WOJ = ["swietokrzyskie", "podkarpackie", "mazowieckie", "lodzkie", "wielkopolskie", "lubelskie"]
REZ = re.compile(r"\s+(II|III|IV)(?=\s|/|$)")
KAT = {"IV": "IV liga", "V": "V liga", "OKR": "klasa okręgowa", "A": "klasa A", "B": "klasa B", "C": "klasa C"}


def baza_rezerw(n):
    b = REZ.sub("", n).replace("  ", " ").strip()
    return b if b != n else None


def stan(woj):
    d = os.path.join(DANE, woj)
    st = wczytaj_json(os.path.join(d, "struktura.json"), {})
    kl = wczytaj_json(os.path.join(d, "kluby.json"), {})
    hw = wczytaj_json(os.path.join(d, "herby.json"), {})
    zr = wczytaj_json(os.path.join(DANE, "_zrzut_gry.json"), {})
    hpn = zr.get("herbPoNazwie") or {}
    kf = wczytaj_json(os.path.join(os.path.dirname(DANE), "konfig", woj + ".json"), {})
    po_nazwie = {}
    for fid, k in kl.items():
        po_nazwie[k["nazwaZrodlo"]] = fid

    def ma(fid, nazwa):
        h = hw.get(fid) or {}
        if (h.get("zrodlo") or "").endswith("/flags/0.jpg"):
            h = {}  # zaślepka „?” regiowyniki (id 0) — nie herb
        if h.get("status") in ("nowy", "istnieje") and os.path.exists(os.path.join(GRA, "assets/herby", f"{h.get('klucz', fid)}.png")) | (h.get("status") == "istnieje"):
            z = h.get("zrodlo") or ""
            return "100px" if "static.regiowyniki.pl" in z else "ostry", z or "gra"
        WOJ_PL = {"swietokrzyskie": "świętokrzyskie", "lodzkie": "łódzkie"}.get(woj, woj)
        def ten_sam(n):  # klub o tej nazwie w danych gry — tylko z tego województwa lub szczebla centralnego (inny = kolizja nazw)
            return (zr.get("kluby", {}).get(n) or {}).get("woj", "") in ("", WOJ_PL)
        if nazwa in hpn and ten_sam(nazwa):
            return "ostry", "gra (HERB_PO_NAZWIE)"
        b = baza_rezerw(nazwa)
        if b:
            if b in po_nazwie:
                r = ma(po_nazwie[b], b)
                if r:
                    return r[0], "herb pierwszej drużyny: " + b
            if (b in hpn or (zr.get("kluby", {}).get(b) or {}).get("herb")) and ten_sam(b):
                return "ostry", "herb pierwszej drużyny (gra): " + b
        return None

    wyn = []
    for l in st.get("ligi", []):
        for t in l["druzyny"]:
            r = ma(t["id"], t["nazwa"])
            wyn.append({"woj": woj, "liga": KAT.get(l["kat"], l["kat"]), "grupa": l["grupa"], "id": t["id"], "nazwa": t["nazwa"],
                        "jakosc": r[0] if r else None, "zrodlo": r[1] if r else None})
    for g, lst in (kf.get("dodatkoweDruzyny") or {}).items():
        for dd in lst:
            fid = "zpn-" + slug(dd["nazwa"])  # jak generuj.py (etap model)
            r = ma(fid, dd["nazwa"])
            wyn.append({"woj": woj, "liga": g.split("/")[0], "grupa": g, "id": fid, "nazwa": dd["nazwa"], "jakosc": r[0] if r else None, "zrodlo": r[1] if r else None})
    return wyn


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    js = sys.argv[sys.argv.index("--json") + 1] if "--json" in sys.argv else None
    if js in a: a.remove(js)
    woje = a or WOJ
    wsz = []
    for w in woje:
        wyn = stan(w); wsz += wyn
        n = len(wyn); m = sum(1 for x in wyn if x["jakosc"]); o = sum(1 for x in wyn if x["jakosc"] == "ostry")
        print(f"{w:16s} {m:4d}/{n:<4d} = {100*m/max(n,1):5.1f}%  (ostre ≥256 px: {o}, 100 px: {m-o})")
        pl = defaultdict(lambda: [0, 0])
        for x in wyn:
            pl[x["liga"]][0] += 1; pl[x["liga"]][1] += bool(x["jakosc"])
        print("    " + " | ".join(f"{k}: {v[1]}/{v[0]}" for k, v in pl.items()))
        if "--braki" in sys.argv:
            for x in wyn:
                if not x["jakosc"]:
                    print(f"      - [{x['id']}] {x['nazwa']} ({x['liga']} {x['grupa']})")
    if js:
        json.dump(wsz, open(js, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
