import "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import * as N from "../../src/engine/derby";
import * as NS from "../../src/engine/generatorPogody/szum";
import * as SS from "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/wydajnosc/baza_gra/src/engine/generatorPogody/szum";
const S0 = require("/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad/wydajnosc/baza_gra/src/engine/derby");
let roz = 0, n = 0, d = 0;
for (const sc of [SCIEZKI[0], SCIEZKI.find(x=>x.id==="slaskie-b-bytom")!, SCIEZKI[SCIEZKI.length-2]]) {
  const s = nowaGra("T", sc); const ids = Object.keys(s.kluby);
  (s as any).relacjeDyn = [{ a: s.kluby[ids[0]].nazwa, b: s.kluby[ids[1]].nazwa, typ: "kosa", od: 1 }];
  for (const a of ids) for (const b of ids) { if (a===b) continue; n++;
    const x = N.jestDerby(s, a, b), y = S0.jestDerby(s, a, b); if (x) d++; if (x !== y) { roz++; if (roz < 5) console.log("D", x, y); }
    const p = N.jestPrzyjazn(s, a, b), q = S0.jestPrzyjazn(s, a, b); if (p !== q) { roz++; if (roz < 5) console.log("P", p, q); } }
}
let rs = 0;
for (let z = 1; z < 4; z++) for (let k = 0; k < 30; k++) for (let t = 0; t < 400; t += 0.7) { if (NS.proces(z*977, k*7919+3, t, 2.3 + k % 5) !== SS.proces(z*977, k*7919+3, t, 2.3 + k % 5)) rs++; if (NS.gauss(z, k, t|0, 5) !== SS.gauss(z, k, t|0, 5)) rs++; if (NS.u01(z, k, t|0) !== SS.u01(z, k, t|0)) rs++; }
for (let t = 400; t > 0; t -= 3) if (NS.procesRegionalny(5, 2, t, 4, 50.1, 19.9) !== SS.procesRegionalny(5, 2, t, 4, 50.1, 19.9)) rs++;
console.log(JSON.stringify({ par: n, derby: d, roznice_derby: roz, roznice_szum: rs }));
