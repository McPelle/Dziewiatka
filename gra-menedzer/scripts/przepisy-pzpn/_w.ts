import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
console.log=()=>{};
for (const sc of SCIEZKI.filter((x,i)=>/^Podkarpackie/.test(x.nazwa)||i<3)) { const s = nowaGra("T", sc); rozpocznijKariere(s, s.ligi[s.ligi.length-1].kluby[0]); process.stdout.write(`${sc.nazwa}: ligi ${s.ligi.length} wymiana ${s.wymiana.length} ${JSON.stringify(s.wymiana)} rs ${s.rozmiaryStart?.length}\n`); }
