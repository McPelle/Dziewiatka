// Zapis gry do zrzutów sklepu kibica: kariera rozegrana headless (do grudnia — święta w sklepie), z maskotką, konkursem
// na szalik i sklepem internetowym.
//   npx tsx scripts/sklep-kibica/przygotujZapis.ts --poziom 1 --kolejka 16 --wyjscie zapis.json
import "../testy-gry/srodowisko";
import fs from "node:fs";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { konkursNaSzalik, maskotka, stanSklepuKibica, statystykiSklepu, uruchomOnline } from "../../src/engine/sklepKibica";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(Number(arg("ziarno", "77")));
const s = cisza(() => nowaGra("Trener"));
const liga = s.ligi.find((l) => l.poziom === Number(arg("poziom", "1"))) ?? s.ligi[0];
const klub = liga.kluby.find((id) => s.kluby[id].nazwa === arg("klub", "")) ?? liga.kluby[Number(arg("indeks", "2"))];
cisza(() => rozpocznijKariere(s, klub));
const cel = Number(arg("kolejka", "16"));
let zrobione = false;
for (let g = 0; g < 500 && !(s.kolejka >= cel && !s.okres && (s.dzien ?? 0) >= 2); g++) {
  cisza(() => dalejDzien(s));
  if (!zrobione && !s.okres && s.kolejka >= 3) {
    zrobione = true;
    stanSklepuKibica(s);
    s.kluby[s.mojKlub].kasa += 50_000;
    maskotka(s); uruchomOnline(s); konkursNaSzalik(s);
  }
}
fs.writeFileSync(arg("wyjscie", "zapis.json"), JSON.stringify(s));
const x = statystykiSklepu(s);
console.log(`zapis: ${s.kluby[s.mojKlub].nazwa} (${liga.nazwa}), sezon ${s.sezon}, kolejka ${s.kolejka}, sprzedaż ${Math.round(x.sezon.przychod)} zł, ${(fs.statSync(arg("wyjscie", "zapis.json")).size / 1e6).toFixed(1)} MB`);
