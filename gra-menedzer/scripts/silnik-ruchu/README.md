# Silnik ruchu meczu 3D — łatka 1.7, część 1: ruch i animacje

Cel: koniec „kartoniady” (sztywne postacie, nienaturalny ruch). Animacje są oryginalne: klipy z generatora ruchu
(`scripts/silnik`), studia ruchu (`scripts/studio-ruchu`, model biomechaniczny + wolny mocap CMU) i warstwy proceduralne
w grze. Bez Mixamo, bez animacji z innych gier.

## Przyczyny sztywności (inwentaryzacja przed 1.7)

| przyczyna | gdzie | skutek |
|---|---|---|
| prędkość do celu liniowa w odległości (`v = min(vmax, 1,6·d)`) | `Mecz3D` | blok przesuwa się z piłką → każdy zawodnik wiecznie „pełznie” 0,2–0,5 m/s, stopy ślizgają się w pozie stania |
| obrót wykładniczy w miejscu (`obrocDo`, 9/s) bez kroków | `Mecz3D` + lokomocja | stojący obraca się za piłką na sztywnych nogach jak tektura |
| tryb ciała (na piłkę / w kierunku biegu) na jednym progu 1 m/s, bieg tyłem jako przełącznik | `Mecz3D`, `lokomocjaGen` | migotanie kierunku ciała, skok klipu tyłem ↔ trucht |
| przyspieszenie stałe, skręt bez limitu dośrodkowego | `Mecz3D` | sprinter skręca w miejscu, start i hamowanie „z gumy” |
| lustro lewonożnych (`scale.x = −1`) włączane w chwili akcji | `animujModel` | wygasający krok przeskakuje na drugą nogę na starcie i końcu strzału/podania |
| dalekie szkielety liczone co 2./3. klatkę wszystkie w TEJ SAMEJ klatce, próg z odległości (nie z wielkości w kadrze) | `klatkaRig` | na telefonie (limit 30 kl./s) kończyny ~10 Hz przy płynnie sunącym ciele; skoki kosztu co 3. klatkę; zbliżenie TV traktowane jak daleki plan |
| IK stóp wyłączone na telefonie (oszczędność ≥ 1) | `stopyIK` | stopy ślizgają się w zbliżeniach na telefonie |
| głowa nie śledzi piłki | — | „martwe” spojrzenie |
| prowadzenie piłki: piłka wahadłem 0,6–1,3 m przed zawodnikiem w rytmie zegara 1,8 Hz | `Mecz3D` | dotknięcia niezgrane z krokami, piłka „na gumce” |

## Co robi 1.7

* **`src/ui/three/ruch3d/sterowanie.ts`** (czysty moduł): strefa martwa z histerezą, dobieg z profilem hamowania `v = √(2ad)`,
  przyspieszenie malejące z prędkością i z bezwładnością sylwetki, ograniczone przyspieszenie dośrodkowe (łuk), obrót ciała
  sprężyną krytycznie tłumioną z limitem prędkości kątowej, tryb ciała z histerezą (bieg tyłem / krok dostawny przodem do piłki).
* **`pilkarzModel.lokomocjaGen`**: ciągłe mieszanie przód / bok / tył z lokalnego kierunku ruchu, kroki w miejscu przy obrocie
  (faza kroku z łuku stóp, krok dostawny w stronę obrotu).
* **`ruch3d/lustroKlipow.ts`**: lustrzane KLIPY (lewonożni, parada bez klipów stron) zamiast odbicia całej postaci `scale.x = −1`
  — numer i nazwisko na plecach, herb i fryzura nie odwracają się, faza kroku nie przeskakuje. Wzór na macierzach kości względem
  pozy spoczynkowej (bez założeń o osiach rigu); zgodność z odbiciem postaci co do milimetra dla wszystkich 298 klipów.
* **`ruch3d/dopasowanieRuchu.ts`** (lekki „motion matching”): cechy = obie stopy względem miednicy w długościach nogi; start
  akcji w biegu z chwili klipu najbliższej obecnej pozie (do 0,15 s, kontakt z piłką w tej samej chwili — klip zwalnia), krótkie
  podanie po ziemi nogą wolną w danej fazie kroku (klip albo jego lustro), powrót do biegu w fazie zgodnej z końcem akcji.
* **Warstwa górnej połowy ciała** (`warstwaGorna`): tułów, ręce i głowa z klipu akcji, nogi dalej z lokomocji — cieszynka w biegu
  (strzelec i dobiegający koledzy), przyjęcie klatką w biegu bez zatrzymania.
* **`ruch3d/pedCiala.ts`**: pęd całego ciała — wślizg (wybicie, ślizg z tarciem μ≈0,75, wstawanie w miejscu, bez skrętu),
  upadek po faulu z pędem (≈1,2 m z 6 m/s) zamiast zatrzymania w jednej klatce.
* **`patrzGlowa`**: szyja (40%) i głowa śledzą piłkę z limitami i wygładzeniem; obrót liczony w świecie z kierunku twarzy kości
  głowy (bez założeń o osiach rigu); w akcjach głowę prowadzi klip.
* **LOD szkieletów**: odległość „ekranowa” (zoom obiektywu), fazy pominięć rozłożone na postacie; IK stóp na telefonie dla
  postaci bardzo blisko kamery.
* **Prowadzenie piłki**: dotknięcie w fazie wymachu nogi wiodącej (lewonożni lewą), toczenie z oporem murawy, siła dotknięcia
  z prędkości i długości kroku, „smycz” bezpieczeństwa.

## Testy

