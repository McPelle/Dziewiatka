# Równowaga rozwoju: gracz bez decyzji ↔ kluby AI

Audyt 2026 r7, poz. 291. Mechanika: `src/engine/rownowaga/rozwoj.ts` (mnożniki rozwoju liczone dla każdego klubu
względem standardu szczebla), haki w `sezon.ts → rozwojTreningowy / rozwojPrzygotowanAI`, `trening.ts → mnoznikFokus /
treningGracza`, `okres.ts` (koniec okresu przygotowawczego).

- `npx tsx scripts/rozwoj-rownowaga/pomiar.ts [--poziomy 1,2,4,9] [--ziarna 2026,7] [--sezony 1] [--inflacja]`
  sezon samym „Dalej”; przyrost umiej tych samych zawodników (top 14) w klubie gracza i w klubach AI ligi (także AI
  o podobnym zapasie potencjału), osobno okresy przygotowawcze; `--inflacja` — średnie umiej top 14 lig 1/2/4/6/9 na
  starcie każdego sezonu (dryf OVR).
- `npx tsx scripts/rozwoj-rownowaga/diag.ts [poziom] [ziarno] [kolejek]` — mnożniki rozwoju klubów ligi (asystent,
  baza, akademia, rezerwy, zapas potencjału).
