// Haki trybu gry (2.0.2): wspólny moduł nie zna trybów — kariera zawodnika rejestruje tu, co zrobić, gdy „jej” zawodnik zmienia
// klub (świat gry przechodzi za nim) albo zostaje bez klubu. Wzorzec jak rejestrTransferow.ustawHakKariery.
import type { StanGry, Zawodnik } from "../types";
import type { TypOferty } from "./typy";

export type HakZmianyKlubu = (s: StanGry, z: Zawodnik, klubId: string | null, typ: TypOferty | "powrot" | "rozwiazanie") => void;
let hak: HakZmianyKlubu | null = null;
export function ustawHakZmianyKlubu(f: HakZmianyKlubu | null) { hak = f; }
export function poZmianieKlubu(s: StanGry, z: Zawodnik, klubId: string | null, typ: TypOferty | "powrot" | "rozwiazanie") { hak?.(s, z, klubId, typ); }
