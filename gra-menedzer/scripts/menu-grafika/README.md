# Menu, grafika i świat — tester

`npx tsx scripts/menu-grafika/tester.ts [--rok 2027] [--miasto Gdańsk --woj pomorskie]`

Sprawdza:
- **pora dnia** w menu (`src/ui/menu/poraDnia.ts`): zegar urządzenia + prawdziwy wschód/zachód słońca w mieście klubu
  (algorytm NOAA z `engine/generatorZywegoSwiata/pora.ts`) — doba w 4 porach roku, grudzień 16:30 ≠ dzień, czerwiec 20:30 ≠ noc,
  wschód na wschodzie kraju wcześniej niż na zachodzie;
- **okazje sezonowe** całego roku: Adwent (I niedziela 27 XI – 3 XII, liczba świec), Mikołajki 6 XII, choinka 6 XII – 6 I,
  Wigilia, Sylwester/Nowy Rok, Tłusty Czwartek (Wielkanoc − 52, zawsze czwartek), Niedziela Palmowa, Wielkanoc,
  2–3 V, 1 VI, 11 XI;
- **ciekawostki ekranu ładowania** (`src/ui/menu/ciekawostkiLadowania.ts`): brak źródeł/URL-i i wątków kibicowskich;
- **kontury województw** dla mapy 3D (`src/ui/menu/sciezkaSvg.ts`) — ramka zgodna z `WOJ_GEO.b`.

Moduły w `src/ui/menu/`: `BiuroTrenera3D.tsx` (menu główne w karierze), `Mapa3D.tsx` (makieta województwa z klubami),
`SciezkaLicencji.tsx` (oś kursów UEFA C → Pro w profilu trenera), `ProfilTreneraRywala.tsx` (profil trenera AI w podglądzie klubu),
`poraDnia.ts`, `ciekawostkiLadowania.ts`, `sciezkaSvg.ts`.
