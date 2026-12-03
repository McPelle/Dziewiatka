# Bez źródeł w grze

Polecenie użytkownika: w grze **nie wyświetlamy źródeł** — URL-i, nazw serwisów, z których brano dane (Wikipedia,
Wikidane, 90minut, regiowyniki, Łączy nas piłka, OSM, kassiesa, transfermarkt…), zakładek „Źródła” / „Skąd dane”,
przypisów „(źródło: …)”, dopisków „potwierdzone”, „wg infoboxu”, kodów technicznych (`_pol26h`), numerów artykułów
regulaminów w formie przypisów („(UEFA art. 26.02)”, „§ 13 ust. 1”, „uchwała IX/140”) ani linków „otwórz źródło”.
Zasady mają brzmieć naturalnie. Źródła zostają **tylko w kodzie**: komentarze, pola danych `zrodlo`/`zrodla`/`url`
(nieczytane przez UI), skrypty w `scripts/`, README.

## Co jest w kodzie gry

- `src/engine/bezZrodel.ts` — `bezZrodel(tekst)`: czyści tekst z danych tuż przed wyświetleniem (nawiasy-przypisy,
  „wg pzpn.pl”, „§ 3 ust. 6”, URL-e, szablony wiki `{{cite…}}`, zdania-notatki z researchu „nie znaleziono w wyszukiwarce…”).
  Czysta funkcja bez importów. `maZrodlo(tekst)` — wykrywanie (do testów). Używane w: `Encyklopedia.tsx`, `Trofea.tsx`,
  `reprezentacje/PodgladReprezentacji.tsx` (powołania), `engine/regulyZpn.ts` (opisy reguł z `data/wojewodztwaGen.ts`).
  **Każdy nowy ekran pokazujący opisy z `src/data` przepuszcza je przez `bezZrodel`.**
- Teksty silnika (wiadomości, zasady lig, transfery, skauting, naszywki, reklamy, sędziowie) przepisane na naturalne —
  numery artykułów przeniesione do komentarzy.
- Wyjątek świadomy: ekran **„Licencje i autorzy zdjęć”** (`AutorzyZdjec.tsx`) — atrybucja wymagana przez licencje
  CC BY-SA (zdjęcia) i ODbL (OpenStreetMap). To nie są „źródła danych” w treści gry, tylko warunek licencji.

## Testy

```bash
cd gra-menedzer
# 1. statyczny (AST TypeScript, bez komentarzy): UI + silnik + dane, z samotestem skanera
npx tsx scripts/bez-zrodel/tester.ts [--pelny] [--json wynik.json]
# 2. ekrany w przeglądarce (Playwright, build strony z bramki): tekst KAŻDEGO odwiedzonego ekranu
npx tsx scripts/bez-zrodel/ekrany.ts --url http://localhost:PORT/ [--wyjscie katalog] [--dni N] [--pelny]
```

**Strażnik:** tester statyczny jest regułą `bez-zrodel` w `scripts/straznik/sprawdz.ts` (API `sprawdzBezZrodel()` z `tester.ts`) —
każde trafienie albo nieudany samotest to BŁĄD, który zamyka bramkę wydania.

**Ekrany — tryby:** szybki (domyślny, kilka minut: 4 dni gry, jedno przejście zakładek i „Więcej”, mniej kliknięć) i pełny
(`--pelny`, ok. 25–30 min: 12 dni, więcej kliknięć, drugie przejście wszystkiego po dniach gry). Po awarii karty
(brak pamięci) test otwiera nową kartę i wraca przez „Kontynuuj karierę”; wyniki zapisuje po każdym ekranie.

Tester statyczny sprawdza:
- **UI** (`App.tsx`, `src/ui/**`): renderowanie pól `zrodlo`/`zrodla`/`url`/`linki` w JSX i szablonach, `Linking.openURL`,
  `ZRODLO_ARCHIWUM`, `zrodlaArchiwum()`; zakazane wzorce w literałach JSX i tekstach;
- **silnik** (`src/engine/**`): zakazane wzorce w tekstach (proza) — poza wartościami pól źródeł i stałymi `*_ZRODLO`;
- **dane** (`src/data/**`): to samo; pola czytane przez UI tylko przez `bezZrodel` są sprawdzane PO filtrze
  (lista `PRZEZ_FILTR`), pola, których UI nie czyta — lista `NIECZYTANE` z uzasadnieniem.
- Wzorce i wyjątki (fikcja gry: plotki „Źródło: wróbelek z parkingu”, status plotki „potwierdzone”, „potwierdzony
  w Extranecie”, nazwy LKS Źródło, „źródła finansowania”) — `wzorce.ts`, wspólne z testem ekranów.

Test ekranów: menu → nowa kariera (Ekstraklasa) → zakładki Klub/Skład/Tabela/Mecze/Transfery → każda pozycja „Więcej”
(Puchar, Reprezentacje z zakładkami, Stroje, Akademia, Sztab, Życie klubu, Encyklopedia, Muzeum…) i klikane w nich
zakładki/wiersze (bez akcji zmieniających grę) → kilkanaście dni „Dalej” (wiadomości) → wszystko jeszcze raz.
Uruchamiany w kolejce buildów: `$S/bin/bramka_bez_zrodel.sh` (ta sama bramka co `bramka_strona.sh` + ten test; `PELNY=1` — tryb pełny).

## Dodając nowy ekran / dane

- źródło → pole `zrodlo`/`zrodla` (lub komentarz), nigdy w `opis`, `uwagi`, `nazwa`, `adres`;
- przepis → naturalne zdanie („gość musi dostosować strój”), numer artykułu w komentarzu obok;
- opis z danych w UI → `bezZrodel(opis)`; po zmianie uruchom tester (musi dać 0).
