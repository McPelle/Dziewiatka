"""Zgłoszenia zawodników do rozgrywek REPREZENTACJI i UEFA Youth League (publiczne API comp.uefa.com — to samo, z którego
korzysta uefa.com i uefa.py). Każdy rekord zgłoszenia ma: datę urodzenia, kraj (= reprezentacja, czyli pewna narodowość
sportowa) i clubId = klub zawodnika w chwili zgłoszenia. Służy WYŁĄCZNIE do wzbogacenia zawodników obecnych kadr klubów
LM/LE/LK (data urodzenia, narodowość) w daty_ur.py — dopasowanie: ten sam clubId UEFA + to samo imię i nazwisko po normalizacji,
jeden kandydat. Zawodnicy spoza obecnych kadr NIE trafiają do gry.

Rozgrywki (competitionId/seasonYear sprawdzone 9.12.2026; brak sezonu = 404):
  3 EURO (2024) · 13 ME U-21 (2023, 2025, 2027 — eliminacje) · 17 MŚ (2026 — eliminacje UEFA) · 19 mecze towarzyskie
  (2024, 2026, 2028) · 23 ME U-17 (2023–2027) · 24 ME U-19 (2023–2027) · 2014 Liga Narodów (2023, 2025, 2027)
  · 2008 UEFA Youth League (2023–2027).
Użycie: KE_DANE=<katalog danych> python3 -I uefa_reprezentacje.py [--wyjscie uefa_repr.json]
Uczciwy User-Agent, pamięć podręczna, odstępy (wiki.pobierz)."""
import json, os, sys
TU = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402

B = os.environ["KE_DANE"]
wiki.ODSTEP = 0.6
ROZGRYWKI = [(3, [2024]), (13, [2027, 2025, 2023]), (17, [2026]), (19, [2028, 2026, 2024]), (23, [2027, 2026, 2025, 2024, 2023]),
             (24, [2027, 2026, 2025, 2024, 2023]), (2014, [2027, 2025, 2023]), (2008, [2027, 2026, 2025, 2024, 2023])]
POLA = ("id", "birthDate", "clubId", "countryCode", "internationalName", "fieldPosition", "clubJerseyNumber", "translations")
wyn = {}  # (id zawodnika, clubId) → rekord; nowszy sezon ma pierwszeństwo
for c, sezony in ROZGRYWKI:
    for sezon in sezony:
        o, n0 = 0, len(wyn)
        while True:
            d = wiki.pobierz(f"https://comp.uefa.com/v2/players?competitionId={c}&seasonYear={sezon}&offset={o}&limit=100")
            if not isinstance(d, list) or not d:
                break
            for z in d:
                if not z.get("clubId") or not z.get("birthDate"):
                    continue
                k = (z["id"], z["clubId"])
                if k in wyn:
                    continue
                r = {p: z.get(p) for p in POLA}
                t = r.get("translations") or {}
                r["translations"] = {x: {"EN": (t.get(x) or {}).get("EN")} for x in ("firstName", "lastName", "countryName")}
                r["_sezonUefa"], r["_rozgrywki"] = sezon, c
                wyn[k] = r
            o += 100
            if len(d) < 100:
                break
        print(f"rozgrywki {c} sezon {sezon}: +{len(wyn) - n0} (razem {len(wyn)})", flush=True)
WYJ = sys.argv[sys.argv.index("--wyjscie") + 1] if "--wyjscie" in sys.argv else "uefa_repr.json"
json.dump(list(wyn.values()), open(f"{B}/{WYJ}", "w"), ensure_ascii=False)
print("zgłoszeń", len(wyn), "klubów", len({z["clubId"] for z in wyn.values()}))
