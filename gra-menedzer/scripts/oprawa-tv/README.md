# Oprawa TV meczu — arkusze grafik i tester (`scripts/oprawa-tv`)

Grafika transmisji jak w telewizji, zgodnie ze spec `oprawa_tv/spec.md` (sekcja 9: różnice do wdrożenia):
- przed meczem plansza składu dla każdej drużyny, pół ekranu albo pełny ekran;
- MM:SS na zegarze;
- belki gola (po powtórce), kartki i zmiany;
- tablica sędziego technicznego;
- VAR z przejściem sprawdzanie → decyzja;
- stinger powtórki w stylu rozgrywek;
- statystyki w przerwie i po meczu.

Kod:
- silnik (dane, czysty TS): `src/engine/realizmMeczu/oprawaTV/` — `profilOprawyTV`, `planszaSkladuTV`, `planszaSedziowTV`, `zdarzeniaTV`, `statystykiTV`, `zestawGrafikTV`;
- UI: `src/ui/realizm/oprawaTV/` — `PlanszaSkladuTV`, `ElementyTV`, `SekwencjaPrzedmeczowaTV`, `WarstwaOprawyTV`, `wspolne.tsx`, `LogoOprawy.tsx`; skórki turniejów reprezentacji — `src/ui/transmisja/kadry/`.

| polecenie | co robi |
|---|---|
| `node scripts/oprawa-tv/buduj_podglad.mjs <kat>` | esbuild + react-native-web (alias ze studia grafiki `scripts/studio-grafiki/podglad/react-native.ts`), bez builda gry i bez build.lock |
| `node scripts/oprawa-tv/zrzuty.mjs --url file://<kat>/podglad.html --wyjscie <zrzuty> [--scen id,id] [--orient pion,poziomo]` | arkusz jednego meczu na scenariusz, pełna strona, DPR 2, pion 390×844 i poziom 844×390 |
| `python3 -I scripts/oprawa-tv/arkusz.py <zrzuty>` | zestawienie miniatur (`arkusz_pion.png`, `arkusz_poziomo.png`) |
| `npx tsx scripts/oprawa-tv/tester.ts [--szybko]` | sprawdza komplet grafik każdych rozgrywek na prawdziwych meczach (szczegóły niżej) |
| `node scripts/oprawa-tv/ucinki.mjs file://<kat>/podglad.html <id,id> [--zrzut <kat>] [--surowe]` | 2.1.24: wykrywa ucięte napisy (wielokropek, tekst poza ramką planszy) w arkuszu; kod 1, gdy są. Scenariusze z najdłuższymi nazwami klubów: `1liga_dlugie`, `2liga_leczna`, `le_dlugie` |

Tester sprawdza:
- XI liczy 11 zawodników, numery są unikalne, jest dokładnie jeden bramkarz i jeden kapitan;
- (M) pojawia się tylko przy wymogu młodzieżowca;
- trener jest podany;
- koszulki nie nachodzą na siebie;
- sędziowie się nie powtarzają;
- statystyki i belki gola zgadzają się z wynikiem;
- w tekstach nie ma pustych pól ani prawdziwych nadawców;
- działa przez kilka sezonów: Ekstraklasa, III liga i klasa B dla 2026, 2027 i 2028, a jubileusz pojawia się tylko w 2026.

Scenariusze (`scenariusze.ts`, ten sam stan co gra):
- Ekstraklasa, 1., 2. i 3. Liga, IV liga, okręgówka, klasa B;
- STS PP 1/16 i finał, Superpuchar, PP ZPN;
- LM (eliminacje i faza ligowa), LE, LK;
- kadry: Polska, finał MŚ, PNA, EURO, towarzyski;
- sparing.

Zrzuty idą przez `ciezkie.lock` (jedna przeglądarka naraz).

Arkusz jednego meczu ma 15 sekcji (`podglad.tsx`):
1. zapowiedź;
2. skład gospodarzy;
3. skład gości;
4. rezerwowi i trenerzy;
5. sędziowie;
6. belka na żywo;
7. gol;
8. kartka;
9. zmiana z tablicą;
10. VAR;
11. doliczony czas;
12. stinger;
13. przerwa ze statystykami;
14. koniec ze statystykami;
15. składy pod obrazem.

Czego realizacja nie ma (np. telefon w klasie B), jest podpisane „— brak w tej realizacji”. Zdarzenie, którego w rozegranym meczu nie było, dostaje przykład z zawodników tego meczu z podpisem „przykład”.
