# Numer wersji gry

Jedno źródło prawdy: `src/data/wersja.json`.

```json
{ "numer": "1.0", "data": "09.12.2026", "wydana": false, "coNowego": ["…", "…"], "historia": [{ "numer", "data", "coNowego" }] }
```

- Gra (`src/ui/wersja.tsx`): stopka menu głównego i Ustawienia (Grafika) — „Wersja 1.0 · 09.12.2026” (w trybie dev z dopiskiem „(dev)”);
  toast „Zaktualizowano do wersji 1.0 — co nowego” z punktami `coNowego` raz po aktualizacji (localStorage `dz_wersja_widziana`).
- `coNowego` — 2–3 krótkie punkty po polsku, bez źródeł i nazw serwisów; koordynator uzupełnia je przed każdą łatką.
- `historia` — wydane wersje (najnowsze pierwsze), dopisuje `podbij.mjs`.
- Skrót `window.__WERSJA` (build-strona) jest tylko wewnętrzny: cache/PWA, pasek aktualizacji, test wydania.

## Podbijanie przy wydaniu
`$S/bin/wydaj_czysty.sh` woła w katalogu wydania:

```bash
node scripts/wersja/podbij.mjs src/data/wersja.json            # +0.1 (1.0 → 1.1 → … → 1.9 → 1.10)
WERSJA_GLOWNA=1 node scripts/wersja/podbij.mjs …               # duży krok, np. nowy sezon 2027/28 → 2.0
node scripts/wersja/podbij.mjs … --proba                       # tylko pokaż, nie zapisuj
```

`"wydana": false` znaczy „numer ustawiony ręcznie, jeszcze niewydany” (np. pierwsze „1.0”) — wtedy numer zostaje.
Gdy `coNowego` nie zmieniło się od ostatniego wydania, zostaje jeden ogólny punkt („Poprawki błędów i drobne usprawnienia”).

## Testy
- `scripts/test-wydania/e2e.mjs` — krok „numer wersji w menu” (menu = `wersja.json`);
- `scripts/test-wydania/pelny.sh --po-wydaniu` — `__WERSJA_NUMER` na stronie = `wersja.json`.
