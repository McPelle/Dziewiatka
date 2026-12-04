import { SCIEZKI } from "../../src/data/sciezki";
const m = new Map<string, Set<string>>();
for (const sc of SCIEZKI) { const g = sc.ligi[3]?.nazwa; (m.get(g) ?? m.set(g, new Set()).get(g)!).add(`${sc.ligi[4]?.nazwa} (${sc.ligi[4]?.kluby.length})`); }
for (const [k, v] of m) console.log(k, [...v]);
console.log(SCIEZKI.length);
