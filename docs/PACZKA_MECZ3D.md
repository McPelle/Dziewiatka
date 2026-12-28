# Paczka meczu 3D „Dziewiątki” — do przejęcia

Gałąź `claude/paczka-mecz3d`, baza: `claude/zrodla-gry` b1c284f5 (wydana 2.1.27). Aplikacja: `gra-menedzer/` (Expo / React Native web, TypeScript, three.js).

## Co gdzie jest
- Cały wydany kod meczu (sesje 4, 5, 7, łatki 2.1.24–2.1.27): `gra-menedzer/src` (`ui/mecz3d`, `ui/three`, `ui/dzwiek`, `ui/komentarz3d`, `engine/*`), `gra-menedzer/public3d`, `gra-menedzer/assets`, dane drużyn `gra-menedzer/src/data`.
- Niewydane i nieprzetestowane zmiany: `docs/paczka_mecz3d/niewydane/*.patch` (to diff gałęzi sesji względem wspólnej bazy; część zawiera w środku kolejne łatki WIP — przeczytać przed `git apply`). `wip-2119-wariantA.patch` to odłożony wariant (bez plików binarnych; pełny na gałęzi `claude/wip-2119-wariantA`).
- Plan i architektura: `gra-menedzer/docs/PLAN_MECZ3D.md`, `ARCHITEKTURA_MECZ3D.md`; zasady: `WSPOLNE_ZASADY.md`.
- Grafika: `docs/paczka_mecz3d/GRAFIKA_PLIKI.tsv` (plik, rozmiar, licencja, kod ładujący).

## Grafika i licencje — przeczytaj
- Repozytorium jest **publiczne**. Herby klubów i logo lig to znaki właścicieli; **nie mają wolnej licencji**.
- Modele postaci, włosy, stroje, stadiony, trofea itp. są w dużej części zapisane jako dane w modułach TS (`ui/three/modelPilkarza.ts`, `ui/three/zasoby/*`) albo generowane w kodzie. Jest **jeden plik GLB** (`public3d/ruch-studio-*.glb`); osobnych animacji GLB dla każdego ruchu nie ma — reszta to `public3d/ruch/baza-cmu.json` i animacja w kodzie (`ui/mecz3d/ruch`).
- Kolumna licencji w TSV pochodzi z `gra-menedzer/LICENCJE/MAPA.md` i nagłówków plików. Gdzie repo jej nie podaje, jest „nieustalona” (59 plików) — sprawdzić przed dalszym użyciem (`docs/ATRYBUCJE_POSTAC4K.md`, `docs/ATRYBUCJE_TWARZE.md`).
- „Kod ładujący” wyznaczony automatycznie z importów i nazw plików; przy ścieżkach składanych w kodzie może być niepełny.

## Stan 44 kroków z PLAN_MECZ3D.md
Ocena: sekcja stanu w planie (2.1.24), obecność modułów w 2.1.27 i strażnik `nicNieGinie`. **Nie sprawdzałem tego rozegraniem meczu na urządzeniu.**

