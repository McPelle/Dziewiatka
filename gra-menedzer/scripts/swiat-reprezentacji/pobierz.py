"""Pobranie wikitekstu artykułów o rozgrywkach reprezentacji świata (en/pl.wikipedia, publiczne API, cache, odstęp)
→ .dane/<tytuł>.txt. Uruchom: python3 scripts/swiat-reprezentacji/pobierz.py [tytuł ...]"""
import os, sys
TU = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(TU, ".dane"); os.makedirs(B, exist_ok=True)
os.environ["KE_DANE"] = B
sys.path.append(os.path.join(TU, "..", "kluby-europejskie"))
import wiki  # noqa: E402

EN = [
    "Module:SportsRankings/data/FIFA World Rankings", "FIFA Men's World Ranking", "FIFA International Match Calendar",
    "2026 FIFA World Cup", "2030 FIFA World Cup", "2034 FIFA World Cup", "2030 FIFA World Cup qualification", "UEFA Euro 2028", "UEFA Euro 2028 qualifying",
    "UEFA Euro 2032", "2026–27 UEFA Nations League", "2028–29 UEFA Nations League", "UEFA Nations League",
    "2027 AFC Asian Cup", "2027 Africa Cup of Nations", "2027 CONCACAF Gold Cup", "2028 Copa América", "Copa América",
    "2026–27 CONCACAF Nations League", "CONCACAF Nations League", "OFC Men's Nations Cup", "2028 OFC Men's Nations Cup", "2026 OFC Men's Nations Cup",
    "Finalissima", "2026 Finalissima", "Football at the 2028 Summer Olympics", "Football at the 2028 Summer Olympics – Men's tournament",
    "2027 UEFA European Under-21 Championship", "2027 FIFA U-20 World Cup", "2026 FIFA U-17 World Cup", "2027 FIFA U-17 World Cup",
    "2027 UEFA European Under-19 Championship", "2027 UEFA European Under-17 Championship", "2027 FIFA Women's World Cup", "UEFA Women's Euro 2029",
    "Africa Cup of Nations", "AFC Asian Cup", "CONCACAF Gold Cup", "FIFA World Cup", "UEFA European Championship",
    "2025 Africa Cup of Nations", "2025 CONCACAF Gold Cup", "2024 Copa América", "2023 AFC Asian Cup", "2024 OFC Men's Nations Cup",
    "List of FIFA World Cup finals", "List of UEFA European Championship finals", "List of national anthems",
    "Poland national football team", "Poland national football team head-to-head record", "Poland national football team records and statistics",
    "2026 FIFA World Cup knockout stage", "2026 FIFA World Cup seeding", "2026 FIFA World Cup draw", "FIFA Club Benefits Programme", "FIFA Series",
    "2027 AFC Asian Cup qualification", "2027 Africa Cup of Nations qualification", "2027 CONCACAF Gold Cup qualification",
    "UEFA European Under-21 Championship", "FIFA U-20 World Cup", "FIFA U-17 World Cup", "UEFA European Under-19 Championship", "UEFA European Under-17 Championship",
    "2029 UEFA European Under-21 Championship", "2028 UEFA European Under-19 Championship", "2028 UEFA European Under-17 Championship", "2029 FIFA U-20 World Cup",
]
PL = ["Reprezentacja Polski w piłce nożnej mężczyzn", "Klub Wybitnego Reprezentanta", "Stadion Narodowy im. Kazimierza Górskiego w Warszawie",
      "Arłamów (hotel)", "Piłkarz Roku (plebiscyt „Piłki Nożnej”)", "Mazurek Dąbrowskiego", "Lista selekcjonerów reprezentacji Polski w piłce nożnej mężczyzn",
      "Mecze reprezentacji Polski w piłce nożnej mężczyzn", "Rekordziści reprezentacji Polski w piłce nożnej"]
arg = sys.argv[1:]
if arg:
    EN = [a for a in arg if not a.startswith("pl:")]; PL = [a[3:] for a in arg if a.startswith("pl:")]
for host, lista in (("en.wikipedia.org", EN), ("pl.wikipedia.org", PL)):
    if not lista: continue
    w = wiki.wikitekst(lista, host)
    for t in lista:
        if t not in w: print("BRAK", host, t); continue
        tyt, tx, _ = w[t]
        p = os.path.join(B, (host[:2] + "_" + t).replace("/", "_").replace(" ", "_") + ".txt")
        open(p, "w").write(f"# {tyt} https://{host}/wiki/{tyt.replace(' ', '_')}\n" + tx)
        print("OK", host, t, "→", tyt, len(tx))
