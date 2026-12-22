# Generator treningów — notatki do punktów (README modułu)

## P53 (2.1.20) — obciążenia a urazy

KROK 0 — źródło: Gabbett T.J., „The training–injury prevention paradox: should athletes be training smarter and harder?”,
Br J Sports Med 2016;50:273–280 — strefa ACWR 0,8–1,3, skoki > 1,5 wiążą się z urazami bezkontaktowymi tkanek miękkich.
Wielkość efektu w grze = istniejący model `ryzykoObciazen` (bez nowych liczb).
* `urazy.ts: losujUraz` — waga urazów przeciążeniowych (mięśnie, ścięgna, pachwina) × `mnoznikPrzeciazenia` (rejestrowany
  stąd: `ustawWplywObciazen(ryzykoObciazen)`, bez cyklu importów). Każde losowanie urazu: mecz symulowany i na żywo, trening.
* `ryzykoUrazuZawodnika(s, z)` — ACWR, strefa, wellness, zalecenie sztabu; UI: `ui/szatnia/PanelSzatni` (obie kariery;
  liczby przy monitoringu ≥ 1, inaczej ocena trenera). Parytet 120.
