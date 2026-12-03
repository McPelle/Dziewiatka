"""Etap 90minut: dopasowanie zawodników gry (assets/rostery-pelne.json — Ekstraklasa, I i II liga) do profili 90minut,
pobranie stron kariery i (opcjonalnie) stron występów w sezonach.

  python3 scripts/kariery/pobieranie/etap_90minut.py            # kadry + strony kariery
  python3 scripts/kariery/pobieranie/etap_90minut.py --wystepy  # + strony występów (dużo zapytań, wznawialne)
  --offline  tylko pamięć podręczna

Dopasowanie: ta sama data urodzenia + podobne imię i nazwisko (kadra klubu z 2026/27); gdy brak w kadrze — wyszukiwarka
90minut (nazwisko, potem imię i nazwisko) i zgodna data urodzenia. Niejednoznaczne → raport, bez wpisu.
Wynik: scripts/kariery/.dane/m90.json
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import m90, siec  # noqa: E402

GRA = siec.GRA
DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
os.makedirs(DANE, exist_ok=True)
WYSTEPY = "--wystepy" in sys.argv


def dob_krotka(d: str) -> str:
    return d[:6] + d[-2:] if d else ""


def main():
    rostery = json.load(open(os.path.join(GRA, "assets", "rostery-pelne.json"), encoding="utf-8"))
    wyj_p = os.path.join(DANE, "m90.json")
    stary = json.load(open(wyj_p, encoding="utf-8")) if os.path.exists(wyj_p) else {}
    mapa = m90.id_klubow()
    siec.log(f"[90minut] kluby w skarbach: {len(mapa)}")
    wynik, niejedn, brak = {}, [], []
    for klub, lista in rostery.items():
        kid = m90.znajdz_klub(klub, mapa)
        kad = m90.kadra(kid) if kid else []
        siec.log(f"[90minut] {klub}: id {kid}, kadra {len(kad)}")
        for r in lista:
            imie, nazw, dob = r[0], r[1], r[3]
            klucz = f"{imie} {nazw}|{dob}"
            if klucz in wynik:
                continue
            pelne = f"{imie} {nazw}".strip()
            pid = None
            if stary.get(klucz, {}).get("id"):
                pid = stary[klucz]["id"]
            if not pid and dob:
                kand = [k for k in kad if k["dob"] == dob_krotka(dob) and m90.podobne(pelne, k["nazwa"]) >= 0.7]
                if len(kand) == 1:
                    pid = kand[0]["id"]
                elif len(kand) > 1:
                    kand = [k for k in kand if m90.norm(imie)[:3] and m90.norm(k["nazwa"]).startswith(m90.norm(imie)[:3])]
                    if len(kand) == 1:
                        pid = kand[0]["id"]
                    else:
                        niejedn.append(f"{klucz} ({klub}): kilka profili w kadrze")
            if not pid and dob:
                # wyszukiwarka: nazwisko → imię i nazwisko
                widz = set()
                for fr in [nazw, pelne]:
                    if not fr:
                        continue
                    wy = m90.szukaj(fr)
                    if not wy:
                        continue
                    wy.sort(key=lambda x: -m90.podobne(pelne, x[1]))
                    traf = []
                    for i, n in wy[:10]:
                        if i in widz or m90.podobne(pelne, n) < 0.6:
                            continue
                        widz.add(i)
                        k = m90.kariera(i)
                        if k and k.get("dob") == dob:
                            traf.append(i)
                    if len(traf) == 1:
                        pid = traf[0]
                        break
                    if len(traf) > 1:
                        niejedn.append(f"{klucz} ({klub}): wyszukiwarka — {len(traf)} profile z tą datą")
                        break
            if not pid:
                brak.append(f"{klucz} ({klub})")
                continue
            k = m90.kariera(pid)
            if not k:
                brak.append(f"{klucz} ({klub}): profil {pid} bez strony kariery")
                continue
            if dob and k.get("dob") and k["dob"] != dob:
                niejedn.append(f"{klucz} ({klub}): profil {pid} ma inną datę ({k['dob']}) — odrzucony")
                continue
            if WYSTEPY:
                k["wyst"] = {}
                for ids in k["sezony_wyst"]:
                    w = m90.wystepy(pid, ids, k["bramkarz"])
                    if w is not None:
                        k["wyst"][str(m90.rok_sezonu_90(ids))] = w
            elif stary.get(klucz, {}).get("wyst"):
                k["wyst"] = stary[klucz]["wyst"]
            wynik[klucz] = k
        json.dump(wynik, open(wyj_p, "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(wynik, open(wyj_p, "w", encoding="utf-8"), ensure_ascii=False)
    with open(os.path.join(DANE, "m90-raport.txt"), "w", encoding="utf-8") as f:
        f.write(f"dopasowanych: {len(wynik)}\nniejednoznaczne ({len(niejedn)}):\n" + "\n".join(niejedn))
        f.write(f"\n\nbez profilu ({len(brak)}):\n" + "\n".join(brak) + "\n")
    siec.log(f"[90minut] dopasowanych {len(wynik)}, niejednoznacznych {len(niejedn)}, bez profilu {len(brak)}; {siec.STAT}")


if __name__ == "__main__":
    main()
