# Cele zarządu — test regresji

Mechanika: `src/engine/celeZarzadu.ts` (haki w `sezon.ts`: `ustawCelDlugo`, ocena celu po sezonie, `rozpocznijKariere`;
migracja starych zapisów: `ui/zapis.ts`, krok „cel zarządu”).

`npx tsx scripts/cele-zarzadu/tester.ts [--ziarna 2026,7,42] [-v]` — spadek i awans na kilku szczeblach (wymuszony siłą
kadry), zmiana klubu, zwolnienie, migracja zapisu z celem z innego szczebla oraz wyznaczenie celu dla każdego klubu
każdej ligi w każdym kontekście. Cel długofalowy musi dotyczyć obecnej ligi; po spadku — powrót (mocny/renomowany
spadkowicz: natychmiastowy, a cel sezonu „Awans”); w Ekstraklasie bez awansu; poza nią bez pucharów.
