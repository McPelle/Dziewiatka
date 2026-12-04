import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
const log = console.log; console.log = () => {}; console.warn = () => {};
const sc = SCIEZKI.find((x) => x.nazwa === "Podkarpackie — Dębica II")!;
const s = nowaGra("T", sc); rozpocznijKariere(s, s.ligi[1].kluby.find((id) => /Mielec/.test(s.kluby[id].nazwa)) ?? s.ligi[1].kluby[0]);
for (const l of s.ligi) { const r = [...l.kluby]; l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (r.indexOf(dom) < r.indexOf(gosc) ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); }
s.kolejka = 99; s.koniecSezonu = true;
log(s.ligi.slice(4).map(l=>l.nazwa+" "+l.kluby.length).join(" | "), s.rozmiaryStart);
const A0=[...s.ligi[6].kluby], B0=[...s.ligi[7].kluby], O0=[...s.ligi[5].kluby];
nowySezon(s);
log(s.ligi.slice(4).map(l=>l.nazwa+" "+l.kluby.length).join(" | "), s.rozmiaryStart);
const nm=(id:string)=>s.kluby[id].nazwa;
log("okr:", s.ligi[6].kluby.map(id=>nm(id)+(O0.includes(id)?"[O]":A0.includes(id)?"[A]":"")).join(", "));
log("A:", s.ligi[7].kluby.map(id=>nm(id)+(B0.includes(id)?"[B]":O0.includes(id)?"[O]":"")).join(", "));
