// Test kariery w KALENDARZU DZIENNYM (dalejDzien — jak w grze) dla województw z generatora: z każdej klasy rozgrywkowej
// (IV liga, V liga, okręgowa, A, B, C) jeden klub z ścieżki województwa — pełny sezon i przejście do nowego sezonu.
// Kontrola: brak wyjątków, liczności lig na starcie = dane, kluby lig regionalnych z własnego województwa po awansach/spadkach.
//   npx tsx scripts/wojewodztwa/test-kariery.ts [Prefiks województwa] [sezony=1]
import { SCIEZKI_GEN } from "../../src/data/sciezkiGen";
import { WOJ_GEN } from "../../src/data/wojewodztwaGen";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, mojaLiga } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { wojKlubu, wojSciezki } from "../../src/engine/regiony";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";

const filtr = process.argv[2] ?? "";
const SEZ = Number(process.argv[3] ?? 1);
let bledy = 0;
for (const w of WOJ_GEN) {
  if (filtr && !w.prefiks.startsWith(filtr)) continue;
  const sc = SCIEZKI_GEN.filter((s) => wojSciezki(s.nazwa) === w.woj);
  // po jednej ścieżce na każdy szczebel (klasa) — klub z ligi tego szczebla
  const szczeble = new Map<number, (typeof sc)[number]>();
  for (const s of sc) for (let i = 4; i < s.ligi.length; i++) if (!szczeble.has(i)) szczeble.set(i, s);
  console.log(`\n=== ${w.etykieta}: test kariery (dalejDzien) — ${szczeble.size} szczebli`);
  for (const [i, s] of [...szczeble.entries()].sort((a, b) => a[0] - b[0])) {
    const t0 = Date.now();
    const g = nowaGra("Test", s);
    const liga = g.ligi[i];
    const zgodne = liga.kluby.length === s.ligi[i].kluby.length;
    rozpocznijKariere(g, liga.kluby[Math.floor(liga.kluby.length / 2)]);
    const klub = g.kluby[g.mojKlub].nazwa;
    let ok = zgodne, opis = "";
    try {
      for (let z = 0; z < SEZ && !g.zwolniony; z++) {
        let dni = 0;
        while (!g.koniecSezonu && !g.zwolniony && dni++ < 700) { ustawAutoBadania(g, true); dalejDzien(g); }
        const tab = tabelaLigi(g, mojaLiga(g));
        const m = tab.findIndex((x) => x.klubId === g.mojKlub) + 1;
        opis += ` sezon ${g.sezon}: ${m}/${tab.length} (${dni} dni)`;
        if (!g.koniecSezonu && !g.zwolniony) { ok = false; opis += " NIE ZAKOŃCZONY"; }
        if (!g.zwolniony) { nowySezon(g); opis += ` → ${nazwaLigi(mojaLiga(g).nazwa)}`; }
      }
    } catch (e) { ok = false; console.log("  BŁĄD", e); }
    const obce: string[] = [];
    for (const l of g.ligi) if (l.poziom >= 5) for (const id of l.kluby) { const k = g.kluby[id]; const wk = wojKlubu(k); if (wk && wk !== w.woj) obce.push(`${k.nazwa} (${wk})`); }
    if (obce.length) ok = false;
    if (!ok) bledy++;
    console.log(`${ok ? "OK" : "XX"} ${nazwaLigi(liga.nazwa).padEnd(45)} ${klub.padEnd(30)}${opis}${zgodne ? "" : " LICZNOŚĆ≠DANE"}${obce.length ? " OBCE: " + obce.slice(0, 3).join(", ") : ""} [${Math.round((Date.now() - t0) / 1000)} s]`);
  }
}
console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nWszystko OK");
process.exit(bledy ? 1 : 0);
