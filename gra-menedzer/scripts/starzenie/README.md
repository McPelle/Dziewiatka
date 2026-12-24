# Generator starzenia — wszystkie postacie w grze

Kod: `src/engine/generatorStarzenia/` (czysty TypeScript, deterministyczny z DNA osoby i jej wieku w dniu gry).

| moduł | co robi |
|---|---|
| `geny.ts` | geny starzenia z osobnego strumienia DNA (niezależne od roli): początek i tempo siwienia, maks. stopień Norwooda, łysienie od czubka/od czoła, przerzedzenie, palenie (~28% M / 18% K), słońce, tycie po karierze, opadanie tkanek, postawa, opóźnienie dojrzewania, wiek pojawienia się zarostu, farbowanie (kobiety) |
| `twarz.ts` | twarz i włosy w danym wieku: siwizna głowy / zarostu (wcześniej, „sól z pieprzem”) / brwi (najpóźniej), Norwood → zakola, linia, łysina, gęstość; „wiek skóry” (palenie, słońce, melanina); zmarszczki osobno: czoło, kurze łapki, bruzdy nosowo-wargowe, lwia, wokół ust, szyja; worki, plamy soczewicowate, koloryt; morfy: stary/młody, opadające policzki i powieki, cieńsze usta, dłuższe uszy i nos; dojrzewanie rysów 14→23 |
| `styl.ts` | fryzura i zarost w etapach życia: zmiana stylu z wiekiem (nastolatek → fade, 30-latek → broda, 50+ → krótko/wąsy), łysienie → krótko/ogolona, kobiety 58+ krócej; `historiaStylu` — życiorys wyglądu |
| `cialo.ts` | kifoza, głowa do przodu, wolniejszy i krótszy krok, mniejszy wymach, domieszka klipów „@zmeczony” (studio ruchu); przyrost BMI po karierze |
| `czas.ts` | wiek w dniu gry z daty urodzenia, przedział wieku (klucz pamięci), droga życia junior → zawodnik → trener/sztab, portret z epoki (`osobaWEpoce`) |
| `tlo.ts` | wiek osób bez danych (`wiekDomyslny` wg roli), osoby tła (`wiekTla`, `plecTla` — te same co `budowaGra.osobaTla`), GLSL tłumu |
| `wizerunek.ts` | zdjęcie gracza: włosy ze zdjęcia nie siwieją/nie łysieją z DNA; opcja „Postarzaj model 3D ze zdjęcia” (Więcej → Grafika, domyślnie wył.) — starzenie od wyglądu ze zdjęcia, punkt zerowy = wiek przy wgraniu |
| `rejestr.ts` | DNA → wiek (sceny bez stanu gry, modele ciała) |
| `typy.ts` | katalog wszystkich typów postaci i ich drogi przez generator |

