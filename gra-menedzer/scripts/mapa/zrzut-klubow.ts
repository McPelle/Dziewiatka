// Zrzut klubów gry (województwo, szczebel, liga, miejscowość, współrzędne) dla scripts/mapa/buduj_mape.py.
// Użycie: npx tsx scripts/mapa/zrzut-klubow.ts <kluby.json> <ligi.txt>
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki, podokregLigi } from "../../src/engine/regiony";
import { typLigi } from "../../src/engine/regulyZpn";
import { wspolrzedneMiasta } from "../../src/data/miasta";
import { writeFileSync } from "fs";
const out: any[] = []; const ligi = new Set<string>();
for (const sc of SCIEZKI) {
  const woj = wojSciezki(sc.nazwa);
  // grupy nadrzędne na ścieżce (strefy terytorialne, gdy nazwy lig nie niosą podokręgu): klasa okręgowa i klasa A
  const okr = sc.ligi.find((l, i) => i >= 5 && typLigi(l.nazwa) === "OKR")?.nazwa ?? null;
  const grA = sc.ligi.find((l, i) => i >= 5 && typLigi(l.nazwa) === "A")?.nazwa ?? null;
  sc.ligi.forEach((l, i) => {
    ligi.add(`${woj}|${i+1}|${l.nazwa}|${podokregLigi(l.nazwa)}`);
    const typ = typLigi(l.nazwa);
    for (const k of l.kluby ?? []) out.push({ woj, poz: i + 1, liga: l.nazwa, typ, okr: typ === "OKR" || typ === "A" || typ === "B" || typ === "C" ? okr : null, grA: typ === "A" || typ === "B" || typ === "C" ? grA : null, pod: i >= 5 ? podokregLigi(l.nazwa) : null, nazwa: k.nazwa, miasto: k.miasto, wsp: wspolrzedneMiasta(k.miasto, woj) ?? null });
  });
}
writeFileSync(process.argv[2], JSON.stringify(out)); writeFileSync(process.argv[3], [...ligi].sort().join("\n"));
