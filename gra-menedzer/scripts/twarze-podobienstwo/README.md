# Twarze na podobieństwo (bez zdjęć)

Zasada użytkownika: w grze nie ma ani jednego prawdziwego zdjęcia osoby, a skrypty nie pobierają ani nie analizują zdjęć.
Twarze prawdziwych zawodników i trenerów (Ekstraklasa, 1. i 2. Liga, trenerzy E–II, kadry Polski i sztaby PZPN,
kadry reprezentacji rywali) są **generowane** przez awatar 3D (`src/ui/three/twarzParametry.ts` → `twarz3d.ts`,
`twarzModelu.ts`, włosy z kart `wlosy/`, starzenie `engine/generatorStarzenia`) i tylko **przybliżane** cechami podanymi
wprost w publicznych danych tekstowych/strukturalnych. Od III ligi w dół osoby są generowane — nie są tu ruszane.

## Potok

```bash
cd gra-menedzer
npx tsx scripts/twarze-podobienstwo/eksport_osob.ts      # 1. realne osoby z danych gry → cache/osoby.json
python3 scripts/twarze-podobienstwo/wikidane.py [--tylko-pl] [--offline]   # 2. dopasowanie do Wikidanych → cache/wikidane.json
python3 scripts/twarze-podobienstwo/przydomki.py [--offline]  # 2b. przydomki (P1449) opisujące wygląd → cache/przydomki.json
python3 scripts/twarze-podobienstwo/teksty.py [--offline]  # 3. zdania o wyglądzie w artykułach pl/en → cache/teksty_trafienia.json
python3 scripts/twarze-podobienstwo/teksty_inne.py [--offline] [--jezyki de,es]  # 3b. to samo w de/es/it/fr/pt/nl (sitelinki z Wikidanych) → cache/teksty_inne_trafienia.json
#    przegląd zdań → potwierdzone.json (ręcznie; tylko jednoznaczne opisy wyglądu danej osoby)
python3 scripts/twarze-podobienstwo/buduj.py              # 4. src/data/cechyRealnych.ts + cache/raport.json (źródło każdej cechy)
npx tsx scripts/twarze-podobienstwo/tester.ts [--szczegoly]  # pokrycie cech, hak generatora, pamięć portretów, czas
npx tsx scripts/twarze-podobienstwo/stabilnosc_dni.ts [--sezony 3] [--co 7] [--swiaty E,III,B]  # stabilność twarzy dzień po dniu, imiennik realnej osoby (start lub kolejne sezony) = BŁĄD, cechy tylko z flagi realna, spójność 2D ↔ 3D
node scripts/twarze-podobienstwo/zrzuty.mjs --tatuaze [--wyjscie katalog]  # tatuaże 3D w profilu iPhone (390×844, DPR 2)
node scripts/studio-grafiki/katalog.mjs twarze --s twarze --urzadzenie iphone --czekaj 30000   # studio: 3D | 2D teraz | 2D dawniej
node scripts/twarze-podobienstwo/zrzuty.mjs [--kluby "Legia Warszawa,Lech Poznań"] [--zdanymi]   # zrzuty przed/po (scratchpad/twarze_podobienstwo)
```

Sieć: `siec.py` — uczciwy User-Agent (`DziewiatkaTwarzePodobienstwo/1.0 …`), odstępy (SPARQL 2 s, API 1 s), pamięć
podręczna gzip w `cache/` (gitignorowana), 429/503 z krótkim `Retry-After` → czekamy, dalsze blokady → host pomijany.
Bez Facebooka, Instagrama, Google; bez obchodzenia zabezpieczeń.

## Co jest czytane (i czego nie)

| cecha w grze | źródło | uwagi |
|---|---|---|
| wiek | dane gry (data urodzenia) | jak dotąd — generator starzenia |
| BMI → tusza/szczupłość twarzy | wzrost i waga z danych gry (`assets/budowa-realna`, kadry rywali), uzupełnione Wikidanymi P2048/P2067 | 150–210 cm, 50–125 kg |
| pochodzenie → rozkład karnacji | Wikidane P27 (obywatelstwa) i P1532 (kraj w sporcie), tylko kraje z innego regionu niż narodowość w grze | miejsce urodzenia samo NIE wystarcza (emigracja, repatriacja); P172 (grupa etniczna) świadomie pomijane |
| kolor włosów, łysienie | Wikidane P1884 + zdania z artykułów (przegląd) | |
| broda / wąsy | Wikidane P8852 + zdania z artykułów | |
| kolor oczu | Wikidane P1340 | |
| fryzura (dredy, afro, kok), długość | zdania z artykułów | |
| przydomki o wyglądzie („Łysy”, „el Pelado”, „Barba”, „Rasta”) | Wikidane P1449, cały przydomek = słowo o wyglądzie, nie część nazwiska | 12.2026: 36 przydomków u 6542 osób, 0 o wyglądzie |
| okulary (tylko trener/sztab) | zdania z artykułów | zawodnik na boisku bez okularów |
| tatuaże na rękach | zdania z artykułów | pole `ParametryTwarzy.tatuaze` → generowane wzory na przedramionach modelu 3D (`src/ui/three/tatuaze3d.ts`, podpięte w `twarzModelu.ustawTwarz`; bez nowych atrybutów — iOS) |

