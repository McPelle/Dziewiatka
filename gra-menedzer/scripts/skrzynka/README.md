# Skrzynka wiadomości

Audyt 2026 r7, poz. 290. Mechanika: `src/engine/skrzynka.ts` — jedna stała `LIMIT_WIADOMOSCI`, `przytnijSkrzynke`,
`dodajWiadomosc(s, tekst, wazna?)`, rozpoznawanie ważnych wiadomości, archiwum `s.wiadomosciWazne`, przypięte na
Pulpicie (`przypieteWiadomosci`).

- `npx tsx scripts/skrzynka/tester.ts [--poziomy 1,4,9] [--ziarno 2026] [--lista]` — sezon samym „Dalej” + przejście
  sezonu; żadna ważna wiadomość nie może zginąć, zwykłych ≤ limit; `--lista` wypisuje wszystkie (★ = ważna).
