// 2.2.0 UBIÓR: kontrast kompletów — obie drużyny, bramkarze i sędziowie zawsze rozróżnialni w 3 dyscyplinach (IFAB / FIFA Futsal /
// Beach Soccer, Przepis 4; uchwała PZPN IX/140 § 13). 11 × 11: pary klubów każdej ligi; hala i plaża: wszystkie pary ligi (strojeFP)
// i kadry.   npx tsx scripts/ubior/test_kontrast.ts   (też: `npx tsx scripts/ubior/tester.ts kontrast`)
import { nowaGra } from "../../src/engine/swiat";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import type { Klub } from "../../src/engine/types";
import { dobierzStroje, kity, roznicaKolorow, zlewaSie, zlewaSieBr, type StrojeMeczu } from "../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../src/ui/three/strojSedziego3d";
import { strojeMeczuFP } from "../../src/ui/futsalPlaza/strojeFP";
import { znacznikFP } from "../../src/ui/futsalPlaza/lawkaFP";

export function sprawdzKontrast(): { par: number; bledy: string[]; linia: string } {
  const s = nowaGra("Kontrast"), bledy: string[] = [], ile: Record<string, number> = {};
  const sprawdz = (gdzie: string, para: string, st: StrojeMeczu | undefined) => {
    ile[gdzie] = (ile[gdzie] ?? 0) + 1; const zle = (o: string) => bledy.push(`${gdzie}: ${para} — ${o}`); if (!st) return zle("brak strojów");
    const P = [st.dom.pole, st.gosc.pole], B = [st.dom.br, st.gosc.br];
    if (zlewaSie(P[0], P[1])) zle(`drużyny ${P[0].baza} / ${P[1].baza}`);
    for (const g of B) for (const p of P) if (zlewaSieBr(g, p)) zle(`bramkarz ${g.baza} przy ${p.baza}`);
    if (roznicaKolorow(B[0].baza, B[1].baza) < 110) zle(`bramkarze ${B[0].baza} / ${B[1].baza}`);
    for (const k of [...P, ...B]) if (zlewaSie(st.sedzia, k)) zle(`sędzia ${st.sedzia.baza} przy ${k.baza}`);
  };
  for (const [i, l] of s.ligi.entries()) { const ids = Object.values(s.kluby).filter((k) => k.poziom === i + 1).map((k) => k.id).slice(0, 60);
    ids.forEach((a, x) => { for (const d of [1, 5, 11]) { const b = ids[(x + d) % ids.length]; if (a !== b) sprawdz("11 × 11", `${s.kluby[a].nazwa}–${s.kluby[b].nazwa}`, zKompletemSedziow(dobierzStroje(s.kluby[a], s.kluby[b], "dom"), l.nazwa, i + 1)); } }); }
  for (const [kod, g] of [["fEkstra", "hala"], ["fI", "hala"], ["pEkstra", "plaża"], ["pI", "plaża"]] as const) { const L = ligaFP(s, kod, s.sezon, undefined); if (!L?.druzyny?.length) continue;
    for (const a of L.druzyny) for (const b of L.druzyny) if (a !== b) { const st = strojeMeczuFP([a.nazwa, b.nazwa], L.nazwa, L.poziom, L.dysc); sprawdz(g, `${a.nazwa}–${b.nazwa}`, st);
      if (st) { // kto zmienia strój: hala — gospodarz (goście zawsze w podstawowym), plaża — goście (gospodarz zawsze w domowym)
        const [ka, kb] = [a, b].map((d) => kity({ nazwa: d.nazwa } as Klub).pole[0]);
        const stala = L.dysc === "futsal" ? [st.gosc.pole, kb] : [st.dom.pole, ka]; if (stala[0].baza !== stala[1].baza) bledy.push(`${g}: ${a.nazwa}–${b.nazwa} — strój zmieniła niewłaściwa drużyna`);
        if (L.dysc === "futsal" && !zlewaSie(ka, kb) && st.dom.pole.baza !== ka.baza) bledy.push(`${g}: ${a.nazwa}–${b.nazwa} — gospodarz zmienił strój bez potrzeby`);
        const z = [znacznikFP(st, 0), znacznikFP(st, 1)]; if (roznicaKolorow(z[0], z[1]) < 110 || z.some((k) => [st.dom.pole, st.gosc.pole].some((p) => roznicaKolorow(k, p.baza) < 110))) bledy.push(`${g}: ${a.nazwa}–${b.nazwa} — znaczniki ${z.join(" / ")}`); } } }
  const K = ["Polska", "Brazylia", "Portugalia", "Hiszpania", "Włochy", "Szwajcaria", "Senegal", "Ukraina", "Dania", "Białoruś"];
  for (const a of K) for (const b of K) if (a !== b) sprawdz("kadry", `${a}–${b}`, strojeMeczuFP([a, b], "Mistrzostwa świata", 1));
  return { par: Object.values(ile).reduce((x, y) => x + y, 0), bledy, linia: Object.entries(ile).map(([k, n]) => `${k}: ${n} par`).join(", ") };
}
if (process.argv[1]?.endsWith("test_kontrast.ts")) { const w = sprawdzKontrast(); console.log(w.bledy.length ? `✗ kontrast: ${w.bledy.length} kolizji (${w.linia})` : `✓ kontrast kompletów: ${w.linia}`); for (const b of w.bledy.slice(0, 15)) console.log("  ", b); process.exitCode = w.bledy.length ? 1 : 0; }
