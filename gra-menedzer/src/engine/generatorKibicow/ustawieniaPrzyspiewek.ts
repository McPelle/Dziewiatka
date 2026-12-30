// Wulgarne przyśpiewki — przełącznik gracza (decyzja 29.12; domyślnie włączone). Wspólny dla obu karier; zapis: localStorage.
// Nie zmienia losowości meczu: dobór przyśpiewki ma własny strumień (Los.pod), więc wynik jest ten sam przy obu ustawieniach.
const KLUCZ = "dz_przyspiewki_wulgarne";
const sluchacze = new Set<() => void>();
export const subskrybujPrzyspiewki = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };
export function wulgarnePrzyspiewki(): boolean { try { return typeof localStorage === "undefined" || localStorage.getItem(KLUCZ) !== "0"; } catch { return true; } }
export function ustawWulgarnePrzyspiewki(w: boolean) { try { localStorage.setItem(KLUCZ, w ? "1" : "0"); } catch { /* */ } sluchacze.forEach((f) => { try { f(); } catch { /* */ } }); }
