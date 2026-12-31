# Obrazy 3D — „wygląd 3D, koszt 2D” (`src/ui/obraz3d`)

Stroje, strój na zawodniku i zdjęcie drużyny renderowane **raz** w 3D (prawdziwe modele z DNA, tkanina, światło studyjne,
cienie), zapisane jako obraz (WebP; Safari — PNG/JPEG) i potem pokazywane jak zwykła grafika. Pełne 3D zostaje tam, gdzie
ma sens: mecz, stadion, konferencje i rozmowy, **okno stroju 360°** (obrót palcem) — otwierane dotknięciem obrazu.

## Moduły

| plik | co robi |
|---|---|
| `renderer.ts` | JEDEN współdzielony renderer offscreen (`zRendererem(nazwa, praca)`): prace szeregowo, kontekst zwalniany 2,5 s po ostatniej pracy (`dispose` + `forceContextLoss`) i od razu, gdy karta schodzi w tło; utrata kontekstu → nowy przy następnej pracy; `poZwolnieniu(f)` — sprzątanie zasobów modułu związanych z kontekstem |
| `kolejka.ts` | `bezczynnosc()` (requestIdleCallback; Safari: klatka + przerwa; w tle czeka), `KolejkaBezczynnosci` (prace pilne przed zaległymi), `dprObrazu`, `haszKlucza` |
| `pamiec.ts` | `PamiecObrazow` — RAM (adresy blob:, limit w bajtach, LRU) + IndexedDB `dziewiatka-obrazy3d-<nazwa>` (Blob, limit wpisów); `plotnoDoBloba` |
| `odcisk.ts`, `wersja.ts` | odcisk kodu nadruków agenta strojów (skrót funkcji `wzorStroju`, `naszywkiWektorowe`, `generatorNaszywek/rekawy`) — w kluczu każdego obrazu: nowe nadruki (atlas, decale, ostre tekstury) = obrazy renderują się same od nowa |
| `postac.ts` (leniwy) + `obrazPostaci.ts` | strój na zawodniku z DNA (`stworzPostac`, poza „stoi”, światło jak w oknie 360°, cienie własne) |
| `StrojObraz3D.tsx` | komponent (te same właściwości co `Stroj360` + `modele`): obraz z 3D, placeholder `StrojSvg`, chipy kompletów i rozgrywek, dotknięcie → `Okno360`; bez WebGL / po błędzie — dawny `Stroj360` (obrót 2D) |

Podpięte: `three/stroj3d.ts` (miniatury kompletów — `StrojSvg` wszędzie w grze: wspólny renderer, kolejka w bezczynności,
Blob zamiast dataURL, stara baza `dziewiatka-stroje3d` usuwana), `zdjecie/scena3d.ts` (zdjęcie drużyny: wspólny renderer,
cienie słońca, tło = trybuna główna stadionu klubu `zdjecie/tloStadionu.ts`), `Stroje.tsx` (podgląd na kapitanie i bramkarzu
klubu, profil zawodnika `StrojZawodnika`), `reprezentacje/StrojeKadry.tsx`.

Diagnostyka w przeglądarce: `window.__dzObraz3d.stan()` — renderer (utworzone/zwolnione konteksty, czasy prac), pamięci
obrazów (wpisy, kB, trafienia), kolejka i czasy etapów renderu postaci.

## Pamięć telefonu (2.3.0)

Telefon zamyka grę po przekroczeniu limitu pamięci, więc obrazek oddaje wszystko, co na niego poszło:

- `jakosc4k/zasobyKarty.ts` spisuje, co dany kontekst wysłał na kartę, i po obrazku to oddaje (`oddajZasoby`). Zostaje tylko to, co przyda się następnemu: wspólne tekstury awatarów, materiały ostatniej osoby i programy shaderów.
- `zamrozKsztalty.ts` składa 81–105 kształtów osoby w jeden na siatkę (zdjęcie to jedna chwila), `jakosc4k/morfyBezBuforow.ts` trzyma puste kształty jako wspólne zera.
- `mapyDoKadru.ts` i `bokPanelu` w `postac.ts`: tekstury w rozmiarze, który na obrazku widać.
- `kolejka.ts` → `Czekajacy`: praca dla zamkniętego ekranu nie rusza. Zlecając obraz, podaj `czeka` (czy ekran jeszcze jest otwarty); bez tego praca wykona się zawsze.
- Kontekst obrazków schodzi 2,5 s po ostatniej pracy, okna 360° 5 s po zamknięciu; przy otwarciu okna 360° obrazki oddają swój od razu (praca w toku rusza potem od nowa).

```bash
node scripts/obraz3d/pamiec.mjs --scen stroje|awatary|lista|naglowek --profil slaby|sredni|wysoki|ultra --test   # same obrazki, ok. 2 min; w stałej regresji
npx expo export --platform web --output-dir <dist> && node scripts/obraz3d/pamiecGry.mjs --katalog <dist> --profil ultra --razy 3 --test   # cała gra drogą gracza
```

## Pomiar (studio grafiki)

```bash
# PO (bieżące źródła) i PRZED (źródła sprzed zmiany, np. git archive <commit> do katalogu)
node scripts/obraz3d/pomiar.mjs po_iphone --urzadzenie iphone
node scripts/obraz3d/pomiar.mjs przed_iphone --zrodla <katalog>/gra-menedzer --wariant przed --urzadzenie iphone
node scripts/obraz3d/pomiar.mjs po_pixel7 --urzadzenie pixel7 [--cpu 4]
```

Harness `harness.tsx`: ekran strojów (postać + 8 miniatur) i zdjęcie drużyny na stanie `scripts/zdjecie-druzyny/podglad/stan.json`.
Mierzy czasy do obrazów, konteksty WebGL (utworzone, żywe na końcu i po 8 s), stertę JS, piksele płócien WebGL; drugie wejście
(przeładowanie) sprawdza pamięć podręczną. Wynik: `<studio>/obraz3d/<nazwa>/pomiar.json` + zrzuty `wejscie1.png`, `wejscie2.png`.
Zrzuty przed/po: `scripts/studio-grafiki/generatory/porownanie.mjs`, katalog stroi: `scripts/studio-grafiki/katalog.mjs`.
