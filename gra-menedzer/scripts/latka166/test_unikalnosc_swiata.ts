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
const wszystkieOdciski = new Map<string, { t: string; dna: number }>(); let tenSam = 0; const przyklady: string[] = [];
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
    // ta sama twarz = ten sam odcisk; to samo DNA w różnych światach (ścieżkach) = ta sama osoba (DNA z trwałego klucza), nie kolizja
    const t = wszystkieOdciski.get(k);
    if (!t) wszystkieOdciski.set(k, { t: o.tozsamosc, dna: o.dna });
    else if (t.dna === o.dna) tenSam++;
    else if (t.t !== o.tozsamosc) { odciski++; if (przyklady.length < 5) przyklady.push(`${t.t.replace("\u0001", " ")} (${t.dna}) ↔ ${o.tozsamosc.replace("\u0001", " ")} (${o.dna})`); }
  }
  const t0 = performance.now(); zapewnijDna(s as never); msDzien = Math.max(msDzien, performance.now() - t0);
  process.stdout.write(`\r${swiaty}/${ILE} światów, ${osob} osób`);
}
console.log(`\nświaty (ścieżki): ${swiaty}, osób z DNA łącznie: ${osob}`);
console.log(`kolizje DNA (różne osoby, ta sama twarz) — przed strażnikiem 1.6.6: ${przed}, po: ${po}`);
console.log(`różnych twarzy (odcisków) w całej próbie: ${wszystkieOdciski.size}; ta sama osoba w kilku światach: ${tenSam}`);
console.log(`kolizje odcisku twarzy między RÓŻNYMI osobami (parametry skwantowane, ten sam wiek/kraj): ${odciski}${przyklady.length ? "\n  " + przyklady.join("\n  ") : ""}`);
console.log(`strażnik na zwykły dzień (bez nowych osób): maks. ${msDzien.toFixed(1)} ms`);
process.exit(po || odciski ? 1 : 0);
