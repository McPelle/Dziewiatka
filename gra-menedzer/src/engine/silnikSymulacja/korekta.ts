// Korekta tempa goli meczu NA ŻYWO per szczebel — przeniesiona do jednego modelu wyniku (engine/modelWyniku: NA_ZYWO,
// korektaNaZywo), kalibrowanego symulatorem scripts/model-wyniku/symulator.ts razem z szybkim modelem kolejki.
// Zostawione dla zgodności importów.
import { korektaNaZywo } from "../modelWyniku";
export const korektaGoliNaZywo = (poziom: number) => korektaNaZywo(poziom);
