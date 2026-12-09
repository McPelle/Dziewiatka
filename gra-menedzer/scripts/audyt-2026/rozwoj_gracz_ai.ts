// Diagnostyka (audyt r7): npx tsx scripts/audyt-2026/rozwoj_gracz_ai.ts [poziomy=1,2,4,9] [ziarna=2026,7] — sezon samym „Dalej”.
// Przyrost siły (top 11 umiej) i średniego umiej tych samych zawodników: klub gracza (bez decyzji) vs kluby AI tej ligi.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, silaKlubu } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
const poziomy = (process.argv[2] ?? "1,2,4,9").split(",").map(Number); const ziarna = (process.argv[3] ?? "2026,7").split(",").map(Number);
console.warn = () => {}; const log = console.log; console.log = () => {};
for (const p of poziomy) for (const zr of ziarna) {
  ustawZiarno(zr);
  const s = nowaGra("Pomiar", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const liga = s.ligi[p - 1]; const id = [...liga.kluby].sort()[zr % liga.kluby.length]; rozpocznijKariere(s, id);
  const start = new Map<string, number>(); const um0 = new Map<string, number>();
  for (const k of liga.kluby) { start.set(k, silaKlubu(s, k)); for (const z of s.kluby[k].zawodnicy) um0.set(z, s.zawodnicy[z].umiej); }
  let d = 0; while (!s.koniecSezonu && d < 400 && !s.zwolniony) { dalejDzien(s); d++; }
  const dSily = (k: string) => silaKlubu(s, k) - start.get(k)!;
  const dTych = (k: string) => { const ids = s.kluby[k].zawodnicy.filter((z) => um0.has(z)).map((z) => s.zawodnicy[z]).sort((a, b) => um0.get(b.id)! - um0.get(a.id)!).slice(0, 14); return ids.reduce((a, z) => a + z.umiej - um0.get(z.id)!, 0) / Math.max(1, ids.length); };
  const ai = liga.kluby.filter((k) => k !== id);
  const sr = (f: (k: string) => number) => ai.reduce((a, k) => a + f(k), 0) / ai.length;
  log(`poziom ${p} ziarno ${zr} ${s.kluby[id].nazwa}${s.zwolniony ? " (zwolniony)" : ""}: Δsiła gracz ${dSily(id).toFixed(2)} vs AI ${sr(dSily).toFixed(2)} | Δumiej tych samych (top14) gracz ${dTych(id).toFixed(2)} vs AI ${sr(dTych).toFixed(2)}`);
}
