// Paczka P16 — stan gry dla podglądu szatni (scripts/paczka-p9/podglad.tsx czyta stan.json): nowa gra + kariera w Ekstraklasie.
//   npx tsx scripts/paczka-p16/stan.ts <plik.json>
import fs from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
const s = nowaGra("Andrzej Mazur");
rozpocznijKariere(s, [...s.ligi[0].kluby].sort()[0]);
const kl = s.kluby[s.mojKlub];
const zawodnicy: typeof s.zawodnicy = {}; for (const id of kl.zawodnicy) zawodnicy[id] = s.zawodnicy[id];
const kluby = Object.fromEntries(Object.entries(s.kluby).filter(([, k]) => k.poziom === kl.poziom));
fs.writeFileSync(process.argv[2] ?? "stan.json", JSON.stringify({ ...s, kluby, zawodnicy }));
console.log("stan:", kl.nazwa, kl.zawodnicy.length);
