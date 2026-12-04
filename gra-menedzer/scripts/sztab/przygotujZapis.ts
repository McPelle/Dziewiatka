// Zapis gry do zrzutów ekranu Sztab: kariera rozegrana headless do zadanej kolejki (personel, decyzje, typer, dziennik).
//   npx tsx scripts/sztab/przygotujZapis.ts --poziom 1 --kolejka 8 --wyjscie zapis_ekstraklasa.json
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { stanPersonelu } from "../../src/engine/generatorSztabu";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(Number(arg("ziarno", "77")));
const s = cisza(() => nowaGra("Trener"));
const poziom = Number(arg("poziom", "1"));
const liga = s.ligi.find((l) => l.poziom === poziom) ?? s.ligi[0];
const klub = liga.kluby[Number(arg("indeks", "2"))] ?? liga.kluby[0];
cisza(() => rozpocznijKariere(s, klub));
const cel = Number(arg("kolejka", "8"));
for (let g = 0; g < 400 && !(s.kolejka >= cel && !s.okres && (s.dzien ?? 0) >= 2); g++) cisza(() => dalejDzien(s));
s.raportyDni = (s.raportyDni ?? []).slice(0, 8);
delete (s as { konferencja?: unknown }).konferencja; // zrzuty startują od pulpitu
const wy = arg("wyjscie", "zapis.json");
fs.writeFileSync(wy, JSON.stringify(s));
const p = stanPersonelu(s);
console.log(`zapis: ${s.kluby[s.mojKlub].nazwa} (${liga.nazwa}), sezon ${s.sezon}, kolejka ${s.kolejka}, personel ${p.osoby.length}, sprawy ${p.decyzje.length}, ${(fs.statSync(wy).size / 1e6).toFixed(1)} MB`);
