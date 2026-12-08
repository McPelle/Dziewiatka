// Zakres umiejętności zawodników na poziomie (indeks 0 = Ekstraklasa). Osobny moduł bez importów — używają go swiat.ts
// i moduły, które swiat.ts sam importuje (rynekTransferowy/wycena), bez cyklu importów.
const UMIEJ = [
  [60, 80], [53, 70], [47, 62], [41, 56], [35, 50], [29, 44], [24, 38], [19, 33], [14, 28], [11, 24], [9, 21], [7, 18],
];
export const zakresUmiej = (poziom: number) => UMIEJ[Math.min(poziom, UMIEJ.length) - 1];
