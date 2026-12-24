// Audyt WYCHOWANKÓW w kadrach (sesja 5, 2.1.20): odsetek wychowanków w kadrach Ekstraklasy i I ligi przez N sezonów.
//   npx tsx scripts/audyt-szkolenia/wychowankowie.ts [--sezony 10] [--ziarno 2026] [--json plik]
// Wychowanek klubu: z.wychowanek === nazwa klubu — reguła silnika R015 (sezon.ts, nowySezon: 3 pełne sezony w klubie między 15.
// a 21. rokiem życia; ta sama definicja co UEFA „club-trained” i CIES). NIE „pierwszy etap kariery w klubie”: rekruci AI
// (sezon.ts: rekrutAI — nowy zawodnik bez historii) mają pierwszy etap w klubie, który ich dobrał, choć nie są wychowankami
// (pierwszy pomiar tak liczony: 20% → 54% w 10 sezonów — artefakt miary; raportowany obok jako „pierwszy klub”).
// Odniesienie (MODEL pasma, nie przepis): CIES Football Observatory — club-trained = ≥ 3 lata w klubie w wieku 15–21;
// średnia europejska ok. 13% MINUT (udział w KADRZE zwykle wyższy). Pasmo gry dla kadry: 8–25%. Korekta tylko poza pasmem.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const PASMO: [number, number] = [0.08, 0.25];

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt wychowanków", SCIEZKI.find((x) => x.id === "krakow-i")!);
rozpocznijKariere(s, [...s.ligi[3].kluby].sort()[0]); // gracz w III lidze — Ekstraklasa i I liga to kluby AI
const pomiar = (poziom: number) => {
  let w = 0, n = 0, pk = 0; const kluby: number[] = [];
  for (const id of s.ligi[poziom - 1].kluby) { const k = s.kluby[id]; if (!k || k.rezerwaDla) continue; let wk = 0;
    for (const zid of k.zawodnicy) { const z = s.zawodnicy[zid]; if (!z) continue; n++; if (z.wychowanek === k.nazwa || z.wychowanek === k.id) { w++; wk++; } else if (z.kariera?.[0]?.klub === k.nazwa) pk++; }
    kluby.push(wk / Math.max(1, k.zawodnicy.length)); }
  kluby.sort((a, b) => a - b);
  return { udzial: w / Math.max(1, n), pierwszy: (w + pk) / Math.max(1, n), mediana: kluby[Math.floor(kluby.length / 2)] ?? 0, min: kluby[0] ?? 0, max: kluby.at(-1) ?? 0 };
};
const przebieg: { sezon: number; ek: ReturnType<typeof pomiar>; l1: ReturnType<typeof pomiar> }[] = [];
for (let sez = 0; sez <= SEZONY; sez++) {
  przebieg.push({ sezon: s.sezon, ek: pomiar(1), l1: pomiar(2) });
  const p = przebieg.at(-1)!;
  log(`  s${p.sezon}: Ekstraklasa ${(p.ek.udzial * 100).toFixed(1)}% (mediana klubu ${(p.ek.mediana * 100).toFixed(0)}%, ${(p.ek.min * 100).toFixed(0)}–${(p.ek.max * 100).toFixed(0)}%) | I liga ${(p.l1.udzial * 100).toFixed(1)}% | (pierwszy klub: Ekstraklasa ${(p.ek.pierwszy * 100).toFixed(0)}%)`);
  if (sez === SEZONY) break;
  let d = 0; while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
}
const koniec = przebieg.at(-1)!, sr = przebieg.reduce((a, p) => a + p.ek.udzial, 0) / przebieg.length;
const wPasmie = (x: number) => x >= PASMO[0] && x <= PASMO[1];
log(`${wPasmie(sr) && wPasmie(koniec.ek.udzial) ? "✓" : "✗"} W1 Ekstraklasa w paśmie ${PASMO.map((x) => x * 100 + "%").join("–")}: średnio ${(sr * 100).toFixed(1)}%, po ${SEZONY} sezonach ${(koniec.ek.udzial * 100).toFixed(1)}%`);
const trend = koniec.ek.udzial - przebieg[0].ek.udzial;
log(`${Math.abs(trend) <= 0.08 ? "✓" : "✗"} W2 brak dryfu (|zmiana| ≤ 8 pp przez ${SEZONY} sezonów): ${(trend * 100 >= 0 ? "+" : "") + (trend * 100).toFixed(1)} pp`);
const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify(przebieg, null, 1));
