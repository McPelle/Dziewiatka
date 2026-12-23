# Stroje A–Z ULTRA (KROK 1)

`npx tsx scripts/stroje-ultra/audyt.ts [--raport <katalog>] [--przed <zrzut.json>]` — audyt strojów z pola i bramkarskich (komplety 1–3)
dla 100% drużyn: reprezentacje (Polska — komplety 2026 PZPN, rywale — każda kategoria z danymi), kluby Ekstraklasa … klasa C,
rezerwy, kluby pucharów UEFA. Kod 1 (czerwony): brak kompletu, bramkarski = komplet z pola, komplet z pola bez kontrastującego
bramkarskiego, albo w meczu (wszystkie pary lig, UEFA × Ekstraklasa i sąsiedzi w rankingu, Polska × rywale, rywale między sobą)
bramkarz zlewa się z drużyną lub sędzią (IFAB prawidło 4, PZPN IX/140 § 13 ust. 3). `--raport` pisze RAPORT_STROJE.md i .csv.
Źródła: „zrodlo” (URL w danych drużyny), „dane” (oryginał z danych zbiorczych), „model” (nasz komplet; w danych `Kit.bezZrodla`).
Ta sama funkcja (`audytStrojow`) działa w sekcji 71 testera `parytet-trybow`.
