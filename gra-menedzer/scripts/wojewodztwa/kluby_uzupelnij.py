#!/usr/bin/env python3
"""Etap dodatkowy „klubyuzup” — druga runda stadionów (nie zmienia rdzenia generuj.py).

Problem: na regiowyniki.pl identyfikator drużyny w tabeli (tablegroupteamNNN) bywa inny niż w liście meczów
(flags/NNN.jpg) — wtedy etap `kluby` nie znajduje meczów domowych i drużyna zostaje bez stadionu.
Ta runda dopasowuje mecze domowe po NAZWIE drużyny (dokładnej, potem znormalizowanej), sprawdza do 6 ostatnich
protokołów i zapisuje stadion, adres i kartę obiektu (pojemność, wymiary) — tak samo jak etap `kluby`.
Dodatkowo zapisuje `idMeczowe` (identyfikator z listy meczów — herb regiowyniki flags/<id>.jpg).

  python3 scripts/wojewodztwa/kluby_uzupelnij.py --woj wielkopolskie
Uruchamiać po `kluby`, przed `geo` (albo potem: `geo`/`europlan`/`model` ponownie — wznawialne).
"""
import argparse, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wspolne import katalog_woj, konfig, log, norm, wczytaj_json, zapisz_json
import regio


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--woj", required=True)
    a = ap.parse_args()
    konfig(a.woj)
    d = katalog_woj(a.woj); c = os.path.join(d, "cache")
    kl = wczytaj_json(os.path.join(d, "kluby.json"))
    stadiony = wczytaj_json(os.path.join(d, "stadiony.json"), {})
    przed = sum(1 for k in kl.values() if k.get("stadion"))
    for fid, k in kl.items():
        if k.get("stadion"):
            continue
        mecze = []
        for u in k.get("ligi", []):
            dl = regio.liga(u, c)
            if dl:
                mecze += dl["mecze"]
        nz = k["nazwaZrodlo"]
        dom = [m for m in mecze if m["domNazwa"] == nz] or [m for m in mecze if norm(m["domNazwa"]) == norm(nz)]
        if dom:
            k["idMeczowe"] = dom[0]["dom"]
        dom.sort(key=lambda m: (not m["rozegrany"], -int(m["id"])))
        for m in dom[:6]:
            info = regio.mecz(m["url"], c)
            if info and info.get("stadion"):
                k.update({"stadion": info["stadion"], "stadionId": info["stadionId"], "miejscowoscStadionu": info["miejscowosc"],
                          "ulica": info["ulica"], "meczZrodlo": m["url"], "stadionZ": "druga runda (mecz domowy po nazwie)"})
                sid = info["stadionId"]
                if sid not in stadiony:
                    stadiony[sid] = regio.stadion(info["stadionUrl"], c) or {}
                    stadiony[sid]["url"] = info["stadionUrl"]
                break
        zapisz_json(os.path.join(d, "kluby.json"), kl); zapisz_json(os.path.join(d, "stadiony.json"), stadiony)
    po = sum(1 for k in kl.values() if k.get("stadion"))
    log(f"kluby (druga runda): stadion {przed} → {po} / {len(kl)}")


if __name__ == "__main__":
    main()
