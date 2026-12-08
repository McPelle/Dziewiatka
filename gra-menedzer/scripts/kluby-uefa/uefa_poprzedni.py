"""Zgłoszenia UEFA z poprzednich sezonów (2025/26, 2024/25) dla klubów spoza LM/LE/LK 2026/27 (lista z dodatkowe.py).
Publiczne API comp.uefa.com (to samo co uefa.py). Służą WYŁĄCZNIE do wzbogacenia zawodników obecnej kadry z en.wikipedii
(data urodzenia, narodowość, pozycja, numer — dopasowanie po nazwisku w wikidane.py). Zawodnicy zgłoszeni dawniej, a nieobecni
w obecnej kadrze NIE trafiają do gry (bez_uefa_tylko.py czyści uefaTylko).
Użycie: KE_DANE=<katalog danych z lista.json> python3 -I uefa_poprzedni.py [--wyjscie uefa_poprzednie.json] [--sezony 2024,2023]
(starsze sezony → uefa_starsze.json: tylko daty urodzenia w daty_ur.py — data urodzenia tej samej osoby się nie zmienia)"""
import json, os, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402
B = os.environ["KE_DANE"]
wiki.ODSTEP = 0.6
L = json.load(open(f"{B}/lista.json"))
chce = {k["uefaId"] for k in L if k.get("uefaId")}
wyn = {}
SEZONY = [int(x) for x in sys.argv[sys.argv.index("--sezony") + 1].split(",")] if "--sezony" in sys.argv else [2026, 2025]
for sezon in SEZONY:  # seasonYear UEFA = rok końca sezonu
    for P, c in [("LM", 1), ("LE", 14), ("LK", 2019)]:
        o = 0
        while True:
            d = wiki.pobierz(f"https://comp.uefa.com/v2/players?competitionId={c}&seasonYear={sezon}&offset={o}&limit=100")
            if not isinstance(d, list) or not d:
                break
            for z in d:
                if z.get("clubId") in chce and z["id"] not in wyn:  # nowszy sezon ma pierwszeństwo
                    z["_sezonUefa"] = sezon
                    wyn[z["id"]] = z
            o += 100
            if len(d) < 100:
                break
        print(sezon, P, len(wyn), flush=True)
WYJ = sys.argv[sys.argv.index("--wyjscie") + 1] if "--wyjscie" in sys.argv else "uefa_zawodnicy.json"  # daty_ur.py: uefa_poprzednie.json
json.dump(list(wyn.values()), open(f"{B}/{WYJ}", "w"), ensure_ascii=False)
print("zawodników", len(wyn), "klubów", len({z["clubId"] for z in wyn.values()}), "z", len(chce))
