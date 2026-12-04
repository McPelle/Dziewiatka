import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { stanZycia, ustawZycieKlubu } from "../../src/engine/generatorZyciaKlubu";
console.warn = () => {};
const wl = process.argv[2] === "1";
ustawZycieKlubu(wl);
ustawZiarno(7);
const s = nowaGra("Tester", SCIEZKI[0]);
rozpocznijKariere(s, s.ligi[0].kluby[0]);
const h = (o: unknown) => { let x = 2166136261; for (const c of JSON.stringify(o) ?? "") x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return x.toString(16); };
let pr = Math.random(); // marker RNG
for (let d = 0; d < 330 && !s.koniecSezonu; d++) {
  dalejDzien(s);
  const k = s.kluby[s.mojKlub];
  const zaw = Object.values(s.zawodnicy).filter((z) => z.klubId === s.mojKlub).map((z) => [z.id, z.morale, (z as any).forma, (z as any).kontuzja, (z as any).dna]);
  const rng = Math.random(); // stan generatora
  console.log(d, "rng", rng.toFixed(8), "kasa", k.kasa, "zarz", s.zarzad, "kib", s.zaufanieKibicow, "zaw", h(zaw), "ligi", h(s.ligi.map((l) => (l as any).tabela ?? (l as any).wyniki)), "wiad", s.wiadomosci.length, "kr", wl ? (stanZycia(s).kronika ?? []).length : 0);
}
