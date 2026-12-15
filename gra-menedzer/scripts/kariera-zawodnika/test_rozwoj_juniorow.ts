// Rozwój juniorów (2.0.0): czy przyrost OVR juniorów akademii (zawodnik kariery i jego koledzy z akademii — ten sam mechanizm
// co akademia klubu menedżera: juniorzy.rozwojJuniorow/juniorzyNowySezon) mieści się w realnych widełkach.
// Widełki (skala gry: Ekstraklasa 60–80, IV liga 35–50, klasa A 14–28): 15–17 l. średnio 4–8 OVR/rok, 18–19 l. 2–5 OVR/rok;
// nikt nie dochodzi do potencjału przed 20. r.ż. średnio (talent dojrzewa ok. 21–25 l.).
//   npx tsx scripts/kariera-zawodnika/test_rozwoj_juniorow.ts [--sezony 3]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { swiatDlaKreatora, klubyStartowe, propozycjeTwarzy, stworzKariereZawodnika, dalejDzienZawodnika, mojZawodnik, type DaneKreatora } from "../../src/engine/karieraZawodnika";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const SEZ = Number(argv[argv.indexOf("--sezony") + 1] || 3);
const bledy: string[] = [];
const wyniki: { wiek: number; przyrost: number; zapas: number }[] = [];
const gracz: string[] = [];
for (const [nr, sc] of [["pomorskie-gdansk", "akademiaU17", "14.03.2011"], ["krakow-i", "akademiaU19", "02.11.2008"]].entries()) {
  ustawZiarno(3030 + nr);
  let s: StanGry = swiatDlaKreatora(sc[0]);
  const kl = klubyStartowe(s, sc[1] as DaneKreatora["start"])[0];
  s = stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Rozwojowy", dataUr: sc[2], pozS: "SP", noga: "prawa", wzrost: 178, cechy: {}, dna: propozycjeTwarzy(s, 1, `r${nr}`)[0], start: sc[1] as DaneKreatora["start"], klubId: kl.klubId, numer: 8 });
  const z0 = mojZawodnik(s); const lin = [`${sc[1]}: ${z0.wiek} l. OVR ${z0.umiej.toFixed(1)} (pot. ${z0.potencjal})`];
  for (let sez = 0; sez < SEZ; sez++) {
    const k = s.kluby[s.mojKlub];
    const start = new Map((k.juniorzy ?? []).map((id) => [id, { wiek: s.zawodnicy[id].wiek, ovr: s.zawodnicy[id].umiej, pot: s.zawodnicy[id].potencjal }]));
    for (let d = 0; d < 400; d++) { const r = dalejDzienZawodnika(s); if (r.typ === "nowySezon") break; }
    for (const [id, a] of start) { const z = s.zawodnicy[id]; if (z && id !== s.karieraZawodnika!.zawodnikId) wyniki.push({ wiek: a.wiek, przyrost: z.umiej - a.ovr, zapas: a.pot - a.ovr }); }
    const z = mojZawodnik(s); lin.push(`${z.wiek} l. ${z.umiej.toFixed(1)}`);
  }
  gracz.push(lin.join(" → "));
}
const gr = (od: number, d: number) => wyniki.filter((w) => w.wiek >= od && w.wiek <= d && w.zapas > 8);
const sr = (a: { przyrost: number }[]) => a.reduce((x, w) => x + w.przyrost, 0) / Math.max(1, a.length);
const g1 = gr(14, 17), g2 = gr(18, 19);
console.log(`koledzy z akademii (zapas do potencjału > 8): 14–17 l. n=${g1.length} śr. ${sr(g1).toFixed(1)}/rok · 18–19 l. n=${g2.length} śr. ${sr(g2).toFixed(1)}/rok`);
for (const l of gracz) console.log(`zawodnik kariery: ${l}`);
const ok = (w: boolean, o: string) => { console.log(`${w ? "✓" : "✗"} ${o}`); if (!w) bledy.push(o); };
ok(g1.length > 10 && sr(g1) >= 3 && sr(g1) <= 9, `14–17 l.: ${sr(g1).toFixed(1)} OVR/rok (realnie 4–8)`);
ok(g2.length > 5 && sr(g2) >= 1.5 && sr(g2) <= 6, `18–19 l.: ${sr(g2).toFixed(1)} OVR/rok (realnie 2–5)`);
process.exit(bledy.length ? 1 : 0);
