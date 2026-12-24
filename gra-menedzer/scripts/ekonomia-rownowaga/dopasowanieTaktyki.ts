// Sesja 6: dopasowanie taktyki do rywala (starcieKsztaltow) — wpływ na wynik w 300 meczach (te same ziarna, rywal w stałej formacji).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat"); void tabelaLigi;
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { zagrajMecz, autoSklad, FORMACJE } = await import("../../src/engine/mecz");
  const { starcieKsztaltow } = await import("../../src/engine/taktyka");
  ustawZiarno(300); const s0 = nowaGra("Dopasowanie", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const L = s0.ligi[0]; const sila = (id: string) => { const k = s0.kluby[id]; return k.zawodnicy.map((z) => s0.zawodnicy[z]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 14).reduce((a, b) => a + b, 0) / 14; };
  const ids = [...L.kluby].sort((a, b) => sila(a) - sila(b)); const A = ids[8], B = ids[9];
  const fB = "4-4-2"; const fs = Object.keys(FORMACJE);
  const ocena = (f: string) => { const st = starcieKsztaltow(f, fB), r = starcieKsztaltow(fB, f); return st.atak / r.atak * (r.przeciek / st.przeciek) ; };
  const ranking = fs.map((f) => ({ f, o: ocena(f) })).sort((a, b) => b.o - a.o); const naj = ranking[0].f, najg = ranking[ranking.length - 1].f;
  console.log(`A ${s0.kluby[A].nazwa} (${sila(A).toFixed(1)}) vs B ${s0.kluby[B].nazwa} (${sila(B).toFixed(1)}), B gra ${fB}; najlepsze ${naj} (${ranking[0].o.toFixed(3)}), najgorsze ${najg} (${ranking[ranking.length - 1].o.toFixed(3)})`);
  const graj = (fA: string, bonus = 0, n = Number(process.argv[2] ?? 300)) => { let pkt = 0, gz = 0, gs = 0;
    for (let i = 0; i < n; i++) { const s = structuredClone(s0); ustawZiarno(10000 + i);
      if (bonus) for (const id of s.kluby[A].zawodnicy) { const z = s.zawodnicy[id]; if (z) z.umiej += bonus; }
      const dom = { klubId: A, sklad: autoSklad(s, A, fA), formacja: fA, nastawienie: "zrownowazone" as const }, gosc = { klubId: B, sklad: autoSklad(s, B, fB), formacja: fB, nastawienie: "zrownowazone" as const };
      const w = zagrajMecz(s, i % 2 ? gosc : dom, i % 2 ? dom : gosc, false); const my = i % 2 ? w.gg : w.gd, oni = i % 2 ? w.gd : w.gg;
      gz += my; gs += oni; pkt += my > oni ? 3 : my === oni ? 1 : 0; }
    return { ppg: pkt / n, gd: (gz - gs) / n, gz: gz / n, gs: gs / n }; };
  const fmt = (r: { ppg: number; gd: number; gz: number; gs: number }) => `pkt/mecz ${r.ppg.toFixed(3)} · bramki ${r.gz.toFixed(2)}:${r.gs.toFixed(2)} · różnica ${r.gd >= 0 ? "+" : ""}${r.gd.toFixed(2)}`;
  const rN = graj(naj), rW = graj(najg), rT = graj(fB), rS = graj(fB, 5);
  console.log(`najlepiej dopasowana ${naj}: ${fmt(rN)}`); console.log(`najgorzej ${najg}: ${fmt(rW)}`); console.log(`ta sama ${fB}: ${fmt(rT)}`); console.log(`ta sama ${fB} + 5 umiejętności: ${fmt(rS)}`);
}
main();
