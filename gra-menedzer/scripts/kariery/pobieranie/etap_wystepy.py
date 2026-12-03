"""Etap występów 90minut (wznawialny): dla każdego dopasowanego zawodnika (scripts/kariery/.dane/m90.json) pobiera strony
wystepy.php wszystkich sezonów, w których 90minut notuje jego mecze, i liczy per sezon/drużyna/rozgrywki: mecze, gole,
czyste konta (bramkarze: pełny mecz bez straconego gola). Zapis co 10 zawodników do .dane/m90_wystepy.json.

  python3 scripts/kariery/pobieranie/etap_wystepy.py [--offline] [--limit=N]

Kolejność: najpierw Ekstraklasa, potem I i II liga (wg kolejności klubów w rostery-pelne.json).
"""
import glob, json, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import m90, siec  # noqa: E402

DANE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".dane")
LIMIT = int(next((a.split("=")[1] for a in sys.argv if a.startswith("--limit=")), "0"))
# --czesc=i/n: i-ta z n rozłącznych części (dwa procesy naraz = dwa połączenia z serwisem; każdy z własnym odstępem)
CZ = next((a.split("=")[1] for a in sys.argv if a.startswith("--czesc=")), "0/1")
CZ_I, CZ_N = (int(x) for x in CZ.split("/"))
WSZYSTKO = "--wszystko" in sys.argv
# --odwrotnie: ta sama część od końca (drugi proces dla wolniejszej części po zakończeniu innej; osobny plik wyniku,
# wspólna pamięć podręczna — strony pobrane przez drugi proces nie są pobierane ponownie)
ODWROTNIE = "--odwrotnie" in sys.argv


def potrzebne(k: dict, kadrowicz: bool) -> list[int]:
    """Sezony, których strony występów są potrzebne: brak liczb ligowych w karierze (I–III liga, zagranica),
    bramkarze (czyste konta), sezon 2026/27 tylko u reprezentantów (odjęcie meczów kadry po starcie gry)."""
    rok_m = {}
    for w in k["wiersze"]:
        if w["rok"] and w["dop"] != "juniorzy":
            rok_m.setdefault(w["rok"], []).append(w["m"])
    out = []
    for ids in k["sezony_wyst"]:
        s = m90.rok_sezonu_90(ids)
        if s >= 2026:
            if kadrowicz or WSZYSTKO:
                out.append(ids)
            continue
        ms = rok_m.get(s, [])
        if WSZYSTKO or k.get("bramkarz") or not ms or any(m is None for m in ms):
            out.append(ids)
    return out


def main():
    kar = json.load(open(os.path.join(DANE, "m90.json"), encoding="utf-8"))
    p = os.path.join(DANE, "m90_wystepy.json")
    if CZ_N > 1:
        p = p.replace(".json", f"_{CZ_I}.json")
    if ODWROTNIE:
        p = p.replace(".json", "_r.json")
    wyn = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}
    kadr = set()
    try:
        for pl in json.load(open(os.path.join(DANE, "reprezentanci.json"), encoding="utf-8")).values():
            kadr.add(str(pl.get("id90")))
    except (OSError, ValueError):
        pass
    n = 0
    inne = {}
    for q in glob.glob(os.path.join(DANE, "m90_wystepy*.json")):
        if os.path.abspath(q) != os.path.abspath(p):
            try:
                inne.update(json.load(open(q, encoding="utf-8")))
            except (OSError, ValueError):
                pass
    pozycje = list(enumerate(kar.items()))
    for nr, (klucz, k) in (reversed(pozycje) if ODWROTNIE else pozycje):
        if nr % CZ_N != CZ_I:
            continue
        if ODWROTNIE and klucz in inne:
            continue  # już zrobione przez proces „do przodu” (stan z chwili startu; dalej chroni pamięć podręczna)
        lista = potrzebne(k, k["id"] in kadr)
        if klucz in wyn and all(str(m90.rok_sezonu_90(i)) in wyn[klucz] for i in lista):
            continue
        sez = dict(wyn.get(klucz, {}))
        kompletne = True
        for ids in lista:
            if str(m90.rok_sezonu_90(ids)) in sez:
                continue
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
