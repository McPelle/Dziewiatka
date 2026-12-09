# Audyt przewijania — cała gra, iPhone i Android

Zgłoszenie gracza (iPhone, PWA): „Więcej → Sklep kibica → Towar” nie przewijał się, a lista towaru była ucięta pod dolnym paskiem.
Ten tester sprawdza to samo na **każdym** ekranie gry.

## Uruchomienie

```bash
S=/tmp/…/scratchpad/przewijanie
bash scripts/studio-grafiki/szybki.sh $S/build                         # szybki build (esbuild); w kontenerze przez flock build.lock
npx tsx scripts/przewijanie/zapis.ts $S/zapis.json                     # Górnik Zabrze, Ekstraklasa, ~60 dni sezonu
npx tsx scripts/przewijanie/zapis.ts $S/zapis_klasaB.json --poziom klasaB --sezony 1 --dni 80   # klasa B, drugi sezon
node scripts/przewijanie/tester.mjs --katalog $S/build --zapis $S/zapis.json --profile iphone,android --wyjscie $S/wynik
```

Opcje: `--tylko menu,zakladki,arkusze,profile,wiecej` (albo nazwa zakładki), `--ekrany "<wzorzec wpisów Więcej>"`,
`--bez-podzakladek`. Kod wyjścia 1, gdy choć jeden ekran ma problem.

## Co obchodzi

Menu (Szybki mecz, Wyzwania, Wczytaj, Nowa kariera), 6 zakładek kariery, arkusze (Przewiń kalendarz, Zapisz jako…), profil
zawodnika, profil klubu, karta meczu, każdy z 25 wpisów „Więcej” (inline i okna: trening, akademia, stadion/Mój klub,
reprezentacje, sklep…), a na każdym ekranie — rzędy podzakładek (`role="tab"` i rzędy chipów, do 2 poziomów; okna otwarte
przez chip też). Przyciski zmieniające stan gry (Dalej, Kup, Sprzedaj…) są pomijane.

## Co wykrywa (`wykrywacz.mjs`, uruchamiany w stronie)

| problem | jak |
|---|---|
| **nieprzewijalny** | liść treści pod granicą dołu (górna krawędź dolnego paska; w oknie — dół ekranu minus strefa paska „home” iPhone’a 34 px) bez przewijalnego przodka (`overflow auto/scroll` i `scrollHeight > clientHeight`) — np. ScrollView bez `flex:1` rozepchany przez treść i ucięty przez `overflow:hidden` rodzica |
| **ucięty pod paskiem** | ostatni element (najniższy i ostatni w DOM) przewijany tylko przez przewijalnych przodków (jak palec, bez `scrollIntoView`) nie staje nad granicą albo `elementFromPoint` trafia w pasek / ucinającego rodzica — za mały `paddingBottom` |
| **gest dotyku zablokowany** | CDP `Input.dispatchTouchEvent` (palec w górę, 3 punkty) nie przesuwa treści |
| **kółko zablokowane** | `mouse.wheel` (3 punkty) nie przesuwa treści |
| **ucięty rząd** | przyciski/chipy poza prawą krawędzią bez przodka przewijanego w poziomie |
| **rząd poziomy przejęty / nie przewija się** | palec w lewo na rzędzie chipów: rząd ma się przesunąć, a gest zmiany zakładki (`ds/przejscia` → `PrzejscieZakladki`) nie może go przejąć |
| **pułapka dotyku** | duży element (≥ 60% szerokości, ≥ 45% widocznej wysokości) z `touch-action: none/pan-x` wewnątrz przewijanej treści |

Wynik: `wynik.json`, `raport.txt`, zrzuty ekranów z problemami `<profil>__<ekran>.png`, zrzut sklepu (Towar) przewiniętego
do końca `<profil>_sklep_towar_koniec.png`.

## Zasady dla nowych ekranów

* Ekran w zakładce / inline w „Więcej”: korzeń `ScrollView style={{ flex: 1 }}` (albo rodzic `View flex:1` + ScrollView), `contentContainerStyle={{ paddingBottom: 40 }}`.
* Okno pełnoekranowe: dół treści musi ominąć pasek „home” — `paddingBottom` ≥ 40 albo `web({ paddingBottom: "max(20px, env(safe-area-inset-bottom))" })` (jak `st.arkusz`, ds `Okno`).
* Rzędy chipów: `ScrollView horizontal` — gest zmiany zakładki ich nie przejmuje (PrzejscieZakladki przepuszcza palec, który zaczął na elemencie przewijanym w poziomie, polu, suwaku albo płótnie).
* Duże interaktywne płótna/mapy w przewijanej treści: `touch-action: pan-y` (pionowy palec przewija stronę), `none` dopiero po przybliżeniu; kółko w dół bez przybliżenia przewija stronę.
* Progi układu (telefon/tablet/komputer) — tylko `useUklad()` z `src/ui/ds/responsywnosc.ts`.
* Dolny pasek zakładek chowa się przy przewijaniu w dół (`src/ui/ds/chowanyPasek.tsx`, paczka 6): treść zakładek NIE dodaje własnego odstępu na pasek — `ObszarZChowanymPaskiem` sam rezerwuje miejsce, gdy pasek jest widoczny, i oddaje je po schowaniu. Ekran, który chce mieć pływający przycisk nad paskiem, czyta `useChowanyPasek().schowany`; samouczek wskazujący zakładki woła `pokazPasekDolny()`. Tester: `--tylko pasek` (chowanie przy palcu w górę, powrót przy palcu w dół, treść dostaje miejsce) — przed kliknięciem zakładki tester wysyła `dz-pokaz-pasek`.
