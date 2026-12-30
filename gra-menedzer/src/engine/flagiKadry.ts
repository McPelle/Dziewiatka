// Flagi na meczach reprezentacji (2.2.0): na meczach Polski kibice klubów z całego kraju wieszają biało-czerwone płótna z nazwą klubu albo miasta — naraz różne miasta, także
// z niższych lig, za każdym meczem inny zestaw; płótna odczytane ze zdjęć mają pierwszeństwo, reszta to nazwy prawdziwych klubów i miast gry w układach z tych samych zdjęć.
// Zagranica: płótna ze zdjęć (Anglia, Niemcy, Austria), poza tym zwykłe flagi kraju bez napisów. Dane i źródła: data/flagiKadry.ts.
import { PLOTNA_KADRY, type PlotnoKadry } from "../data/flagiKadry";
import type { Flaga } from "./flagi";
import type { Klub } from "./types";
import { BARWY_KLUBOW } from "../data/barwy";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { ziarnoZ } from "./losuj";

const ziarno = (t: string) => { let a = ziarnoZ(t); return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const B = "#ffffff", R = "#d01c1f", C = "#111111";
function flaga(p: PlotnoKadry): Flaga {
  return { tekst: p.t, typ: "klub", kolory: [p.k[0], p.k[1] ?? p.k[0]], realna: true, wyglad: { u: p.u, k: p.k, st: "z", pr: p.pr, ...(p.n ? { n: p.n } : {}), ...(p.n2 ? { n2: p.n2 } : {}), ...(p.o ? { o: p.o } : {}), ...(p.g ? { g: p.g } : {}), ...(p.d ? { d: p.d } : {}), ...(p.font ? { font: p.font } : {}), ...(p.orzel ? { hp: p.orzel, sym: "herb", godlo: true } : {}) } };
}
/** Zwykła flaga kraju: całe płótno to flaga państwowa (ten sam plik co przy nazwie kadry). */
const zwykla = (pr: number): Flaga => ({ tekst: "", typ: "klub", kolory: [B, R], realna: true, wyglad: { u: "gladka", k: [B], st: "z", pr, hp: "F", sym: "herb" } });
/** Układy z galerii Armenia – Polska: nazwa na białym pasie, przez oba pasy z obwódką, z orłem, w dwóch wierszach na przemian i w dwóch wierszach czarno. */
function plotnoKlubu(k: Pick<Klub, "nazwa" | "miasto">, r: () => number): PlotnoKadry | null {
  const nazwa = k.nazwa.toUpperCase(), miasto = (k.miasto || "").toUpperCase(), q = r(), dwa = nazwa.includes(" ") && nazwa.length >= 7 && nazwa.length <= 22;
  if (dwa && q < 0.42) return { t: nazwa, k: [B, R], u: "pasy_poziom", pr: 1.8 + r() * 0.9, n: q < 0.26 ? R : C, n2: q < 0.26 ? B : C, z: "A" };
  if (dwa && q < 0.62 && nazwa.length <= 16) return { t: nazwa, k: [B, R], u: "pasy_poziom", pr: 3.2 + r(), n: C, o: B, z: "A" };
  if (!miasto || miasto.length < 3 || miasto.length > 18) return null;
  if (q < 0.76) return { t: miasto, k: [B, R], u: "pasy_poziom", pr: 3 + r() * 0.8, n: C, o: B, orzel: "L", z: "A" };
  return { t: miasto, k: [B, R], u: "pasy_poziom", pr: 1.9 + r() * 0.8, n: q < 0.9 ? C : R, z: "A" };
}
export interface OpcjeFlagKadry { /** kod FIFA */ kod: string; /** numer meczu kadry w karierze albo klucz meczu */ mecz: number | string; gosc?: boolean; /** hala 6–10, plaża 4–7, młodzież 5–9 */ rodzaj?: "stadion" | "hala" | "plaza" | "mlodziez"; kluby?: Pick<Klub, "nazwa" | "miasto" | "poziom">[] }
/** Ile płócien: na zdjęciu z Erywania widać ok. 25 (pełny płot sektora gości). */
const ILE: Record<string, [number, number]> = { stadion: [24, 34], hala: [6, 10], plaza: [4, 7], mlodziez: [5, 9] };
export function flagiKadry(o: OpcjeFlagKadry): Flaga[] {
  const r = ziarno(`flagiKadry:${o.kod}:${o.mecz}:${o.gosc ? 1 : 0}`), [a, b] = ILE[o.rodzaj ?? "stadion"], ile = a + Math.floor(r() * (b - a + 1)), wz = PLOTNA_KADRY[o.kod] ?? [];
  const tasuj = <T,>(l: T[]) => { const x = [...l]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  if (o.kod !== "POL") { // połowa zwykłych flag kraju, reszta płótna ze zdjęć
    const m = Math.max(3, Math.round(ile * 0.45)), n = tasuj(wz).slice(0, Math.max(1, m - 2)).map(flaga), z = Array.from({ length: Math.max(3, m - n.length) }, () => zwykla([1.5, 1.5, 1.6, 1.8, 2, 2.4][Math.floor(r() * 6)])); return tasuj([...n, ...z]);
  }
  const wyn = tasuj(wz).slice(0, Math.min(wz.length, Math.round(ile * 0.45))).map(flaga), juz = new Set(wyn.map((f) => f.tekst)), miasta = new Set<string>();
  const L = o.kluby ?? [], gora = L.filter((k) => k.poziom <= 4), dol = L.filter((k) => k.poziom >= 5 && k.poziom <= 8);
  /* kluby z całej Polski, które mają zorganizowanych kibiców (także spoza lig tej kariery) */ const kibice = L.length ? Object.keys(GRUPY_KIBICOW).filter((n) => BARWY_KLUBOW[n]).map((nazwa) => ({ nazwa, miasto: "", poziom: 5 })) : [];
  for (let i = 0; i < ile * 12 && wyn.length < ile; i++) {
    const q = r(), l = q < 0.4 || !dol.length ? gora : q < 0.75 ? kibice : dol, k = l[Math.floor(r() * l.length)]; if (!k || /\b(II|III|IV|U-?\d+)\b/.test(k.nazwa) || (k.miasto && miasta.has(k.miasto))) continue;
    const p = plotnoKlubu(k, r); if (!p || juz.has(p.t) || wz.some((x) => x.t.includes(p.t) || p.t.includes(x.t))) continue; juz.add(p.t); if (k.miasto) miasta.add(k.miasto); wyn.push(flaga(p));
  }
  return tasuj(wyn);
}
