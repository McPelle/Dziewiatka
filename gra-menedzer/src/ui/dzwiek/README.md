# Dźwięk meczu (`src/ui/dzwiek/`)

Proceduralne audio meczu liczone na żywo — bez plików dźwiękowych. Ten sam kod DSP (czysty TypeScript) liczy próbki
w przeglądarce (bufor → Web Audio) i w testerze CLI (render do WAV), więc to, co widać w analizie, słychać w grze.
Wszystko deterministyczne: ziarno = klucz stadionu (+ typ zdarzenia + licznik), głos osoby = jej DNA/id.

## Pliki

| plik | co robi |
|---|---|
| `dsp.ts` | filtry (RBJ, rezonatory modalne, formanty Klatta), szum różowy, źródło głośni Rosenberga (tablica), generator `Los`, `Praca` (generatory do liczenia w tle) |
| `profil.ts` | profil stadionu z pojemności/szczebla/dachu/konstrukcji: pogłos, echo, odbicia, młyn, bęben, tempo dopingu, słupki stal/alu, otoczenie; `glosOsoby` z DNA |
| `mowa.ts` | okrzyki jako sylabiczne formanty: polska pisownia → fonemy → sylaby, akcent na przedostatniej, krzyk (wyższe f0, F1, jaśniejsze widmo); chór i „masa” |
| `efekty.ts` | gwizdek z kulką (krótki/przewinienie/długi/podwójny/potrójny/karny), kopnięcie (impuls kontaktu + wnęka ~1 kHz), murawa/sztuczna, słupek/poprzeczka (mody rury, dudnienie), siatka, banda, rękawice, bęben, klaśnięcie, deszcz, wiatr, otoczenie |
| `tlum.ts` | gwar (rozmowy najbliższych, skupiska głosów, szum masy — wg liczby ludzi), reakcje (gol, jęk, „uuu”, „ooo”, gwizdy + buczenie, oklaski), doping (szablony z nazwą klubu lub fragment prawdziwej przyśpiewki, bęben, klaskanie, „ściana” tysięcy gardeł) |
| `poglos.ts` | odpowiedź impulsowa stadionu (ConvolverNode / splot w mikserze) |
| `generator.ts` | `wygeneruj(typ, parametry, profil, widzów, licznik, sr)` — jedno wejście dla wszystkich zdarzeń |
| `mikser.ts` | render sceny offline (gwar + pogoda + zdarzenia + pogłos FFT) i zapis WAV |
| `dzwiekMeczu.ts` | silnik na żywo (Web Audio), pula wariantów, ustawienia głośności; synteza zlecana do Web Workerów (awaryjnie: główny wątek kawałkami ≤3 ms w requestIdleCallback); diagnostyka `window.__dzwiekMeczu.statystyki()` |
| `zlecenia.ts`, `worker.ts`, `workerKod.ts` | zlecenia syntezy (dane), worker (kolejka z priorytetem, transfer buforów), kod workera spakowany esbuildem (PLIK GENEROWANY) |
| `relacja.ts` | most z `engine/meczNaZywo`: tor piłki minuty → podania, strzały, słupek, siatka, gwizdki, okrzyki, reakcje |
| `zgodnosc.ts` | nakładka z API starego `three/dzwiek.ts` (podmiana importu w `Mecz3D.tsx`) |
| `UstawieniaDzwieku.tsx` | ekran ustawień: Więcej → Muzyka → „Dźwięk meczu” (głośność ogólna, trybuny, wyciszenie, próbki) |

## API

```ts
import { dzwiekMeczu } from "./dzwiek/dzwiekMeczu";
dzwiekMeczu.start({ klucz, pojemnosc, poziom, widzow, zadaszenie, nazwaKlubu, miasto, pogoda }); // z gestu (autoplay)
dzwiekMeczu.ustawTlum(0.8, 0.6);               // frekwencja (ułamek albo liczba widzów), emocja 0–1
dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "potrojny" });
dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1, x: 0.4 });
dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "slupek" });
dzwiekMeczu.zdarzenie("okrzykZawodnika", { klucz: idZawodnika, tekst: "Kowalski!" });
dzwiekMeczu.zdarzenie("gol");                  // także golGosci, pudlo, uuu, obrona, gwizdy, buczenie, oklaski, doping, beben, okrzykTrenera/Bramkarza/Kibica
dzwiekMeczu.ustawPogode("deszcz");
dzwiekMeczu.stop();
```

## Tester

```bash
npx tsx scripts/dzwiek/tester.ts <katalog_wav> [filtr]      # WAV + analiza: centroid, pasma, płaskość, obwiednia
python3 scripts/dzwiek/spektrogramy.py <katalog_wav> [filtr] # PNG spektrogramów (numpy/scipy/matplotlib)
npx tsx scripts/dzwiek/silnik.ts                            # silnik na atrapie Web Audio (ścieżka awaryjna bez workera)
npx tsx scripts/dzwiek/odsluch.ts <katalog>                 # 11 krótkich próbek WAV do odsłuchu
node scripts/dzwiek/buduj_worker.mjs                        # przebudowa workerKod.ts po zmianie DSP
```

## Ograniczenia

