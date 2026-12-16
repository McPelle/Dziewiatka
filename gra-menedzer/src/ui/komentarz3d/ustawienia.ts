// Ustawienia komentarza meczu 3D (łatka 1.8) — mały moduł bez DOM (ekran ustawień, przycisk w meczu, widok 3D).
// DOMYŚLNIE NAPISY. Uzasadnienie: polski głos syntetyczny przeglądarki bywa bardzo różny — na wielu telefonach z Androidem
// i na Windowsie bez głosów „Natural” to płaski automat (stara Paulina SAPI, podstawowa Zosia na iOS), bez emocji, z
// opóźnieniem startu 0,3–1 s i błędami akcentu w nazwiskach. Zły lektor psuje mecz bardziej niż jego brak, a napis
// trafia w punkt (pojawia się w tej samej klatce co strzał), nie zagłusza trybun i nie wymaga słuchawek w autobusie.
// Gracz z dobrym głosem (Edge „Natural”, Safari z głosem „ulepszonym”, pobrane „Głosy gry”) włącza głos jednym dotknięciem.

export type TrybKomentarza = "napisy" | "glos" | "oba" | "wyl";
const KLUCZ = "dz_komentarz3d", KLUCZ_TEMPO = "dz_komentarz3d_tempo";
const LS = (k: string) => { try { return typeof localStorage !== "undefined" ? localStorage.getItem(k) : null; } catch { return null; } };
const zapisz = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* */ } };
const sluchacze = new Set<() => void>();
export const subskrybujKomentarz = (f: () => void) => { sluchacze.add(f); return () => { sluchacze.delete(f); }; };

export function trybKomentarza(): TrybKomentarza { const v = LS(KLUCZ); return v === "glos" || v === "oba" || v === "wyl" || v === "napisy" ? v : "napisy"; }
export function ustawTrybKomentarza(t: TrybKomentarza) { zapisz(KLUCZ, t); sluchacze.forEach((f) => { try { f(); } catch { /* */ } }); }
export const komentarzNapisy = (t = trybKomentarza()) => t === "napisy" || t === "oba";
export const komentarzGlos = (t = trybKomentarza()) => t === "glos" || t === "oba";
/** Tempo mowy wybrane przez gracza (0,8–1,3). */
export const tempoKomentarza = () => { const v = Number(LS(KLUCZ_TEMPO)); return v >= 0.8 && v <= 1.3 ? v : 1; };
export function ustawTempoKomentarza(v: number) { zapisz(KLUCZ_TEMPO, String(Math.max(0.8, Math.min(1.3, v)))); sluchacze.forEach((f) => f()); }
export const NAZWY_TRYBOW: [TrybKomentarza, string][] = [["napisy", "Napisy"], ["glos", "Głos"], ["oba", "Głos + napisy"], ["wyl", "Wyłączony"]];
