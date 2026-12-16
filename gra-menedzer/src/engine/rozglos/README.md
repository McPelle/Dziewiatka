# Rozgłos zawodnika (łatka 2.0.4) — kadra, media, kibice, sponsor

Jeden moduł dla **obu trybów** (docs/ZASADA_JEDNEGO_SILNIKA.md). Liczy osoby z `osobyRozglosu(s)`:
kariera zawodnika — gracz-piłkarz; kariera menedżera — kadra i akademia klubu gracza. Reguły są te same,
różni się tylko to, kto decyduje (`decydujeGracz`): w karierze zawodnika gracz, u menedżera AI zawodnika i jego agent.

## Hak dnia

`engine/dzien.ts → dalejDzien` (blok `finally`, gdy dzień się zmienił) → `rozglosDnia(s)` (`dzien.ts`):

1. transfer (klub inny niż zapamiętany) → reakcja kibiców (`kibice.ts: transferKibice`; do rywala wg `derby.ts: jestDerby`
   popularność i fan-klub spadają mocniej; wypożyczenia do rezerw pomijane);
2. kadra (`kadra.ts: kadraDnia`) — nowe ogłoszenia powołań (powołanie, lista rezerwowa, „klub nie zwolnił”), mecze kadry
   z `z.kadry` (debiut, gole) → wpisy w Kibicowniku, premia od sponsora za powołanie;
3. mecz klubu (migawki `meczeKariera`/`goleKariera` i `z.jun`) → `media.ts: poMeczuMedia` (popularność, obserwujący,
   wpis kibica, wywiad z 4 tonami, wpis agenta), premia sponsora za gole, przyśpiewka po golu;
4. plotki z giełdy plotek 2.0.2 (`generatorRynku`) → wpis kibica;
5. sponsor (`sponsor.ts`): rata co miesiąc (−25% gdy zabrakło wpisów z marką), sesje zdjęciowe (przekładane przy urazie
   i zgrupowaniu), 3 naruszenia → marka zrywa; oferty co kilka tygodni (szansa z popularności, szczebla i kadry);
6. raz w tygodniu: dryf popularności do bazy, fan-klub (od 58 pkt), raz w miesiącu: wycena w Rynkoskopie.

Kariera zawodnika odbiera nowe wpisy (`odbierzNoweRozglosu`) do raportu dnia i dziennika (`karieraZawodnika/dzien.ts`).
Kariera menedżera: ważne sprawy osobiste (podpis i zerwanie umowy, fan-klub, debiut w kadrze) trafiają do skrzynki.

## Stan (`s.rozglos`, w zapisie)

`StanRozglosu { v, osoby: Record<zid, OsobaR>, n }` — popularność, obserwujący, migawki liczników, kadra (znane zgrupowania,
mecze, powołania, odmowy), wpisy (max 30), wywiady (max 12), przyśpiewki, fan-klub, umowa i oferty sponsora, historia umów,
wycena (miesięczne migawki), dziennik (max 40). Umowy sprzętowe trafiają do generatora korków (`ustawUmoweSprzetowa`) —
mapa modułowa odtwarzana codziennie (`synchronizujSprzet`), więc po wczytaniu zapisu buty są zgodne z umową.

## Teksty

Wszystko przez generator rozmów (`generatorRozmow/rozglos.ts`, `tekstRozmowy` ze strażnikiem unikalności): systemy
`kibice`, `media`, `kadra`, `sponsor`. Serwisy i marki fikcyjne: „Kibicownik” (społeczność), „Rynkoskop” (wyceny),
marki z `generatorKorkow/marki.ts`, lokalne sklepy z `sklepLokalny`. Prawdziwe nazwy grup kibicowskich — tylko na flagach
(nie w tym module). Przyśpiewki neutralne lub pozytywne, z nazwiskiem.

## UI

`ui/rozglos/PanelRozglosu.tsx`: `PanelKadry`, `PanelMediow`, `PanelSponsora` — zakładki „Kadra”, „Media”, „Sponsor”
w karierze zawodnika i `RozglosZawodnika` (te same panele) w profilu zawodnika u menedżera. U menedżera akcje osobiste
są tylko do odczytu; menedżer może zatrzymać zawodnika powołanego poza oknem FIFA (`zatrzymajNaMecze` / `zwolnijNaKadre`).

## Przepisy — do weryfikacji

- **Zwolnienie juniora poza oknem FIFA** (`generatorReprezentacji/zwolnienia.ts`). Przyjęto: w oknie FIFA i na turnieju
  finałowym klub musi zwolnić zawodnika (zał. 1 RSTP FIFA); poza oknem klub może odmówić (kadry młodzieżowe), kadra A —
  zawsze zwolnienie. Do sprawdzenia: aktualna uchwała PZPN o obowiązku zwalniania zawodników na zgrupowania kadr
  młodzieżowych poza terminami FIFA (czy i kiedy klub może odmówić, terminy powiadomień, kary) — w grze odmowa jest
  dozwolona bez kary, szansa zależy od szczebla klubu i od tego, czy junior gra w seniorach.
- **Konsultacje szkoleniowe U-15–U-19** (`generatorReprezentacji/zwolnienia.ts: zaplanujKonsultacje`) — dwie na sezon
  (koniec października, druga połowa kwietnia; czwartek–niedziela, poza oknami FIFA, bez meczów). Terminy i liczba są
  poglądowe — do sprawdzenia z kalendarzem PZPN. To jedyne zgrupowania, na które klub może nie zwolnić zawodnika.
- **Umowy sponsorskie niepełnoletnich** — w grze od 15 lat, na 1–2 sezony; do sprawdzenia wymogi zgody opiekunów
  i ograniczenia reklamowe dla małoletnich (dziś bez osobnej reguły).
- **Kwoty** (raty, premie, kary) i wyceny Rynkoskopu są poglądowe (szczebel × popularność; wycena = `swiat.wartosc`).

## Ograniczenia

- Mecze kadry są symulowane (`rozegrajMeczPolski`) — bez meczu z oczu zawodnika (hak w README generatora reprezentacji).
- Kadra wojewódzka / Puchar Kadr i naszywki reprezentacji w profilu — bez zmian (PARYTET: wiersze 2.0.4 „częściowo”).

## Test

`npx tsx scripts/latka204/tester.ts [--sezony 3] [--ziarno 2026]` i sekcja 11 `scripts/parytet-trybow/tester.ts`.
