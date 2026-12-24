# Dostępność (P118, 2.1.18) — `ui/dostepnosc/`

KROK 0 — źródła:
* **WCAG 2.1** (W3C, 2018): kryterium 1.4.1 „Użycie koloru” (informacja nie tylko kolorem → znaki ▲ ▼ stref tabeli),
  1.4.4 „Zmiana rozmiaru tekstu” (do 200% bez utraty treści → skala 100–150%), 4.1.3 „Komunikaty o stanie” (obszar na żywo
  dla komentarza).
* **Symulacja daltonizmu:** G. M. Machado, M. M. Oliveira, L. A. F. Fernandes, „A Physiologically-based Model for Simulation of
  Color Vision Deficiency”, IEEE TVCG 15(6), 2009 — macierze dla nasilenia 1,0 (protanopia, deuteranopia, tritanopia),
  stosowane na liniowym sRGB.
* **Paleta bezpieczna:** M. Okabe, K. Ito, „Color Universal Design (CUD) — How to make figures and presentations that are
  friendly to Colorblind people”, 2008.
* **Różnica barw:** CIE 1976 ΔE*ab (sRGB → XYZ D65 → L*a*b*). Próg rozróżnienia drużyn na małych znacznikach: 25 —
  ustawienie gry (nie norma), dobrane do kropek boiska 2D i pasków statystyk.

Co robi:
* `index.ts` — ustawienia urządzenia (`localStorage: dz_dostepnosc`, nie zapis gry → te same we wszystkich 4 karierach):
  rozmiar tekstu (web: powiększenie dokumentu; natywnie systemowy rozmiar czcionki), tryb daltonizmu, czytnik komentarza.
* `kolory.ts` — symulacja, ΔE, `paraDruzyn` (gdy dwie drużyny wyglądają podobnie — druga dostaje najdalszy kolor Okabe–Ito).
* `strefy.ts` — kolory stref tabeli (podstawowe / Okabe–Ito) + znaki; `WierszTabeli` re-eksportuje `KOLOR_STREFY`.
* `PanelDostepnosci.tsx` — „Więcej” kariery menedżera i zawodnika.
* Mecz: boisko 2D (awaryjne) i paski statystyk przez `koloryDruzyn`; relacja tekstowa jako obszar na żywo
  (`aria-live` / `accessibilityLiveRegion`) + `przeczytajKomentarz` dla nowych linii (po odsłonięciu bramki w 3D).
* Nie ruszane: `komentarz3d/`, `spiker/`, `Mecz3D.tsx` (inne sesje) — napisy 3D nie mają jeszcze trybu daltonisty.
