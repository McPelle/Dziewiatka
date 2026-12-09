// Diagnostyka: jeden sezon bez decyzji gracza, ale klub gracza w INNEJ lidze — tabela wybranej ligi (same kluby AI)
// vs ranking siły kadry (średnia 11 najlepszych). Daje „szum” |miejsce − ranking| dla klubów AI, do porównania z klubem gracza.
//   npx tsx scripts/sezon-bez-bota/liga-ai.ts [--ziarna 2026,7] [--poziom 2] [--gracz-poziom 9] [--sciezka krakow-i | losowy]
import "../testy-gry/srodowisko";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra, tabelaLigi, silaKlubu } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, formacjaAI } = await import("../../src/engine/sezon");
  const { autoSklad, silaSkladu } = await import("../../src/engine/mecz");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const ziarna = arg("--ziarna", "2026").split(",").map(Number);
  const poziom = Number(arg("--poziom", "2"));
  const gp = Number(arg("--gracz-poziom", "1"));
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const idSc = arg("--sciezka", "krakow-i"); const sc = idSc === "losowy" ? undefined : SCIEZKI.find((x) => x.id === idSc); // prawdziwa ścieżka (audyt r9 pkt 11)
  const abs: number[] = [], absXI: number[] = [];
  for (const ziarno of ziarna) {
    ustawZiarno(ziarno);
    const s = nowaGra("Diagnostyka", sc);
    const kl = Object.values(s.kluby).find((k) => k.poziom === gp && !k.rezerwaDla && !k.pozaPiramida)!;
    rozpocznijKariere(s, kl.id);
    const liga = s.ligi[poziom - 1];
    const rank = liga.kluby.slice().sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a));
    const silaXI = (id: string) => { const f = formacjaAI(id); const x = silaSkladu(s, autoSklad(s, id, f), f); return x.atak + x.obrona; };
    const rankXI = liga.kluby.slice().sort((a, b) => silaXI(b) - silaXI(a));
    for (let d = 0; d < 520 && !s.koniecSezonu; d++) { if (s.zwolniony) break; dalejDzien(s); }
    const t = tabelaLigi(s, liga);
    const wiersze = t.map((w, i) => { const r = rank.indexOf(w.klubId) + 1; abs.push(Math.abs(i + 1 - r)); const rx = rankXI.indexOf(w.klubId) + 1; absXI.push(Math.abs(i + 1 - rx)); return `${i + 1}. ${s.kluby[w.klubId].nazwa} (siła #${r}, XI #${rx}, ${silaKlubu(s, w.klubId).toFixed(1)}) ${w.pkt}`; });
    console.log(`[${ziarno}] ${liga.nazwa}:\n  ${wiersze.join("\n  ")}`);
  }
  przywrocLosowosc();
  console.log(`\nAI: średnio |miejsce − ranking siły| = ${(abs.reduce((a, b) => a + b, 0) / abs.length).toFixed(2)} (n=${abs.length}); |miejsce − ranking siły XI| = ${(absXI.reduce((a, b) => a + b, 0) / absXI.length).toFixed(2)}`);
}
main();
