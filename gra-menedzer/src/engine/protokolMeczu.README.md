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

2.1.26 (P47, uzupełnienie) — dodane pola (źródła w kodzie modułów):
- Powód każdej kartki i kategoria wg IFAB, Przepisy Gry, Przepis 12.3 (7 przewinień karanych napomnieniem, 7 karanych wykluczeniem;
  polskie brzmienie — przekład PZPN „Przepisy Gry”), Przepis 14 (zwód strzelca, ponowne opuszczenie linii przez bramkarza),
  osoby funkcyjne — Przepis 5.3 i 12. Moduł `protokolMeczuKartki.ts`: tylko przypisanie zapisanego opisu (POWODY_ZOLTEJ/CZERWONEJ,
  kartkaPrzyKarnym, rezerwowi) do kategorii; brak powodu w starym zapisie → „powód nie zapisany”. Przypisanie rozgrzewki rezerwowych
  wbrew poleceniu sędziego do „niesportowego zachowania” — MODEL (Postanowienia PZPN pkt 19–23 nie nazywają kategorii).
- Osoby funkcyjne na ławce (IFAB Przepis 3 — osoby funkcyjne zespołu): `Wynik.lawkaSztab` zapisany w dniu meczu (sezon.ts) —
  pierwszy trener (klub gracza: `s.trener`, w obu karierach) i sztab klubu: asystent, trener bramkarzy, trener przygotowania
  motorycznego, fizjoterapeuta. Skaut i analityk poza ławką — MODEL. Kartki trenera/asystenta z wpisów P7 (przepisyIfab/sztab).
- Delegat meczowy (PZPN: obsada meczu w Extranecie; Regulamin 1.–3. Ligi art. 3 ust. 4; ZPN — mecz podwyższonego ryzyka):
  `Wynik.sedzia.delegat` z raportem (ocena organizacji, uwagi) — przepisyPzpn/delegat.delegatPoMeczu.
- Obserwator sędziów (obsada meczu w Extranecie): `Wynik.sedzia.obserwacja` (stadion / transmisja / komisja / brak) i nazwisko,
  gdy znane — generatorSedziow/cykl.sedziowiePoKolejce.
- Uwagi: urazy, VAR, zdarzenia przepisów (w tym kartki osób funkcyjnych) i uwagi raportu delegata — wyłącznie z zapisu meczu.
Mecze sprzed 2.1.26: bez ławki, delegata i obserwatora (protokół ich nie pokazuje).

Luki (silnik nie zapisuje, więc protokół tego nie pokazuje):
1. Delegat w meczach pucharowych (delegatPoMeczu liczy mecze ligowe).
2. Wynik do przerwy — zdarzenia mają samą minutę; doliczony czas 1. połowy (45+1 = minuta 46) jest nieodróżnialny od 2. połowy.
   Do tego potrzebna jest połowa w `Zdarzenie` (silnik meczu, sesja 1).
3. Ławka rezerwowych w symulacji — symulacja nie wybiera ławki; protokół pokazuje rezerwowych, którzy weszli (mecz na żywo — całą ławkę).
Zapis: `Wynik.sklady` i `Wynik.widzowie` (sezon.ts, mecz gracza). Starsze zapisy: XI drużyny gracza z ocen, bez składu rywala.
Testy: `parytet-trybow (240, 310)`.
