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
| `dzwiekMeczu.ts` | silnik na żywo (Web Audio), pula wariantów, praca w tle (requestIdleCallback), ustawienia głośności |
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
npx tsx scripts/dzwiek/silnik.ts                            # silnik na żywo na atrapie Web Audio: czas rozgrzewki, najdłuższe kawałki pracy
```

## Ograniczenia

- Okrzyki to formanty sylab, nie mowa — słychać barwę i rytm polskiego słowa, nie jest w pełni zrozumiałe.
- Duży tłum (Ekstraklasa) rozgrzewa pulę reakcji w tle przez kilkadziesiąt sekund (ok. 25% jednego rdzenia w czasie
  bezczynności); pojedyncze kroki pracy potrafią trwać 30–100 ms na słabszym sprzęcie.
- Widok 3D gra nadal starym `three/dzwiek.ts`, dopóki `Mecz3D.tsx` nie przejdzie na `zgodnosc.ts` (patrz raport).
