# przepisy-r9b — tester przepisów kadrowych (audyt 9.12, punkty 15, 19, 21, 22, 24, 25, 29)

Moduł: `src/engine/przepisyKadrowe/` (hak dzienny `przepisyKadroweDnia` w `dzien.ts`).

| Punkt | Plik | Co robi | Co sprawdza tester |
|---|---|---|---|
| 15 | `mlodzi.ts`, `zgodySeniorskie.ts` | 15-latek w seniorach po pisemnej zgodzie rodziców i opinii lekarza medycyny sportowej (NFZ: 7–21 dni za darmo, prywatnie: 2–5 dni, 220–380 zł), wniosek do organu prowadzącego rozgrywki. 14-latek tylko z meczem w reprezentacji Polski i opinią Komisji Technicznej. Opinia ważna pół roku. Lekarz może ograniczyć minuty i liczbę meczów. Przy przeciążeniu: ostrzeżenie, potem uraz (np. Osgood-Schlatter). Hak: `mecz.dostepny`. | 13- i 14-latek bez kadry: odmowa. 15-latek bez zgody nie gra. Wniosek przechodzi etapy w ciągu 30 dni. Po wygaśnięciu opinii zawodnik traci uprawnienie. |
| 19 | `pensje.ts` | Umowy miesięczne (zł/mies.) w UI, w wiadomościach i przy wpisywaniu w negocjacjach. Silnik dalej nalicza płace co kolejkę, a przelicznik jest w jednym miejscu. Gdy zmienia się liczba kolejek ligi, umowa miesięczna zostaje bez zmian. Migracja zapisu: teksty „zł/kol.” zamieniane na „zł/mies.”. | Przeliczenie w obie strony, format, migracja idempotentna, zmiana liczby kolejek. W sezonie bota żadna wiadomość nie podaje kwoty „za kolejkę”. |
| 21 | `limitSpozaUe.ts` | Egzekwowanie limitu zależy od szczebla. Centralnie: weryfikacja automatyczna i walkower. IV liga i okręgówka: Wydział Gier weryfikuje protokół (70%), walkower i kara. Klasy A–C: limit tylko na protest rywala (20%). Protesty o limit spoza UE padają tylko wtedy, gdy rywal naprawdę może go przekroczyć. | Tryby: Ekstraklasa, 1. Liga, okręgówka, klasa B. Walkower w 1. Lidze. |
| 22 | `wypozyczenia.ts` | Limit FIFA (6 do i 6 od klubu, 3 z jednym klubem; wolni od limitu: do 21 lat i wychowankowie) liczony razem z wypożyczeniami z zagranicy. Oferty klubów zagranicznych w oknie (od III ligi wzwyż). ITC, powrót po sezonie, opcja wykupu. Niepełnoletnich z zagranicy nie ma. | Blokada 17-latka. 20-latek zwolniony z limitu. Licznik z umowami międzynarodowymi. Limit 6 i limit 3 z jednym klubem. |
| 24 | `przyjeciaAkademii.ts` | Junior z naboru, szkoły albo od skauta zostaje zawodnikiem akademii dopiero po zgodzie rodziców, badaniach (NFZ albo w klubie) i potwierdzeniu karty. Możliwa odmowa: rodzice, dojazdy, kardiolog. Do tego czasu nie można go powołać. | Kandydaci przechodzą etapy. Blokada powołania. Po odmowie akademia nie trzyma „duchów”. |
| 25 | `wycofanie.ts` | Kara wg szczebla: 1. Liga 8 000 zł, 2. i 3. Liga 5 000 zł, Śląski ZPN 1 500–2 500 zł, pozostałe ZPN — wariant ostrożny. Degradacja o dwie klasy (WM ZPN w klasie A o jedną), wykonywana przy układaniu lig nowego sezonu: luki zajmują najlepsi z niższych lig. Amatorzy drużyny AI odchodzą jako wolni zawodnicy, wypożyczeni wracają do swoich klubów. Haki: `zgloszenie.wycofajDruzyne`, skreślenie po 3 walkowerach, `realia5` #23. | Kwoty, łańcuch degradacji na sztucznych ligach (liczebność zachowana), prawdziwe wycofanie klubu AI i jego poziom w nowym sezonie. |
| 29 | `wypozyczenia.ts` | Umowa wypożyczenia: gwarancja minut z karą za każde brakujące 90 min, klauzula odwołania zimą. Bez klauzuli odwołanie kosztuje rekompensatę. Powrót tylko w oknie. Raport z gry wypożyczonego co miesiąc (pule tekstów z pamięcią, bez powtórek). Rozliczenie po sezonie. UI: formularz wypożyczenia i panel „Wypożyczenia — umowy i limity” w Transferach. | Rejestracja umowy, blokada poza oknem albo koszt w oknie, raport po 45 dniach, kara 7 × 1000 zł za 600 brakujących minut. |

Sezon bota: Ekstraklasa, III liga, klasa B. W 60% sezonu klub AI z ligi gracza zostaje wycofany. Po sezonie bot sprawdza poziom tego klubu, ligi bez duplikatów i 20 dni nowego sezonu.

## Uruchomienie (ciężkie — przez kolejkę)

```
flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/przepisy-r9b/tester.ts'            # przypadki graniczne + 3 sezony bota
flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/przepisy-r9b/tester.ts --szybko'   # tylko przypadki graniczne
```

Opcja `--ziarno N` (domyślnie 2026). Kod wyjścia: 0 = OK, 1 = błędy (lista ✗).

## Dla autorów innych modułów

- `uprawnionyMlodySenior(s, z)` — lekka funkcja (bez cykli) do sprawdzenia, czy zawodnik poniżej 16 lat może grać w seniorach.
- `zlMies(s, kwotaNaKolejke, poziom?)`, `naMiesiac`, `zMiesiecznej` — wszystkie kwoty płac pokazywane graczowi idą przez te funkcje.
- `licznikFIFA(s)` / `blokadaZagr` — limit FIFA razem z wypożyczeniami międzynarodowymi.
- `zarejestrujDegradacje(s, klubId, poziom, powod)` — każde nowe źródło wycofania lub skreślenia rejestruje się tutaj, a wykonanie przychodzi samo przy nowym sezonie.
- `egzekwujLimitUE` / `rywalMozePrzekroczycUE` — limit spoza UE w praktyce danej klasy.

## Stan w repozytorium (łatka 1.19, punkt 38)

Testery przeniesione z kopii lokalnej (wcześniej tylko na dysku, bez gałęzi). Moduł silnika, który sprawdzają
(`src/engine/przepisyKadrowe/` oraz haki w `dzien.ts` i panele UI), też był tylko lokalnie i **nie ma go jeszcze w gałęzi gry** —
do czasu jego dołączenia tester kończy się kodem 3 z komunikatem „LUKA”.
