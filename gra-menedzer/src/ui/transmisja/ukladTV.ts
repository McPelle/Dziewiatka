// Układ grafiki transmisji w meczu POZIOMYM (WSPOLNE_ZASADY §7 i §9, Gra B): belka wyniku na górze POŚRODKU, wszystko, co
// „wisi” pod belką (faza, VAR, kółka karnych, napisy sytuacji, temperatura) — wyśrodkowane pod nią. Strefy HUD sesji 4:
// lewy dół gałka (45% × 55%), prawy dół przyciski (290 × 300 pt), dół środek mini-mapa (~132 × 86 pt) — grafiki ich nie zasłaniają.
// JEDNO źródło pozycji: belka i elementy pod nią biorą położenie stąd.
import type { ViewStyle } from "react-native";

/** Belka wyniku: góra, środek kadru. */
export const POZ_BELKI_TV: ViewStyle = { position: "absolute", top: 8, left: 0, right: 0, alignItems: "center" };
/** Element pod belką (wyśrodkowany), `top` w pt od góry kadru. */
export const podBelka = (top: number): ViewStyle => ({ position: "absolute", top, left: 0, right: 0, alignItems: "center" });
/** Strefy HUD sesji 4 (pt) — do testów i arkuszy. */
export const STREFY_HUD = { galka: { szer: 0.45, wys: 0.55 }, przyciski: { szer: 290, wys: 300 }, mapa: { szer: 132, wys: 86 } } as const;
