"""Etap występów 90minut (wznawialny): dla każdego dopasowanego zawodnika (scripts/kariery/.dane/m90.json) pobiera strony
wystepy.php wszystkich sezonów, w których 90minut notuje jego mecze, i liczy per sezon/drużyna/rozgrywki: mecze, gole,
czyste konta (bramkarze: pełny mecz bez straconego gola). Zapis co 10 zawodników do .dane/m90_wystepy.json.

  python3 scripts/kariery/pobieranie/etap_wystepy.py [--offline] [--limit=N]

Kolejność: najpierw Ekstraklasa, potem I i II liga (wg kolejności klubów w rostery-pelne.json).
"""
import json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import m90, siec  # noqa: E402

DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
LIMIT = int(next((a.split("=")[1] for a in sys.argv if a.startswith("--limit=")), "0"))


def main():
    kar = json.load(open(os.path.join(DANE, "m90.json"), encoding="utf-8"))
    p = os.path.join(DANE, "m90_wystepy.json")
    wyn = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    n = 0
    for klucz, k in kar.items():
        if klucz in wyn and len(wyn[klucz]) >= len(k["sezony_wyst"]):
            continue
        sez = {}
        kompletne = True
        for ids in k["sezony_wyst"]:
            w = m90.wystepy(k["id"], ids, k.get("bramkarz", False))
            if w is None:
                kompletne = False
                continue
            sez[str(m90.rok_sezonu_90(ids))] = w
        if kompletne or sez:
            wyn[klucz] = sez
        n += 1
        if n % 10 == 0:
            json.dump(wyn, open(p, "w", encoding="utf-8"), ensure_ascii=False)
            siec.log(f"[występy] {len(wyn)}/{len(kar)} zawodników; {siec.STAT}")
        if LIMIT and n >= LIMIT:
            break
    json.dump(wyn, open(p, "w", encoding="utf-8"), ensure_ascii=False)
    siec.log(f"[występy] KONIEC {len(wyn)}/{len(kar)}; {siec.STAT}")


if __name__ == "__main__":
    main()
