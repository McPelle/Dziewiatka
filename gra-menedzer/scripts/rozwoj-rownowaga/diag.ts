// Diagnostyka mnożników rozwoju (engine/rownowaga/rozwoj): klub gracza vs kluby AI ligi — npx tsx scripts/rozwoj-rownowaga/diag.ts [poziom=1] [ziarno=2026] [kolejek=10]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { mnoznikRozwojuKlubu, standardRozwoju, graWRezerwachAI } from "../../src/engine/rownowaga/rozwoj";
import { poziomSztabuKlubu, standardSztabu } from "../../src/engine/rownowaga";
import { mnoznikFokus } from "../../src/engine/trening";
const [p, zr, kol] = [Number(process.argv[2] ?? 1), Number(process.argv[3] ?? 2026), Number(process.argv[4] ?? 10)];
console.warn = () => {}; const log = console.log; console.log = () => {};
ustawZiarno(zr);
const s = nowaGra("Diag", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[p - 1]; const id = [...liga.kluby].sort()[zr % liga.kluby.length]; rozpocznijKariere(s, id);
let d = 0; while (s.kolejka < kol && d < 400) { dalejDzien(s); d++; }
const std = standardRozwoju(s, p);
for (const k of liga.kluby) {
  const kl = s.kluby[k]; const top = kl.zawodnicy.map((x) => s.zawodnicy[x]).sort((a, b) => b.umiej - a.umiej).slice(0, 14);
  const moj = k === s.mojKlub;
  const mn = top.reduce((a, z) => a + mnoznikRozwojuKlubu(s, z, { graWRezerwach: moj ? !s.taktyka.sklad.includes(z.id) && !!kl.rezerwaId : graWRezerwachAI(s, z) }) * (moj ? mnoznikFokus(s, z) : 1), 0) / top.length;
  const pot = top.reduce((a, z) => a + (z.potencjal - z.umiej), 0) / top.length, wiek = top.reduce((a, z) => a + z.wiek, 0) / top.length;
  log(`${moj ? "★" : " "} ${kl.nazwa.padEnd(28)} mn ${mn.toFixed(3)} | asyst ${poziomSztabuKlubu(s, k, "asystent")} (std ${standardSztabu(s, p, "asystent").toFixed(1)}) baza ${kl.obiekty?.baza ?? 0} (std ${std.baza.toFixed(1)}) akad ${kl.akademia ?? "-"} (std ${std.akademia.toFixed(1)}) rez ${kl.rezerwaId ? "T" : "-"} | top14: wiek ${wiek.toFixed(1)}, pot−umiej ${pot.toFixed(1)}`);
}
