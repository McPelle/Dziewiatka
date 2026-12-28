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

## Podłączenie do karier
Otwórz stronę w ramce z tego samego adresu i wyślij `dz3d:mecz`. Po meczu wróci `dz3d:wynik` z golami, strzelcami, kartkami,
asystami i ocenami. Dokładne pola są opisane w `app.js` w części „most do Dziewiątki".
Do zrobienia po stronie gry: komponent z ramką oraz zapis wyniku w karierze (`zdarzenieGracza` albo odpowiednik).

Stan 44 kroków z `docs/PLAN_MECZ3D.md`: `PLAN_STAN.md`.
