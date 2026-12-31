# DZIEWIĄTKA — notatka przekazania (punkt zapisu projektu)

⛔⛔ ZASADA NADRZĘDNA GRACZA (25.12.2026): każda postać w grze ma się maksymalnie różnić od innych – twarz (kształt głowy, szczęka, nos, oczy, usta, uszy, wiek, cera), włosy, zarost, sylwetka, postawa i ruch, nie tylko fryzura i wzrost. Dotyczy wszystkich osób, odmian i 4 karier; ta sama osoba wygląda zawsze tak samo.

Ten plik to „punkt zapisu" całej dotychczasowej pracy nad grą. Jeśli czytasz go w nowej sesji/na nowym
koncie: przeczytaj go w całości, potem powiedz użytkownikowi „gotowe, kontynuujemy" i działaj dalej od
sekcji **„CO JEST W TOKU"**. Cała gra jest w folderze `gra-menedzer/`.

## ⛔ ZASADA NADRZĘDNA: prawdziwe dane, dociągane do skutku (od 25.12.2026, bez daty końcowej)
- Piłka 11-osobowa, futsal i plaża: nazwy, herby, barwy, stroje, stadiony i hale, trenerzy, rozgrywki klubów i reprezentacji mają być
  prawdziwe i takie same we wszystkich 4 karierach. Futsal i plaża: także zawodnicy na start kariery; potem powołania z gry.
  Składy 11-osobowe od III ligi do klasy C zostają generowane. Fikcyjne nowe kluby i klub założony przez gracza to osobna funkcja.
- Nic nie zmyślamy. Brak = wpis na liście luk (drużyna, pole, sprawdzone źródła, data) i neutralne pole w grze.
- Przy KAŻDEJ łatce: ponowna próba dla otwartych luk, potem wynik osobno dla trzech odmian: ile znaleziono, ile zostało, % kompletności.
  Luka zamyka się dopiero po znalezieniu prawdziwej danej.
- Szukamy w całym dostępnym internecie: najpierw źródła oficjalne; dana nieoficjalna wymaga dwóch niezależnych, zgodnych źródeł.
  Bez omijania blokad, logowania i limitów. Źródeł nie pokazujemy w grze.

