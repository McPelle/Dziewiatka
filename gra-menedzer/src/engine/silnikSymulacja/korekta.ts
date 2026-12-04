// Korekta tempa goli meczu NA ŻYWO per szczebel (engine/silnikSymulacja) — zmierzona testerem scripts/silnik-symulacja
// (pełne sezony kalendarza, mecze tła modelem minutowym vs wzorce laboratorium: Ekstraklasa ~2,75 gola, IV liga ~3,3,
// klasa A ~4, B ~4,5, C ~5). Model minutowy (po dodaniu trenera AI obu drużyn, zmian ustawienia i podań za linię) dawał
// w niższych ligach ~15–25% za dużo goli względem tych samych par w modelu kolejki i wzorców. Osobny mnożnik — NIE
// zmienia stałych laboratorium (engine/kalibracja.ts); laboratorium może go przejąć do KALIBRACJA i wyzerować tutaj.
const KOREKTA = [0.94, 0.9, 0.95, 0.87, 0.8, 0.79, 0.81, 0.8, 0.88];
export const korektaGoliNaZywo = (poziom: number) => KOREKTA[Math.max(1, Math.min(9, poziom)) - 1] ?? 1;
