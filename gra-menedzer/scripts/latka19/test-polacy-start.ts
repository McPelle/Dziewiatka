// Sesja 7 (2.1.22): w nowej grze każdy polski klub ma na starcie co najmniej MIN_POLAKOW (8) zawodników z polskim obywatelstwem
// (przepisy PZPN; mecz.ts) — zgłoszenie łowcy: Victoria Września (3. Liga gr. II) 6 na 18 przy ziarnie 31, ścieżka pomorskie-gdansk2.
//   npx tsx scripts/latka19/test-polacy-start.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { ilePolakow, MIN_POLAKOW } from "../../src/engine/mecz";
import { duplikatyOsob } from "../../src/engine/osobyGenerowane/unikalnosc";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log;
for (const [sc, z] of [["pomorskie-gdansk2", 31], ["krakow-i", 4242], ["slaskie-b-katowice", 7]] as const) {
  ustawZiarno(z); console.log = () => {}; let s: StanGry; try { s = nowaGra("Bot Testowy", SCIEZKI.find((x) => x.id === sc)!) as StanGry; } finally { console.log = log; }
  const polskie = Object.values(s.kluby).filter((k) => k.zawodnicy?.length && (!(k as { kraj?: string }).kraj || (k as { kraj?: string }).kraj === "Polska"));
  const malo = polskie.filter((k) => ilePolakow(s, k.id) < MIN_POLAKOW);
  const vic = Object.values(s.kluby).find((k) => k.nazwa === "Victoria Września");
  const realniObcy = Object.values(s.zawodnicy).filter((x) => x.realny && x.kraj && x.kraj !== "Polska").length;
  ok(malo.length === 0, `${sc} (ziarno ${z}): ${polskie.length} polskich klubów — poniżej ${MIN_POLAKOW} Polaków: ${malo.length}${malo.length ? " (" + malo.slice(0, 3).map((k) => `${k.nazwa} ${ilePolakow(s, k.id)}`).join(", ") + ")" : ""}${vic ? `; Victoria Września ${ilePolakow(s, vic.id)}/${vic.zawodnicy.length}` : ""}`);
  const d = duplikatyOsob(s);
  ok(realniObcy > 0 && d.duplikaty === 0 && d.dnaDuplikaty === 0, `${sc}: prawdziwi cudzoziemcy zostają (${realniObcy}); imiennicy ${d.duplikaty}, DNA ${d.dnaDuplikaty}`);
}
console.log(bl ? `BŁĘDY: ${bl}` : "OK — polskie kluby z co najmniej 8 Polakami od startu"); if (bl) process.exitCode = 1;