| Krok | Nazwa | Stan | Plik i ostatni commit |
|---|---|---|---|
| 1 | Ekran składów | w części | `src/ui/mecz3d/przedmecz/plan.ts` @ `781260bf` |
| 2 | Plansza meczu | w części | `src/ui/mecz3d/przedmecz/plan.ts` @ `781260bf` |
| 2a | Przelot nad miastem | brak | — |
| 3 | Tunel i wyjście | w części | `src/ui/mecz3d/przedmecz/tunel.ts` @ `d2d9c82c` |
| 4 | Stadion z lotu | brak | — |
| 5 | Szpaler i rozgrzewka | w części | `src/ui/mecz3d/przedmecz/szpaler.ts` @ `de55e61d` |
| 6 | Karty składu nad murawą | brak | — |
| 7 | Ustawienie do wznowienia i pierwszy gwizdek. Całość można po | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 8 | Race i oprawa kibiców pojawiają się tylko tam, gdzie mają op | w części (stan z kodu starej sceny; w nowej oprawa przez haki) | `src/ui/mecz3d/haki.ts` @ `a66627c8` |
| 9 | Kamera TV | gotowe (kadr transmisji operatora: brak) | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 10 | Tabelka wyniku u góry | w części | `src/ui/mecz3d/hud/Hud.tsx` @ `450a83d4` |
| 11 | Sterowanie dotykowe | gotowe | `src/ui/mecz3d/hud/Sterowanie.tsx` @ `79b7cf64` |
| 12 | Znacznik zawodnika | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 13 | Mini-mapa ustawienia na dole na środku, z podpisem stylu gry | gotowe | `src/ui/mecz3d/hud/Hud.tsx` @ `450a83d4` |
| 14 | Murawa | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 15 | Bandy LED | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 16 | Małe okienka w prawym górnym rogu | brak | — |
| 17 | Kontuzja (filmy 9 i 14) | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 18 | Rzut wolny | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 19 | Rzut rożny | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 20 | Rzut karny | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 21 | Seria rzutów karnych w pucharach (film 22) | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 22 | Gol | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 23 | Plansza gola | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 24 | Cieszynka | w części | `src/ui/mecz3d/rdzen/rezyser.ts` @ `05b93b15` |
| 25 | Powtórka z 3–4 ujęć | w części (3–4 ujęcia: strażnik zgłasza brak) | `src/ui/mecz3d/powtorka.ts` @ `2e78970a`, `src/ui/mecz3d/powtorkaKamery.ts` @ `0678fd0f` |
| 25a | Licznik prędkości strzału w powtórce | brak | — |
| 26 | Przejście do i z powtórki przez naszą planszę z logo gry. Po | w części | `src/ui/mecz3d/powtorka.ts` @ `2e78970a` |
| 26a | Powtórka spalonego z linią (filmy 3 i 15) | brak (linia spalonego: strażnik zgłasza brak) | — |
| 27 | Krótkie powtórki spalonego, groźnego faulu, świetnej obrony  | brak | — |
| 28 | Po celnym strzale | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 29 | Faul | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 30 | Kartka | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 31 | Czerwona kartka | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 32 | Zmiana | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 33 | Koniec połowy | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 34 | Ekran przerwy i pauzy | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 34a | Zarządzanie składem w pauzie (film 16) | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 34b | Zejście na przerwę | brak | — |
| 35 | Reklam nie ma. | gotowe | — |
| 36 | Końcowy gwizdek | gotowe | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 37 | Reakcje | brak | — |
| 38 | Zawodnik meczu | brak | — |
| 39 | Wywiad pomeczowy przed ścianką sponsorów, połączony z naszym | brak | — |
| 40 | Ekran po meczu | w części | `src/ui/MeczNaZywo.tsx` @ `9170e482` |
| 41 | Zamiast monet i nagród z tamtej gry | w części | `src/engine/meczNaZywo.ts` @ `6eaf3959` |
| 41a | Aplikacja na Androida i iOS (na końcu, punkt 32) | brak (natywnie mecz jest 2D) | — |
| 42 | Płynność | w części | `src/ui/mecz3d/wydajnosc.ts` @ `ebabce21` |
| 43 | Wszystkie ujęcia i plansze działają w trybie meczu z grą, w  | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 44 | Testy | w części | `scripts/mecz3d/nicNieGinie.ts` @ `db2ca828`, `scripts/mecz3d/straznikSterowania.ts` @ `2e78970a` |

## 15 podstaw (punkty 1–15 zamkniętej listy 27, termin 3.02)
Żadnej nie uznaję za zakończoną.

