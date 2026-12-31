// Ustawienia komentarza meczu 3D (łatka 1.8) — mały moduł bez DOM (ekran ustawień, przycisk w meczu, widok 3D).
// 2.3.0 (życzenie gracza): komentatorów słychać, a ich słów nie ma na ekranie. Jeden przełącznik: głos albo wyłączony.
// Dawne wybory „napisy” i „głos + napisy” działają jak głos.

export type TrybKomentarza = "glos" | "wyl";
const KLUCZ = "dz_komentarz3d", KLUCZ_TEMPO = "dz_komentarz3d_tempo";
const LS = (k: string) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch { return null; } };
const zapisz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const sluchacze = new Set<() => void>();
export const subskrybujKomentarz = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };

export function trybKomentarza(): TrybKomentarza { return LS(KLUCZ) === "wyl" ? "wyl" : "glos"; }
export function ustawTrybKomentarza(t: TrybKomentarza) { zapisz(KLUCZ, t); sluchacze.forEach((f) => { try { f(); } catch { /* */ } }); }
export const komentarzGlos = (t = trybKomentarza()) => t === "glos";
/** Tempo mowy wybrane przez gracza (0,8–1,3). */
export const tempoKomentarza = () => { const v = Number(LS(KLUCZ_TEMPO)); return v >= 0.8 && v <= 1.3 ? v : 1; };
export function ustawTempoKomentarza(v: number) { zapisz(KLUCZ_TEMPO, String(Math.max(0.8, Math.min(1.3, v)))); sluchacze.forEach((f) => f()); }
export const NAZWY_TRYBOW: [TrybKomentarza, string][] = [["glos", "Włączony"], ["wyl", "Wyłączony"]];
