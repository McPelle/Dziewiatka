# Zdjęcie drużyny 3D — narzędzia

Kod gry: `src/ui/zdjecie/` — `scena3d.ts` (jedna scena i jeden renderer na całe zdjęcie: postacie `stworzPostac` z twarzą z DNA,
budową ciała, kompletem `malujProjekt` + numer na piersi i spodenkach, pozy `ustawPozeZdjecia`), `opis.ts` (dane sceny ze stanu
gry, proporcja kadru, klucz obrazu), `zdjecie3d.ts` (pamięć RAM + IndexedDB, leniwe ładowanie, `przygotujZdjecie3D` dla ekranu
klubu i pulpitu), `sluchajPodgladu` (render progresywny: podgląd w 40% rozdzielczości, gdy okno czeka). UI: `src/ui/ZdjecieDruzyny.tsx` (szkic od razu → obraz 3D; bez WebGL — dawny zapas 2D).

- `npx tsx scripts/zdjecie-druzyny/stan.ts <plik.json> [poziom] [indeks-klubu]` — prawdziwy świat (`nowaGra`), klub gracza
  z pełnym sztabem → JSON do podglądu.
- Podgląd/pomiar bez budowania gry: skopiuj JSON do `podglad/stan.json`, potem
  `node scripts/zdjecie-druzyny/podglad/build.mjs` i `node scripts/zdjecie-druzyny/podglad/zrzut.cjs nazwa`
  (iPhone 13, CPU 4× — `THR`, czasy etapów w `window.wynik.czasy`, czas podglądu w `podgladMs`; `?rozgrzej=3000` — z wstępnym ładowaniem).
- Pomiar w pełnej grze: `ZIMNE=1|0 node scripts/zdjecie-druzyny/pomiar_gra.cjs <url> <etykieta>` (Więcej → Zdjęcia drużyny,
  czas do `data-zdjecie3d="gotowe"`, drugie otwarcie z pamięci).
