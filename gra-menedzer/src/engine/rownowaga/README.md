
## P58 (2.1.20) — rozwój a minuty (`rozwoj.ts: mnoznikMinut, wskaznikRozwojuMinut`)

KROK 0 — źródła: brak przepisu; bez nowych liczb. Czynnik minut młodych (do 21 lat, od 4. kolejki) to dotychczasowa formuła
`0,85 + 0,45 × udział meczów` (×0,85 bez gry … ×1,30 gra co mecz) — wydzielona do `mnoznikMinut` (ta sama wartość dla każdego
klubu). Wypożyczenie do niższej ligi z regularną grą rozwija więcej niż ławka wyżej, bo liczą się minuty, a mnożniki
klubu są względem standardu jego szczebla. Wskaźnik: `ui/zawodnik/RozwojMinuty.tsx` (oba profile). Parytet 124.
