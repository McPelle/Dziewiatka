import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki } from "../../src/engine/regiony";
const w = process.argv[2];
for (const sc of SCIEZKI) { const woj = wojSciezki(sc.nazwa); if (w && woj !== w) continue; console.log(woj, "|", sc.nazwa, "|", sc.ligi.slice(4).map((l) => l.nazwa).join(" > ")); }