| Nr | Podstawa | Stan | Plik i ostatni commit |
|---|---|---|---|
| 1 | grafika (poziom nagrań wzorcowych) | w części | `src/ui/three/modelPilkarza.ts` @ `03b1f2b8` |
| 2 | silnik i płynność | w części | `src/ui/mecz3d/wydajnosc.ts` @ `ebabce21`, `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 3 | fizyka | w części | `src/ui/mecz3d/rdzen/pilka.ts` @ `11c0420c`, `src/ui/mecz3d/rdzen/ciala.ts` @ `29d812d9` |
| 4 | mechanika gry | w części | `src/ui/mecz3d/rdzen/odgrywacz.ts` @ `05b93b15`, `src/engine/meczNaZywo.ts` @ `6eaf3959` |
| 5 | mądrzejszy przeciwnik | w części | `src/ui/mecz3d/rdzen/ai.ts` @ `11c0420c`, `src/ui/mecz3d/rdzen/hakAI.ts` @ `8467530e` |
| 6 | dialogi, rozmowy, konferencje (poza sceną meczu) | w części | — |
| 7 | dźwięk i komentarz | w części | `src/ui/komentarz3d/ustawienia.ts` @ `f151b6d7` |
| 8 | ruch i animacje | w części | `src/ui/mecz3d/ruch/baza.ts` @ `68e48877`, `src/ui/mecz3d/ruch/ik.ts` @ `68e48877`, `src/ui/mecz3d/ruch/inercja.ts` @ `7b01c333` |
| 9 | żywa kariera (poza sceną meczu) | w części | — |
| 10 | niezawodność i wygoda | w części | `src/ui/magazyn/zapisMeczuKrok.ts` @ `9977e251` |
| 11 | światło i pogoda | w części | `src/ui/mecz3d/poraMeczu.ts` @ `287c00c2`, `src/ui/mecz3d/cienSlonca.ts` @ `681c7fce` |
| 12 | kamera jak w TV | w części | `src/ui/mecz3d/MeczGrany3D.tsx` @ `a52175ac` |
| 13 | twarze i emocje | w części | `src/ui/mecz3d/emocjePostaci.ts` @ `70f9cdbf` |
| 14 | żywy stadion | w części | `src/ui/mecz3d/tlumTV.ts` @ `d5f6aa28`, `src/ui/mecz3d/lawki.ts` @ `4f65026e` |
| 15 | sterowanie palcem | w części | `src/ui/mecz3d/hud/Sterowanie.tsx` @ `79b7cf64` |

## Znane błędy i rzeczy wstrzymane
- Strażnik „nic nie ginie”: 4 przeterminowane braki (powtórka z 3–4 ujęć, linia spalonego, kadr transmisji, IK stóp) i 13 braków z wersją — lista niżej.
- Pamięć sceny (pomiar 2.1.26, iPhone Pro Max): GPU szczyt 647 MB przy granicy 650 MB; pamięć JS rośnie ok. 9 MB/min (sprawdzić wyciek).
- Pusta trybuna za bramką w planie TV; pasek dolnej trybuny przy wznowieniu ze środka.
- Ostatni przebieg zgodności sesji 7: 2 czerwone testy (linia komentarza przy żółtej kartce, test herbu na hali) — poprawki nie wprowadzone.
- Android / iOS natywnie: mecz jest 2D.
- Wstrzymane: prawdziwe kopnięcie piłki przez gracza (propozycja 2.3.0 w planie), twarz G50 (WIP w patchu sesji 5).

```
✓ flagi i oprawy kibiców
✓ race (tylko gdzie realia)
✓ oprawa stadionu wg rozgrywek (3D, przez ubiór stadionu sesji 7)
✓ reklamy stadionu: umowy na bandach, plan band TV
✓ eskorta dzieci i rytuał przy wyjściu (kolejność kolumny, rytuał przy linii)
✓ wyjście drużyny w dresach (wierzch zdejmowany przy hymnie / powitaniu)
✓ losowanie stron w kole środkowym (moneta, proporczyki, uścisk dłoni)
✓ powitanie spikera przy wyjściu drużyn
✓ spiker stadionowy (głos)
✓ napisy spikera na ekranie
✓ komentarz 3D (duet) z szyny zdarzeń
✓ dźwięk 3D sceny (most dźwięku)
✓ emocje twarzy, wzrok za piłką, zbliżenia twarzy
✓ siatka reaguje na gola (stara: siatkaReakcja; nowa: tkanina siatkaTkanina — ten sam gotowy moduł co Mecz3DFP)
✓ oświetlenie i obiektyw TV, słońce wg godziny i miasta
✓ para z ust
✓ klin kamery TV (otoczenie nie wchodzi w kadr)
✓ murawa: wygląd z haka murawy (koszenie, nawierzchnia)
✓ oficjalna piłka rozgrywek (i zimowa) — w oprawie stadionu
✓ tekstura piłki
✓ cień kontaktu przy piłce
✓ jakość obrazu (postprocess)
✓ sędziowie: obsada, strój, gesty IFAB
✓ sędziowie: ubiór z generatora (warstwy sędziego)
✓ wstrząśnienie mózgu: znak nad zawodnikiem, zmiana gracza
✓ styl gry drużyny (postawa)
✗ powtórka gola z zestawu ujęć TV (3–4 kamery): termin braku minął (26.12, S4) — podłączyć gotowy moduł albo przesunąć wersję za zgodą koordynatora
✗ linia spalonego (blok obrony, linie): termin braku minął (26.12, S4) — podłączyć gotowy moduł albo przesunąć wersję za zgodą koordynatora
✗ kadr transmisji (operator kamery głównej): termin braku minął (26.12, S4) — podłączyć gotowy moduł albo przesunąć wersję za zgodą koordynatora
✗ IK stóp i dopasowanie kroku (mecz3d/ruch/ik, dopasowanie): termin braku minął (26.12, S4) — podłączyć gotowy moduł albo przesunąć wersję za zgodą koordynatora
⏳ zasłony sponsorów UEFA na koszulce — 2.2.0, S4
⏳ opatrunek na głowie (wstrząśnienie) — 2.2.0, S4 (z kontuzją w 3D)
⏳ debiut LM (naszywka debiutanta) — 2.2.0, S4
⏳ armatka wodna policji przy zadymie — 2.2.0, S7
⏳ intruz na murawie (wtargnięcie) — 2.2.0, S7
⏳ transparenty kibiców (napis w trakcie meczu) — 2.2.0, S7
⏳ pirotechnicy w kominiarkach (race gości), akcje specjalne: dron, balony, kukła — 2.2.0, S7
⏳ tabliczka ręczna kierownika (zmiany w niższych ligach) — 2.2.0, S7
⏳ akredytacje mediów i służb — 2.2.0, S7 (sztab przy ławce gotowy (65a2ecd07); fotoreporterzy, stewardzi, policja — bez kart)
⏳ cieszynka wybrana przez zawodnika i plan cieszynki — 2.2.0, S4
⏳ zużycie murawy i szron na dachu — 2.2.0, S4
⏳ charakter bramkarza w 3D — 2.2.0, S4
⏳ okazje meczu (żałoba, jubileusz) na strojach — 2.2.0, S4