- Okrzyki to formanty sylab, nie mowa — słychać barwę i rytm polskiego słowa, nie jest w pełni zrozumiałe.
- Synteza działa w dwóch Web Workerach (lekki: boisko; ciężki: trybuny, pętle, pogoda). Po każdej zmianie DSP trzeba
  przebudować kod workera: `node scripts/dzwiek/buduj_worker.mjs` (inaczej gra użyje starej wersji syntezy).
- Duży tłum (Ekstraklasa) rozgrzewa pulę reakcji w workerze przez kilkadziesiąt sekund — główny wątek tylko kopiuje
  gotowe bufory (pomiar przy CPU 4×: najdłuższy kawałek 14 ms, ok. 0,1–0,7% czasu wątku).
- Wyłącznik diagnostyczny: `localStorage.dz_dzwiek_wyl = "1"`; przełącznik 3D: `localStorage.dz_dzwiek3d = "0"/"1"`.

## Dźwięk przestrzenny (`przestrzen/`)

Warstwa nad `dzwiekMeczu`: każde źródło stoi w świecie 3D meczu (x wzdłuż boiska ±52,5 m, z > 0 trybuna główna,
y w górę) i jest słyszane z pozycji kamery przez `PannerNode` (HRTF na słuchawkach, stereo/mono jako zapas).
Wszystko deterministyczne z klucza stadionu, DNA klubów, sędziego i trenera. Ładowane leniwie
(`src/ui/leniwe/dzwiekPrzestrzenny.ts`) — moduły `przestrzen/index`, `graf`, `plan`, `otoczenie` i dane OSM
(`ui/three/otoczenieDane`) nie trafiają do paczki startowej.

| Moduł | Co robi |
|---|---|
| `geometria.ts` | układ trybun z pojemności/szczebla (sektory, młyn, klatka gości, ławki), kamera TV, sędzia, panorama/tłumienie/pochłanianie powietrza |
| `akustyka.ts` | pogłos z wielkości stadionu, zadaszenia i liczby widzów (pusty kryty = długi ogon), pogoda: deszcz/śnieg skracają, wiatr rozmywa echo |
| `reakcje.ts` | warstwy tłumu wg frekwencji; scenariusze reakcji na akcje: okazja („uuu”), gol, gol nieuznany (radość ucięta → gwizdy), faul, karny (cisza przed strzałem), słupek, obrona |
| `dopingRytm.ts` | rytmiczny doping sektora z kultury kibiców (`generatorKibicow`): bęben, klaskanie, bezsłowna przyśpiewka pentatoniczna; protest = cisza, zgoda = doping na zmianę |
| `sedzia.ts` | styl gwizdka z DNA i cech sędziego (`generatorSedziow`): wysokość, długość, siła, „drobne” gwizdnięcia |
| `otoczenie.ts`, `efektyOtoczenia.ts` | okolica z OSM (niższe ligi): psy przy domach, auta/traktor na najbliższych drogach (Doppler), pociąg, dzwon kościoła (12:00, 18:00, Msze niedzielne — wg zegara meczu), kosiarka (sobota, ciepło, sucho) |
| `graf.ts` | graf Web Audio: szyny warstw → przyciszanie pod głos (ducking) → limiter + miękkie obcięcie → (mono); limit źródeł (telefon 8, komputer 24) z kotwicami sektorów, degradacja przy przeciążeniu CPU |
| `plan.ts` | `planDzwieku(s, mecz, opcje)` — zbiera DNA meczu: układ, akustykę, doping obu stron, sędziego, trenerów, otoczenie |
| `ustawienia.ts` | głośność warstw (doping, boisko, otoczenie, pogoda), tryb (Auto/Słuchawki HRTF/Stereo/Mono), przyciszanie pod głos — w `UstawieniaDzwieku.tsx` |
| `index.ts` | `SilnikPrzestrzenny` — hak `dzwiekMeczu`; `uruchom`, `ustawKamere`, `mowienie`, `zatrzymaj`; diagnostyka `window.__dzwiekPrzestrzenny` |

Podpięcie: `MeczNaZywo.tsx` woła `wlaczDzwiekPrzestrzenny(...)` przy starcie meczu, `relacja.ts` zgłasza akcje
(`dzwiekMeczu.akcja(rodzaj, …)`) i minutę. Kamera: widok 3D powinien co klatkę wołać
`ustawKamereDzwieku([x, y, z], [celX, celY, celZ])` z `ui/dzwiek/zgodnosc`; bez tego słuchacz to wirtualna kamera TV
prowadząca piłkę. Karta w tle: wyciszenie i wstrzymanie kontekstu.

Tester (OfflineAudioContext w Chromium/Playwright — RMS, brak przesterów, panorama, ducking, limit węzłów, pogłos,
determinizm):

```bash
npx tsx scripts/dzwiek/tester.przestrzen.ts                 # testy + rendery (ok. 1–2 min)
npx tsx scripts/dzwiek/tester.przestrzen.ts --wav <katalog> # dodatkowo zapisuje WAV-y scen do odsłuchu
npx tsx scripts/dzwiek/tester.przestrzen.ts --bez-przegladarki
```

Uwaga: `ConvolverNode` w Chromium liczy długie ogony pogłosu w wątku tła, więc render z pogłosem nie jest
identyczny próbka w próbkę (poziomy zgodne do 0,05 dB); bez pogłosu i na poziomie syntezy — identyczny.
