import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { okregowkaKlubuPkr } from "../../src/engine/przepisyPzpn/reformaPkr";
import { przynaleznoscKlubu } from "../../src/engine/generatorPrzynaleznosci";
const log = console.log; console.log = () => {}; console.warn = () => {};
const sc = SCIEZKI.find((x) => x.nazwa === "Podkarpackie — Jarosław I")!;
const s = nowaGra("T", sc); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
for (const l of s.ligi) { const r = [...l.kluby]; l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (r.indexOf(dom) < r.indexOf(gosc) ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); }
s.kolejka = 99; s.koniecSezonu = true;
const t = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
log(s.ligi.map(l=>l.nazwa+" "+l.kluby.length).join("\n"));
const topA = t[6].slice(0, 4); log("topA", topA.map((id) => { const k = s.kluby[id]; const p = przynaleznoscKlubu(k); return `${k.nazwa} → ${okregowkaKlubuPkr(k)} ${p?.jednostka}/${p?.powiat}`; }));
const A0 = [...s.ligi[6].kluby], O0=[...s.ligi[5].kluby];
nowySezon(s);
const A1 = s.ligi[7].kluby; log("A wyszli", A0.filter(x=>!A1.includes(x)).map(id=>s.kluby[id].nazwa+"@"+s.kluby[id].poziom+"#"+t[6].indexOf(id))); log("A przyszli", A1.filter(x=>!A0.includes(x)).map(id=>s.kluby[id].nazwa+(O0.includes(id)?"(z okr)":""))); log("okr", s.ligi[6].kluby.map(id=>s.kluby[id].nazwa+(O0.includes(id)?"":"*")).join(", "));
log(s.ligi.map(l=>l.nazwa+" "+l.kluby.length).join("\n"));
for (const id of topA) log(s.kluby[id].nazwa, s.kluby[id].poziom, s.kluby[id].pozaPiramida);
