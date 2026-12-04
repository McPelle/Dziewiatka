// Deterministyczne losowanie generatora żywego świata: ziarno = tekst (klub, sezon, kolejka, zawodnik, rodzaj).
// Bez Math.random — ten sam stan gry daje ten sam artykuł, tę samą godzinę meczu i ten sam wyjazd (zapis/wczytanie).

/** FNV-1a 32-bit z tekstu. */
export function hasz(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  return h >>> 0;
}
/** Generator liczb [0,1) z ziarna (mulberry32). */
export function losZ(ziarno: string | number): () => number {
  let a = (typeof ziarno === "number" ? ziarno : hasz(ziarno)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export type Los = () => number;
export const wez = <T>(r: Los, t: readonly T[]): T => t[Math.floor(r() * t.length) % t.length];
export const czy = (r: Los, p: number) => r() < p;
export const zakres = (r: Los, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
/** Wielka litera na początku zdania. */
export const zdanie = (t: string) => (t ? t[0].toUpperCase() + t.slice(1) : t);
/** „HH:MM” z minut od północy. */
export const hhmm = (min: number) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