```bash
npx tsx scripts/silnik-ruchu/tester.ts                       # sterowanie, pęd, oba tryby modułu, lustro, dopasowanie, warstwa górna (model z gry)
bash scripts/studio-grafiki/szybki.sh <build>                # szybki build strony
node scripts/studio-meczu/plynnosc.mjs --strona <build> --profile iphone,android   # FPS, czas klatki, koszt szkieletów (rigi_ms)
node scripts/studio-meczu/klatki.mjs --strona <build> --wyjscie <kat> --kamery zawodnik,blisko --wideo   # klatki/wideo 30 kl./s
node scripts/studio-meczu/ruch.mjs --strona <build>          # skoki / szarpnięcia pozycji postaci
node scripts/studio-meczu/animacja.mjs --strona <build>      # poślizg stopy w podporze, pełzanie, „karton”, szarpnięcia obrotu
node scripts/studio-meczu/klatki.mjs --strona <build> --kamery blisko --cieszynka 1 --wideo   # cieszynka w biegu
```

## Wspólny moduł (kariera menedżera i kariera zawodnika, 2.0.x)

Silnik ruchu nie zakłada menedżerskiej kamery ani sterowania. `src/ui/three/ruch3d/sledzenie.ts`: `ustawSledzonego(id)`
(kamera „Kamera zawodnika” trzyma się wybranego, jego szkielet ma pełną jakość animacji bez względu na odległość),
`stanZawodnika(id)` (pozycja, prędkość, kąt ciała, ω, tryb ciała — pod kamerę z oczu zawodnika w 2.0.3) oraz
`sterowanieZewnetrzne(id, cel)` (cel ruchu od gracza zamiast z symulacji; fizyka biegu i animacje te same).
Tester sprawdza oba tryby: menedżer (nikt nie śledzony, cel z symulacji) i zawodnik (śledzony + cel od gracza) — ruch przy tym
samym celu jest identyczny, po oddaniu sterowania zawodnik wraca do celu z symulacji. Pęd ciała, lustro i dopasowanie ruchu
działają tak samo dla każdego zawodnika, niezależnie od tego, kto nim steruje.

## Kamera operatora TV (przy okazji 1.7)

Tester `scripts/mecz-aaa` wymagał, by panorama operatora była płynniejsza niż dawny lerp — przestało to działać (2 porażki)
jeszcze przed 1.7: przy dzisiejszych przebiegach meczu (krótsze, częstsze podania) człon wyprzedzenia operatora (0,5 s prędkości
piłki wygładzonej 0,35 s, twardy limit) wzmacniał zmiany prędkości piłki ~2,4× i zryw kadru był taki jak lerpa. Teraz: prędkość
wygładzona 0,5 s, wyprzedzenie 0,4 s z miękkim limitem (tanh), panorama 0,45 s, łagodniejsza strefa martwa — zryw ~10% niższy
niż lerp przy odchyłce od piłki ~2,2 m (limit 2,5 m).

## Łatka 1.11 — silnik 3D cz. 3: oprawa stadionu i siatka

* **`src/engine/oprawaStadionu`** (czysty moduł): plan „ubrania” stadionu na mecz z rozgrywek, fazy i realizacji — tablica
  centralna 6×1 (1.–3. Liga, STS PP do 1/2), łuk wejściowy (1. Liga, 2. Liga TV, turnieje kadr), postument z piłką albo trofeum,
  baner koła środkowego z niosącymi (przy wyjściu drużyn), flagi organizatora / RESPECT / rozgrywek, owijki trybun (czysty
  stadion UEFA, turnieje kadr, finał PP), kubiki (1. i 2. Liga TV), akredytacje na smyczy (UEFA, kadry), stół z trofeum
  (finały ZPN), plansza ligi na LED w doliczonym czasie; skala oprawy TV (pełna → transmisja → stream związku → stream
  klubu → nagranie z trybuny). Czysty stadion — zawsze z `engine/reklamyStadionu`. Napisy bez sponsorów tytularnych.
* **`src/ui/three/oprawaStadionu3d.ts`**: rysunek planu (atlas plansz, scalone siatki, niosący instancjonowani); poziom
  auto-jakości (`elementyWgJakosci`): niski — tylko elementy statyczne; średni — owijki, smycze, falowanie koła i flag (od 2);
  wysoki — także cienie oprawy. Mecz3D podpina go w obu karierach.
* **`src/ui/three/siatkaReakcja.ts`**: po golu worek w miejscu trafienia piłki, gasnące wahnięcie i fala po oczkach (brzegi
  na słupkach, poprzeczce i ziemi nieruchome); na poziomie niskim — dawne drganie całej siatki.
* Oświetlenie (jupitery, pora, pogoda: `tv/oswietlenieTV`, `pogodaSwiatlo`), cienie wg poziomu (mapa 2048/1024, telefon ≤ 1
  bez cieni trybun), murawa (wzory koszenia z `zasoby/murawa.wariantKoszenia` / gracza z `engine/murawa`, zużycie pól karnych
  rosnące w trakcie meczu) — były gotowe przed 1.11; 1.11 dokłada do nich oprawę i siatkę bez zmiany budżetu.

```bash
npx tsx scripts/latka111/tester.ts [--szybko]      # katalog 664 rozgrywek, czysty stadion na żywych meczach, logotypy, jakość, siatka, koszt 3D
node scripts/banery-tv/zrzuty.mjs <wyjście> --oprawa --tylko=ekstraklasa,3liga,klasaB,LM,1liga --ujecia=tv,srodek,tunel
```
