// PK107: zawodnik odrzucony albo odesłany z testów nie wraca na listę „Dostępni na testy” ani po dniach, ani po zapisie gry.
//   npx tsx scripts/zgodnosc-ekranow/testowani.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { mozeTesty, odeslijZTestow, odrzucKandydata, odrzucWszystkichKandydatow, odswiezRynekTestow, rynekTestow, wezNaTesty } from "../../src/engine/testy";
ustawZiarno(11);
const log = console.log; console.log = () => {}; console.warn = () => {};
const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
let s = nowaGra("Tester", sc);
if (!s.mojKlub) rozpocznijKariere(s, Object.keys(s.kluby)[0]);
const bledy: string[] = []; const zle = new Set<string>(); let spr = 0;
const kontrola = (kiedy: string) => { for (const z of rynekTestow(s)) { spr++; if (zle.has(z.id)) bledy.push(`${kiedy}: wrócił ${z.imie} ${z.nazwisko}`); } };
for (let i = 0; i < 40 && !mozeTesty(s); i++) dalejDzien(s);
if (!mozeTesty(s)) bledy.push("testy nigdy nie są możliwe");
let wziete = 0;
for (let r = 0; r < 12; r++) {
  odswiezRynekTestow(s); kontrola(`runda ${r}`);
  const l = rynekTestow(s).map((z) => z.id); if (!l.length) { bledy.push(`runda ${r}: pusta lista`); break; }
  if (r % 3 === 0) { if (wezNaTesty(s, l[0]) === null) { wziete++; odeslijZTestow(s, l[0]); zle.add(l[0]); } }
  else if (r % 3 === 1) { odrzucKandydata(s, l[0]); zle.add(l[0]); }
  else { odrzucWszystkichKandydatow(s, l); l.forEach((x) => zle.add(x)); }
  if (r === 5) s = JSON.parse(JSON.stringify(s)); // zapis i wczytanie
  dalejDzien(s); kontrola(`dzień po rundzie ${r}`);
}
if (!wziete) bledy.push("nikogo nie udało się wziąć na testy");
console.log = log;
console.log(`odrzuconych ${zle.size}, odesłanych z testów ${wziete}, sprawdzeń ${spr}, błędów ${bledy.length}`); bledy.slice(0, 10).forEach((b) => console.log("❌ " + b));
process.exit(bledy.length ? 1 : 0);
