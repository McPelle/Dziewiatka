#!/usr/bin/env python3
"""Buduje src/data/kluby-europejskie/baza.ts z rankingu klubowego UEFA 2026 (5 sezonów 2021/22–2025/26).

Źródło: zrodla/kassiesa_trank2026.tsv — tabela „UEFA 5-year Club Ranking 2026” (https://kassiesa.net/uefa/data/method5/trank2026.html,
zestawienie punktów UEFA wg Annex D regulaminów; zgodne z https://www.uefa.com/nationalassociations/uefarankings/club/).
Kolumny: miejsce, -, klub, kraj (kod kassiesa), punkty 2021/22 … 2025/26, 20% współczynnika federacji.

Siła klubu (skala gry 40–92, jak data/europa-kluby.ts) — MODEL: regresja na kotwicach (Real 93, Club Brugge 78, Celtic 75,
Legia 73, Ludogorec 70, Shamrock 64, Hamrun 57, Tre Fiori 45):  sila = 28.25 + 6.02·ln(1+P5) + 6.47·ln(1+W5),
gdzie P5 — suma punktów klubu z 5 sezonów, W5 — współczynnik federacji (2026). Kluby z data/europa-kluby.ts mają własną siłę.
Uruchom: python3 scripts/puchary-europejskie/buduj_kluby.py
"""
import math, os, re, unicodedata

TU = os.path.dirname(os.path.abspath(__file__))
GRA = os.path.normpath(os.path.join(TU, "..", ".."))
WY = os.path.join(GRA, "src", "data", "kluby-europejskie", "baza.ts")

KOD = {"Ger": "GER", "Eng": "ENG", "Fra": "FRA", "Esp": "ESP", "Sco": "SCO", "Hun": "HUN", "Ukr": "UKR", "Tur": "TUR", "Por": "POR",
       "Nor": "NOR", "Mlt": "MLT", "Mac": "MKD", "Ita": "ITA", "Cze": "CZE", "Sui": "SUI", "Srb": "SRB", "Pol": "POL", "Ned": "NED",
       "Lit": "LTU", "Fin": "FIN", "Den": "DEN", "Cyp": "CYP", "Bul": "BUL", "Bls": "BLR", "Bel": "BEL", "Azb": "AZE", "Wal": "WAL",
       "Swe": "SWE", "Slo": "SVN", "Rom": "ROU", "Nir": "NIR", "Mon": "MNE", "Lux": "LUX", "Kos": "KOS", "Kaz": "KAZ", "Isr": "ISR",
       "Isl": "ISL", "Irl": "IRL", "Geo": "GEO", "Bos": "BIH", "Alb": "ALB", "Svk": "SVK", "Sma": "SMR", "Lat": "LVA", "Est": "EST",
       "Aut": "AUT", "Arm": "ARM", "Rus": "RUS", "Mol": "MDA", "Gre": "GRE", "Gib": "GIB", "Far": "FRO", "Cro": "CRO", "And": "AND",
       "Lie": "LIE"}
# współczynnik federacji 2026 (5 sezonów, kassiesa crank2026) — do wzoru siły
W5 = {"ENG": 119.519, "ITA": 99.946, "ESP": 97.046, "GER": 92.902, "FRA": 83.498, "POR": 73.166, "NED": 67.929, "BEL": 62.25,
      "TUR": 51.875, "CZE": 48.525, "GRE": 48.412, "POL": 46.75, "DEN": 42.106, "NOR": 41.237, "CYP": 35.693, "SUI": 34.7,
      "AUT": 33.85, "SCO": 32.05, "SWE": 29.625, "CRO": 28.156, "ISR": 27.5, "HUN": 27.187, "UKR": 25.912, "SRB": 25.75,
      "ROU": 25.25, "SVN": 24.468, "AZE": 22.937, "RUS": 22.632, "SVK": 22.375, "BUL": 21.062, "IRL": 17.343, "ISL": 16.52,
      "ARM": 15.062, "MDA": 14.625, "FIN": 14.0, "KOS": 13.989, "KAZ": 13.75, "BIH": 13.718, "LVA": 12.875, "FRO": 9.75,
      "MLT": 9.0, "LIE": 8.5, "EST": 8.207, "ALB": 8.125, "MKD": 7.759, "LTU": 7.75, "NIR": 7.25, "GIB": 7.124, "AND": 6.832,
      "BLR": 6.625, "LUX": 6.625, "MNE": 6.583, "GEO": 6.0, "WAL": 5.624, "SMR": 2.831}