✗ 4 — 45 obecnych, 13 znanych braków z wersją (76 plików nowej sceny, 4 modułów z hakami)
```

## Jak kariery uruchamiają mecz 3D
Obie kariery używają komponentu `MeczNaZywo` (`src/ui/MeczNaZywo.tsx`), a on osadza scenę `MeczGrany3D` (`src/ui/mecz3d/MeczGrany3D.tsx`; zapasowo starą `Mecz3D`).

`MeczNaZywo` — pola: `s: StanGry`, `para: [gospodarzId, goscId]`, `puchar?` (nazwa, dogrywka, neutralny, obiekt, oprawa), `opcje?` (np. składy, zasady), `zawodnikId?` (kariera zawodnika: mecz z oczu piłkarza), `zewn?`, `onKoniec(m: MeczLive)`, `onAnuluj()`.

`MeczGrany3D` — pola (`OpcjeMeczuGranego`): `s`, `m?: MeczLive`, `hala?`, `dyscyplina?`, `sterowany?`, `onDecyzja?`, `onWznow?`, `noc?`, `data?`, `godz?`, `pogoda?`, `widzowie?`, `profil?`, `tempo?`, `stroje?`, `silnik?`, `onGol?`, `onBlad?`, `onKoniec?`, `onGotowe?`, `bezPowloki?`.

- Kariera menedżera: `src/ui/PanelDnia.tsx` → `onKoniec`: `s.meczLive = m; dalejDzien(s)` (`src/engine/dzien.ts` zapisuje wynik w tabeli i statystykach). Puchar / Europa / sparing: `s.meczLivePuchar`, `s.meczLiveUefa`, `s.meczLiveSparing`.
- Kariera zawodnika: `src/ui/zawodnik/KarieraZawodnika.tsx` → `przygotujMeczZawodnika` → `MeczNaZywo` → `zakonczMeczZawodnika(s, m, mecz)` (`src/engine/karieraZawodnika/mecz.ts`); przerwanie: `anulujMeczZawodnika`.

**Format wyniku `MeczLive`** (`src/engine/meczNaZywo.ts`): `gd`, `gg` (bramki), `gole[]` (strzelcy), `kartki[]` `{min, klubId, id, typ}`, `urazy[]`, `zmianyLog[]`, `staty`, `oceny: Record<zawodnikId, liczba>`, `ocenyLog`, `karne?`, `skroty?`, `kondStart`.

## Format zapisu kariery
Jeden obiekt `StanGry` (`src/engine/types.ts`), JSON skompresowany gzip (`gz1`; stare zapisy to zwykły napis). Web: IndexedDB (migracja z localStorage), natywnie: AsyncStorage. Zapis i odczyt: `src/ui/zapis.ts` (`zapisz(s)`), `src/ui/zapisMagazyn.ts`.
- Klucze: `menedzer-zapis-1` (+ `-kopia`), `zawodnik-zapis-1` (+ `-kopia`); sloty w `zapis.ts`; wstrzymany mecz: `src/ui/magazyn/zapisMeczuKrok.ts` (`dz_mecz_scena`).
- Klub: `s.mojKlub`, `s.kluby[id]` → `Klub` (`id, nazwa, skrot, miasto, poziom, renoma, kasa, zawodnicy[], stadion, pojemnosc, adres, …`).
- Skład: `klub.zawodnicy[]` (id), `s.taktyka`, `s.kapitan`, `s.ostatnieSklady`.
- Zawodnik: `s.zawodnicy[id]` → `Zawodnik` (`imie, nazwisko, poz, wiek, umiej, potencjal, kondycja, forma, morale, klubId, numer, kontuzja, kartki, zawieszenie, gole, asysty, mecze, …`).
- Atrybuty: `zawodnik.atrybuty` → `br, obr, czy, pod, dry, str, szy, fiz, prz, …`.
- Terminarz: `s.ligi[]`, `s.sezon`, `s.kolejka`, `s.dzien`, `s.puchar`, `s.uefa`, `s.zalegle`, `s.sciezka`.
- Kariera zawodnika: `s.karieraZawodnika` (`src/engine/karieraZawodnika/typy.ts`).

## Budowanie i testy (web)
1. Node 22, npm 10. `git clone -b claude/paczka-mecz3d <repo>` i `cd Dziewiatka`.
2. Bez internetu (Linux x64): `cat docs/paczka_mecz3d/zaleznosci/node_modules.tar.gz.czesc-* | tar -xzf - -C gra-menedzer`. Inny system: `cd gra-menedzer && npm ci` (wymaga internetu).
3. `cd gra-menedzer && npx expo export --platform web` → `dist/`.
4. Jeden plik HTML: `node scripts/build-html.mjs dist index.html`. Pliki z `public3d/` muszą leżeć obok strony pod ścieżką `public3d/`.
5. Podgląd: `npx expo start --web` albo dowolny serwer statyczny na katalogu z wynikiem.
6. Testy: `npx tsc --noEmit`; `npx tsx scripts/mecz3d/nicNieGinie.ts`; `npx tsx scripts/mecz3d/straznikSterowania.ts`; `bash scripts/regresja/wszystkie.sh` (długie); `scripts/mecz3d/README.md` — zrzuty i laboratorium (Playwright + Chromium).

Zbudowana wersja web: `docs/paczka_mecz3d/web/`.