Podpięcie: `ui/three/twarzParametry.ts` (parametryTwarzy — portrety 2D/3D i twarze modeli we wszystkich scenach), `ui/three/twarz3d.ts`
(shader: `uStarz`, `uStarz2` — regiony zmarszczek jako mapa wysokości/bump, siwizna brody i brwi), `ui/three/pilkarzModel.ts`
(`stylZDna(dna, rola, wiek)` — postawa i chód; `OpcjeModelu.wiek`), `engine/budowaGra.ts` (`osobaTla`), `ui/three/zasoby/kibic3d.ts`
(tłum: siwizna i łysiny wg wieku z DNA miejsca), `engine/dna.ts` (profil wyglądu z jednego strumienia dla każdej roli — piłkarz,
który zostaje trenerem, ma tę samą fryzurę, zarost i geny), `ui/Wiecej.tsx` (ustawienie). Klucz portretu: `WERSJA` 14 + pełne lata; baza IndexedDB `dziewiatka-portrety3d-v4`. Tusza twarzy z wiekiem: `StarzenieTwarzy.tusza` (gen `tycie`, ten sam co BMI ciała). Arkusze i tester awatarów: `scripts/awatary/`.

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/starzenie/tester.ts                    # reguły: determinizm, monotoniczność, brak skoków, juniorzy, statystyki, każdy typ postaci, wydajność
node scripts/starzenie/arkusz.mjs <nazwa> [--sz 256] [--osoby 0,3] [--wieki 25,50,70]   # arkusz portretów 8 osób × 14…70 lat
node scripts/starzenie/sylwetki.mjs bok|przod|chod     # ciało i chód tej samej osoby 14…85 lat + czas klatki
node scripts/starzenie/tlum.mjs                         # tłum na trybunie wg wieku (kompilacja shadera kibic3d)
```
Wyniki: `scratchpad/starzenie/` (albo `$STARZENIE_TMP`).

Realia (źródła w komentarzach kodu): siwienie Tobin & Paus 2001, Panhard i in. 2012; łysienie Rhodes i in. 1998 (ok. 16% mężczyzn 18–29 i 53%
w 40–49 z umiarkowanym/rozległym); fotostarzenie i palenie (Kadunce 1991, Guyuron 2009); chód Hollman 2011; palenie w Polsce (GIS/CBOS).

## Arkusz typów postaci (łatka 1.6.6)

`node scripts/starzenie/arkusz.mjs typy --plik typy` — ta sama osoba (DNA z roli i trwałego id, jak w grze) w wieku 18/30/45/60/75
dla każdego typu postaci z twarzą: zawodnik, sztab, pracownik klubu, sędzia, kibic, policjant, steward, dziennikarka, prezes
(`podglad/typy.ts`). Unikalność twarzy: `scripts/latka166/test_unikalnosc.ts` (10 000 osób, parametry) i
`scripts/latka166/test_unikalnosc_swiata.ts` (cała populacja światów wszystkich ścieżek, kolizje DNA przed i po strażniku
`engine/dna.zapewnijDna`, który od 1.6.6 pilnuje też trenera gracza, trenerów AI i puli sędziów).

## Zawodnik z kreatora kariery zawodnika (łatka 2.0.0)

Kariera zawodnika używa dokładnie tego samego generatora: portret i 3D (`three/twarzParametry.parametryTwarzy` →
`generatorStarzenia: starzenieTwarzy, genyStarzenia, stylWCzasie`, profil z `dna.profilWygladu`), sylwetka
(`starzenieCiala`), historia osoby (`historia.ts`: stres, ślady) i wygląd z edytora (`wygladOsoby.ts`). Geny starzenia
(siwienie, zakola, zmarszczki) ustawia się w kreatorze (zakładki Włosy i Twarz). Bez limitu wieku — gra do 50 lat i dłużej.

```
npx tsx scripts/kariera-zawodnika/test_starzenie.ts                       # akademia U-17, 15 l., 20 sezonów
npx tsx scripts/kariera-zawodnika/test_starzenie.ts --start amator --sezony 27   # amator 23 → 50 l.
node scripts/starzenie/arkusz.mjs starzenie_zawodnika --plik zawodnik --dane <json> --dane2 <json> --sz 150
```
Test sprawdza: wiek +1 na sezon, siwiznę i Norwood niemalejące, spadek atrybutów po szczycie, zapis/wczytanie z pustymi
rejestrami (ta sama twarz), brak przymusowej emerytury i brak odtworzeń przez strażnika.

## Spadek formy z wiekiem (łatka 2.0.0)

Jedna reguła dla wszystkich zawodników świata (kluby AI, wolni zawodnicy, zawodnik kariery zawodnika): `src/engine/spadekWiekowy.ts`.
Roczny spadek liczy się jako procent bieżącego OVR (`KALIBRACJA.spadekWiekowyProc`):

| Wiek | Średni roczny spadek OVR |
|---|---|
| 29–30 | 1% |
| 31–32 | 2% |
| 33–35 | 3% |
| 36–38 | 3,5% |
| 39–41 | 4% |
| 42–45 | 4,5% |
| 46+ | 5,5% |

- Bramkarze starzeją się o 3 lata później i o 30% wolniej (sesja 5, `scripts/audyt-szkolenia/krzyweWieku.ts`). Cecha „profesjonalista” spowalnia spadek o 40%.
- `umiejetnosci.rozwinDetale` rozkłada spadek na umiejętności:
  - szybkość i siła tracą najwięcej,
  - technika mało,
  - czytanie gry i doświadczenie nadal rosną.
- Poprzednia reguła odejmowała stałą liczbę punktów: los(0,5; 5) rocznie po 33. roku życia. Amator z klasy B (OVR ok. 20) miał przez nią w wieku 43 lat OVR 1.
- Teraz sprawny weteran gra w klasach A–C do 45–50 lat, a 40-latek z IV ligi zostaje na jej poziomie.
- Ekstraklasowicz (OVR 72) traci po 33. roku życia ok. 2–2,5 pkt rocznie.

Pomiary:
- `npx tsx scripts/starzenie/balans_wieku.ts [--sezony 3] [--ziarno 2026]` pokazuje rozkład wieku podstawowych jedenastek na szczeblach. Widełki dla Ekstraklasy w sezonach symulacji: średnia 25,5–29,5, 33+ ≤ 15%, 35+ ≤ 6%.
- `npx tsx scripts/kariera-zawodnika/test_starzenie.ts --start amator --sezony 27` to przebieg weterana. Sprawdza OVR w wieku 40/45/50 lat (gra w klasach A–C) i to, czy spadek jest stopniowy.