# polskie formy nazw (jak w data/europa-kluby.ts i prasie)
POLSKIE = {"Bayern München": "Bayern Monachium", "Real Madrid": "Real Madryt", "Internazionale": "Inter Mediolan",
           "Atlético Madrid": "Atletico Madryt", "RB Leipzig": "RB Lipsk", "Olympique Marseille": "Olympique Marsylia",
           "Ajax": "Ajax Amsterdam", "Sporting CP Lisbon": "Sporting Lizbona", "Glasgow Rangers": "Rangers", "Fenerbahçe": "Fenerbahce",
           "Olympiakos Piraeus": "Olympiakos", "Ludogorets Razgrad": "Ludogorec Razgrad", "Slavia Praha": "Slavia Praga",
           "Sparta Praha": "Sparta Praga", "Red Star Belgrade": "Crvena zvezda", "Dinamo Zagreb": "Dinamo Zagrzeb", "Molde FK": "Molde",
           "Qarabag FK": "Qarabag", "Rapid Wien": "Rapid Wiedeń", "Maccabi Tel-Aviv": "Maccabi Tel Awiw", "Partizan Belgrade": "Partizan Belgrad",
           "FK Astana": "Astana", "PAOK Thessaloniki": "PAOK Saloniki", "Shakhtar Donetsk": "Szachtar Donieck", "Dynamo Kyiv": "Dynamo Kijów",
           "Spartak Moscow": "Spartak Moskwa", "Zenit St. Petersburg": "Zenit Petersburg", "Lokomotiv Moscow": "Lokomotiw Moskwa",
           "FC København": "FC Kopenhaga", "Panathinaikos": "Panathinaikos Ateny", "AEK Athens": "AEK Ateny", "Austria Wien": "Austria Wiedeń",
           "Sporting Braga": "SC Braga", "Young Boys": "Young Boys Berno", "FC Basel": "FC Bazylea", "Servette FC Genève": "Servette Genewa",
           "FC Zürich": "FC Zurych", "Kairat Almaty": "Kajrat Ałmaty", "Olympique Lyon": "Olympique Lyon", "Sheriff Tiraspol": "Szeryf Tyraspol",
           "CSKA Sofia": "CSKA Sofia", "Levski Sofia": "Lewski Sofia", "Steaua": "FCSB", "Dinamo Minsk": "Dynama Mińsk",
           "BATE Borisov": "BATE Borysów", "Shakhtior Saligorsk": "Szachcior Soligorsk", "Zalgiris Vilnius": "Žalgiris Wilno",
           "Kauno Zalgiris": "Kauno Žalgiris", "Dinamo Tbilisi": "Dinamo Tbilisi", "Hapoel Beer-Sheva": "Hapoel Beer Szewa"}
# 2026/27 — uczestnicy LM/LE bez punktów w rankingu 2021–2026 (debiutanci; siła MODEL wg pozycji w lidze)
DODATKOWE = [("Como 1907", "ITA", 79), ("NEC Nijmegen", "NED", 71), ("FC Thun", "SUI", 64), ("Mjällby AIF", "SWE", 62),
             ("Atert Bissen", "LUX", 45), ("ML Witebsk", "BLR", 51),
             ("AFC Bournemouth", "ENG", 76), ("Sunderland", "ENG", 73), ("Torreense", "POR", 58), ("Sint-Truiden", "BEL", 67),
             ("OFI Kreta", "GRE", 62), ("Aluminij", "SVN", 52), ("Vestri", "ISL", 48), ("Hradec Králové", "CZE", 63),
             # kluby 2026/27 spoza rankingu kassiesa — id jak w danych agenta „prawdziwe kluby europejskie” (uzupelnienia.ts,
             # `${kraj}-${slug nazwy UEFA}`); siła — model (poziom ligi i wynik sezonu 2025/26). Źródła: zgłoszenia UEFA 2026/27
             # (comp.uefa.com) i en.wikipedia.org (2026–27 UEFA Europa/Conference League) — URL-e w uzupelnienia.ts → zrodla.
             ("Getafe CF", "ESP", 72, "ESP-getafe"), ("FC Sion", "SUI", 63, "SUI-sion"), ("Hapoel Tel Awiw", "ISR", 60, "ISR-h-tel-aviv"),
             ("GAIS", "SWE", 58, "SWE-gais"), ("IFK Göteborg", "SWE", 59, "SWE-ifk-goteborg"),
             ("Železničar Pančevo", "SRB", 55, "SRB-z-pancevo"), ("ŁNZ Czerkasy", "UKR", 56, "UKR-lnz-cherkasy"),
             ("Valletta FC", "MLT", 46, "MLT-valletta"), ("Jelimaj Semej", "KAZ", 52, "KAZ-elimai"),
             ("AF Elbasani", "ALB", 47, "ALB-elbasani"), ("OFK Petrovac", "MNE", 46, "MNE-petrovac"),
             ("US Mondorf-les-Bains", "LUX", 43, "LUX-mondorf")]
