// Łatka 1.6.6 — unikalność twarzy w CAŁEJ populacji świata gry: wszystkie ścieżki (województwa/regiony), w każdej świecie: zawodnicy,
// juniorzy, sztaby, personel, ludzie klubu, sędziowie (kolegia i pula), trenerzy AI, trener gracza, organy, sponsorzy, greenkeeperzy.
// Liczy (1) kolizje DNA (= identyczna twarz) między RÓŻNYMI osobami przed strażnikiem i po nim, (2) kolizje „odcisku twarzy”
// (kwantyzowane parametry wyglądu w tym samym wieku i kraju — sobowtóry), (3) czas strażnika na zwykły dzień.
//   npx tsx scripts/latka166/test_unikalnosc_swiata.ts [--ile N] (N ścieżek, domyślnie wszystkie)
import { ustawZiarno } from "../testy-gry/srodowisko";
import { performance } from "node:perf_hooks";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { spisOsobDna, zapewnijDna } from "../../src/engine/dna";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";

const ileArg = process.argv.indexOf("--ile"); const ILE = ileArg > 0 ? +process.argv[ileArg + 1] : SCIEZKI.length;
const kolizje = (l: { tozsamosc: string; d: number }[]) => { const m = new Map<number, string>(); let k = 0; for (const o of l) { const t = m.get(o.d); if (t != null && t !== o.tozsamosc) k++; else m.set(o.d, o.tozsamosc); } return k; };
// odcisk twarzy: wektor parametrów (wiek 30, Polska, ta sama rola) skwantowany do 10 poziomów na parametr
const q = (p: unknown): string => JSON.stringify(p, (_k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v));
let osob = 0, przed = 0, po = 0, odciski = 0, swiaty = 0, msDzien = 0;
const wszystkieOdciski = new Map<string, string>();
for (const sc of SCIEZKI.slice(0, ILE)) {
  ustawZiarno(1660 + swiaty);
  const s = nowaGra("Jan Testowy", sc); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]); zapewnijDna(s as never);
  const spis = spisOsobDna(s);
  // unikalne osoby (ta sama osoba w kilku strukturach = jeden wpis)
  const unik = new Map<string, { tozsamosc: string; dna: number; pierwotne: number }>(); for (const o of spis) unik.set(`${o.tozsamosc}|${o.dna}`, o);
  const l = [...unik.values()];
  osob += l.length; swiaty++;
  przed += kolizje(l.map((o) => ({ tozsamosc: o.tozsamosc, d: o.pierwotne })));
  po += kolizje(l.map((o) => ({ tozsamosc: o.tozsamosc, d: o.dna })));
  for (const o of l) {
    const k = q(parametryTwarzy({ seed: "x", dna: o.dna, wiek: 30, kraj: "Polska", rola: "zawodnik" }));
    const t = wszystkieOdciski.get(k); if (t != null && t !== o.tozsamosc) odciski++; else wszystkieOdciski.set(k, o.tozsamosc);
  }
  const t0 = performance.now(); zapewnijDna(s as never); msDzien = Math.max(msDzien, performance.now() - t0);
  process.stdout.write(`\r${swiaty}/${ILE} światów, ${osob} osób`);
}
console.log(`\nświaty (ścieżki): ${swiaty}, osób z DNA łącznie: ${osob}`);
console.log(`kolizje DNA (różne osoby, ta sama twarz) — przed strażnikiem 1.6.6: ${przed}, po: ${po}`);
console.log(`kolizje odcisku twarzy (parametry skwantowane, ten sam wiek/kraj) w całej próbie: ${odciski}`);
console.log(`strażnik na zwykły dzień (bez nowych osób): maks. ${msDzien.toFixed(1)} ms`);
process.exit(po || odciski ? 1 : 0);
