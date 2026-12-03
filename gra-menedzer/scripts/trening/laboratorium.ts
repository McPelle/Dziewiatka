// Laboratorium PRZED/PO generatora treningów: ten sam stan startowy, ta sama kadra, N tygodni samego treningu
// (dni kalendarza + tygodniowe dopełnienie jak w sezon.tydzien) — wariant A: dawny trening dzienny (1/3 tygodnia na dzień),
// wariant B: generator (mikrocykl, frekwencja, ćwiczenia, urazy na sesję). Porównanie przyrostu OVR wg wieku, urazów
// treningowych i frekwencji. Rozwój wg wieku NIE może się rozjechać (różnica w granicach szumu).
//   npx tsx scripts/trening/laboratorium.ts                    → szczeble 1,3,5,7,8 × 3 kluby × 30 tygodni
//   npx tsx scripts/trening/laboratorium.ts --tygodnie 52 --kluby 4 --poziom 1,2,3,4,5,6,7,8
import { kontekstTreningu, rozpocznijKariere, rozwojTreningowy, treningiMoje } from "../../src/engine/sezon"; // najpierw sezon (kolejność modułów)
import { nowaGra } from "../../src/engine/swiat";
import { planTygodnia } from "../../src/engine/dzien";
import { ileKolejek } from "../../src/engine/sezon";
import { dzienTreningowy } from "../../src/engine/generatorTreningu/rozliczenie";
import { generujDzien } from "../../src/engine/generatorTreningu/plan";
import { KALIBRACJA } from "../../src/engine/kalibracja";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] ?? "1" : undefined; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const out = (t: string) => process.stdout.write(t + "\n");
const ziarno = (z: number) => { let a = z; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
ziarno(777);

const TYG = Number(arg("--tygodnie") ?? "30");
const KLUBY = Number(arg("--kluby") ?? "3");
const POZIOMY = (arg("--poziom") ?? "1,3,5,7,8").split(",").map(Number);
const PASMA: [number, number][] = [[16, 19], [20, 22], [23, 26], [27, 29], [30, 32], [33, 45]];

const baza = cisza(() => nowaGra("Laboratorium"));
interface Wynik { dOvr: Map<string, number[]>; urazy: number; zawTyg: number; obecni: number; zdrowi: number; dniUrazow: number }

function przebieg(poziom: number, nr: number, gen: boolean): Wynik {
  const s: StanGry = structuredClone(baza);
  const liga = s.ligi[poziom - 1];
  cisza(() => { rozpocznijKariere(s, liga.kluby[nr % liga.kluby.length]); s.okres = undefined; });
  ziarno(1000 + poziom * 31 + nr);
  const k = s.kluby[s.mojKlub];
  const kadra = () => k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const start = new Map(kadra().map((z) => [z.id, { u: z.umiej, wiek: z.wiek, br: z.poz === "BR" }]));
  for (const z of kadra()) { z.uraz = undefined; z.kontuzja = 0; }
  const w: Wynik = { dOvr: new Map(), urazy: 0, zawTyg: 0, obecni: 0, zdrowi: 0, dniUrazow: 0 };
  const n = ileKolejek(s);
  cisza(() => {
    for (let t = 0; t < TYG; t++) {
      s.kolejka = 2 + (t % Math.max(1, n - 3)); s.treningiDni = 0;
      const tydz = planTygodnia(s);
      for (const d of tydz) {
        if (d.typ !== "trening") continue;
        s.dzien = d.idx;
        if (gen) {
          const plan = generujDzien(s, d, tydz);
          if (plan.sesje.length) { w.obecni += plan.obecni.length; w.zdrowi += plan.obecni.length + plan.nieobecni.length; }
          const przed = new Set(kadra().filter((z) => z.kontuzja > 0).map((z) => z.id));
          dzienTreningowy(s, d, tydz);
          for (const z of kadra()) if (z.kontuzja > 0 && !przed.has(z.id)) { w.urazy++; w.dniUrazow += z.uraz ? z.uraz.do - z.uraz.od : 7; }
        } else {
          const przed = new Set(kadra().filter((z) => z.kontuzja > 0).map((z) => z.id));
          for (const z of kadra()) if (z.kontuzja === 0) rozwojTreningowy(s, z, 1 / 3, kontekstTreningu(s, z), () => {});
          s.treningiDni = (s.treningiDni ?? 0) + 1;
          for (const z of kadra()) if (z.kontuzja > 0 && !przed.has(z.id)) { w.urazy++; w.dniUrazow += z.kontuzja * 7; }
        }
      }
      // tygodniowe dopełnienie (jak sezon.tydzien)
      const frac = Math.max(0, 1 - (s.treningiDni ?? 0) / 3);
      if (frac > 0) for (const z of kadra()) if (z.kontuzja === 0) rozwojTreningowy(s, z, frac, kontekstTreningu(s, z), () => {});
      w.zawTyg += kadra().length;
      for (const z of kadra()) { z.uraz = undefined; z.kontuzja = 0; z.kondycja = 90; } // laboratorium: wszyscy wracają (mierzymy tylko trening)
    }
  });
  for (const z of kadra()) {
    const p = start.get(z.id); if (!p) continue;
    const pas = PASMA.find(([a, b]) => p.wiek >= a && p.wiek <= b); if (!pas) continue;
    const kl = `${pas[0]}–${pas[1]}${p.br && p.wiek >= 30 ? " BR" : ""}`;
    (w.dOvr.get(kl) ?? w.dOvr.set(kl, []).get(kl)!).push((z.umiej - p.u) * 52 / TYG);
  }
  return w;
}

const sr = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : NaN);
const f2 = (x: number) => (Number.isFinite(x) ? (x >= 0 ? "+" : "") + x.toFixed(2) : "  —  ");
out(`Laboratorium treningu: ${TYG} tygodni × ${KLUBY} kluby na szczebel · przyrost OVR przeliczony na rok (52 tyg.) · A = dawny trening dzienny, B = generator`);
const globA = new Map<string, number[]>(), globB = new Map<string, number[]>();
for (const p of POZIOMY) {
  const A: Wynik[] = [], B: Wynik[] = [];
  for (let i = 0; i < KLUBY; i++) { A.push(przebieg(p, i * 3 + 1, false)); B.push(przebieg(p, i * 3 + 1, true)); }
  const s0 = structuredClone(baza); cisza(() => rozpocznijKariere(s0, s0.ligi[p - 1].kluby[1]));
  const freq = treningiMoje(s0);
  const zb = (W: Wynik[], g: Map<string, number[]>) => { const m = new Map<string, number[]>(); for (const w of W) for (const [k, v] of w.dOvr) { (m.get(k) ?? m.set(k, []).get(k)!).push(...v); (g.get(k) ?? g.set(k, []).get(k)!).push(...v); } return m; };
  const mA = zb(A, globA), mB = zb(B, globB);
  const urA = A.reduce((a, w) => a + w.urazy, 0), urB = B.reduce((a, w) => a + w.urazy, 0), zt = A.reduce((a, w) => a + w.zawTyg, 0);
  const dB = B.reduce((a, w) => a + w.dniUrazow, 0);
  const frek = B.reduce((a, w) => a + w.obecni, 0) / Math.max(1, B.reduce((a, w) => a + w.zdrowi, 0));
  out(`\n— poziom ${p} (${s0.ligi[p - 1].nazwa}) · treningów/tydz. ${freq} · frekwencja (B) ${Math.round(frek * 100)}%`);
  out(`  urazy treningowe na 100 zawodnikotygodni: A ${(100 * urA / zt).toFixed(2)} · B ${(100 * urB / zt).toFixed(2)} · cel (AI, kalibracja ${KALIBRACJA.urazy.treningAINaSesje}×${freq}) ≈ ${(100 * KALIBRACJA.urazy.treningAINaSesje * freq).toFixed(2)} · śr. przerwa B ${urB ? Math.round(dB / urB) : 0} dni`);
  for (const k of [...new Set([...mA.keys(), ...mB.keys()])].sort()) out(`  wiek ${k.padEnd(8)} n=${String(mA.get(k)?.length ?? 0).padStart(3)}  A ${f2(sr(mA.get(k) ?? []))}  B ${f2(sr(mB.get(k) ?? []))}  Δ ${f2(sr(mB.get(k) ?? []) - sr(mA.get(k) ?? []))}`);
}
out(`\n══ RAZEM (wszystkie szczeble)`);
for (const k of [...globA.keys()].sort()) { const a = sr(globA.get(k)!), b = sr(globB.get(k) ?? []); out(`  wiek ${k.padEnd(8)} n=${String(globA.get(k)!.length).padStart(4)}  A ${f2(a)}  B ${f2(b)}  Δ ${f2(b - a)}  (${Number.isFinite(a) && Math.abs(a) > 0.05 ? `${Math.round(100 * (b - a) / Math.abs(a))}%` : "—"})`); }
