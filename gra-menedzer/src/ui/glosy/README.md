# Głosy gry — synteza mowy offline i generator głosów

Każda postać (zawodnicy, trenerzy, komentator, spiker, dziennikarze, prezesi, sztab, sędziowie, kibice) mówi
własnym, stałym głosem. API się nie zmienia: `mow(tekst, rola, { kto, plec, emocje, intonacja, jezyk, przerwij, dna?, wiek?, region? })`
z `src/ui/three/glos.ts`.

## Jak to działa

1. **Modele** (Piper VITS, ONNX, 22 050 Hz): `darkman` (męski) i `gosia` (żeński), skwantowane int8 (tylko wagi),
   spakowane gzip. Runtime: onnxruntime-web (WASM SIMD, 1 wątek — GitHub Pages bez COOP/COEP).
   Nie ma ich w paczce startowej: gracz pobiera je raz w Więcej → Głosy („Pobierz głosy gry — 32 MB”), do Cache Storage
   (`dziewiatka-glosy-v1`, sumy SHA-256), potem działają offline. Pliki leżą na naszej stronie w `glosy/`
   (kopiowane przez `scripts/build-strona.mjs` z `glosy-modele/`).
2. **Tekst → fonemy**: `normalizacja.ts` (liczby, wyniki, minuty, skróty, skrótowce) i `fonetyka.ts` (własna polska
   fonetyzacja zgodna z konwencją espeak-ng, bez GPL; ~96% słów identycznie jak espeak).
3. **Generator głosów** (`generator.ts`): DNA osoby (`haszDna(kto)` albo DNA ze stanu gry) → profil: płeć, wiek,
   wysokość (F0 zależna od wieku i płci), formanty niezależne od wysokości (wzrost z `profilWygladu`), tempo, rytm,
   melodia, chrypka, oddech, nosowość, EQ, akcent regionalny (śląski, podhalański, kresowy, kaszubski,
   krakowsko-poznański, mazowiecki) i parametry modelu. Odległość percepcyjna w JND (`odlegloscGlosow`),
   `rozsunGlos` odsuwa osoby, które w tej samej sesji wypadłyby za blisko.
4. **Rola i emocje** (`parametryWypowiedzi`): komentator ożywia się przy golu (wyżej, szybciej, kompresja krzyku),
   spiker przez nagłośnienie z pogłosem stadionu, dziennikarz neutralnie, kibice chórem (kilka przesuniętych kopii).
5. **DSP** (`przetwarzanie.ts`): YIN → TD-PSOLA (wysokość i formanty osobno), intonacja, jitter/shimmer, barwa, pogłos,
   limiter. Wszystko w Web Workerze (`worker.ts` → `workerKod.ts`), strumieniowo frazami.
   **Bez szelestu**: nigdzie nie dodajemy szumu (chrypka = nasycenie + jitter/shimmer + EQ, oddech = spadek widma),
   kompresja krzyku nie podbija ciszy, potem usunięcie DC, dolnoprzepustowy 9,5 kHz i bramka szumów (cisza między
   słowami = cyfrowa cisza), łagodne wejście/wyjście fraz. Worker przepróbkowuje sam (sinc, Kaiser) do częstotliwości
   AudioContext urządzenia — Safari przepróbkowuje bufory 22 kHz liniowo, a to daje aliasy (syk) ok. −18 dB.
   Pomiar: tester wypisuje szum w pauzach (dBFS) każdej próbki i aliasy przepróbkowania.
6. **Silnik** (`silnik.ts`, leniwy kawałek): kolejka jak speechSynthesis, `przerwij`, pamięć gotowych kwestii (LRU),
   przyciszanie trybun, pomijanie zaległych kwestii komentatora (mecz nie czeka na głos).
7. **Fallback**: bez pobranych modeli (lub gdy przeglądarka nie obsługuje WASM/Worker/Cache) gra mówi głosem
   systemowym (Web Speech) z unikalnym `pitch`/`rate` z profilu (`parametryWebSpeech`).

Głos trenera gracza można ustawić w Więcej → Głosy (suwaki) — zapisywany w `s.glosTrenera`.

## Pliki i skrypty

- `scripts/glosy/przygotuj_modele.py KATALOG_CACHE` — pobiera modele z Hugging Face (stała rewizja, SHA-256),
  kwantyzuje, pakuje i zapisuje `glosy-modele/` (manifest, LICENCJE.txt, runtime ort z npm).
- `node scripts/glosy/buduj_worker.mjs` — przebudowuje `workerKod.ts` (po każdej zmianie fonetyki, DSP, generatora).
- `npx tsx scripts/glosy/tester.ts [katalog] [--bez-wav] [--tylko 03,11]` — próbki WAV, przester, długość,
  unikalność 5000 osób, drużyna, stałość, determinizm, czasy.
- `scripts/glosy/tester.fonetyka.ts` — porównanie fonetyki z espeak-ng (narzędzie deweloperskie).

## Licencje

darkman — zbiór CC0 (baza rdh, CC0); gosia — zbiór CC0, model bazowy trenowany na Hi-Fi TTS (CC BY 4.0, atrybucja);
repozytorium piper-voices — MIT; onnxruntime-web — MIT. Atrybucje wyłącznie na ekranie licencji (`licencje.ts` →
`AutorzyZdjec.tsx`) i w `glosy-modele/LICENCJE.txt`.
