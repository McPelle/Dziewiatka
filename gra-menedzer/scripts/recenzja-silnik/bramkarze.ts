import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
let zle = 0, ile = 0;
for (const sc of SCIEZKI) {
  for (let z = 1; z <= 3; z++) {
  ustawZiarno(z * 7 + sc.id.length);
  const s = nowaGra("T", sc);
  const lig = s.ligi[s.ligi.length - 1 - (z % 3)];
  const k = s.kluby[lig.kluby[z % lig.kluby.length]];
  rozpocznijKariere(s, k.id); ile++;
  const g = s.zawodnicy[s.taktyka.sklad[0]];
  const brOk = s.taktyka.sklad.some((id) => s.zawodnicy[id]?.poz === "BR");
  if (!brOk || s.taktyka.sklad.length !== 11) { zle++; console.log(sc.id, k.nazwa, k.poziom, "len", s.taktyka.sklad.length, "BR w kadrze:", k.zawodnicy.filter((id) => s.zawodnicy[id].poz === "BR").length); }
  }
  if (ile > 90) break;
}
console.log("zle", zle, "/", ile);