## Co to jest
**DZIEWIĄTKA: PIŁKARSKI ŚWIAT** — polska gra piłkarska: kariera menedżera i (od 2.0.0) kariera zawodnika (nazwa = „9" napastnika + 9 szczebli rozgrywek: Ekstraklasa → klasa B).
Gra **wyłącznie po polsku**. Silnik w czystym TypeScript (`src/engine/`), interfejs React Native + Expo (`src/ui/`).
Działa jako jeden plik `index.html` (cała gra + herby + ikona w środku) — otwiera się w przeglądarce bez instalacji.

## Gdzie co żyje
- **Kod źródłowy (warsztat do poprawek):** repo GitHub `McPelle/Dziewiatka`, folder `gra-menedzer/`,
  gałąź **`claude/zrodla-gry`** (na tę gałąź commitujemy).
- **Gra do grania (gotowiec):** `index.html` — jeden samowystarczalny plik (buduje go `scripts/build-html.mjs`).
- **Hosting publiczny:** Netlify `tubular-torrone-fda949.netlify.app` (aktualizacja: Netlify → + → „Upload a new version" → wybierz nowy `index.html`; ten sam adres, za darmo).
- **Podgląd prywatny:** Artifact Claude `https://claude.ai/artifact/6N8xYFx3618RTpYqoagVU4` (ostatnio Wersja 12) — przypięty do starego konta; na nowym koncie nieistotny, bo gra jest w repo + pliku.

## Jak zbudować nową wersję (po zmianach w kodzie)
```
cd gra-menedzer
npm install                      # tylko za pierwszym razem na nowej maszynie
npx tsc --noEmit                 # typecheck (musi być czysty)
npx expo export --platform web   # build web → folder dist/
# (opcjonalna kompresja herbów, zmniejsza plik ~2x):
(herby są już zoptymalizowane w assets/herby — NIE kompresować ich przy buildzie; popraw-herby.py robi to raz)
node scripts/build-html.mjs dist index.html   # składa index.html (gra + herby + ikona)
```
Testy balansu (opcjonalnie): `npx tsx scripts/test-wyniki.ts` (cel ~4.0 gole/mecz).
Ikona aplikacji: `assets/ikona/` (źródło SVG + PNG 180/512/1024). `build-html.mjs` sam wstrzykuje apple-touch-icon.

## Zasady stałe (nie łamać)
- **Tylko język polski** w całej grze.
- **Nie ruszać** strony/rzeczy RB Home / `rbhome.pl` ani reszty systemu sprzedawcy — pracujemy wyłącznie w `gra-menedzer/`.
- Nie zmyślać realnych danych — jeśli brak źródła, zostaje generowane (oznaczyć).
- Commity na gałąź `claude/zrodla-gry`. Nie commitować `node_modules`, `dist`, `*.db`, `.env`.
- Stopka commitów: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` + `Claude-Session: ...`.

## CO JUŻ ZROBIONE (najważniejsze z ostatnich sesji)
- Etykieta siły drużyny → **OVR** (średnia 11 najlepszych) wszędzie, też kolumna OVR w tabeli ligi.
- **Zapis/wczytywanie** gry (sloty), menu startowe (ekran tytułowy), wybór kariery: Ligi krajowe + Województwa.
- Herby wszystkich lig/klubów, wycięte bez tła, wykontrastowane.
- **Konkretne pozycje** (LO/ŚO/PO/DP/SP/LS/NAP…) dla wszystkich zawodników generowanych i juniorów, 4 województwa.
- **Okna transferowe wg PZPN** (`kalendarz.ts`): zawodowe (Ekstraklasa/I/II liga) letnie 1 VII–8 IX, zimowe do poł. marca;
  amatorskie (III liga→klasa B) letnie 1 VII–30 IX, zimowe do pocz. kwietnia. **Wolni zawodnicy — podpis też poza oknem.**
- **Rynek transferowy przerobiony** (`src/ui/Transfery.tsx`): widoczność naprawiona (cała lista w `FlatList` + `ListHeaderComponent`),
  filtry: pozycja (kategoria + szczegółowa), wiek (≤19…31+), cena max, „tylko wygasające", sortowanie (OVR/potencjał/najmłodsi/najtańsi/talent).
  **Wystawianie własnego zawodnika na sprzedaż** z kwotą wywoławczą (zakładka „🏷 Sprzedaj") — AI składa oferty tym chętniej, im rozsądniejsza cena
  (`wystawNaSprzedaz`/`zdejmijZeSprzedazy` w `sezon.ts`, pole `Zawodnik.wystawiony`, oferty w generowaniu ofert AI).
- **Kontrakty urealnione** (`swiat.ts`): konkretna data końca „do 30 czerwca RRRR" (`dataKontraktu`), typy wg szczebla:
  zawodowy (1–3), półprofesjonalny (4–5), amatorski (6+).
- **Edytor składu** (`src/ui/BoiskoEdytor.tsx`): przeciąganie zastąpione pewnym „dotknij zawodnika → dotknij pozycji"
  (PanResponder na webie miał zawodne współrzędne); przycisk „‹ Wstecz" + „⬇ Na ławkę".
- **Ikona aplikacji** „9" (złota na murawie) — `assets/ikona/`.

## ZROBIONE 27.11.2026 — PRAWDZIWE SKŁADY Ekstraklasa → II liga
- **Nowe repo:** GitHub `McPelle/Dziewiatka`, gałąź robocza **`claude/zrodla-gry`** (kod w `gra-menedzer/`, gotowa gra `index.html` w katalogu głównym).
  Stare repo `TheKacperos4/system-sprzedawcy` jest już nieaktualne.
- **Wszystkie 54 kluby poziomu 1–3, 1595 prawdziwych zawodników** (sezon 2026/27, źródło: Transfermarkt `/kader/.../plus/1`):
  imię i nazwisko, **konkretna pozycja** (BR/SO/LO/PO/DP/SP/OP/LP/PP/LS/PS/NAP/DN), **pełna data urodzenia** (→ wiek),
  **oryginalny numer**, narodowość (80 krajów z flagami i statusem UE), lepsza noga, wzrost, koniec kontraktu.
  Plik: `assets/rostery-pelne.json` (klucz = nazwa klubu w grze). Ma pierwszeństwo przed `rostery.json`/`rostery-poz.json`.
- 4 daty brakujące na Transfermarkcie uzupełnione z regiowyniki.pl. **Brak daty w żadnym źródle:** Patryk Pieślak (Świt Szczecin),
  Witold Wałęga (Sandecja) — mają wiek juniora i wygenerowaną datę.
- Numery: rezerwy (Legia II, Śląsk II) nie mają numerów u źródła (~30 zawodników w całej lidze) → gra nadaje wolne numery.
- **Siła (OVR)** realnych zawodników = percentyl ich realnej wyceny w lidze + renoma klubu (młodzi: niższy OVR, wyższy potencjał).
  Balans sprawdzony: 3,95 gola/mecz.
- **Profil zawodnika:** linia „🎂 ur. DD.MM.RRRR (wiek) · wzrost · realna wycena”. **III liga → klasa B (zawodnicy generowani):**
  data urodzenia generowana, stała i zgodna z wiekiem (`dataUrodzenia()` w `swiat.ts`).
- Odświeżenie danych w przyszłości: pobrać strony kadr TM → `scripts/dane/kadry-tm-parsuj.py <katalog> parsed.json` →
  `scripts/dane/kadry-tm-zbuduj.py parsed.json <lista id|slug|nazwa> assets/rostery-pelne.json`. Test: `npx tsx scripts/test-realne-sklady.ts`.


## ZROBIONE 27.11.2026 — WERSJA 1: MECZ NA ŻYWO + 3D
- Transfery rozłożone w dniach: `src/engine/transfery.ts` (oferta → klub 1–3 dni → kontrakt/agent → badania → rejestracja; umowy wstępne, wypożyczenia z wykupem, obserwowani, premie za gole/występy). UI: `src/ui/NegocjacjePanel.tsx`.
- Budowy z przetargiem: `src/engine/budowy.ts` (fikcyjne firmy, czas, opóźnienia, aneksy, usterki, utrudnienia dla kibiców). UI: `src/ui/Budowy.tsx`.
- Mecz na żywo: silnik `src/engine/meczNaZywo.ts` (minuta po minucie; karne z obronami, wolne, rożne, VAR tylko poziom ≤2, spalone, słupki, kartki, urazy, okrzyki, mowa w przerwie, oceny na żywo, podpowiedzi asystenta). Limity zmian wg PZPN/ZPN w `zasadyZmian`. Wynik rozliczany w kolejce przez `meczZeScenariusza` (mecz.ts), `s.meczLive`. Zapis w trakcie meczu w localStorage (`dz_mecz_live`) i wznowienie.
- 3D (three.js): `src/ui/three/` — `stadion3d.ts` (stadion z danych klubu), `zawodnik3d.ts` (postacie z przegubami, stroje), `Mecz3D.tsx` (realizacja TV, powtórki, bloom/DOF, pogoda), `Stadion3DWidok.tsx` (menu + zakładka klubu), `dzwiek.ts` (dźwięk Web Audio). Ustawienia: Więcej → Grafika (`dz_3d`, `dz_lekka`).
- Stroje na mecz wg uchwały PZPN IX/140 § 13: `src/ui/strojeDane.ts` (gość dostosowuje się; kolizja → zmienia gospodarz, karę płaci gość; bramkarz kontrastuje; sędzia w innym kolorze). Wybór kompletu i stroju BR przed meczem.
- Postacie 3D są proceduralne (bez zewnętrznych modeli) — ewentualna podmiana na modele CC0 z animacjami to dalszy krok.

## PLAN (zatwierdzony przez użytkownika) — 141 punktów
6 zaległych z pierwszej listy (reprezentacje, 64 herby, logo lig, grafika/stroje, kalendarz miesiąca, dokończenie meczu) + 135 nowych (3D, realizm, żywy świat, przepisy PZPN). Lista zadań: #24–#32 w sesji; robione etapami, po każdym etapie plik index.html dla użytkownika.


## PUBLIKACJA GRY (od 27.11.2026) — GitHub Pages
- Adres gry: **https://mcpelle.github.io/Dziewiatka/** (publiczny, bez logowania, bez znaczka hostingu).
- Gra jest aplikacją webową (PWA): ikona na ekranie, pełny ekran, offline, aktualizacje w tle (komunikat „Nowa wersja gotowa").
- Wydanie nowej wersji:
  1. `cd gra-menedzer && rm -rf dist && npx expo export --platform web && node scripts/build-strona.mjs dist ../strona && node scripts/build-html.mjs dist ../index.html && rm -rf dist`
  2. commit + push gałęzi roboczej,
  3. skopiować zawartość `strona/` do osobnego repo-katalogu i wypchnąć jako gałąź **gh-pages** (root = zawartość strony, z plikiem `.nojekyll`). GitHub Pages publikuje sam w 1–2 min.
- Ścieżki w buildzie są WZGLĘDNE (`./assets/...`, `./sw.js`) — gra działa w podkatalogu `/Dziewiatka/`.
- Netlify (tubular-torrone-fda949) — stara strona, NIE aktualizujemy (kredyty, znaczek „Powered by Netlify" na darmowym koncie). Użytkownik usunie ją po przeniesieniu zapisu.
- iPhone: aplikacja z ekranu ma osobną pamięć niż Safari → zapisy przenosi się eksportem/importem.

## LUKI DANYCH — hala i plaża, 2.1.22 (sesja 3)
- Uchwała PZPN o statusie zawodników (VIII/124 ze zm. III/42): niedostępna (pzpn.pl 403, kopia małopolskiego ZPN 404) — limity i czas wypożyczeń w futsalu wzięte z kodu rynku 11×11; czy § 26 obejmuje futsal = MODEL.
- Regulamin FE 9.7 f/ (drugi klub futsalu w sezonie) przeczy uchwale VII/104 art. 4 ust. 3 — w grze reguła PZPN.
- Zimowe okno FE: „termin ustala Zarząd FE”, nieopublikowany — MODEL jak I/II liga (II/25 art. 10).
- II/25 (I/II liga futsalu) i II/29 (plaża): w tej sesji nie dało się ponownie odczytać (403); liczby awansów/spadków z odczytu z 2.1.18. Spadek plażowy 9–10 = MODEL (regulamin nie podaje).
- UEFA Futsal Champions League: dokładne miejsca w rankingu współczynników, drabinka 1/4 (PDF-obraz), pary półfinałów — MODEL; sezony od 2027/28 = MODEL.
- Euro Winners Cup: BSWW nie publikuje zasad zgłoszeń (ile klubów z kraju, czy jedzie mistrz) ani formatu baraży — MODEL.
- Kalendarz plaży 2026: oficjalny terminarz turniejów Ekstraklasy niedostępny (pzpn.pl, laczynaspilka.pl 403) — daty turniejów MODEL; format MP z półfinałem (KPZPN) do weryfikacji regulaminem MP.

- Wyniki I/II/III ligi futsalu (do kalibracji rozkładu goli, 2.1.24): niedostępne — laczynaspilka.pl i pzpn.pl 403, Wikipedia 429; kalibracja tylko na 837 meczach Futsal Ekstraklasy 2023–2026 (futsalekstraklasa.pl). Plaża: brak opublikowanych wyników (MODEL).

## LISTA SESJI 3 (hala i plaża) — z audytu koordynatora 24.12 (50 pkt: 37 gotowe, 10 częściowo)
- 2.1.24: rzut z 10 m w 3D, stan powtórki hali, „PRZERWA NA ŻĄDANIE” na belce; tunel i szpaler 11×11 (wspólny z wyjściem w hali, stary tunel z Mecz3D podłączony); rozkład wyników futsalu (zrobione: 1b4d35374, remisy 12,5%: 3f58fff25).
- 2.1.25: efekt końcówki — lotny bramkarz (cel ok. 20% meczów różnicą 1 gola, średnia ok. 7); dogrywka plaży jako osobny okres (silnik, relacja, 3D).
- 2.1.25–2.2.0 (do domknięcia po tunelu): budżet sekcji — dziś tylko widok; kara licencyjna nie odejmuje punktów; time-out i zasada 4 sekund nieobecne w silniku minutowym; wybór obuwia nie trafia do 3D; gala nagród; drobne luki H26 i H28.
- Z audytu listy 150 (po tunelu, 26.12) — NAJPIERW podłączyć do silnika gotowe funkcje z futsalPlaza/przepisyMeczu.ts, których nikt nie woła (2.1.25): P123 walkower w futsalu, P124 limity obcokrajowców i młodzieżowców, P127 protesty, P135 kolejność karnych, P143 walkower na plaży.
- Dalej (2.2.0): P122 i P140 protokoły; P126 wyjątek dla 15-latka; P128 Fair Play drużyn; P130 gole z 10 m; P132 NNW tylko w tekście; P134 zaległości i wpis w raporcie; P139 burza nie przekłada meczu; P147 kontrola zawsze ujemna; P148 wyniki, kartki, najbliższe mecze; P149 rozgłos; P150 kadra i kolizje w „dlaczego nie gra”.
- 2.2.0: AI taktyczne sesji 6 w hali na cały mecz (wspólny kod z 11×11; warunki S4: bez rnd(), wynik 1:1 z silnika hali, zmierzony koszt klatki). Dziś AI włącza się tylko przed rzutem z 10 m. Do 26.12 pierwszeństwo: scena wzorcowa Lech – Cracovia.
- Po scaleniu gałęzi S4/S7 do latka-next (przedmecz 2.1.25): (a) MeczNaZywo — w propsie spiker MostOprawy3D `bezPowitania: <przedmecz 11×11 nadał powitanie>` (S7 b683d5ddb); (b) hak przedmeczu — `odlozPilke: (x, z) => od.odlozPilke(x, z)` (S4 7f9d0b49e), piłka przy losowaniu na (−0,35; −1,5) ze starej sceny po flip(), tylko przed 1. gwizdkiem; (c) nicNieGinie — sprawdzWyjscieDruzyn() wołane z sprawdzNicNieGinie() (S4 8549411fd); kto pierwszy scala, ten dopina i daje znać; (d) hak S4 bdc1ff936 — w przedmecz/ `wywolajHakiFazy("wyjscie", m)` przy wyjściu z tunelu i `wywolajHakiFazy("hymn", m)` przy motywie (import z ../haki) — na tym S5 zakłada i zdejmuje dresy (S5 c173ce099: bluzy przedmeczowe w chłodzie ≤10 °C lub w opadzie; wywolajHakiFazy("wyjscie") PO zbudowaniu postaci; zdjęcie po „hymn” + kilka sekund; potem w nicNieGinie zdjąć brak „wyjście w dresach” po zrzucie noc_szpaler); piłka: `od.odlozPilke(-0.35 * flip(), -1.5 * flip())`.
- Znana luka danych: I i II liga futsalu — drużyny fikcyjne (brak oficjalnych składów i wyników: pzpn.pl / laczynaspilka.pl 403).

## CO JEST W TOKU
- **Wydane 31.12.2026: 2.2.0** (commit gry e18064eae). Wygląd: zawodnicy, stroje, buty, rękawice, piłki każdych rozgrywek, kibice i prawdziwe
  flagi, ławka, sztab i służby, dzieci, hala i plaża, 211 herbów kadr, turnieje kadr bez końca, zwalnianie pamięci po meczu 3D. Lista zmian: `src/data/wersja.json`.
- **Wydane 30.12.2026: 2.1.28.** Poprawki po 2.1.27.
- **Następna: 2.3.0** (gałąź `claude/latka-220`): nowy mecz 3D pod przełącznikiem w Ustawienia → Grafika, stary mecz zostaje domyślny. Osobny commit
  podłączenia robi `public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs`. Komentator tylko mówi, bez napisów. Test pamięci kariery: `scripts/pamiec-kariery/tester.ts`.
- Wydawanie: `scripts/wydanie/wydaj.sh` (buduj, testy, publikuj, po). Każdy wiersz „co nowego” musi mieć wpis w `scripts/regresja/MAPA.md`.
- **Luka do 2.1.23 (sesja 4, 24.12.2026): mecz na żywo odwołany przez sędziego.** Przełożenia (d2, `zalegleMecze.ts`): gdy sędzia odwoła mecz ligowy klubu gracza (boisko, mgła, wichura, burza), a gracz obejrzał go już na żywo, wynik transmisji przepada („Mecz obejrzany na żywo nie został zaliczony”) i mecz staje się zaległy. Do zrobienia: przed meczem na żywo sprawdzić decyzję sędziego (`pogodaWDniuMeczu` — uwaga na akcję odśnieżania tego dnia) i zamiast transmisji pokazać odwołanie z terminem zastępczym. Etap 2 przełożeń: koszty i walkower za nieprzygotowane boisko.
- **Do sprawdzenia (sesja 2, 24.12.2026): uchwała PZPN o statusie zawodnika.** Zawodnik przesunięty z rezerw do pierwszego zespołu na szczeblu z umowami zawodowymi zostaje na dotychczasowym typie umowy do przełomu sezonu (`aktualizujTypyKontraktow` w `sezon.ts`); wczytanie zapisu robi to samo. Bez źródła PZPN reguły nie zmieniamy.
Nic otwartego — użytkownik ma listę kolejnych poprawek, zapytać o nie.

## Dla ChatGPT (grafika 3D, dźwięk, komentarz, spiker — sesja 7, 24.12.2026)
- **Aliasy nazw klubów** (`src/data/aliasyNazwKlubow.ts`): `klub.nazwa` w grze jest KLUCZEM (herby, barwy, stadiony, archiwum,
  zapisy) i się nie zmienia; na ekranie pokazujemy `nazwaWyswietlana(klub.nazwa)` (obsługuje też „… II”, „… U-19”).
  Pierwszy wpis: „Tłuchovia Tłuchowo” → „Tłuchowia Tłuchowo” (pisownia KPZPN). Podpięte: tabela, terminarz, karta meczu,
  relacja, ekran klubu, puchary i wiadomości (sesja 7). **Do podpięcia po Waszej stronie:** oprawa TV (belki, plansze, tablica
  wyników, LED), komentarz (tekst i głos), spiker — wszędzie, gdzie wyświetlana lub wypowiadana jest nazwa klubu, użyjcie
  `nazwaWyswietlana(...)` zamiast `klub.nazwa`; do wyszukiwania herbu/barw/stadionu nadal klucz `klub.nazwa`.

## Następne drobne pomysły (po realnych składach)
- Dodać realny wiek także tam, gdzie są same nazwiska (ROSTERY) — jeśli regiowyniki poda datę urodzenia.
- Ewentualnie realne składy również III liga (poziom 4), jeśli użytkownik poprosi.

— Punkt zapisu na 31.12.2026. Po wgraniu zmian dopisz tu, co doszło, i skróć „CO JEST W TOKU".
