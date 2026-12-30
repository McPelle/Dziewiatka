// DNA PIŁKI (PL7, decyzja gracza 30.12): każda piłka w grze jest inna i żadna nie wraca — jak ludzie. Wzór bazowy, barwy i marka wynikają
// z rozgrywek i umowy, a geny (skręt i fala wzoru, ustawienie, drugi motyw na tle, kolejność i odcień barw) z pary (rozgrywki, sezon).
// Cechy wybierane z list idą krokiem względnie pierwszym z ich długością (7 · 13 · 6 bez powtórki sąsiadów), a cechy ciągłe obrotem
// o liczbę niewymierną — ciąg, który nigdy nie trafia drugi raz w to samo miejsce, więc nie ma granicy lat. Czysty TypeScript.
export interface DnaPilki { /** rozgrywki (z klasą i podokręgiem) */ k: string; /** sezon albo rok edycji */ n: number; /** siła zmiany kształtu: 1 — nasz projekt, 0 — kształt ze zdjęcia prawdziwej piłki, zmienia się tylko tło i odcień */ sila: number }
export type W3 = [number, number, number];
export interface GenyPilki { os1: W3; skret: number; os2: W3; ampl: number; czest: number; faza: number; motyw: number; gest: number; kol: 1 | 2 | 3; moc: number; perm: [number, number, number]; odcien: [number, number, number]; prz: W3 }
export const MOTYWOW = 13;
const PERM: [number, number, number][] = [[1, 2, 3], [2, 1, 3], [1, 3, 2], [3, 1, 2], [2, 3, 1], [3, 2, 1]];
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
const NIEW = [0.6180339887498949, 0.41421356237309515, 0.7320508075688772, 0.23606797749978969, 0.6457513110645906, 0.3166247903553998, 0.605551275463989, 0.12310562561766059, 0.3588989435406736, 0.7958315233127191];
/** Gen ciągły nr `i` w 0..1: własny początek rozgrywek + rok · liczba niewymierna. */
const gen = (d: DnaPilki, i: number) => { const v = fnv(`dna|${i}|${d.k}`) / 4294967296 + (((d.n % 1e9) * NIEW[i % NIEW.length]) % 1); return v - Math.floor(v); };
const os = (a: number, b: number): W3 => { const y = 1 - 2 * a, r = Math.sqrt(Math.max(0, 1 - y * y)), f = b * Math.PI * 2; return [Math.cos(f) * r, y, Math.sin(f) * r]; };
const PAM = new Map<string, GenyPilki>();
export function genyPilki(d: DnaPilki): GenyPilki {
  const kl = `${d.k}|${d.n}|${d.sila}`, p = PAM.get(kl); if (p) return p;
  const h = fnv(`cechy|${d.k}`), n = Math.round(d.n), g = (i: number) => gen(d, i), zn = (v: number, a: number, b: number) => (v < 0.5 ? -1 : 1) * (a + (b - a) * Math.abs(v * 2 - 1));
  const o: GenyPilki = { os1: os(g(0), g(1)), skret: d.sila * zn(g(2), 0.25, 1.15), os2: os(g(3), g(4)), ampl: d.sila * (0.06 + 0.2 * g(5)), czest: 2 + 3.4 * g(6), faza: g(7) * Math.PI * 2,
    motyw: (h + n * 5) % MOTYWOW, gest: g(8), kol: (1 + ((h >>> 5) + n) % 3) as 1 | 2 | 3, moc: 0.5 + 0.4 * g(9), perm: d.sila ? PERM[((h >>> 9) + n * 5) % 6] : PERM[0],
    odcien: [g(5) - 0.5, g(8) - 0.5, g(2) - 0.5], prz: [g(3) * 40, g(6) * 40, g(1) * 40] };
  if (PAM.size > 500) PAM.clear(); PAM.set(kl, o); return o;
}
/** Podpis piłki do testów niepowtarzalności. */
export const podpisDna = (d: DnaPilki): string => { const g = genyPilki(d); return [g.motyw, g.kol, g.perm.join(""), ...[...g.os1, g.skret, ...g.os2, g.ampl, g.czest, g.faza, g.gest, g.moc].map((v) => v.toFixed(6))].join("|"); };
