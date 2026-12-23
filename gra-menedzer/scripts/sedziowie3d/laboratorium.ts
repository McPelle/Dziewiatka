// Laboratorium sesji 6 (obszar D): dystans zespołu sędziowskiego w 90 minutach na sekwencjach szybkiego silnika (mecze na żywo).
// Uruchom: npx tsx scripts/sedziowie3d/laboratorium.ts [--mecze 6] [--poziom 1]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijMeczNaZywo, krokMinuty, type PunktAkcji } from "../../src/engine/meczNaZywo";
import { symulujDystans, zespolSedziowski3D } from "../../src/engine/aiSedziow3d";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const MECZE = +arg("mecze", "6"), POZIOMY = arg("poziom", "1,4,9").split(",").map(Number);
ustawZiarno(606);
const s = nowaGra("Laboratorium Sędziów", SCIEZKI[0]);
if (!s.mojKlub) s.mojKlub = s.ligi[0].kluby[s.ligi[0].kluby.length - 1];
for (const poz of POZIOMY) {
  const l = s.ligi.find((x) => x.poziom === poz); if (!l) continue;
  const acc: Record<string, number[]> = {}; const hir: Record<string, number[]> = {}; const odl: number[] = []; const pas: number[] = [];
  for (let k = 0; k < MECZE; k++) {
    const a = l.kluby[(2 * k) % l.kluby.length], b = l.kluby[(2 * k + 1) % l.kluby.length];
    const m = rozpocznijMeczNaZywo(s, a, b); m.tlo = true;
    const min: PunktAkcji[][] = []; let n = 0;
    while (!m.koniec && n++ < 130) { krokMinuty(s, m); min.push([...m.sekwencja]); }
    const z = zespolSedziowski3D(s, m);
    const w = symulujDystans(min.slice(0, 94), z, { ziarno: `lab|${poz}|${k}` });
    for (const [id, v] of Object.entries(w.km)) (acc[id] ??= []).push(v);
    for (const [id, v] of Object.entries(w.hir)) (hir[id] ??= []).push(v);
    odl.push(w.srOdlPilki); pas.push(w.wPasmie);
  }
  const sr = (x: number[]) => (x.reduce((p, q) => p + q, 0) / x.length).toFixed(2);
  console.log(`poziom ${poz}: ` + Object.keys(acc).map((id) => `${id} ${sr(acc[id])} km (HIR ${sr(hir[id] ?? [0])})`).join(" · ") + ` · śr. odl. sędziego od piłki ${sr(odl)} m · w paśmie 5–30 m ${(+sr(pas) * 100).toFixed(0)}%`);
}
