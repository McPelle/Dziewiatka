// Łatka 1.6.6 — starzenie twarzy: zawodnik, sztab, pracownik klubu i trener gracza (portret 2D/3D z parametryTwarzy).
// Sprawdza: (1) z wiekiem rośnie siwizna, zmarszczki i zakola/łysina (monotonicznie, średnio w próbie), (2) deterministycznie
// dla tej samej osoby, (3) trener gracza dostaje wiek rosnący z sezonami (wcześniej: stały wiek domyślny z DNA).
//   npx tsx scripts/latka166/test_starzenie.ts
import "../testy-gry/srodowisko";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { wiekTreneraGracza } from "../../src/ui/wiekOsoby";
import { dnaOsoby } from "../../src/engine/dna";

let bledy = 0;
const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const ROLE = [["zawodnik", "zawodnik"], ["sztab", "sztab"], ["sztab", "pracownik"], ["trener", "trener"]] as const;
const WIEKI = [22, 35, 48, 62, 75];
for (const [rola, opis] of ROLE) {
  const sr = WIEKI.map(() => ({ siw: 0, zm: 0, wl: 0 }));
  const N = 60;
  for (let i = 0; i < N; i++) {
    const dna = dnaOsoby(rola as never, `${opis}-${i}`);
    WIEKI.forEach((w, j) => { const p = parametryTwarzy({ seed: `${opis}-${i}`, dna, wiek: w, rola: rola as never }); sr[j].siw += p.siwizna / N; sr[j].zm += p.zmarszczki / N; sr[j].wl += (p.zakola + p.lysina) / N; });
    const a = parametryTwarzy({ seed: `${opis}-${i}`, dna, wiek: 55, rola: rola as never }), b = parametryTwarzy({ seed: `${opis}-${i}`, dna, wiek: 55, rola: rola as never });
    if (i === 0) ok(JSON.stringify(a) === JSON.stringify(b), `${opis}: ta sama osoba w tym samym wieku — identyczna twarz (deterministycznie)`);
  }
  const ros = (k: "siw" | "zm" | "wl") => sr.every((x, j) => j === 0 || x[k] >= sr[j - 1][k] - 1e-9) && sr[sr.length - 1][k] > sr[0][k];
  console.log(`  ${opis}: siwizna ${sr.map((x) => x.siw.toFixed(2)).join(" → ")} | zmarszczki ${sr.map((x) => x.zm.toFixed(2)).join(" → ")} | zakola+łysina ${sr.map((x) => x.wl.toFixed(2)).join(" → ")}`);
  ok(ros("siw"), `${opis}: siwizna rośnie z wiekiem`); ok(ros("zm"), `${opis}: zmarszczki rosną z wiekiem`); ok(ros("wl"), `${opis}: zakola/łysina rosną z wiekiem`);
}
// trener gracza: wiek z sezonów kariery (bez daty urodzenia) albo z daty urodzenia
const dnaT = dnaOsoby("trener", "Jan Trener");
const w26 = wiekTreneraGracza({ sezon: 2026, trenerDna: dnaT }), w36 = wiekTreneraGracza({ sezon: 2036, trenerDna: dnaT });
ok(w26 != null && w36 === w26 + 10, `trener gracza bez daty urodzenia: ${w26} lat w 2026/27 → ${w36} lat w 2036/37`);
ok(wiekTreneraGracza({ sezon: 2030, trenerDataUr: "07.03.1980", trenerDna: dnaT }) === 50, "trener gracza z datą urodzenia 07.03.1980: 50 lat w 2030/31");
const p26 = parametryTwarzy({ seed: "Jan Trener", dna: dnaT, wiek: w26, rola: "trener" }), p46 = parametryTwarzy({ seed: "Jan Trener", dna: dnaT, wiek: (w26 ?? 40) + 20, rola: "trener" });
ok(p46.siwizna > p26.siwizna && p46.zmarszczki > p26.zmarszczki, `trener gracza po 20 sezonach: siwizna ${p26.siwizna.toFixed(2)} → ${p46.siwizna.toFixed(2)}, zmarszczki ${p26.zmarszczki.toFixed(2)} → ${p46.zmarszczki.toFixed(2)}`);
console.log(bledy ? `BŁĘDY: ${bledy}` : "OK — wszystkie testy przeszły");
process.exit(bledy ? 1 : 0);
