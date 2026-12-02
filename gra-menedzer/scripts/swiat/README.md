# Generator świata i historii — tester

Moduł: `src/engine/generatorSwiata/` (historia klubów + kronika na bieżąco). UI: `src/ui/KronikaKlubu.tsx`
(sekcja „📖 Historia i kronika” w podglądzie klubu `WidokKlubu`).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/swiat/test-swiat.ts                       # po jednej ścieżce z każdego województwa, 1 sezon, pełne teksty
npx tsx scripts/swiat/test-swiat.ts --cicho --sezony 3    # same kontrole i statystyki (wszystkie województwa)
npx tsx scripts/swiat/test-swiat.ts --region "Hajnówka" --kluby 2 --wpisy 30 --sezony 2
```

Kontrole: brak prawdziwych mediów/marek w tekstach generatora, brak niewypełnionych klocków (`undefined`, `{rok}`),
legendy nie starsze niż klub, kluby szczebla centralnego bez zmyślonej historii, symulacja wsteczna tylko w niższych
ligach, determinizm historii, brak powtórzonych nagłówków w jednej karierze.

## Jak to działa

- **Fakty** (`fakty.ts`) — wyłącznie z danych gry: nazwa, miejscowość, województwo, liga, stadion, pojemność, rok
  założenia (tylko wiarygodny), potwierdzony przydomek. Typ miejscowości → wójt / burmistrz / prezydent miasta.
- **Kronika gry** (`historia.ts`) — fikcja oznaczona `zrodlo: "kronika"` (w UI: „kronika gry”): legendy i rekordziści
  (osoby z DNA, imiona wg pokolenia, nazwiska z puli regionu), sezony symulowane wstecz (tylko od IV ligi w dół),
  anegdoty, ludzie klubu („pan Heniu od linii”, kierownik, gospodarz obiektu, prezes-przedsiębiorca, bufet…),
  tradycje (festyn, mecz oldbojów — memoriał legendy, puchar wójta/burmistrza, zwyczaje z szatni).
  Kluby Ekstraklasy–II ligi (udokumentowana historia) nie dostają zmyślonych legend, rekordów ani sezonów.
- **Rywalizacje** — nazwane derby i relacje z danych gry, rywal gracza (`tozsamosc.rywal`), sąsiedzi wg odległości.
- **Kronika na bieżąco** (`kronika.ts`) — detektory: wyniki, derby, pogromy, serie, liderzy, rocznice założenia,
  jubileusze (mecze/gole w klubie, mecze w karierze), debiuty, rekordy kroniki pobite przez obecnych zawodników,
  powroty byłych zawodników, transfery, zmiany trenerów, awanse/spadki/mistrzostwa, tradycje.
  Wpisy są zwięzłe (dane + licznik unikalności); tekst (`teksty.ts`) powstaje deterministycznie z ziarna świata.
- **Media** — wyłącznie wymyślone (np. „Kurier spod Trybuny”, „Radio Wiatrak”, portal „Kibic Lokalny”).
- **Nowe województwa** — działają automatycznie (nic per klub; regionalne pule nazwisk/zawodów/branż mają fallback).

Podpięcie: `dziennik.ts → aktualizujKronike` (po każdej kolejce i nowym sezonie; kamienie milowe Twojego klubu
trafiają też do dziennika kariery i wiadomości), migracja `ui/zapis.ts → krok("kronika świata")`.