Nie czytamy: P18 ani żadnych plików graficznych (w `teksty.py` pliki i galerie są wycinane z wikitekstu przed analizą).

## Hak w grze

- `src/data/cechyRealnych.ts` (WYGENEROWANY) — `CECHY_REALNYCH[normNazwy(imię+nazwisko)]`, bez URL-i i nazw źródeł.
  Imiennicy (ten sam klucz, inne daty urodzenia) — tylko cechy zgodne u wszystkich. Osoby generowane nigdy nie noszą
  imienia i nazwiska realnej osoby (`engine/osobyGenerowane`), więc klucz po nazwisku jest bezpieczny.
- `twarzParametry.ts`: `cechyRealne(o)`; cecha z danych ma pierwszeństwo, reszta z DNA. Karnacja z pochodzenia —
  osobny strumień losowy (średnia z losowań dla narodowości i krajów pochodzenia), kształt twarzy bez zmian.
- Karnacja: rozkład wg narodowości i regiony w `src/engine/karnacja.ts` (buduj.py czyta stamtąd AFRYKA/AZJA/POLUDNIE).
- Pamięć portretów: `WERSJA` bez zmian. `kluczPortretu` dostaje przyrostek `|r<hasz cech>` tylko dla osób z danymi —
  ich portrety renderują się na nowo, pozostałe zostają w IndexedDB.
- `ustawCechyRealne(false)` — tylko narzędzia (zrzuty przed/po, tester).

## #52 (8.12): spójność 2D ↔ 3D, stabilność, więcej języków

- Twarz wektorowa 2D (`ui/Twarz.tsx`, zapas bez WebGL i zanim wczyta się pula) bierze kolor włosów z siwizną, fryzurę, łysienie,
  zarost i oczy z `parametryTwarzy` (`ui/karnacjaPortretu.ts → cechyWektoroweOsoby / cechyZParametrow`) — dawniej z hasza nazwiska
  (rudy na 3D bywał brunetem w 2D, broda znikała). Twarz z kreatora (`cechy.wektor`) bez zmian. `<Twarz wektor>` wymusza 2D (studio, testy).
- Bariera imion (`engine/osobyGenerowane/realne.ts`): kadrowicze Polski (`KADROWICZE_REALNI`) są w indeksie prawdziwych osób — generowany
  III-ligowiec nie dostanie już imienia i nazwiska gwiazdy kadry (np. „Piotr Zieliński”), a więc i jej cech wyglądu (nowe gry).
- Pamięć portretów na iOS (`ui/three/twarz3d.ts`): iPadOS (UA „Macintosh” + dotyk) rozpoznawany jak iPhone — `LIMIT_PROJEKTOW` 16,
  pamięć RAM portretów 200 zamiast 500.
- `teksty_inne.py`: pliki graficzne w lokalnych przestrzeniach nazw (Datei:, Archivo:, Fichier:…) i opisy alternatywne zdjęć wycinane
  przed analizą — opis zdjęcia to wygląd ze zdjęcia, a tego nie używamy.

## Cechy tylko dla osób realnych (nie po imieniu i nazwisku)
`OsobaTwarzy.realna` (z `z.realny`, `klub.trenerReal`) — tylko wtedy `cechyRealne()` zwraca dane z `data/cechyRealnych.ts`.
Generowany imiennik (np. junior z akademii „Szymon Nowicki”) nie dziedziczy wyglądu. Generatory osób pilnują bariery
`osobyGenerowane/bariera.ts` (`bezImiennika`, `imiennikRealnej`), a po każdym sezonie i przy wczytaniu zapisu działa
`osobyGenerowane/straz.odrealnijImiennikow` (inne imię; DNA, nazwisko, kariera zostają; klubu gracza nie rusza).
