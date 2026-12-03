import { nowaGra } from "../src/engine/swiat";
import { SCIEZKI } from "../src/data/sciezki";
import { dalejDzien } from "../src/engine/dzien";
import { rozpocznijKariere } from "../src/engine/sezon";
import { ustawAutoBadania } from "../src/engine/extranet";
const s = nowaGra("Tester", SCIEZKI[0]);
rozpocznijKariere(s, s.ligi[3].kluby[0]);
let dni = 0;
const hist = new Map<string, string[]>();
const prev = new Map<string, string>();
while (!s.koniecSezonu && !s.zwolniony && dni++ < 700) { ustawAutoBadania(s, true); dalejDzien(s);
  for (const z of Object.values(s.zawodnicy)) { const k = `${z.gole}/${z.mecze}@${s.kluby[z.klubId!]?.nazwa}`; if (prev.get(z.id) !== k) { prev.set(z.id, k); const h = hist.get(z.id) ?? []; h.push(`d${dni}k${s.kolejka}:${k}`); hist.set(z.id, h); } } }
let n = 0;
for (const z of Object.values(s.zawodnicy)) { if (z.gole > Math.max(3, z.mecze * 1.2) || z.mecze > 40) { n++; if (n < 6) console.log(z.imie, z.nazwisko, z.poz, z.gole, z.mecze, "\n  ", (hist.get(z.id) ?? []).join(" ")); } }
console.log("podejrzanych", n);
