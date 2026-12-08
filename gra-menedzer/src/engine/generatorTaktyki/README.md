# Generator taktyki — asystent AUTO

Asystent trenera przygotowuje pełny plan na najbliższy mecz i (gdy gracz włączy AUTO) stosuje go przed każdą kolejką.
Silnik meczu dostaje wszystko przez **istniejące** pola taktyki (`engine/taktyka.ts`, `data/role.ts`, `s.wykonawcy`,
`s.taktyka.lawka` w meczu na żywo) — model wyniku meczu się nie zmienia.

## Co decyduje asystent

| obszar | jak | plik |
|---|---|---|
| ustawienie | ranking wszystkich formacji (14 standardowych + 6 wariantów: 4-3-1-2, 4-2-2-2, 4-3-3 z dwiema szóstkami, 3-4-2-1, 3-5-2 i 3-4-3 z wahadłowymi) — siła jedenastki w danym ustawieniu, zgranie, starcie z ustawieniem rywala, mentalność, stabilność (zespół zna obecne ustawienie). Trener bez licencji/sztabu dostaje tylko proste formacje, warianty — od pełnego poziomu narzędzi. | `formacje.ts`, `index.ts` |
| jedenastka tygodnia | ocena gotowości: OVR × kondycja + forma (z treningu) i morale, wellness i ACWR z monitoringu obciążeń, rytm meczowy po urazie, prośba o transfer, bariera językowa w obronie; przydział do slotów (zachłanny + poprawa zamianami); przepisy: młodzieżowiec (PZPN/ZPN, z preferencją młodego bramkarza — gra 90 minut), limit spoza UE, bramkarz tylko w bramce | `wybor.ts` |
| ławka | liczba rezerwowych wg szczebla (UEFA 12, PZPN 9, ZPN wg regulaminu), rezerwowy bramkarz, rezerwowy młodzieżowiec, każda linia, uniwersalni | `wybor.ts`, `przepisy.ts` |
| role i zadania | rola z katalogu `data/role.ts` wg slotu, umiejętności i nogi (odwrócony skrzydłowy), jeden rozgrywający z głębi, para napastników uzupełniająca się, bramkarz-libero tylko przy wysokiej linii, para stoperów „stoper + asekurujący”; zadania obrona/wsparcie/atak — jeden boczny atakuje (po słabszej stronie rywala), drugi asekuruje | `role.ts` |
| mentalność i instrukcje | nastawienie z przewagi sił, miejsca meczu, derby; pressing, linie, pułapka ofsajdowa, szerokość, tempo, rozegranie (murawa, „słup”, technika), kanał, kontry, wznowienie bramkarza, krycie; narzędzia zablokowane licencją zostają neutralne | `instrukcje.ts` |
| stałe fragmenty | karne (kolejka 3), wolne bezpośrednie i z boku, rożne z lewej/prawej wg nogi (dokręcane/wykręcane), na główki / asekuracja, obrona rożnych (strefa / indywidualne / mieszane), słupki wg zwyczaju szczebla, kto zostaje do kontry, mur, długi aut | `sfg.ts` |
| rywal | formacja (ta sama, którą zagra w silniku), przewidywana XI, słabsza flanka, gra w powietrzu, szybkość obrońców, bramkarz, pressing; krycie indywidualne gwiazdy (od poziomu 3) albo podwajanie; opis starcia ustawień | `rywal.ts` |
| kapitan | hierarchia z `engine/kapitanowie` (kapitan, wice, 3.), opaska na boisku | `index.ts` |
| plan zmian | do 3 zmian (60'/70'/80') za zmęczonych, wracających po urazie, skrzydłowych przy pressingu; młodzieżowiec tylko za młodzieżowca | `index.ts` |
| przepisy | młodzieżowiec, zmiany i okienka (dogrywka: dodatkowa zmiana), protokół, limit spoza UE, zagrożeni pauzą | `przepisy.ts` |

## API

```ts
planAsystenta(s, { formacja?, rywalId?, uSiebie?, puchar? }): PlanAsystenta   // czysty plan
zastosujPlan(s, plan, "sklad" | "wszystko")                                 // zapis do s.taktyka, s.wykonawcy
asystentTaktyki(s): string[] | null                                         // hak przed kolejką (sezon.ts)
bledySkladu(s, klubId, xi, lawka): string[]                                 // kontrola przepisów
zarejestrujWarianty()                                                       // warianty w FORMACJE (niewyliczalne)
```

Stan w zapisie (opcjonalny, stare zapisy działają bez migracji): `s.taktyka.asystent` (`zakres`, raport, SFG, analiza
rywala, plan zmian, zadania) i `s.taktyka.lawka`. Zakres domyślny `"sklad"` (dawne „Auto skład”); „Wszystko” włącza
gracz w Skład → Taktyka → Asystent trenera.

## Haki

* `engine/sezon.ts` (przygotowanie kolejki, `if (s.taktyka.auto)`): `asystentTaktyki(s)`, przy `null` stary `autoSklad`.
* `engine/meczNaZywo.ts` (`rozpocznijMeczNaZywo` → ławka): przy AUTO ławka asystenta (`s.taktyka.lawka`).
* `engine/taktyka.ts` (`zarejestrujFormacjeWlasne`): rejestracja wariantów przy wczytaniu gry.
* UI: `ui/taktyka/AsystentTaktyki.tsx` w `ui/TaktykaPanel.tsx` (zakładki: Plan, Skład XI, Stałe fragmenty, Rywal,
  Przepisy, Uzasadnienie).

## Testy

`npx tsx scripts/taktyka/tester.ts [--kluby 60] [--ziarno 7] [--bez-sezonow] [--porownaj]` — losowe kluby wszystkich
szczebli i województw z zaburzeniami (kontuzje, pauzy, zmęczenie) + sezony Ekstraklasy, III ligi i klasy B.
Odporność (zepsute stany, puste kadry, rywal z pucharu/spoza ligi): `npx tsx scripts/taktyka/odpornosc.ts`.
Zrzuty: `bash scripts/studio-grafiki/szybki.sh <build>` i `node scripts/taktyka/zrzuty.mjs <build> <wyjście>`.
