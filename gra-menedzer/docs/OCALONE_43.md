# Punkt 43 — ocalone pliki (gałąź `claude/ocalenie-nieśledzone`, commit 06ee2d7)

100 plików, które istniały tylko na dysku. Podział: **(a)** już pokryte obecnym kodem (przeniesione tylko brakujące
kawałki), **(b)** nowe i wartościowe → podłączone, **(c)** nieaktualne / kolidujące / odłożone → pominięte z powodem.

## (b) podłączone

| pliki | co to jest | gdzie podłączone |
|---|---|---|
| `src/engine/karuzelaTrenerska/` (10) | karuzela trenerska: tożsamość trenera (DNA → formacja, styl), trener tymczasowy po zwolnieniu, rozstanie za porozumieniem, okres bez pracy, zmiana klubu, reputacja | `sezon.ts` (trenerzyWTrakcie: tydzienTymczasowych, tydzienTozsamosci, zwolnienieAI; scout rywala: raport o trenerze; przejmijKlub → poZmianieKlubuGracza); nowy `karuzelaTrenerska/formacja.ts` = **jedno** źródło formacji i nastawienia AI dla ligi, meczu na żywo (`meczNaZywo.ts`) i pucharu (`puchar.ts`); zmiany trenerów w kronice żywego świata |
| `src/ui/karuzela/` (2) | RozstanieKarta, BezPracyPanel | `Pulpit.tsx` |
| `src/engine/przepisyKadrowe/` (9) | zgody 14/15-latków (rodzice, lekarz, komisja), przyjęcia do akademii, stopniowany limit spoza UE, wypożyczenia (gwarancja minut, raporty, odwołanie), wycofanie drużyny (kara, degradacja), pensje miesięczne | `dzien.ts` (przepisyKadroweDnia), `sezon.ts` (egzekwujLimitUE, wykonajDegradacje, warunkiPrzerwania/poPrzerwaniu), `zgloszenie.ts` (wycofajDruzyne), `juniorzy.ts` (nabór, blokada powołania); zgody zunifikowane z polem 1.17 `zgodaSeniorzy`, reguła młodego seniora deleguje do `mecz.mozeGracWSeniorach` (jedna reguła) |
| — pensje miesięczne (#19) | silnik nadal rozlicza per kolejkę; gracz widzi i wpisuje zł/mies. (`zlMies`, `naMiesiac`, `zMiesiecznej`) | negocjacje, transfery, kontrakty, rozmowy, sieć skautów, sztab, kontrakt zawodnika; migracja zapisu `pensje-miesieczne` w `ui/zapis.ts` |
| `src/ui/przepisyKadrowe/PanelePrzepisow.tsx` | panele zgód, przyjęć, wypożyczeń | `Akademia.tsx`, `Transfery.tsx` |
| `src/engine/zaufanieKibicow/` (6) | model zaufania z punktem równowagi, segmenty kibiców, sondaże przed decyzjami | `dzien.ts` (kibiceDzien), `sezon.ts` (kibiceKolejka zamiast stałych ±3, rozliczSezonKibicow), szablon „sondaż kibiców” rejestrowany w reżyserze z `zaufanieKibicow/index.ts` (`zarejestrujSzablon` — bez cyklu importów rejestr ↔ sezon, strażnik) |
| `src/ui/kibice/GlosTrybun.tsx` | pasek zaufania z wyjaśnieniem i sondażami | `Pulpit.tsx` |
| `src/engine/trudnosc/taktykaRywala.ts` | kontra taktyczna rywala wg poziomu trudności (wypełnia nieużywany dotąd parametr `kontraTaktyczna`) | `karuzelaTrenerska/formacja.ts` (tylko mecze z klubem gracza) |
| `scripts/kibice-zaufanie/` (4) | tester modelu kibiców, zapis/wczytanie, zrzuty | tester |
| `scripts/jezyk-polski/` (5) | audyt polszczyzny (skaner szablonów + teksty z kariery botem) | narzędzie raportowe |
| `scripts/kluby-uefa/{uefa_reprezentacje,czysc_sekcje,uzupelnij_kadry}.py`, `scripts/sedziowie/zrodla/pobierz_uefa_obsady.py` | narzędzia potoku danych (źródła: uefa.com) | tylko narzędzia — dane gry bez zmian |

Test jednostki pensji w `scripts/latka114` (audyt 45 pkt 19) zaktualizowany do zł/mies.

Testery `scripts/przepisy-r9b/` i `scripts/trener-kariera/` (były już w repo z blokadą „LUKA”, kod 3): blokada usunięta,
README bez opisu luki. W r9b poprawione oczekiwanie dla okręgówki: ZPN bez limitu spoza UE (np. wielkopolski od 1.17) → „brak”.

Parytet: sekcja 30 w `scripts/parytet-trybow/tester.ts`.

## (a) pokryte obecnym kodem

| pliki | powód |
|---|---|
| `src/engine/oprawaStadionu/typy.ts`, `src/ui/three/oprawaStadionu/{index,plansze}.ts`, `scripts/oprawa-stadionu/` (5) | zastąpione przez `engine/oprawaStadionu` (1.11) i `oprawaStadionu3d` — inne API (`planOprawyStadionu`), stare pliki kolidowałyby |
| licznik FIFA wypożyczeń w `przepisyKadrowe/wypozyczenia` | już jest w 1.17 (`rynekTransferowy/przepisy`) — moduł z niego korzysta |
| zgoda seniorska 14/15-latka | pole `zgodaSeniorzy` z 1.17 — ocalony proces je wypełnia zamiast własnego pola |

## (c) pominięte / odłożone

| pliki | powód |
|---|---|
| `src/ui/three/renderer/` (7), `scripts/webgpu/` (3) | renderer WebGPU — czeka na 22.12 (punkt 2, 3D), nie podłączany |
| `scripts/3d-wszedzie/` (3), `src/ui/obraz3d/` (4: Przedmiot3D…) | „3D wszędzie” — czeka na 22.12; obecny `obraz3d` ma inne API |
| `src/engine/miniMiasto/` (2), `src/ui/three/miniMiasto/scena3d.ts`, `src/ui/miniMiasto/LegendaMiniMiasta.tsx`, `scripts/stadion-baza/` (4) | mini-miasto 3D i jego tester — część pakietu 3D, czeka na 22.12 |
| `src/ui/three/zasoby/pilkaMaska.ts` | sierota (brak konsumenta), należy do pakietu 3D |
| `scripts/wydajnosc/{bramka,przegladarka3}.mjs, buduj.sh`, `scripts/stroje3d/mecz.mjs` | pomiary na buildzie w przeglądarce (expo export) — nie do uruchomienia przy obecnym dysku; razem z 3D 22.12 |
| `scripts/zgodnosc-zapisow/` (4) | wymaga worktree wydanej wersji i 2–3 GB RAM — nie do uruchomienia na tej maszynie; zgodność starych zapisów pilnują migracje w `ui/zapis.ts` i sekcja 30 parytetu |
| `src/data/sedziowieUefaZespoly.ts`, `scripts/sedziowie/zrodla/surowe/uefa_zespoly.json` | zespoły sędziowskie UEFA bez konsumenta w `generatorSedziow` (≈460 KB); do odtworzenia skryptem `pobierz_uefa_obsady.py`, gdy powstanie podpięcie |
| `scripts/stadiony-dane/przyblizone.{py,md}` | potwierdzanie stadionów przez OpenStreetMap — nie jest źródłem oficjalnym w rozumieniu zasady faktów |
| `src/data/strojeWeryfikacja.ts`, `scripts/stroje-komplet/` (3) | rejestr i tester należą do paczki „Stroje” (9.12), której danych (`data/stroje.ts`, `data/strojeBramkarzy.ts`) nie ma w tej gałęzi — tester daje 18 błędów (K02, K05) na obecnych danych; rejestr opiera się też na źródłach nieoficjalnych. `nadruki.ts` na obecnym kodzie: 2 błędy N08 (kadry U21 Austrii i U19 Czarnogóry — nr 1 u zawodnika z pola w danych) — do osobnej poprawki `numeryKadry` |
