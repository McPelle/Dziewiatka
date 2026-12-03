// Budowa 3D — tester liczbowy (bez WebGL): budowa ciała (engine/budowa.ts) → parametry sylwetki 3D (sylwetka3d.ts)
// dla przykładowych osób i przekrojów (liga, rola), skala kibiców na trybunie i koszt liczenia dla tłumu.
//   npx tsx scripts/budowa3d/test.ts
import { budowaOsoby, typSylwetki, type RolaBudowy } from "../../src/engine/budowa";
import { parametrySylwetki } from "../../src/ui/three/sylwetka3d";
import { dnaOsoby, profilWygladu } from "../../src/engine/dna";
import { osobaTla } from "../../src/engine/budowaGra";

const pl = (x: number, n = 2) => x.toFixed(n).replace(".", ",");
const wiersz = (opis: string, b: ReturnType<typeof budowaOsoby>, skocz?: number) => {
  const s = parametrySylwetki(b, undefined, skocz);
  console.log(`${opis.padEnd(22)} ${String(b.wzrost).padStart(3)} cm ${pl(b.waga, 0).padStart(4)} kg BMI ${pl(b.bmi, 1).padStart(4)} ${b.somatotyp.padEnd(11)} ${typSylwetki(b).padEnd(13)}`
    + ` skala ${pl(s.k, 3)}  szer ${pl(s.szer)}  obrys ${pl(s.promien)} m  bezwł ${pl(s.bezwl)}  wyskok ${s.skok >= 0 ? "+" : ""}${Math.round(s.skok * s.k * 100)} cm`);
};

console.log("── Przykłady z polecenia ──");
const przyklady: [string, RolaBudowy, number?, number?, number?][] = [
  ["160/80 (klasa B)", "zawodnik", 160, 80, 30], ["165/58", "zawodnik", 165, 58], ["180/75", "zawodnik", 180, 75], ["193/72 szczypiorek", "zawodnik", 193, 72, 88],
  ["195/95", "zawodnik", 195, 95], ["bramkarz 198", "bramkarz", 198, undefined], ["sędzia", "sedzia"], ["kibic z brzuszkiem", "kibic", 176, 104], ["ochroniarz", "porzadkowy", 188, 104], ["policjant", "policja"], ["trener", "trener"],
];
przyklady.forEach(([o, r, w, k, sk], i) => wiersz(o, budowaOsoby({ wzrost: w, waga: k, id: `test-${i}` }, r, { pozycja: r === "bramkarz" ? "BR" : undefined, poziom: o.includes("klasa B") ? 8 : undefined }), sk));

console.log("\n── Przekrój: 11 zawodników Ekstraklasy vs klasy B (z DNA) ──");
for (const poziom of [1, 8]) {
  const poz = ["BR", "SO", "SO", "LO", "PO", "DP", "SP", "OP", "LS", "PS", "NAP"];
  const bs = poz.map((p, i) => budowaOsoby({ dna: dnaOsoby(p === "BR" ? "bramkarz" : "zawodnik", `kl${poziom}-${i}`), id: `kl${poziom}-${i}` }, p === "BR" ? "bramkarz" : "zawodnik", { pozycja: p, poziom, wiek: 22 + (i * 7) % 13 }));
  const s = bs.map((b) => parametrySylwetki(b));
  console.log(`poziom ${poziom}: wzrost ${Math.min(...bs.map((b) => b.wzrost))}–${Math.max(...bs.map((b) => b.wzrost))} cm, szer ${pl(Math.min(...s.map((x) => x.szer)))}–${pl(Math.max(...s.map((x) => x.szer)))}, z brzuszkiem: ${bs.filter((b) => typSylwetki(b) === "z brzuszkiem").length}`);
}

console.log("\n── Trybuna: skala instancji kibiców (stadion3d) ──");
const t0 = performance.now(); let n = 0, sumW = 0, minW = 9, maxW = 0, minS = 9, maxS = 0;
for (let i = 0; i < 30000; i++) {
  const ot = osobaTla("kibic", "Test:A:0", i), dna = ot.dna, pw = profilWygladu(dna, "kibic"), bd = ot.budowa;
  const wz = bd.wzrost / 179, sz = Math.sqrt(bd.bmi / (26 * wz)) * (0.94 + (pw.postura.barki - 0.94) * 0.5);
  n++; sumW += wz; minW = Math.min(minW, wz); maxW = Math.max(maxW, wz); minS = Math.min(minS, sz); maxS = Math.max(maxS, sz);
}
console.log(`${n} kibiców w ${pl(performance.now() - t0, 0)} ms — wysokość ×${pl(minW)}–${pl(maxW)} (śr. ${pl(sumW / n)}), szerokość ×${pl(minS)}–${pl(maxS)}`);
