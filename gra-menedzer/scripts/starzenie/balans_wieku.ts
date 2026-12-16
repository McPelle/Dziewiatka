// Balans wieku po zmianie spadku wiekowego (2.0.0, engine/spadekWiekowy): kilka sezonów samym „Dalej” w świecie menedżera
// i rozkład wieku podstawowych jedenastek (11 najlepszych w klubie) na szczeblach Ekstraklasa / I liga / IV liga / okręgówka–C.
// Widełki (realia polskich lig 2015–2025, Transfermarkt — średni wiek podstawowego składu Ekstraklasy ok. 26,5–28,
// 33+ l. ok. 8–12%, 35+ l. ok. 2–4%): Ekstraklasa średnia 25,5–29,5, 33+ ≤ 15%, 35+ ≤ 6% w każdym sezonie.
// Niższe ligi: weterani (36+) mają grać — w IV lidze pojedynczy, w klasach A–C wyraźnie więcej.
//   npx tsx scripts/starzenie/balans_wieku.ts [--sezony 3] [--ziarno 2026]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZ = Number(arg("--sezony", "3")); const ZR = Number(arg("--ziarno", "2026"));
const log = console.log; console.log = () => {}; console.warn = () => {};
ustawZiarno(ZR);
const s: StanGry = nowaGra("Balans", SCIEZKI.find((x) => x.id === "krakow-i")!);
rozpocznijKariere(s, [...s.ligi[s.ligi.length - 1].kluby].sort()[0]);
const bledy: string[] = [];
const grupy: [string, (p: number) => boolean][] = [["Ekstraklasa", (p) => p === 1], ["I liga", (p) => p === 2], ["IV liga", (p) => p === 5], ["okręgówka–C", (p) => p >= 6]];
function pomiar(et: string) {
  for (const [n, f] of grupy) {
    const w: number[] = []; const ovr36: number[] = [];
    for (const l of s.ligi.filter((x) => f(x.poziom))) for (const id of l.kluby) {
      const k = s.kluby[id]; if (!k || k.rezerwaDla) continue;
      const xi = k.zawodnicy.map((x) => s.zawodnicy[x]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 11);
      for (const z of xi) { w.push(z.wiek); if (z.wiek >= 36) ovr36.push(z.umiej); }
    }
    const sr = w.reduce((a, x) => a + x, 0) / Math.max(1, w.length), p33 = w.filter((x) => x >= 33).length / Math.max(1, w.length), p35 = w.filter((x) => x >= 35).length / Math.max(1, w.length);
    const st40 = w.filter((x) => x >= 40).length;
    log(`${et} · ${n.padEnd(12)} n=${String(w.length).padStart(5)} śr. ${sr.toFixed(1)} l. · 33+ ${(p33 * 100).toFixed(1)}% · 35+ ${(p35 * 100).toFixed(1)}% · 40+ ${st40} · max ${Math.max(...w)}`);
    if (n === "Ekstraklasa" && et.startsWith("sezon")) { // start = świat z generatora (punkt odniesienia), widełki dla sezonów symulacji
      if (!(sr >= 25.5 && sr <= 29.5)) bledy.push(`${et}: Ekstraklasa średni wiek XI ${sr.toFixed(1)} poza 25,5–29,5`);
      if (p33 > 0.15) bledy.push(`${et}: Ekstraklasa 33+ ${(p33 * 100).toFixed(1)}% > 15%`);
      if (p35 > 0.06) bledy.push(`${et}: Ekstraklasa 35+ ${(p35 * 100).toFixed(1)}% > 6%`);
    }
  }
}
pomiar("start   ");
for (let sez = 1; sez <= SEZ; sez++) {
  let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
  pomiar(`sezon +${sez}`);
}
for (const b of bledy) log(`✗ ${b}`);
log(bledy.length ? `BŁĘDY: ${bledy.length}` : "OK — rozkład wieku podstawowych składów realny");
process.exit(bledy.length ? 1 : 0);
