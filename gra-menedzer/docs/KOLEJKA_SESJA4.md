# Kolejka sesji 4 (mecz 3D) — WSTRZYMANA 23.12.2026 (decyzja gracza), nie anulowana

Stan gałęzi przy wstrzymaniu: `claude/sesja4-mecz` = ff98ebed2 (podsumowanie: scripts/regresja/RAPORT_SESJA4.md, „23.12 wieczór”).
Kolejność wg pilności (ustalenia z sesją główną i sesjami 3, 5, 6, 7):

1. **Scalenie `claude/zrodla-gry` jednym ruchem** (po wydaniu 2.1.19) — bez rozstrzygania konfliktów silnika na wyrywki.
2. **Szron i linie (IV liga, śnieg):** biel płyty to szron sesji 4 (`szronMurawy` 0,85 w MeczGrany3D + biały szron w murawa.ts),
   a plan pogody S7 ma płytę odśnieżoną (`uSnieg` 0). Szron niższy i zgodny z planem S7 (bez nadpisywania), linie czytelne;
   pas odśnieżony pod liniami (murawa.ts, 5d0100562) działa tylko przy śniegu na płycie. Zmiany S7: 0f0d3e285 (kropki, zaspy).
3. **Płatki śniegu w kadrze TV:** warstwa bliska (opady.ts, U3) niewidoczna z wysokiej kamery — diagnoza w przeglądarce (1 sesja).
4. **Posiadanie 3D zgodne z posSilnik:** po scaleniu silnika z d1fd243e9 — cel: mecze > 60% w 3D ≈ silnik (±5 pp).
   Przyczyna wg G6-71 (sesja 6): podział faz obiegu i liczenie czasu przy piłce (odgrywacz ~165–180); sprzężenie posMeczu jest.
5. **Koszenie UEFA:** wzór koszenia w meczach LM / LE / LK wg oficjalnego regulaminu UEFA (wymogi murawy) — źródło w komentarzu.
6. **Stadion gospodarza turnieju kadr** (np. EURO 2028 w UK i Irlandii): obiekt z danych turnieju; brak danych → luka, bez wymyślania.
7. **Opcja `data` w `ubiorStadionuMeczu.zaloz`** (3703b2c08): zachować przy scalaniu z sesją 7.
8. **Gesty rąk w meczu** (sesja 5): wskazywanie krycia, prośba o podanie, reklamacja do sędziego przez gest()/gestZgiety();
   częstotliwość z DNA `styl.gesty` (0,1–0,35); tylko widoczne LOD; na „niska” wyłączone, gdy < 34 kl./s.

Dalej (wcześniej ustalone): Worker dla symulacji (pkt 23, po 2.1.20), Rapier per collider z profilu dyscypliny (z sesją 3),
porównanie kamer N1–N14 (porownaj.py), AI sędziów hali S6 (G6-69) zamiast mostFP.aiSedziowFP, systemHaliAuto, boso (S5).
