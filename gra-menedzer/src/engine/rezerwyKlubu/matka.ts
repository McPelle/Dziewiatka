// Liść (tylko typy): drużyna rezerw jako sekcja klubu macierzystego. Używają go swiat.ts (cel zarządu),
// generatorFinansow (budżet sekcji), sponsorzy i sklep kibica — bez cykli importów.
import type { Klub, StanGry } from "../types";

/** Klub macierzysty (pierwszy zespół) drużyny rezerw obecny w grze — albo undefined, gdy drużyna jest samodzielna. */
export function klubMatki(s: StanGry, k: Klub | undefined): Klub | undefined {
  if (!k?.rezerwaDla) return undefined;
  const m = s.kluby[k.rezerwaDla];
  return m && !m.wycofany ? m : undefined;
}
/** Gracz prowadzi drużynę rezerw (sekcję klubu) — bez własnych sponsorów, sklepu, dotacji gminy; budżet od klubu-matki. */
export const graczTrenerRezerw = (s: StanGry): boolean => !!klubMatki(s, s.kluby[s.mojKlub]);

/** Czy rezerwy mogą awansować o szczebel: nie do ligi pierwszego zespołu ani wyżej i nie wyżej niż 2. Liga
 *  (PZPN IX/140 § 2 ust. 7–8; ta sama reguła co w sezon.ts przy granicach awansu). */
export function awansRezerwMozliwy(s: StanGry, k: Klub): boolean {
  const m = klubMatki(s, k); if (!m) return true;
  const cel = k.poziom - 1;
  return cel > m.poziom && cel >= 3;
}
