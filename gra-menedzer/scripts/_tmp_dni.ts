import { nowaGra } from "../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../src/engine/sezon";
import { dalejDzien } from "../src/engine/dzien";
import { dataGry } from "../src/engine/extranet";
const s = nowaGra("Test");
rozpocznijKariere(s, s.ligi[0].kluby[3]);
let prev = 0, maxGap = 0, cofki = 0, dni = 0, okresy: string[] = [];
let lastOkres = !!s.okres;
for (let i = 0; i < 900 && dni < 900; i++) {
  if (s.zwolniony) { console.log("zwolniony"); break; }
  if (s.koniecSezonu) { nowySezon(s); okresy.push(`NOWY SEZON ${s.sezon}`); continue; }
  dalejDzien(s); dni++;
  const d = dataGry(s).getTime() / 86400000;
  if (prev) { if (d < prev) cofki++; maxGap = Math.max(maxGap, d - prev); }
  prev = d;
  if (!!s.okres !== lastOkres) { okresy.push(`${s.okres ? "start " + s.okres.rodzaj : "koniec okresu"} ${dataGry(s).toLocaleDateString("pl")} kol ${s.kolejka}`); lastOkres = !!s.okres; }
}
console.log({ dni, cofki, maxGap, sezon: s.sezon, kolejka: s.kolejka }); console.log(okresy.join("\n"));
