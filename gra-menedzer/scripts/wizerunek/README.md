# Generator wizerunku — zdjęcie gracza w całej grze (2D i 3D)

Gdy gracz wgra własne zdjęcie **trenera** (Pulpit → 📷) albo **własnego zawodnika** (Edytor zawodnika → Wygląd → 📷 Własne zdjęcie),
ten wizerunek jest używany wszędzie: portrety, karty, listy składu, rozmowy, ekran trenera, zdjęcie drużyny — i w 3D
(Mecz3D: zawodnik na boisku, trener na ławce i w strefie technicznej; konferencja, rozmowy, szatnia, prezentacja, zdjęcie drużyny 3D).

## API (`src/ui/wizerunek/`)
- `wizerunekOsoby(osobaId, s?)` — `"trener"`, `"zawodnik:<id>"`, `"dna:<n>"` → `{ rodzaj: "zdjecie", duze, mini, skora, wlosy, cechy }` albo `{ rodzaj: "generowany", dna }`.
- `wizerunekPoDna(dna)`, `obrazPortretu(zdjecie, dna, rozmiar)` (Twarz.tsx), `ustawWizerunek(s, osobaId, klucz)`.
- `rejestr.ts` — czysty rejestr (bez react-native) dla kodu 3D; `index.ts` — magazyn, migracja, eksport.
- `wizerunek3d.ts` — `nalozWizerunekNaModel(root, osoba)`: projekcja zdjęcia na przód głowy (układ twarzy vTw z twarzModelu),
  owal z miękkim wtopieniem w karnację; jedna tekstura na zdjęcie (cache), mipmapy = niższy LOD w szerokim ujęciu (nadal zdjęcie).
  Hak: `src/ui/three/twarzModelu.ts` w `ustawTwarz` (wszystkie sceny 3D). Osoba ze zdjęciem nie dostaje okularów z DNA.
- `EdytorKadru.tsx` — przesuwanie, przybliżenie, obrót, owal z linią oczu; FaceDetector (jeśli jest) → auto-kadr, bez sieci.
- `kolory.ts` — karnacja i włosy ze zdjęcia → indeksy palet modelu 3D (`z.twarz`, rejestr osób twarzParametry).
- `magazyn.ts` — IndexedDB `dziewiatka-wizerunki` (natywnie AsyncStorage): 512 px + 128 px. W zapisie gry tylko klucz `wiz:…`.

## Zapis
- Migracja (`zapis.ts`, krok „wizerunki”): stare data URI → rekord w IndexedDB + klucz; plik eksportu/schowek zawiera `wizerunkiEksport`
  (zdjęcia), import wkłada je z powrotem do magazynu. Przetrwa odświeżenie i aktualizację PWA (IndexedDB nie jest czyszczone przez SW).

## Prywatność
Zdjęcie nigdy nie opuszcza urządzenia: brak zapytań sieciowych, zewnętrznych modeli i analityki (sprawdza tester). Komunikat w UI przy wgrywaniu.

## Mecz3D — ujęcia trenera przy linii
Typ przebitki `"trener"` (zbliżenie ~3 m): po zmianie (potem ławka), po kartce (po ujęciu sędziego), po golu (bez obrazu TV — po cieszynce;
z obrazem TV — dotychczasowe `lawkaTV`).

## Testy
- `npx tsx scripts/wizerunek/tester.ts` — kolory, zapis/odczyt klucza, eksport/import, test statyczny (wszystkie portrety przez API, hak 3D, brak react-native w 3D, brak sieci).
- Zrzuty 3D z syntetycznym zdjęciem (rysunek, nie prawdziwa osoba): harness esbuild + Playwright w scratchpad `wiz_h/` → `scratchpad/wizerunek/`.

## Fryzura i zarost z obrysu (kolory.ts → `stylIdx`, `zarostIdx`)
Maska włosów (piksele bliżej koloru włosów niż skóry i tła; mieszaniny skóra–tło na brzegu odrzucane) → pokrycie nad czołem,
wysokość włosów nad owalem (objętość), włosy po bokach poniżej oczu (długie), skóra w kątach czoła (zakola), zarost na brodzie i nad wargą.
Wynik → `TwarzCechy.stylWlosow` (0 krótka, 1 bardzo krótka, 2 średnia, 3 łysy/ogolony — także mocne zakola przy krótkich, 4 objętość, 5 dłuższa)
i `zarost` (0–3) → model 3D (`twarzParametry`) i portret. Łysy: kolor włosów z zarostu.

## Natywnie bez canvasu (jpegMaly.ts)
Mały dekoder JPEG baseline (Huffman, tylko DC → obraz 1/8) liczy kolory, fryzurę i zarost z base64 zwróconego przez systemowy wybór zdjęcia.
Bez nowych zależności natywnych (expo-image-manipulator nie jest w projekcie). Progresywny JPEG → kolory domyślne.
Wzorce testowe: `wzorce/*.jpg` (syntetyczne rysunki z PIL, nie prawdziwe osoby).

## Plansze transmisji (MeczNaZywo.tsx)
Portrety przez `TwarzZawodnika` → Twarz → API wizerunku: zakładka Składy, belka zmiany/kartki, napis GOOOL! (strzelec).
