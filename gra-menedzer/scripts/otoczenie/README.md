# Generator otoczenia 3D stadionu (rozwinięcie wokół obiektu)

Proceduralne miasteczka i wsie wokół stadionów, **zasilane prawdziwymi danymi OpenStreetMap** z pipeline'u
`scripts/stadiony` (`src/data/otoczenieOsm.ts`, © autorzy OpenStreetMap, ODbL). Kod: `src/ui/three/otoczenie/`.

## Co powstaje

- **Domy jednorodzinne w polskim stylu**: „kostka” PRL (płaski albo niski namiotowy dach, tynk „baranek”, balkon nad
  wejściem), stary dom z dachem dwuspadowym (eternit, blacha, dachówka; czasem szczytem do drogi), nowy dom z dachem
  kopertowym (grafit/antracyt, fotowoltaika na połaci od południa, garaż w bryle), drewniany (Podlasie, wschód),
  szeregowce. Kominy, anteny, talerze satelitarne, drzwi ze schodkiem.
- **Bloki z wielkiej płyty** (pasy kolorów po termomodernizacji, balkony, klatki z daszkami, styki płyt),
  **kamienice** (gzymsy, lokale usługowe w parterze) i **familoki** z cegły na Górnym Śląsku.
- **Kościoły** (tynk albo cegła, okna łukowe, wieża z hełmem barokowym albo neogotycką iglicą, krzyż, sygnaturka),
  **remizy OSP** (czerwone bramy, wieża do suszenia węży, syrena, tablica z rokiem założenia), szkoły/urzędy,
  hale (blacha falista, pas okien, brama), garaże-boksy, komórki, stodoły (deski, cegła, blacha), altanki na działkach.
- **Sklepy z wymyślonymi szyldami** (`szyldy.ts`): „SKLEP SPOŻYWCZY „u Basi””, „DELIKATESY „Pod Lipą””,
  „MINI MARKET „HAL-TOM””, piekarnie, mięsne, apteki, bary, „PASZE – NAWOZY”… Żadnych prawdziwych sieci. Gdy we wsi
  nie ma sklepu w OSM, sklep powstaje w parterze domu przy głównej drodze.
- **Posesje**: płoty (sztachety, siatka, przęsła z klinkierowymi słupkami, panele 3D, nowoczesne poziome, mur), brama
  i furtka, podjazd z kostki, auto na podjeździe, żywopłoty z tui, sady i pojedyncze drzewa w ogrodach.
- **Ulice**: asfalt/kostka/szuter/droga gruntowa z koleinami/płyty „jumbo”, krawężniki, chodniki, linie, latarnie
  (PRL-owski „pastorał”, LED, parkowe, oprawy na słupach we wsi), linie niskiego napięcia z przyłączami do domów,
  linia średniego napięcia przez pola, parkingi z autami (w dzień meczu tłoczno; auta kibiców na poboczu przy boisku),
  przystanki, kapliczki i krzyże przydrożne, ławki, place zabaw, wieże ciśnień, kominy, wiatraki.
- **Przyroda**: drzewa z atlasu Blendera + gatunki pochodne (lipa, dąb, topola włoska, wierzba głowiasta, owocowe),
  lasy i parki z OSM, aleje przydrożne; **pola w pasy** (szachownica upraw) — pola OSM i „wirtualne” wokół wsi,
  łąki, ogrody działkowe.
- **Pora roku i pogoda**: rzepak kwitnie w maju, zboże złote w lipcu, ścierniska i orka jesienią, oziminy zimą;
  liście żółkną/czerwienieją w październiku i opadają w listopadzie (opadłe liście na trawnikach), kwitnące sady
  w maju; śnieg na dachach, polach, płotach i iglakach, odśnieżone ulice, zadeptany śnieg na chodnikach; po deszczu
  ciemniejsze, błyszczące jezdnie, błoto na drogach polnych i polach, kałuże. **Pora dnia**: wieczorem i nocą
  świecą okna (firanki, czasem niebieska poświata telewizora), witryny, szyldy i latarnie (plamy światła na jezdni).

Wszystko jest **deterministyczne** z klucza klubu (nazwa) i położenia obiektu. Działa automatycznie dla każdego klubu,
który ma dane OSM — także z przyszłych województw (wystarczy, że pipeline dopisze dane). Zabudowa, której OSM nie ma
(limit 90 budynków na klub), jest dogęszczana wzdłuż ulic osiedli i wsi.

## Wydajność (telefon)

- plan (czyste dane) ≈ 17 ms średnio na klub (test wszystkich klubów poniżej), budowa sceny 0,1–0,5 s,
- 16–40 wywołań rysowania na całe otoczenie, 60–110 tys. trójkątów w klatce,
- bryły scalone w kawałki 200×200 m z dwoma poziomami **LOD** (`THREE.LOD`: detale — balkony, płoty, kominy,
  fotowoltaika, krawężniki — tylko blisko kamery; wieże kościołów i remiz w obu poziomach),
- instancje: drzewa (jedna siatka dla wszystkich gatunków), auta, latarnie, słupy; elewacje (okna, cegła, deski,
  bramy) rysowane w shaderze bez tekstur,
- `lekka: true`: rzadsza siatka gruntu, mniej domów/drzew/aut, bez krawężników, LOD bliżej (150 m).

## Uruchomienie

```bash
cd gra-menedzer
npx tsx scripts/otoczenie/tester.ts                          # 6 klubów: statystyki planu, szyldy, kolory pól
npx tsx scripts/otoczenie/tester.ts "Stal Mielec" --miesiac 5 --pogoda deszcz
npx tsx scripts/otoczenie/tester.ts --wszystkie              # test odporności: plan dla każdego klubu z danymi OSM
node scripts/otoczenie/podglad.mjs <katalog> [--tylko "Klub"]   # zrzuty 3D (Playwright + Chromium, esbuild)
```

## Użycie w kodzie

```ts
import { zbudujOtoczenieRozwiniete } from "./otoczenie";
const { grupa } = zbudujOtoczenieRozwiniete(daneOsm, strefa, { klucz: klub.nazwa, miasto: klub.miasto, woj: klub.woj,
  miesiac, noc, wieczor, snieg, deszcz, lekka, wies });
scena.add(grupa); // grupa zawiera własny grunt (300 m) — teren stadionu można ukryć jak przy dotychczasowym OSM
```

Pliki: `plan.ts` (decyzje, bez three.js), `pora.ts` (kalendarz, pogoda), `szyldy.ts`, `budynki3d.ts`, `bryly.ts`,
`materialy.ts` (shader elewacji), `roslinnosc.ts`, `obiekty.ts`, `teren.ts`, `szyldy3d.ts`, `index.ts`.
