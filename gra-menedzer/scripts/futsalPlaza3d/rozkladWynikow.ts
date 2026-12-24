// 2.1.24 (rozkład wyników futsalu): rozkład różnicy bramek w ligach hali i plaży — gra vs prawdziwe wyniki.
// Dane: scripts/futsalPlaza3d/daneWynikowFE.json — oficjalne terminarze fazy zasadniczej Futsal Ekstraklasy z wynikami
// (futsalekstraklasa.pl/terminarz/sezonRRRRRRRR, Futsal Ekstraklasa sp. z o.o.; 2023/24, 2024/25, 2025/26, 2026/27 do 24.12.2026).
// Luki: I/II/III liga futsalu i plaża — brak dostępnych oficjalnych wyników (pzpn.pl, laczynaspilka.pl — 403); dla nich tylko statystyki gry (MODEL).
// Tłumienie różnicy sił: ROZNICA_SIL_FP w src/engine/futsalPlaza/liga.ts (2.1.24). Funkcje statWynikow/daneFE — także test w sekcji 100 testera parytetu.
// Gra: ligi kolejnych sezonów (FP.ligaFP + FP.symulujMecz) na świeżym świecie; świat nie jest grany.
// Uruchomienie: npx tsx scripts/futsalPlaza3d/rozkladWynikow.ts [--sezony N] (domyślnie 10).
import * as fs from "fs";
import * as path from "path";

export type StatW = { n: number; gole: number; remisy: number; roz: number[]; ge8: number; ge10: number; ge12: number; ge15: number; max: number; maxWynik: string };
/** Statystyki listy wyników [ga, gb]: średnia goli, odsetek remisów, rozkład |różnicy| 0–7, odsetki ≥8, ≥10, ≥12, ≥15, maksimum. */
export function statWynikow(w: [number, number][]): StatW {
  const n = w.length; const roz = Array(8).fill(0); let g = 0, rem = 0, ge8 = 0, ge10 = 0, ge12 = 0, ge15 = 0, max = -1, maxWynik = "";
  for (const [a, b] of w) { g += a + b; const d = Math.abs(a - b); if (d === 0) rem++; if (d < 8) roz[d]++; if (d >= 8) ge8++; if (d >= 10) ge10++; if (d >= 12) ge12++; if (d >= 15) ge15++; if (d > max) { max = d; maxWynik = `${a}:${b}`; } }
  return { n, gole: g / Math.max(1, n), remisy: rem / Math.max(1, n), roz: roz.map((x) => x / Math.max(1, n)), ge8: ge8 / Math.max(1, n), ge10: ge10 / Math.max(1, n), ge12: ge12 / Math.max(1, n), ge15: ge15 / Math.max(1, n), max, maxWynik };
}
export function daneFE(): Record<string, [number, number][]> {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, "daneWynikowFE.json"), "utf8"));
  return Object.fromEntries(Object.entries(j.sezony as Record<string, [string, string, number, number][]>).map(([k, v]) => [k, v.map((m) => [m[2], m[3]] as [number, number])]));
}
const pr = (x: number) => (x * 100).toFixed(1).padStart(5) + "%";
export const wiersz = (nazwa: string, s: StatW) => `${nazwa.padEnd(22)} | ${String(s.n).padStart(5)} | ${s.gole.toFixed(2)} | ${pr(s.remisy)} | ${s.roz.map(pr).join(" ")} | ${pr(s.ge8)} | ${pr(s.ge10)} | ${pr(s.ge12)} | ${pr(s.ge15)} | ${String(s.max).padStart(3)} (${s.maxWynik})`;
export const NAGLOWEK = `${"liga".padEnd(22)} |     n | gole | remisy |     |r|=0     1      2      3      4      5      6      7 |    ≥8 |   ≥10 |   ≥12 |   ≥15 | maks`;

if (require.main === module) (async () => {
  const { ustawZiarno } = await import("../testy-gry/srodowisko"); const { nowaGra } = await import("../../src/engine/swiat"); const FP = await import("../../src/engine/futsalPlaza");
  const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : d; }; const NS = arg("--sezony", 10);
  ustawZiarno(2026); const s: any = nowaGra("Rozk"); delete s.futsalPlaza;
  console.log("DANE — Futsal Ekstraklasa, faza zasadnicza (futsalekstraklasa.pl):"); console.log(NAGLOWEK);
  const D = daneFE(); for (const [k, v] of Object.entries(D)) console.log(wiersz(`FE ${k}`, statWynikow(v)));
  console.log(wiersz("FE razem", statWynikow(Object.values(D).flat())));
  const LIGI: [string, string | undefined][] = [["fEkstra", undefined], ["fI", "mazowieckie"], ["fI", "śląskie"], ["fII", "mazowieckie"], ["fII", "pomorskie"], ["fZPN", "mazowieckie"], ["fZPN", "śląskie"], ["pEkstra", undefined], ["pI", undefined]];
  console.log(`\nGRA — ${NS} sezonów (2026–${2025 + NS}), siły drużyn [min–maks]:`); console.log(NAGLOWEK);
  const grupy: Record<string, [number, number][]> = {}; const sily: Record<string, number[]> = {};
  for (const [kod, woj] of LIGI) for (let sez = 2026; sez < 2026 + NS; sez++) {
    const L = FP.ligaFP(s, kod, kod.startsWith("p") ? sez + 1 : sez, woj);
    L.wyniki = L.terminarz.map((k: any, ki: number) => k.map(([a, b]: [number, number]) => FP.symulujMecz(s, L, ki, a, b)));
    (grupy[kod] ??= []).push(...L.wyniki.flat().map((m: any) => [m.ga, m.gb] as [number, number])); (sily[kod] ??= []).push(...L.druzyny.map((d: any) => d.sila));
  }
  for (const [k, w] of Object.entries(grupy)) console.log(wiersz(`${k} [${Math.min(...sily[k])}–${Math.max(...sily[k])}]`, statWynikow(w)));
})();