# RFS (LVA-rfs), HB Tórshavn (FRO-h-boltfelag) i Dinamo City (ALB-dinamo-city) są już w rankingu pod innymi id —
# aliasy danych: src/data/kluby-europejskie/index.ts (ALIASY_DANYCH), bez duplikatów klubów.


def slug(t: str) -> str:
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


PL = {"Legia Warsaw": "Legia Warszawa", "Lech Poznan": "Lech Poznań", "Raków Czestochowa": "Raków Częstochowa",
      "Jagiellonia Bialystok": "Jagiellonia Białystok", "Wisla Kraków": "Wisła Kraków", "Slask Wroclaw": "Śląsk Wrocław",
      "Pogon Szczecin": "Pogoń Szczecin", "Lechia Gdansk": "Lechia Gdańsk"}


def main():
    wiersze = []
    polskie = []
    for linia in open(os.path.join(TU, "zrodla", "kassiesa_trank2026.tsv"), encoding="utf-8"):
        c = linia.rstrip("\n").split("\t")
        if len(c) < 10 or c[3] not in KOD:
            continue
        kraj = KOD[c[3]]
        if kraj == "POL":  # polskie kluby są w świecie gry (siła z kadr) — tu tylko ich punkty UEFA
            polskie.append((PL.get(c[2], c[2]), [float(x) if x else -1.0 for x in c[4:9]]))
            continue
        pkt = [float(x) if x else -1.0 for x in c[4:9]]
        p5 = sum(x for x in pkt if x > 0)
        sila = 28.25 + 6.02 * math.log(1 + p5) + 6.47 * math.log(1 + W5[kraj])
        sila = max(40, min(92, round(sila)))
        nazwa = POLSKIE.get(c[2], c[2])
        wiersze.append((f"{kraj}-{slug(c[2])}", nazwa, c[2], kraj, pkt, sila))
    for n, kraj, sila, *id_ in DODATKOWE:
        wiersze.append((id_[0] if id_ else f"{kraj}-{slug(n)}", n, n, kraj, [-1.0] * 5, sila))
    out = ["// WYGENEROWANE: scripts/puchary-europejskie/buduj_kluby.py — nie edytować ręcznie (format: typy.ts, README.md).",
           "// Źródło: ranking klubowy UEFA 2026 (punkty sezonów 2021/22–2025/26) — https://kassiesa.net/uefa/data/method5/trank2026.html",
           "// (zgodny z https://www.uefa.com/nationalassociations/uefarankings/club/). Siła = MODEL gry (wzór w buduj_kluby.py).",
           "// [id, nazwa w grze, nazwa oryginalna (UEFA), kod kraju UEFA, punkty 2021/22..2025/26 (-1 = nie grał), siła]",
           "export type WierszBazy = [string, string, string, string, [number, number, number, number, number], number];",
           "export const KLUBY_BAZA: WierszBazy[] = ["]
    for i, n, o, k, p, s in wiersze:
        pk = ", ".join(("%g" % x) for x in p)
        out.append(f'  ["{i}", "{n}", "{o}", "{k}", [{pk}], {s}],')
    out.append("];")
    out.append("/** Punkty UEFA polskich klubów 2021/22–2025/26 (nazwy jak w grze) — do współczynnika klubowego (rozstawienia). */")
    out.append("export const PUNKTY_POLSKICH: Record<string, [number, number, number, number, number]> = {")
    for n, p in polskie:
        out.append(f'  "{n}": [{", ".join(("%g" % x) for x in p)}],')
    out.append("};")
    open(WY, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print(f"zapisano {len(wiersze)} klubów → {WY}")


if __name__ == "__main__":
    main()
