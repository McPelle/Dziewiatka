// Taktyka (wersja w budowie) — rejestracja własnych formacji i migracja ustawień.
import type { StanGry } from "./types";
/** Rejestruje własne formacje gracza w mapach FORMACJE / FORMACJE_SLOTY (po wczytaniu gry). */
export function zarejestrujFormacjeWlasne(_s: StanGry): void { /* w budowie */ }
/** Migracja taktyki ze starych zapisów. */
export function migrujTaktyke(s: StanGry): void { zarejestrujFormacjeWlasne(s); }
