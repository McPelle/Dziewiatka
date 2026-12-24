// Audyt OBOZÓW I OKRESU PRZYGOTOWAWCZEGO (sesja 5): wpływ obozu/zgrupowania na kondycję, zgranie, formę i urazy — MODEL GRY
// (opis: src/engine/obozy.README.md). Wzory: okres.ts (dzienOkresu — przyrost kondycji/zgrania/morale w dniu obozu),
// generatorOkresuPrzygotowawczego/oboz.ts (efekty ofert), gra.ts (dzienPrzygotowanGen — plan dnia, zmęczenie, urazy
// przeciążeniowe), fazy.ts (OBC, rytm tygodnia na obozie), szczeble.ts (OBCIAZENIA), ai.ts (efektPrzygotowanAI — kluby AI).
//   npx tsx scripts/audyt-szkolenia/obozy.ts [--ziarna 1] [--od 2026] [--tygodnie 4]   (1 ziarno ≈ 1 min; więcej ziaren — przez flock)
// Porównanie parami (te same ziarna świata, ten sam klub 1. ligi, te same losowania urazów — rng z ziarna kariery i dnia):
//   A „bez obozu” (oferta gen:dom:0), B „obóz” (oferta o największym efekcie kondycji), C „obóz + plan wysoki”.
//   Bez umówionych sparingów (izolacja efektu obozu). Pomiar: koniec okresu (start sezonu) i pierwsze tygodnie sezonu.
// Sesja 5 — decyzje L1–L3 (przygotowanie.ts): sufit kondycji z P (88 / 95 / 100 — łamana), wyrównanie w rundzie, ochrona przed urazami
// mięśniowymi w meczu (urazyMeczu.ts), kluby AI tą samą ścieżką (ai.ts: efektPrzygotowanAI — urazy treningowe, P, sufit).
// Kontrole (✓/✗):
//  B1 obóz przyspiesza budowę kondycji w trakcie okresu: maks. dzienna przewaga B − A w (0; 20] pkt, próg 95% nie później.
//  L1a bez obozu (pełny okres — klub trenuje na miejscu): przygotowanie P ≈ 1/3, kondycja na start 93–96; bez przygotowań
//      (P = 0) sufit 88.
//  L1b pełny okres z obozem: mediana P ≥ 0,95, kondycja na start ≥ 97 (sufit 100).
//  L1c wyrównanie: na start B − A ≥ 2 pkt, sufit bez przygotowań dochodzi do 100 po 4.–6. kolejce, po 6 kolejkach |B − A| ≤ 3.
//  L2 urazy mięśniowe w meczu przy P = 1 (kolejki 1–6): −10…−20% (wzór: −18%) (szansa drużyny × udział mięśniowych, Monte Carlo
//     urazMeczowy), pozostałe urazy ±4%, po 12 kolejkach bez ochrony.
//  L3 kluby AI: urazy treningowe w okresie (0,03–0,3 na zawodnika, ta sama baza co gracz), przygotowanie u wszystkich,
//     kondycja z sufitu (zagranica ≥ kraj ≥ bez obozu; bez obozu 91–96), deterministycznie (dwa przebiegi identyczne).
//  B2 obóz podnosi zgranie (B − A w (0; 15] pkt).
//  B3 obóz nie zmienia formy bezpośrednio (|B − A| ≤ 0,5) — forma w okresie idzie tylko ze sparingów i urlopu.
//  B4 granice: kondycja 0–100, zgranie ≤ 100, forma −5…+5 u wszystkich zawodników klubu w każdym wariancie.
//  B5 urazy na treningach w okresie: 0–0,6 na zawodnika i obóz z dwoma treningami dziennie nie zmniejsza ich (B ≥ A).
//  B6 plan „wysoki” zwiększa urazy w okresie względem planu zrównoważonego na obozie (C ≥ B, suma po ziarnach, C > A).
//  B7 przewaga kondycji z obozu nie rośnie w sezonie (|B − A| po N tygodniach ≤ |B − A| na starcie + 1).
//  B9 urazy w pierwszych N tygodniach sezonu w granicach (0–1,5 na zawodnika) w każdym wariancie.
//  L4 liga w kolejkach 1–6 (ten sam świat i ziarno, model sufitu sprzed zmiany 85/90/100 vs obecny): gole/mecz, remisy,
//     zwycięstwa gospodarzy, nowe urazy wszystkich lig — różnice w granicach szumu, zakresy ligi (pomiń: --bez-ligi, ≈ +1 min).
//  ℹ urazy mięśniowe w pierwszych N tygodniach sezonu A / B / C (mała próba — bez kontroli; L2 sprawdza wzór).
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
import { PRZYGOTOWANIE, sufitKondycjiSezonu, sufitZPrzygotowania, ochronaMiesniowaKlubu } from "../../src/engine/generatorOkresuPrzygotowawczego/przygotowanie";
import { szansaUrazuDruzyny, urazMeczowy } from "../../src/engine/urazyMeczu";
import { URAZ_PRZECIAZENIOWY } from "../../src/engine/urazy";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const ZIARNA = Number(arg("--ziarna", "1")), TYG = Number(arg("--tygodnie", "7")), OD = Number(arg("--od", "2026"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const f1 = (x: number) => x.toFixed(1).replace(".", ","), f2 = (x: number) => x.toFixed(2).replace(".", ",");
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

type Wariant = "A" | "B" | "C";
interface Pomiar {
  kond: number; zgr: number; forma: number; morale: number; urazyOkres: number; kadra: number; oboz: string;
  kondPoTyg: number; urazySezon: number; urazySezonMiesn: number; bledy: string[]; traj: number[]; P: number;
  /** po każdej kolejce (po regeneracji tygodnia): rozegrane kolejki rundy, średnia kondycja kadry */
  kolejki: { n: number; kond: number }[]; Pmed: number;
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
  while (s.okres && n++ < 200) { dalejDzien(s); granice(s, `okres d${n}`, bl); traj.push(sr(kadraKlubu(s).map((z) => z.kondycja))); }
  const kad = kadraKlubu(s);
  const arch = (s as StanGry & { okresyArchiwum?: { urazy: number }[] }).okresyArchiwum ?? [];
  const urazyOkres = arch[arch.length - 1]?.urazy ?? 0;
  const pom: Pomiar = { kond: sr(kad.map((z) => z.kondycja)), zgr: sr(kad.map((z) => z.zgranie ?? 70)), forma: sr(kad.map((z) => z.forma)), morale: sr(kad.map((z) => z.morale)),
    urazyOkres, kadra: kad.length, oboz, kondPoTyg: 0, urazySezon: 0, urazySezonMiesn: 0, bledy: bl, traj, P: sr(kad.map((z) => z.przygotowanie?.p ?? -1)), Pmed: [...kad.map((z) => z.przygotowanie?.p ?? -1)].sort((a, b) => a - b)[Math.floor(kad.length / 2)], kolejki: [] };
  const k0 = s.kolejka;
  // pierwsze tygodnie sezonu: nowe urazy (nowy obiekt urazu = nowe „od”)
  const ost = new Map<string, number | undefined>(kad.map((z) => [z.id, z.uraz?.od]));
  for (let d = 0; d < TYG * 7; d++) {
    dalejDzien(s); granice(s, `sezon d${d + 1}`, bl);
    for (const z of kadraKlubu(s)) { const od = z.uraz?.od; if (od != null && od !== ost.get(z.id)) { pom.urazySezon++; if (URAZ_PRZECIAZENIOWY.test(z.uraz!.typ)) pom.urazySezonMiesn++; } ost.set(z.id, od); }
    if (s.kolejka - k0 > (pom.kolejki[pom.kolejki.length - 1]?.n ?? 0)) pom.kolejki.push({ n: s.kolejka - k0, kond: sr(kadraKlubu(s).map((z) => z.kondycja)) });
  }
  pom.kondPoTyg = sr(kadraKlubu(s).map((z) => z.kondycja));
  return pom;
}

/** Kluby AI: efektPrzygotowanAI na starcie kariery (kondycja sztucznie 60 — wynik ma nie zależeć od stanu sprzed okresu). */
function efektAI(ziarno: number): { zagr: number[]; kraj: number[]; bez: number[]; max: number; min: number; urazy: number; zaw: number; poz2: [number, number]; bezPrzyg: number; Pzagr: number[]; slad: string; ochrona: number } {
  ustawZiarno(ziarno);
  const s: StanGry = nowaGra("Audyt obozów AI", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[ziarno % s.ligi[1].kluby.length]);
  const plany = planyAI(s, "lato");
  for (const p of Object.values(plany)) for (const id of s.kluby[p.klubId]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) z.kondycja = 60; }
  const e = efektPrzygotowanAI(s, "lato");
  const out = { zagr: [] as number[], kraj: [] as number[], bez: [] as number[], max: 0, min: 100, urazy: e.urazy, zaw: e.zawodnikow, poz2: e.wgPoziomu[2] ?? [0, 0], bezPrzyg: 0, Pzagr: [] as number[], slad: "", ochrona: 0 };
  let slad = 0;
  for (const p of Object.values(plany)) {
    const wsz = (s.kluby[p.klubId]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    out.bezPrzyg += wsz.filter((z) => !z.przygotowanie).length;
    for (const z of wsz) slad += z.kondycja * 7 + (z.przygotowanie?.p ?? 0) * 1000 + (z.uraz?.do ?? 0);
    const zs = wsz.filter((z) => z.kontuzja === 0); if (!zs.length) continue;
    const kd = sr(zs.map((z) => z.kondycja)); out.max = Math.max(out.max, ...zs.map((z) => z.kondycja)); out.min = Math.min(out.min, kd);
    const m = p.oboz ? MIEJSCA.find((x) => x.id === p.oboz!.miejsceId) : undefined;
    (m ? (zagraniczne(m) ? out.zagr : out.kraj) : out.bez).push(kd);
    if (m && zagraniczne(m)) out.Pzagr.push(sr(zs.map((z) => z.przygotowanie?.p ?? 0)));
  }
  out.slad = `${e.urazy}|${slad.toFixed(3)}`;
  s.okres = undefined; // runda: ochrona L2 u klubów AI (średnio)
  const ids = Object.keys(plany); out.ochrona = sr(ids.map((id) => ochronaMiesniowaKlubu(s, id)));
  return out;
}

/** L2: ryzyko urazu mięśniowego / pozostałych w meczu przy danym przygotowaniu całej kadry (n — kolejki rundy). */
function ryzykoMeczu(ziarno: number, P: number | null, n: number, N = 30000): { miesn: number; inne: number } {
  ustawZiarno(ziarno);
  const s: StanGry = nowaGra("Audyt L2", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[ziarno % s.ligi[1].kluby.length]);
  s.okres = undefined; s.kolejka = 12;
  const kl = s.mojKlub; const kad = kadraKlubu(s);
  for (const z of kad) { if (P == null) delete z.przygotowanie; else z.przygotowanie = { p: P, k0: s.kolejka - n, sez: s.sezon }; z.kontuzja = 0; z.uraz = undefined; }
  const pT = szansaUrazuDruzyny(s, kl, 1);
  ustawZiarno(ziarno + 77); let m = 0;
  for (let i = 0; i < N; i++) { const z = kad[i % kad.length]; if (URAZ_PRZECIAZENIOWY.test(urazMeczowy(s, z, kl).typ)) m++; }
  return { miesn: pT * m / N, inne: pT * (N - m) / N };
}

/** L4: liga w pierwszych kolejkach — ten sam świat (ziarno) z wybranym modelem sufitu L1 (parametry PRZYGOTOWANIE podmienione
 *  na czas przebiegu): gole/mecz, remisy, zwycięstwa gospodarzy w kolejkach 1–KOL wszystkich lig i nowe urazy w tym czasie. */
type ModelSufitu = { sufitMin: number; sufitBezObozu: number; sufitMaks: number };
function ligaStart(ziarno: number, model: ModelSufitu, KOL = 6): { mecze: number; gole: number; remisy: number; gosp: number; urazy: number; zaw: number; kond: number } {
  const P = PRZYGOTOWANIE as unknown as ModelSufitu, stary = { sufitMin: P.sufitMin, sufitBezObozu: P.sufitBezObozu, sufitMaks: P.sufitMaks };
  Object.assign(P, model);
  try {
    ustawZiarno(ziarno);
    const s: StanGry = nowaGra("Audyt L4", SCIEZKI.find((x) => x.id === "krakow-i")!);
    rozpocznijKariere(s, [...s.ligi[1].kluby].sort()[ziarno % s.ligi[1].kluby.length]);
    let n = 0; while (s.okres && n++ < 200) dalejDzien(s);
    const k0 = s.kolejka; const ost = new Map<string, number | undefined>(); let urazy = 0;
    const wLigach = () => s.ligi.flatMap((l) => l.kluby).flatMap((id) => s.kluby[id]?.zawodnicy ?? []);
    for (const id of wLigach()) ost.set(id, s.zawodnicy[id]?.uraz?.od);
    const kondStart = sr(wLigach().map((id) => s.zawodnicy[id]?.kondycja ?? 0));
    let d = 0;
    while (s.kolejka - k0 < KOL && d++ < 120) {
      dalejDzien(s);
      for (const id of wLigach()) { const od = s.zawodnicy[id]?.uraz?.od; if (od != null && od !== ost.get(id)) urazy++; ost.set(id, od); }
    }
    let mecze = 0, gole = 0, remisy = 0, gosp = 0;
    for (const l of s.ligi) for (const kol of l.wyniki.slice(0, KOL)) for (const w of kol ?? []) {
      if (!w || w.anulowany || w.walkower) continue;
      mecze++; gole += w.gd + w.gg; if (w.gd === w.gg) remisy++; else if (w.gd > w.gg) gosp++;
    }
    return { mecze, gole: gole / Math.max(1, mecze), remisy: (100 * remisy) / Math.max(1, mecze), gosp: (100 * gosp) / Math.max(1, mecze), urazy, zaw: ost.size, kond: kondStart };
  } finally { Object.assign(P, stary); }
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
ok("B1 obóz przyspiesza budowę kondycji w okresie (maks. B − A w (0; 20], ≥ 95% nie później)", dMax.every((x) => x > 0 && x <= 20) && d95.every(([a, b]) => b <= a),
  `maks. przewaga w trakcie okresu ${dMax.map(f1).join(" / ")} pkt; dzień przygotowań z kondycją ≥ 95%: A ${d95.map((x) => x[0]).join("/")}, B ${d95.map((x) => x[1]).join("/")}`);
ok("L1a bez obozu (pełny okres, trening na miejscu): P ≈ 1/3, kondycja na start 93–96; P = 0 → sufit 88", sufitZPrzygotowania(0) === 88 && Math.abs(sufitZPrzygotowania(1 / 3) - 95) < 1e-9 && sufitZPrzygotowania(1) === 100 && wyniki.A.every((p) => p.kond >= 93 && p.kond <= 96 && p.P >= 0.25 && p.P <= 0.34),
  `A: kondycja ${wyniki.A.map((p) => f1(p.kond)).join(" / ")}, P ${wyniki.A.map((p) => f2(p.P)).join(" / ")}; sufit P = 0: ${sufitZPrzygotowania(0)}, P = 1/3: ${f1(sufitZPrzygotowania(1 / 3))}`);
ok("L1b pełny okres z obozem: mediana P ≥ 0,95, kondycja na start ≥ 97 (sufit 100)", wyniki.B.every((p) => p.Pmed >= 0.95 && p.kond >= 97),
  `B: kondycja ${wyniki.B.map((p) => f1(p.kond)).join(" / ")}, P średnio ${wyniki.B.map((p) => f2(p.P)).join(" / ")} (mediana ${wyniki.B.map((p) => f2(p.Pmed)).join(" / ")}; niżej: urazy, zostali w domu); C (plan wysoki): ${wyniki.C.map((p) => f1(p.kond)).join(" / ")}`);
{
  const zt = { przygotowanie: { p: 0, k0: 0, sez: 0 } } as Zawodnik; const st = { sezon: 0, kolejka: 0 } as StanGry;
  const sufity = [1, 2, 3, 4, 5, 6, 7].map((r) => { st.kolejka = r - 1; return sufitKondycjiSezonu(st, zt); }); // regeneracja po meczu r-tej kolejki
  const r100 = sufity.findIndex((x) => x >= 100) + 1;
  const po6 = wyniki.B.map((b, i) => { const a = wyniki.A[i]; const kb = b.kolejki.find((x) => x.n >= 6), ka = a.kolejki.find((x) => x.n >= 6); return kb && ka ? kb.kond - ka.kond : NaN; });
  ok("L1c wyrównanie: start B − A ≥ 2, sufit P = 0 → 100 po 4.–6. kolejce, po 6 kolejkach |B − A| ≤ 3", dK.every((x) => x >= 2) && r100 >= 4 && r100 <= 6 && po6.every((x) => Math.abs(x) <= 3),
    `sufit po kolejkach 1–7 (P = 0): ${sufity.map(f1).join(" → ")}; B − A start ${dK.map(f1).join(" / ")}, po 6 kolejkach ${po6.map(f1).join(" / ")}; A po kolejkach: ${wyniki.A[0].kolejki.map((x) => f1(x.kond)).join(" ")}, B: ${wyniki.B[0].kolejki.map((x) => f1(x.kond)).join(" ")}`);
}
{
  const r0 = ryzykoMeczu(OD, null, 0), r1 = ryzykoMeczu(OD, 1, 0), r13 = ryzykoMeczu(OD, 1 / 3, 0), r12 = ryzykoMeczu(OD, 1, 12);
  const dm = r1.miesn / r0.miesn - 1, di = r1.inne / r0.inne - 1, dm13 = r13.miesn / r0.miesn - 1, dm12 = r12.miesn / r0.miesn - 1;
  const pr = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;
  ok("L2 urazy mięśniowe w meczu przy P = 1: −10…−20% (kolejki 1–6), pozostałe ±4%, po 12 kolejkach bez ochrony", dm <= -0.1 && dm >= -0.22 && Math.abs(di) <= 0.04 && Math.abs(dm12) <= 0.03,
    `mięśniowe ${pr(dm)} (P = 1/3, bez obozu: ${pr(dm13)}; 12. kolejka: ${pr(dm12)}), pozostałe ${pr(di)}; szansa na mecz bez przygotowania: mięśniowe ${f2(r0.miesn * 100)}%, inne ${f2(r0.inne * 100)}%`);
}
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
const ai = efektAI(OD), ai2 = efektAI(OD);
const aiNaZaw = ai.urazy / Math.max(1, ai.zaw);
ok("L3 kluby AI: urazy treningowe 0,03–0,3/zawodnika, przygotowanie u wszystkich, kondycja z sufitu (zagranica ≥ kraj ≥ bez; bez 91–96), deterministycznie",
  aiNaZaw >= 0.03 && aiNaZaw <= 0.3 && ai.bezPrzyg === 0 && sr(ai.zagr) >= sr(ai.kraj) && sr(ai.kraj) >= sr(ai.bez) && sr(ai.bez) >= 91 && sr(ai.bez) <= 96 && ai.max <= 100 && ai.slad === ai2.slad && ai.ochrona > 0,
  `urazy w okresie ${ai.urazy} na ${ai.zaw} zawodników (${f2(aiNaZaw)}; kluby AI 1. Ligi ${ai.poz2[0]}/${ai.poz2[1]} = ${f2(ai.poz2[0] / Math.max(1, ai.poz2[1]))}; gracz A ${f2(naZaw("A"))}, bez pogody u AI); kondycja: zagranica ${f1(sr(ai.zagr))} (${ai.zagr.length} kl., P ${f2(sr(ai.Pzagr))}), kraj ${f1(sr(ai.kraj))} (${ai.kraj.length}), bez ${f1(sr(ai.bez))} (${ai.bez.length}); bez przygotowania ${ai.bezPrzyg}; ochrona L2 średnio ${(ai.ochrona * 100).toFixed(1).replace(".", ",")}%; powtórka ${ai.slad === ai2.slad ? "identyczna" : "RÓŻNA"}`);
const naZawS = (w: Wariant) => Sum(w, (p) => p.urazySezon) / Math.max(1, Sum(w, (p) => p.kadra));
ok(`B9 urazy w ${TYG} tyg. sezonu 0–1,5/zawodnika`, (["A", "B", "C"] as Wariant[]).every((w) => naZawS(w) <= 1.5),
  `na zawodnika: A ${f2(naZawS("A"))}, B ${f2(naZawS("B"))}, C ${f2(naZawS("C"))} (suma ${Sum("A", (p) => p.urazySezon)}/${Sum("B", (p) => p.urazySezon)}/${Sum("C", (p) => p.urazySezon)})`);

if (!process.argv.includes("--bez-ligi")) {
  // L4 (decyzja sesji 5: sufit bez obozu 95, z obozem 100): rozkład wyników ligi i urazy w kolejkach 1–6 nie wychodzą poza
  // zakresy modelu sprzed zmiany (85 / 90 / 100) — ten sam świat i ziarno, różni się tylko model sufitu. Progi: różnice
  // w granicach szumu dwóch przebiegów (~1,5 błędu standardowego przy ~500 meczach) i zakresy bezwzględne ligi.
  const STARY: ModelSufitu = { sufitMin: 85, sufitBezObozu: 90, sufitMaks: 100 };
  const a = ligaStart(OD, STARY), b = ligaStart(OD, { sufitMin: PRZYGOTOWANIE.sufitMin, sufitBezObozu: PRZYGOTOWANIE.sufitBezObozu, sufitMaks: PRZYGOTOWANIE.sufitMaks });
  const zakres = (x: typeof a) => x.gole >= 2.2 && x.gole <= 3.8 && x.remisy >= 15 && x.remisy <= 35 && x.gosp >= 35 && x.gosp <= 58;
  const dU = a.urazy ? b.urazy / a.urazy - 1 : 0;
  const opis = (x: typeof a) => `${x.mecze} meczów, gole ${f2(x.gole)}/mecz, remisy ${f1(x.remisy)}%, gospodarze ${f1(x.gosp)}%, urazy ${x.urazy} (${f2((100 * x.urazy) / Math.max(1, x.zaw))}% zawodników), kondycja na start ${f1(x.kond)}`;
  ok("L4 liga w kolejkach 1–6: wyniki i urazy jak w modelu sprzed zmiany (|Δ goli| ≤ 0,25, |Δ remisów|, |Δ gospodarzy| ≤ 5 p.p., urazy ±20%, zakresy ligi)",
    zakres(a) && zakres(b) && Math.abs(b.gole - a.gole) <= 0.25 && Math.abs(b.remisy - a.remisy) <= 5 && Math.abs(b.gosp - a.gosp) <= 5 && Math.abs(dU) <= 0.2,
    `przed (85/90/100): ${opis(a)} | po (${PRZYGOTOWANIE.sufitMin}/${PRZYGOTOWANIE.sufitBezObozu}/${PRZYGOTOWANIE.sufitMaks}): ${opis(b)}; urazy ${dU >= 0 ? "+" : ""}${(100 * dU).toFixed(1).replace(".", ",")}%`);
}
log(`ℹ urazy mięśniowe w ${TYG} tyg. sezonu: A ${Sum("A", (p) => p.urazySezonMiesn)} / B ${Sum("B", (p) => p.urazySezonMiesn)} / C ${Sum("C", (p) => p.urazySezonMiesn)} (z wszystkich ${Sum("A", (p) => p.urazySezon)} / ${Sum("B", (p) => p.urazySezon)} / ${Sum("C", (p) => p.urazySezon)}; mała próba — bez kontroli)`);
log(`ℹ parametry: ${JSON.stringify(PRZYGOTOWANIE)}`);
log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓  (${ZIARNA} ziaren × 3 warianty, ${Math.round((performance.now() - t0) / 1000)} s)`);
process.exit(wyn.every(Boolean) ? 0 : 1);
