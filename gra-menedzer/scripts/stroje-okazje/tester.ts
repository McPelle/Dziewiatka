// Prawdziwe stroje okolicznościowe: tylko w swoim meczu u siebie, nigdy jako zwykły trzeci komplet.  npx tsx scripts/stroje-okazje/tester.ts
import { STROJE_KLUBOW } from "../../src/data/stroje";
import { STROJE_OKOLICZNOSCIOWE, okazjaGospodarza, okazjaMeczu, ustawOkazjeMeczu } from "../../src/data/strojeOkolicznosciowe";
import { dobierzStroje, dostepneStroje, kity } from "../../src/ui/strojeDane";
import { nowaGra } from "../../src/engine/swiat";
import { dataGry } from "../../src/engine/extranet";
let n = 0, zle = 0; const ok = (w: boolean, t: string) => { n++; if (!w) { zle++; console.log("✗", t); } };
const K = (nazwa: string) => ({ id: nazwa, nazwa, poziom: 1 }) as never;
for (const x of STROJE_OKOLICZNOSCIOWE) {
  const i = kity(K(x.klub)).pole.findIndex((k) => k.okazja); ok(i >= 0 && (STROJE_KLUBOW[x.klub] ?? []).some((r) => x.komplet.test(r.nazwa)), `${x.klub}: komplet jest w danych`);
  let uzyty = 0; for (const r of Object.keys(STROJE_KLUBOW).slice(0, 400)) { const a = dobierzStroje(K(r), K(x.klub), "dom"), b = dobierzStroje(K(x.klub), K(r), "dom"); if (a.wyborGosc[0] === i || b.wyborDom[0] === i) uzyty++; } ok(uzyty < 8, `${x.klub}: w zwykłych meczach strój okolicznościowy prawie nigdy (${uzyty} na 800)`);
  ok(dostepneStroje(K(x.klub), K("Lech Poznań"), "dom", 0).pole[i] !== null, `${x.klub}: gracz nie wybierze go na zwykły mecz`);
  ok(!!okazjaGospodarza(x.klub, new Date(x.rok, x.od[0] - 1, x.od[1])) && !okazjaGospodarza(x.klub, new Date(x.rok, x.od[0] - 1, x.od[1] - 2)) && !okazjaGospodarza(x.klub, new Date(x.rok + 1, x.od[0] - 1, x.od[1])), `${x.klub}: tylko w swoim terminie i sezonie`);
}
// mecz w świecie gry: kolejka Ekstraklasy w terminie Barbórki, Górnik u siebie
const s = nowaGra("Test"), lg = s.ligi[0], G = Object.values(s.kluby).find((k) => k.nazwa === "Górnik Zabrze"); s.okres = undefined as never; let trafione = 0;
if (G && lg) { s.mojKlub = G.id; for (let k = 0; k < lg.terminarz.length; k++) { s.kolejka = k; const p = lg.terminarz[k].find((q) => q[0] === G.id || q[1] === G.id); if (!p) continue; ustawOkazjeMeczu(s, p[0], p[1]); const o = okazjaMeczu(s.kluby[p[0]].nazwa, s.kluby[p[1]].nazwa); if (!o) continue; trafione++; const d = dataGry(s); ok(p[0] === G.id && okazjaGospodarza(G.nazwa, d) === o, "okazja tylko u siebie i w terminie"); const st = dobierzStroje(s.kluby[p[0]], s.kluby[p[1]], "dom"); ok(st.dom.pole.baza === "#111111" && !st.kolizja, `mecz barbórkowy: czarny strój (${st.dom.pole.baza})`); ustawOkazjeMeczu(s, p[0], p[1], true); ok(!okazjaMeczu(s.kluby[p[0]].nazwa, s.kluby[p[1]].nazwa), "sparing: zwykły strój"); } }
ok(!!G, "Górnik Zabrze jest w świecie gry"); ok(trafione <= 2, `najwyżej dwa mecze u siebie w terminie (${trafione})`); console.log(`mecze barbórkowe w terminarzu: ${trafione}`);
console.log(`stroje okolicznościowe: ${n - zle} dobrze, ${zle} źle`); process.exit(zle ? 1 : 0);
