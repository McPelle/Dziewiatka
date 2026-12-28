# Dziewiątka 3D — nowy mecz do grania

Mecz 11 na 11, w którym **strzał i podanie naprawdę kopią piłkę**: wynik powstaje na boisku z fizyki i decyzji gracza.
Działa w przeglądarce, bez budowania. Otwórz `index.html` przez serwer HTTP (np. `npx http-server`), nie z dysku.

| Plik | Co robi |
|---|---|
| `mecz.js` | zasady, SI, podania, strzały, bramkarz, faule, spalone, oceny (bez grafiki, da się testować w Node) |
| `fizyka.js` | rdzeń z `src/ui/mecz3d/rdzen` (`pilka.ts`, `ciala.ts`, `stale.ts`) po kompilacji |
| `scena.js` | three.js r170: murawa, stadion wg szczebla, kibice, światło, pogoda, kamery, piłkarze |
| `app.js` | sterowanie palcem, ekrany, dźwięk, komentarz, powtórki, liga, kariera, most do Dziewiątki |
| `model.json` | piłkarz `postac4k` (LOD + pełny), szkielet 23 kości i klipy ruchu z `ruch-studio` |
| `dane.json` | kluby, ligi, barwy, stroje, siła, składy szczebla centralnego z `src/data` i `assets` |
| `narzedzia/` | skrypty, które robią `model.json` i `dane.json` z plików projektu, oraz testy |

## Podłączenie do karier (gotowe w kodzie, do zbudowania i sprawdzenia w grze)
`src/ui/MeczNaZywo.tsx` pokazuje przed meczem przycisk „Zagraj w nowym meczu 3D" w karierze menedżera i zawodnika.
`src/ui/NowyMecz3D.tsx` otwiera tę stronę w ramce, wysyła `dz3d:mecz` (składy z atrybutami, stroje, herby, prawdziwy kształt
stadionu i pojemność), a po meczu `zastosujWynik` wpisuje do `MeczLive` gole, asysty, kartki, zmiany, karne, statystyki i oceny.
Dalej działa zwykła droga: `dalejDzien` (menedżer) i `zakonczMeczZawodnika` (zawodnik).
W karierze zawodnika steruje się tylko swoim piłkarzem, jeśli jest w wyjściowym składzie.

Sprawdzone: rozmowa ramki z grą na stronie testowej, typy obu plików. **Niesprawdzone:** pełna gra po zbudowaniu.
Folder musi trafić na serwer razem z resztą `public3d` (adresy próbowane po kolei są w `SCIEZKI`).

Stan 44 kroków z `docs/PLAN_MECZ3D.md`: `PLAN_STAN.md`.
