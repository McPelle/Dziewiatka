import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { regulaGranicy } from "../../src/engine/regulyZpn";
const sc = SCIEZKI.find((x) => x.nazwa === process.argv[2])!;
console.log = (() => { const l = console.log; return l; })();
const s = nowaGra("x", sc); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
for (let se = 0; se < 3; se++) {
  s.ligi.forEach((l, li) => { const porz = [...l.kluby].sort((a, b) => se % 3 === 1 ? s.kluby[a].renoma - s.kluby[b].renoma : s.kluby[b].renoma - s.kluby[a].renoma); const rank = new Map(porz.map((id, k) => [id, k])); l.wyniki = l.terminarz.map((kol) => kol.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
  s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
  const przed = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
  const reg = s.ligi.map((_, i) => (i >= 4 && i + 1 < s.ligi.length ? regulaGranicy(s, i) : null));
  const msgs0 = s.wiadomosci.length;
  nowySezon(s);
  { const nm = (id: string) => s.kluby[id]?.nazwa; console.log("V top:", przed[5].slice(0, 4).map(nm).join(", "), "| do IV z V:", przed[5].filter((id) => s.ligi[4].kluby.includes(id)).map(nm).join(", "), "| wiad:", s.wiadomosci.slice(0, 60).map((w) => w.tekst).filter((x) => /Michał|awans/i.test(x)).slice(0, 5).join(" || ")); }
  for (let i = 4; i + 1 < s.ligi.length; i++) { const r = reg[i]; if (!r) continue;
    const top = przed[i + 1].filter((id) => !s.kluby[id]?.rezerwaDla).slice(0, r.awans);
    for (const id of top) { const k = s.kluby[id]; const gdzie = s.ligi.findIndex((l) => l.kluby.includes(id)); if (gdzie !== i) console.log(`sezon ${se + 1} ${s.ligi[i + 1].nazwa}: ${k.nazwa} (moj=${id === s.mojKlub}) teraz poziom ${gdzie + 1}, pozaPiramida=${k.pozaPiramida} wycofany=${JSON.stringify(k.wycofany)} rez=${k.rezerwaDla}`); }
  }
  console.log(s.wiadomosci.slice(0, 40).map((w) => w.tekst).filter((t) => /fuzj|wycofa|Fuzj|połącz/i.test(t)).join("\n"));
}
