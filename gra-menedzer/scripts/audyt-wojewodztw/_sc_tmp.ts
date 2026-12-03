import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
const w = process.argv[2], re = new RegExp(process.argv[3] ?? ".", "i");
const seen = new Set<string>();
for (const sc of SCIEZKI) { if (wojSciezki(sc.nazwa) !== w) continue; for (const l of sc.ligi) { if (seen.has(l.nazwa) || !re.test(l.nazwa)) continue; seen.add(l.nazwa); console.log(l.nazwa, "::", (l.kluby ?? []).map((k) => k.miasto).join(", ")); } }
