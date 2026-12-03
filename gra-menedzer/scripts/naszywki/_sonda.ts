import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
console.warn = () => {};
const widz = new Set<string>();
for (const sc of SCIEZKI) { const s = nowaGra("T", sc); for (const l of s.ligi) { const k = l.nazwa; if (widz.has(k)) continue; widz.add(k); console.log(l.poziom, "|", k, "|", nazwaLigi(k)); } }
console.log(SCIEZKI.length, Object.keys(SCIEZKI[0]));
