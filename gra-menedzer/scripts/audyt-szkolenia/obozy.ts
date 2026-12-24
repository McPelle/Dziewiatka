// Audyt OBOZÓW I OKRESU PRZYGOTOWAWCZEGO (sesja 5): wpływ obozu/zgrupowania na kondycję, zgranie, formę i urazy — MODEL GRY
// (opis: src/engine/obozy.README.md). Wzory: okres.ts (dzienOkresu — przyrost kondycji/zgrania/morale w dniu obozu),
// generatorOkresuPrzygotowawczego/oboz.ts (efekty ofert), gra.ts (dzienPrzygotowanGen — plan dnia, zmęczenie, urazy
// przeciążeniowe), fazy.ts (OBC, rytm tygodnia na obozie), szczeble.ts (OBCIAZENIA), ai.ts (efektPrzygotowanAI — kluby AI).
//   npx tsx scripts/audyt-szkolenia/obozy.ts [--ziarna 1] [--od 2026] [--tygodnie 4]   (1 ziarno ≈ 1 min; więcej ziaren — przez flock)
// Porównanie parami (te same ziarna świata, ten sam klub 1. ligi, te same losowania urazów — rng z ziarna kariery i dnia):
//   A „bez obozu” (oferta gen:dom:0), B „obóz” (oferta o największym efekcie kondycji), C „obóz + plan wysoki”.
//   Bez umówionych sparingów (izolacja efektu obozu). Pomiar: koniec okresu (start sezonu) i pierwsze tygodnie sezonu.
// Kontrole (✓/✗):
//  B1 obóz przyspiesza budowę kondycji w trakcie okresu: maks. dzienna przewaga B − A w (0; 15] pkt, próg 95% nie później.
//  B1s sufit (stan modelu, luka L1): na start sezonu obie drużyny ≥ 90%, |B − A| ≤ 2 — kondycja dobija do 100 bez obozu.
//  B2 obóz podnosi zgranie (B − A w (0; 15] pkt).
//  B3 obóz nie zmienia formy bezpośrednio (|B − A| ≤ 0,5) — forma w okresie idzie tylko ze sparingów i urlopu.
//  B4 granice: kondycja 0–100, zgranie ≤ 100, forma −5…+5 u wszystkich zawodników klubu w każdym wariancie.
//  B5 urazy na treningach w okresie: 0–0,6 na zawodnika i obóz z dwoma treningami dziennie nie zmniejsza ich (B ≥ A).
//  B6 plan „wysoki” zwiększa urazy w okresie względem planu zrównoważonego na obozie (C ≥ B, suma po ziarnach, C > A).
//  B7 przewaga kondycji z obozu nie rośnie w sezonie (|B − A| po N tygodniach ≤ |B − A| na starcie + 1).
//  B8 kluby AI (sztuczny start z kondycji 60): zagranica ≥ kraj ≥ bez obozu, kondycja 80–99% (efektPrzygotowanAI).
//  B9 urazy w pierwszych N tygodniach sezonu w granicach (0–1,5 na zawodnika) w każdym wariancie.
//  ℹ asymetria (bez kontroli): urazy treningowe w okresie u klubu gracza vs kluby AI (luka L3).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wybierzOboz } from "../../src/engine/okres";
import { genOkresu, ustawObciazenie } from "../../src/engine/generatorOkresuPrzygotowawczego/gra";
import { efektPrzygotowanAI, planyAI } from "../../src/engine/generatorOkresuPrzygotowawczego/ai";
import { MIEJSCA, zagraniczne } from "../../src/engine/generatorOkresuPrzygotowawczego/osrodki";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const ZIARNA = Number(arg("--ziarna", "1")), TYG = Number(arg("--tygodnie", "4")), OD = Number(arg("--od", "2026"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const f1 = (x: number) => x.toFixed(1).replace(".", ","), f2 = (x: number) => x.toFixed(2).replace(".", ",");
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

type Wariant = "A" | "B" | "C";
interface Pomiar {
  kond: number; zgr: number; forma: number; morale: number; urazyOkres: number; kadra: number; oboz: string;
  kondPoTyg: number; urazySezon: number; bledy: string[]; traj: number[]; urazyAIokres: number; zawAI: number;
}

const kadraKlubu = (s: StanGry): Zawodnik[] => s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
function granice(s: StanGry, gdzie: string, bl: string[]): void {
  for (const z of kadraKlubu(s)) {
    if (!(z.kondycja >= 0 && z.kondycja <= 100)) bl.push(`${gdzie}: kondycja ${z.kondycja}`);
    if ((z.zgranie ?? 70) > 100) bl.push(`${gdzie}: zgranie ${z.zgranie}`);
    if (!(z.forma >= -5 && z.forma <= 5)) bl.push(`${gdzie}: forma ${z.forma}`);
  }
}

function przebieg(ziarno: number, w: Wariant): Pomiar {
  ustawZiarno(ziarno);
  const s: StanGry = nowaGra("Audyt obozów", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[ziarno % s.ligi[1].kluby.length]);
  const g = genOkresu(s); if (!g || !s.okres) throw new Error("brak okresu przygotowawczego po starcie kariery");
  const k = s.kluby[s.mojKlub];
  let oboz = "bez obozu";
  if (w === "A") wybierzOboz(s, "gen:dom:0");
  else {
    const of = [...g.oferty].filter((x) => x.dni > 0).sort((a, b) => b.efekty.kondycja - a.efekty.kondycja || b.dni - a.dni)[0];
    k.kasa = Math.max(k.kasa, of.kosztKlubu + 1); // kasa nie jest przedmiotem audytu
    const b = wybierzOboz(s, of.id); if (b) throw new Error(`wybór obozu: ${b}`);
    oboz = `${of.nazwa}, ${of.dni} dni, efekt kondycji +${f1(of.efekty.kondycja)}/dzień`;
    if (w === "C") ustawObciazenie(s, "wysokie");
  }
  const bl: string[] = [];
  let n = 0; const traj: number[] = [];
  const obcy = Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== s.mojKlub && s.kluby[z.klubId] && !s.kluby[z.klubId].pozaLiga);
  const ostAI = new Map<string, number | undefined>(obcy.map((z) => [z.id, z.uraz?.od])); let urazyAIokres = 0;
  while (s.okres && n++ < 200) {
    dalejDzien(s); granice(s, `okres d${n}`, bl); traj.push(sr(kadraKlubu(s).map((z) => z.kondycja)));
    for (const z of obcy) { const od = z.uraz?.od; if (od != null && od !== ostAI.get(z.id)) urazyAIokres++; ostAI.set(z.id, od); }
  }
  const kad = kadraKlubu(s);
  const arch = (s as StanGry & { okresyArchiwum?: { urazy: number }[] }).okresyArchiwum ?? [];
  const urazyOkres = arch[arch.length - 1]?.urazy ?? 0;
  const pom: Pomiar = { kond: sr(kad.map((z) => z.kondycja)), zgr: sr(kad.map((z) => z.zgranie ?? 70)), forma: sr(kad.map((z) => z.forma)), morale: sr(kad.map((z) => z.morale)),
    urazyOkres, kadra: kad.length, oboz, kondPoTyg: 0, urazySezon: 0, bledy: bl, traj, urazyAIokres, zawAI: obcy.length };
  // pierwsze tygodnie sezonu: nowe urazy (nowy obiekt urazu = nowe „od”)
  const ost = new Map<string, number | undefined>(kad.map((z) => [z.id, z.uraz?.od]));
  for (let d = 0; d < TYG * 7; d++) {
    dalejDzien(s); granice(s, `sezon d${d + 1}`, bl);
    for (const z of kadraKlubu(s)) { const od = z.uraz?.od; if (od != null && od !== ost.get(z.id)) pom.urazySezon++; ost.set(z.id, od); }
  }
  pom.kondPoTyg = sr(kadraKlubu(s).map((z) => z.kondycja));
  return pom;
}

/** Kluby AI: kondycja po efektPrzygotowanAI przy sztucznym starcie z 60% (bez tego sufit 100 z początku kariery maskuje efekt). */
function efektAI(ziarno: number): { zagr: number[]; kraj: number[]; bez: number[]; max: number; min: number } {
  ustawZiarno(ziarno);
  const s: StanGry = nowaGra("Audyt obozów AI", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[ziarno % s.ligi[1].kluby.length]);
  const plany = planyAI(s, "lato");
  for (const p of Object.values(plany)) for (const id of s.kluby[p.klubId]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) z.kondycja = 60; }
  efektPrzygotowanAI(s, "lato");
  const out = { zagr: [] as number[], kraj: [] as number[], bez: [] as number[], max: 0, min: 100 };
  for (const p of Object.values(plany)) {
    const zs = (s.kluby[p.klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.kontuzja === 0) as Zawodnik[]; if (!zs.length) continue;
    const kd = sr(zs.map((z) => z.kondycja)); out.max = Math.max(out.max, ...zs.map((z) => z.kondycja)); out.min = Math.min(out.min, kd);
    const m = p.oboz ? MIEJSCA.find((x) => x.id === p.oboz!.miejsceId) : undefined;
    (m ? (zagraniczne(m) ? out.zagr : out.kraj) : out.bez).push(kd);
  }
  return out;
}

const t0 = performance.now();
const wyniki: Record<Wariant, Pomiar[]> = { A: [], B: [], C: [] };
for (let i = 0; i < ZIARNA; i++) {
  const zi = OD + i;
  for (const w of ["A", "B", "C"] as Wariant[]) wyniki[w].push(przebieg(zi, w));
  const [a, b, c] = (["A", "B", "C"] as Wariant[]).map((w) => wyniki[w][i]);
  log(`  ziarno ${zi} (${b.oboz}; kadra ${a.kadra}):`);
  for (const [n, x] of [["A bez obozu", a], ["B obóz", b], ["C obóz + wysokie", c]] as const)
    log(`    ${n.padEnd(17)} kondycja ${f1(x.kond)} → po ${TYG} tyg. ${f1(x.kondPoTyg)} | zgranie ${f1(x.zgr)} | forma ${f2(x.forma)} | morale ${f1(x.morale)} | urazy: okres ${x.urazyOkres}, sezon ${x.urazySezon}`);
}
const S = (w: Wariant, f: (p: Pomiar) => number) => sr(wyniki[w].map(f));
const Sum = (w: Wariant, f: (p: Pomiar) => number) => wyniki[w].reduce((a, p) => a + f(p), 0);
const dK = wyniki.B.map((b, i) => b.kond - wyniki.A[i].kond), dZ = wyniki.B.map((b, i) => b.zgr - wyniki.A[i].zgr), dF = wyniki.B.map((b, i) => b.forma - wyniki.A[i].forma);
const dKT = wyniki.B.map((b, i) => b.kondPoTyg - wyniki.A[i].kondPoTyg);
log(`  średnio: kondycja A ${f1(S("A", (p) => p.kond))} / B ${f1(S("B", (p) => p.kond))} / C ${f1(S("C", (p) => p.kond))}; zgranie A ${f1(S("A", (p) => p.zgr))} / B ${f1(S("B", (p) => p.zgr))}; urazy w okresie A ${Sum("A", (p) => p.urazyOkres)} / B ${Sum("B", (p) => p.urazyOkres)} / C ${Sum("C", (p) => p.urazyOkres)}`);

const dzien95 = (tr: number[]) => { const d = tr.findIndex((x) => x >= 95); return d < 0 ? tr.length + 1 : d + 1; };
const dMax = wyniki.B.map((b, i) => Math.max(...b.traj.slice(0, Math.min(b.traj.length, wyniki.A[i].traj.length)).map((x, d) => x - wyniki.A[i].traj[d])));
const d95 = wyniki.B.map((b, i) => [dzien95(wyniki.A[i].traj), dzien95(b.traj)]);
ok("B1 obóz przyspiesza budowę kondycji w okresie (maks. B − A w (0; 15], ≥ 95% nie później)", dMax.every((x) => x > 0 && x <= 15) && d95.every(([a, b]) => b <= a),
  `maks. przewaga w trakcie okresu ${dMax.map(f1).join(" / ")} pkt; dzień przygotowań z kondycją ≥ 95%: A ${d95.map((x) => x[0]).join("/")}, B ${d95.map((x) => x[1]).join("/")}`);
ok("B1s sufit 100: na start sezonu obie drużyny ≥ 90%, |B − A| ≤ 2 (stan modelu — README, luka L1)", dK.every((x) => Math.abs(x) <= 2) && wyniki.A.every((p) => p.kond >= 90) && wyniki.B.every((p) => p.kond >= 90),
  `B − A na start sezonu: ${dK.map(f1).join(" / ")} pkt (A ${f1(S("A", (p) => p.kond))}, B ${f1(S("B", (p) => p.kond))})`);
ok("B2 obóz podnosi zgranie (0; 15]", dZ.every((x) => x > 0 && x <= 15), `B − A: ${dZ.map(f1).join(" / ")} pkt`);
ok("B3 obóz nie zmienia formy bezpośrednio (|Δ| ≤ 0,5)", dF.every((x) => Math.abs(x) <= 0.5), `B − A: ${dF.map(f2).join(" / ")}`);
const bledy = (["A", "B", "C"] as Wariant[]).flatMap((w) => wyniki[w].flatMap((p) => p.bledy));
ok("B4 granice kondycji, zgrania i formy", !bledy.length, bledy.length ? `${bledy.length} naruszeń, np. ${bledy.slice(0, 3).join("; ")}` : "0 naruszeń w okresie i sezonie (wszystkie warianty)");
const naZaw = (w: Wariant) => Sum(w, (p) => p.urazyOkres) / Math.max(1, Sum(w, (p) => p.kadra));
ok("B5 urazy w okresie 0–0,6/zawodnika, obóz ≥ bez obozu", (["A", "B", "C"] as Wariant[]).every((w) => naZaw(w) <= 0.6) && Sum("B", (p) => p.urazyOkres) >= Sum("A", (p) => p.urazyOkres),
  `na zawodnika: A ${f2(naZaw("A"))}, B ${f2(naZaw("B"))}, C ${f2(naZaw("C"))} (suma ${Sum("A", (p) => p.urazyOkres)}/${Sum("B", (p) => p.urazyOkres)}/${Sum("C", (p) => p.urazyOkres)})`);
ok("B6 plan wysoki na obozie zwiększa urazy (C ≥ B, C > A)", Sum("C", (p) => p.urazyOkres) >= Sum("B", (p) => p.urazyOkres) && Sum("C", (p) => p.urazyOkres) > Sum("A", (p) => p.urazyOkres),
  `urazy w okresie: A ${Sum("A", (p) => p.urazyOkres)}, B ${Sum("B", (p) => p.urazyOkres)}, C ${Sum("C", (p) => p.urazyOkres)}`);
ok(`B7 przewaga kondycji nie rośnie w sezonie (po ${TYG} tyg.)`, dKT.every((x, i) => Math.abs(x) <= Math.abs(dK[i]) + 1), `B − A start → po ${TYG} tyg.: ${dK.map((x, i) => `${f1(x)} → ${f1(dKT[i])}`).join(" / ")}`);
const ai = efektAI(OD);
ok("B8 kluby AI (start z kondycji 60): zagranica ≥ kraj ≥ bez obozu, 80–99%", sr(ai.zagr) >= sr(ai.kraj) && sr(ai.kraj) >= sr(ai.bez) && ai.max <= 99 && ai.min >= 75 && sr(ai.bez) >= 80,
  `średnia kondycja AI: zagranica ${f1(sr(ai.zagr))} (${ai.zagr.length} kl.), kraj ${f1(sr(ai.kraj))} (${ai.kraj.length}), bez ${f1(sr(ai.bez))} (${ai.bez.length}); zakres ${f1(ai.min)}–${f1(ai.max)}`);
const naZawS = (w: Wariant) => Sum(w, (p) => p.urazySezon) / Math.max(1, Sum(w, (p) => p.kadra));
ok(`B9 urazy w ${TYG} tyg. sezonu 0–1,5/zawodnika`, (["A", "B", "C"] as Wariant[]).every((w) => naZawS(w) <= 1.5),
  `na zawodnika: A ${f2(naZawS("A"))}, B ${f2(naZawS("B"))}, C ${f2(naZawS("C"))} (suma ${Sum("A", (p) => p.urazySezon)}/${Sum("B", (p) => p.urazySezon)}/${Sum("C", (p) => p.urazySezon)})`);

const aiNaZaw = Sum("A", (p) => p.urazyAIokres) / Math.max(1, Sum("A", (p) => p.zawAI));
log(`ℹ asymetria: urazy w okresie na zawodnika — klub gracza A ${f2(naZaw("A"))} / C ${f2(naZaw("C"))}, kluby AI ${aiNaZaw.toFixed(4).replace(".", ",")} (${Sum("A", (p) => p.urazyAIokres)} na ${Sum("A", (p) => p.zawAI)} zawodników; luka L3 w README)`);
log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓  (${ZIARNA} ziaren × 3 warianty, ${Math.round((performance.now() - t0) / 1000)} s)`);
process.exit(wyn.every(Boolean) ? 0 : 1);
