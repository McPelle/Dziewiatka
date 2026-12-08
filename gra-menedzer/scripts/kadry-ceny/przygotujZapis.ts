// Zapis gry do zrzutów ekranu limitów kadr: klub gracza (domyślnie Ekstraklasa) z kadrą ponad listę zgłoszeń
// (realne kadry z danych są szersze niż lista A/B) — karta „Zgłoszenie do rozgrywek” pokazuje ostrzeżenie i zawodników poza listą.
//   npx tsx scripts/kadry-ceny/przygotujZapis.ts --poziom 1 --dni 3 --wyjscie zapis_ekstraklasa.json
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { listaZgloszen } from "../../src/engine/kadryLimity";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
ustawZiarno(Number(arg("ziarno", "7")));
const s = cisza(() => nowaGra("Trener"));
const poziom = Number(arg("poziom", "1"));
const liga = s.ligi.find((l) => l.poziom === poziom) ?? s.ligi[0];
// klub z najszerszą kadrą — najwięcej do pokazania
const klub = Number(arg("indeks", "-1")) >= 0 ? liga.kluby[Number(arg("indeks", "0"))] : [...liga.kluby].sort((a, b) => s.kluby[b].zawodnicy.length - s.kluby[a].zawodnicy.length)[0];
cisza(() => rozpocznijKariere(s, klub));
for (let d = 0; d < Number(arg("dni", "3")); d++) cisza(() => dalejDzien(s));
s.raportyDni = (s.raportyDni ?? []).slice(0, 8);
delete (s as { konferencja?: unknown }).konferencja;
const wy = arg("wyjscie", "zapis.json");
fs.writeFileSync(wy, JSON.stringify(s));
const w = listaZgloszen(s, s.mojKlub);
console.log(`zapis: ${s.kluby[s.mojKlub].nazwa} (${liga.nazwa}), kadra ${s.kluby[s.mojKlub].zawodnicy.length}, lista A ${w.A.length}, B ${w.B.length}, poza ${w.poza.length}, ${(fs.statSync(wy).size / 1e6).toFixed(1)} MB`);
