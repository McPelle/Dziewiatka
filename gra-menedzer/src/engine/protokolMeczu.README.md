# Protokół meczu (P47, 2.1.22, sesja 2) — `protokolMeczu.ts`, UI `ui/mecz/ProtokolMeczu.tsx`

KROK 0 — źródła (organ: PZPN; układ protokołu, nie liczby):
- PZPN, „Wymiana Informacji Meczowej” (prezentacja PZPN, pzpn.pl, plik 4788): obsada meczu w systemie Extranet — delegat meczowy,
  obserwator, sędzia główny, sędzia VAR.
- PZPN Extranet — zestawienie zawodników uprawnionych do rozgrywek „wraz z wydarzeniami z boiska: kartki, bramki, liczba minut
  w spotkaniu” (instrukcja systemu Extranet; ZPN — np. instrukcja dla obserwatorów, Małopolski ZPN 2025).
- WMZPN, „Nadawanie uprawnień do składu meczowego” (2024): skład meczowy generowany w Kluby24 / mPZPN24 (kierownik drużyny).
- PZPN, Regulamin rozgrywek 1. Ligi, 2. Ligi i 3. Ligi 2025/26: art. 14 ust. 14 (Sprawozdanie Sędziego z zawodów w systemie
  Extranet w ciągu 12 godzin od meczu), art. 15 ust. 2 (gospodarz wskazuje w Extranecie datę, godzinę i miejsce meczu).
- PZPN, Uchwała nr IX/140 (organizacja rozgrywek w piłkę nożną, t.j.): sprawozdanie sędziego z zawodów w systemie Extranet.

Co pokazujemy (tylko z silnika): składy obu drużyn z numerami (XI + rezerwowi), minuty gry od–do, bramki (w tym z karnego
i samobójcze), żółte i czerwone kartki z minutami, zmiany, stadion, widzowie; obsada sędziowska jest wyżej w relacji (Wynik.sedzia).

Luki (silnik nie zapisuje, więc protokół tego nie pokazuje):
1. Delegat meczowy — gra nie obsadza delegatów.
2. Wynik do przerwy — zdarzenia mają samą minutę; doliczony czas 1. połowy (45+1 = minuta 46) jest nieodróżnialny od 2. połowy.
   Do tego potrzebna jest połowa w `Zdarzenie` (silnik meczu, sesja 1).
3. Ławka rezerwowych w symulacji — symulacja nie wybiera ławki; protokół pokazuje rezerwowych, którzy weszli (mecz na żywo — całą ławkę).
Zapis: `Wynik.sklady` i `Wynik.widzowie` (sezon.ts, mecz gracza). Starsze zapisy: XI drużyny gracza z ocen, bez składu rywala.
Testy: `parytet-trybow (240)`.
