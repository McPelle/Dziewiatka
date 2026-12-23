# E2E 4 karier w przeglądarce (2.1.22, sesja 2)

Playwright (Chromium), ekran iPhone 17 Pro Max w pionie (440×956 pt), grafika 3D wyłączona (`dz_3d=0`, jak `przegladarka.ts`).
Tryby: `MS` menedżer — mecze symulowane, `MG` menedżer — mecze na żywo (przedmecz asystenta → „Dograj do końca”),
`ZS` zawodnik — mecze symulowane, `ZG` zawodnik — mecze na żywo. Każdy: start przez UI (kreator), ~60 dni gry („Dalej ›”),
każda zakładka raz (zrzut), zapis → menu → wczytanie. Zbiera błędy JS, teksty z `undefined`/`NaN`, utknięcia.

```bash
# zbudowana strona (expo export + scripts/build-strona.mjs) serwowana na :8765
cd <strona> && python3 -m http.server 8765 &
cd scripts/testy-gry/e2e4 && NODE_PATH=$(npm root -g) node e2e.js MS /tmp/e2e/MS 60   # MS | MG | ZS | ZG
```
