// Test dymny województw z generatora: dla każdej ścieżki — nowa kariera w najniższej lidze, 1 sezon (opcjonalnie więcej),
// kontrola: kluby z własnego województwa w ligach regionalnych, ZPN rozpoznany, współrzędne miejscowości, herby, nazwy oficjalne.
//   npx tsx scripts/wojewodztwa/test-wojewodztwa.ts [prefiks województwa] [liczba sezonów]
import "../../src/data/sciezki"; // najpierw ścieżki: przerywa cykl importów swiat → … → regiony → sciezki → swiat (TDZ)
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI_GEN } from "../../src/data/sciezkiGen";
import { WOJ_GEN } from "../../src/data/wojewodztwaGen";
import { rozpocznijKariere, zagrajKolejke, nowySezon } from "../../src/engine/sezon";
import { zpnSciezki } from "../../src/engine/zpn";
import { wojKlubu, wojSciezki } from "../../src/engine/regiony";
import { wspolrzedneMiasta } from "../../src/data/miasta";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
import { regulaGranicy } from "../../src/engine/regulyZpn";

const filtr = process.argv[2] ?? "";
const sezony = Number(process.argv[3] ?? 1);
let bledy = 0;
for (const w of WOJ_GEN) {
  if (filtr && !w.prefiks.startsWith(filtr) && w.woj !== filtr) continue;
  const sc = SCIEZKI_GEN.filter((s) => wojSciezki(s.nazwa) === w.woj);
  console.log(`\n=== ${w.etykieta}: ${sc.length} ścieżek, ZPN ${zpnSciezki(sc[0]?.nazwa).mian}`);
  const kluby = new Map<string, { miasto: string }>();
  for (const s of sc) for (const l of s.ligi.slice(4)) for (const k of l.kluby) kluby.set(k.nazwa, k);
  const bezGeo = [...kluby.entries()].filter(([, k]) => !wspolrzedneMiasta(k.miasto, w.woj));
  const bezHerbu = [...kluby.keys()].filter((n) => !HERB_PO_NAZWIE[n]);
  console.log(`kluby: ${kluby.size}, bez współrzędnych: ${bezGeo.length}, bez herbu: ${bezHerbu.length}`);
  if (zpnSciezki(sc[0]?.nazwa).kod !== w.kod) { bledy++; console.log("  XX ZPN nie rozpoznany"); }
  for (const s of sc) {
    const t0 = Date.now();
    const g = nowaGra("Test", s);
    const dol = g.ligi[g.ligi.length - 1];
    rozpocznijKariere(g, dol.kluby[0]);
    let ok = true;
    try {
      for (let i = 0; i < sezony && !g.zwolniony; i++) { while (!g.koniecSezonu && !g.zwolniony) zagrajKolejke(g); if (!g.zwolniony) nowySezon(g); }
    } catch (e) { ok = false; bledy++; console.log("  BŁĄD", s.nazwa, e); }
    // kluby lig regionalnych (IV liga i niżej) muszą być z tego województwa
    const obce: string[] = [];
    for (const l of g.ligi) if (l.poziom >= 5) for (const id of l.kluby) { const k = g.kluby[id]; const wk = wojKlubu(k); if (wk && wk !== w.woj) obce.push(`${k.nazwa} (${wk})`); }
    if (obce.length) { bledy++; ok = false; }
    const reg = [4, 5, 6, 7].map((i) => (g.ligi[i + 1] ? (regulaGranicy(g, i) ? "R" : "-") : "")).join("");
    console.log(`${ok ? "OK" : "XX"} ${s.nazwa.padEnd(48)} ${g.ligi.length} poz., dół: ${nazwaLigi(dol.nazwa)} (${dol.kluby.length}), reguły ${reg}, ${Date.now() - t0} ms${obce.length ? "  OBCE: " + obce.slice(0, 4).join(", ") : ""}`);
  }
}
console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nWszystko OK");
process.exit(bledy ? 1 : 0);
