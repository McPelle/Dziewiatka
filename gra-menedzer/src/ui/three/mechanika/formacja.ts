// Sloty formacji w 3D (przeniesione z Mecz3D.tsx w łatce 1.11.1, bez zmian wartości — wspólne dla sceny i testera mechaniki).
import type { PozycjaSzczegolowa } from "../../../engine/types";

/** Ustawienie slotu: [głębokość od własnej bramki 0–100, pozycja boczna 0–100]. */
export const SLOT_XY: Record<PozycjaSzczegolowa, [number, number]> = {
  BR: [3, 50], LO: [21, 14], SO: [19, 50], PO: [21, 86], LWA: [30, 10], PWA: [30, 90],
  DP: [34, 50], SP: [46, 50], LP: [48, 14], PP: [48, 86], OP: [60, 50], LS: [68, 14], PS: [68, 86], NAP: [76, 50], DN: [66, 50],
};
