// Spiker stadionowy (2.1.18) — napisy spikera z osobnym przełącznikiem (niezależnym od napisów komentarza). Zapis: localStorage.
const KLUCZ = "dz_napisy_spikera";
const LS = (k: string) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch { return null; } };
const sluchacze = new Set<() => void>();
export const subskrybujSpikera = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };
/** Domyślnie włączone. */
export const napisySpikera = () => LS(KLUCZ) !== "0";
export function ustawNapisySpikera(w: boolean) { try { localStorage.setItem(KLUCZ, w ? "1" : "0"); } catch { /* */ } sluchacze.forEach((f) => { try { f(); } catch { /* */ } }); }
// S7: polskie tłumaczenie napisów spikera za granicą — osobny przełącznik (domyślnie włączony); wyłączony — napisy w oryginale.
const KLUCZ_PL = "dz_napisy_spikera_pl";
export const tlumaczenieSpikera = () => LS(KLUCZ_PL) !== "0";
export function ustawTlumaczenieSpikera(w: boolean) { try { localStorage.setItem(KLUCZ_PL, w ? "1" : "0"); } catch { /* */ } sluchacze.forEach((f) => { try { f(); } catch { /* */ } }); }
