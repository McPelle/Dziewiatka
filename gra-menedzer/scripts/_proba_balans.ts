import { nowaGra } from "../src/engine/swiat";
import { SCIEZKI } from "../src/data/sciezki";
import { rozpocznijKariere, nowySezon } from "../src/engine/sezon";
import { dalejDzien } from "../src/engine/dzien";
import { ustawAutoBadania } from "../src/engine/extranet";
console.log = () => {};
const t0 = Date.now();
const sc = SCIEZKI[3];
const s = nowaGra("Bot", sc);
process.stderr.write(`nowaGra ${Date.now()-t0} ms, ligi ${s.ligi.length}, klubow ${Object.keys(s.kluby).length}, zaw ${Object.keys(s.zawodnicy).length}\n`);
rozpocznijKariere(s, s.ligi[s.ligi.length-1].kluby[0]);
for (let sz=0; sz<2; sz++) { const t=Date.now(); let d=0; while(!s.koniecSezonu && !s.zwolniony && d++<800){ ustawAutoBadania(s,true); dalejDzien(s);} nowySezon(s); process.stderr.write(`sezon ${Date.now()-t} ms dni ${d} ${JSON.stringify(s.historia.at(-1))}\n`); }
