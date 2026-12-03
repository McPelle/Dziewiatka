// Test: w nowej grze 0 osób z klubów III ligi i niżej pochodzi z listy prawdziwych osób (zawodnicy, juniorzy, trenerzy, sztab).
// Uruchom: npx tsx scripts/osoby-generowane/test-nowa-gra.ts [liczba_ścieżek|wszystkie] [ziarno]
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { POZIOM_REALNYCH, realneOsoby } from "../../src/engine/osobyGenerowane";
import { sprawdzStan } from "./sprawdz";

const arg = process.argv[2] ?? "wszystkie";
const ziarno = Number(process.argv[3] ?? 2026);
const sciezki = arg === "wszystkie" ? SCIEZKI : SCIEZKI.slice(0, Number(arg));
console.log(`Indeks prawdziwych osób z danych gry: ${realneOsoby().size}`);

let bledy: string[] = [], osob = 0, realnychWyzej = 0;
const wiekPoz: Record<number, number[]> = {};
for (const [i, sc] of sciezki.entries()) {
  ustawZiarno(ziarno + i);
  const s = nowaGra("Test", sc);
  const lig = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, lig.kluby[0]);
  bledy = bledy.concat(sprawdzStan(s, sc.id));
  for (const k of Object.values(s.kluby)) {
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (k.poziom > POZIOM_REALNYCH) { osob++; (wiekPoz[k.poziom] ??= []).push(z.wiek); } else if (z.realny) realnychWyzej++;
    }
  }
}
for (const b of bledy.slice(0, 40)) console.log("✗", b);
console.log(`Ścieżki: ${sciezki.length}; zawodników III liga i niżej: ${osob}; prawdziwych w E–2. Lidze: ${realnychWyzej}`);
for (const [p, w] of Object.entries(wiekPoz)) {
  const sr = w.reduce((a, b) => a + b, 0) / w.length; const u21 = w.filter((x) => x <= 21).length / w.length; const s33 = w.filter((x) => x >= 33).length / w.length;
  console.log(`  poziom ${p}: n=${w.length}, średni wiek ${sr.toFixed(1)}, ≤21 l.: ${(u21 * 100).toFixed(0)}%, 33+ l.: ${(s33 * 100).toFixed(0)}%, min ${Math.min(...w)}, max ${Math.max(...w)}`);
}
console.log(bledy.length ? `BŁĄD: ${bledy.length} osób z listy prawdziwych w III lidze i niżej` : "OK: 0 osób z listy prawdziwych w III lidze i niżej");
process.exit(bledy.length ? 1 : 0);
