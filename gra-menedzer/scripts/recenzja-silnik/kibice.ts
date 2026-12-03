import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { akcjeKibicow } from "../../src/engine/kibice";
ustawZiarno(3);
const s = nowaGra("T", SCIEZKI.find((x) => x.id === "krakow-i")!);
for (const pz of [1, 5, 8]) { const l = s.ligi[pz - 1]; const kd = s.kluby[l.kluby[0]], kg = s.kluby[l.kluby[1]];
  for (const n of [3, 7, 25, 300]) for (const a of akcjeKibicow(s, kd, kg, true, true, n)) if (a.sektor === "gosci") console.log(pz, n, a.tekst.slice(0, 160)); }
