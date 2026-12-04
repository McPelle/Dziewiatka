// Balans rozbudowanego treningu klubowego — pełna gra headless (dalejDzien, mecze, okresy przygotowawcze, nowy sezon)
// na wybranych szczeblach, wariant PRZED (rozbudowa wyłączona) i PO (włączona), to samo ziarno.
// Mierzy: przyrost OVR wg wieku, urazy na 1000 h ekspozycji (trening / mecz) wobec danych epidemiologicznych,
// rozkład ACWR i wellness, średni OVR kadry (bez eksplozji / zapaści), przygotowanie meczowe, koszty i kary.
//   npx tsx scripts/trening/balans.ts                                 → poziomy 1,4,8 × 2 sezony, PRZED i PO
//   npx tsx scripts/trening/balans.ts --poziom 1 --sezony 3 --wariant po --szablon klasyczny
//   npx tsx scripts/trening/balans.ts --pokrycie                      → które umiejętności rozwijają ćwiczenia
import "../testy-gry/srodowisko";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien, dzisiaj } from "../../src/engine/dzien";
import { RODZINY } from "../../src/engine/generatorTreningu/cwiczenia";
import { DEF_UM, GRUPY_WIDOCZNE, type KluczUm } from "../../src/engine/umiejetnosci";
import { ustawRozbudoweTreningu } from "../../src/engine/generatorTreningu/tydzien";
import { acwr, stanTreningu, type KodSzablonu } from "../../src/engine/generatorTreningu/stan";
import { przygotowanieMeczu } from "../../src/engine/generatorTreningu/przygotowanie";
import { ustawPlanIndywidualny, ustawMentora, kandydaciMentora } from "../../src/engine/generatorTreningu/indywidualne";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d?: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const out = (t: string) => process.stdout.write(t + "\n");
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };

if (argv.includes("--pokrycie")) {
  const pok = new Map<string, string[]>();
  for (const r of RODZINY) for (const [k, w] of Object.entries(r.um)) if (w) (pok.get(k) ?? pok.set(k, []).get(k)!).push(r.id);
  const klucze = [...GRUPY_WIDOCZNE.flatMap((g) => g.klucze), "slabN" as KluczUm];
  let brak = 0;
  for (const k of klucze) { const l = pok.get(k) ?? []; if (!l.length && k !== "ekscen" && k !== "piast" && k !== "slabN") brak++; out(`${DEF_UM[k].nazwa.padEnd(24)} ${String(l.length).padStart(2)}  ${l.slice(0, 6).join(", ")}${k === "slabN" ? "  (+ plan indywidualny, blok „gra słabszą nogą”)" : k === "ekscen" || k === "piast" ? "  (skłonność — nie trenuje się)" : ""}`); }
  out(`\nUmiejętności bez ćwiczeń: ${brak}`);
  process.exit(brak ? 1 : 0);
}

const POZIOMY = (arg("poziom", "1,4,8")!).split(",").map(Number);
const SEZONY = Number(arg("sezony", "2"));
const WARIANT = arg("wariant");
const SZABLON = arg("szablon", "auto") as KodSzablonu;
const ZIARNO = Number(arg("ziarno", "4242"));
const KLUB = Number(arg("klub", "2"));
const KLUBY = Number(arg("kluby", "1"));
const PASMA: [number, number][] = [[16, 19], [20, 22], [23, 26], [27, 29], [30, 32], [33, 45]];

interface Wynik {
  poziom: number; liga: string; wariant: string; sezony: number;
  dOvr: Record<string, number[]>; ovrKadry: number[]; urT: number; urM: number; urO: number; hT: number; hM: number; dniUrazu: number;
  acwrStrefy: [number, number, number, number]; well: number[]; kary: number; koszty: number; atak: number[]; obrona: number[]; sfgMin: number[]; rywMin: number[]; zawSez: number; czasS: number; pkt: number[];
}

function przebieg(poziom: number, po: boolean): Wynik {
  ustawZiarno(ZIARNO + poziom * 101 + KLUB * 7);
  ustawRozbudoweTreningu(po);
  const t0 = performance.now();
  const s: StanGry = cisza(() => nowaGra("Balans", undefined));
  const liga = s.ligi[poziom - 1];
  cisza(() => rozpocznijKariere(s, liga.kluby[KLUB % liga.kluby.length]));
  const w: Wynik = { poziom, liga: liga.nazwa, wariant: po ? "PO" : "PRZED", sezony: SEZONY, dOvr: {}, ovrKadry: [], urT: 0, urM: 0, urO: 0, hT: 0, hM: 0, dniUrazu: 0, acwrStrefy: [0, 0, 0, 0], well: [], kary: 0, koszty: 0, atak: [], obrona: [], sfgMin: [], rywMin: [], zawSez: 0, czasS: 0, pkt: [] };
  if (po) { const st = stanTreningu(s); st.szablon = SZABLON; if (SZABLON === "auto" && arg("autoplan")) st.auto = true; if (arg("fokus-um")) st.fokusUm = arg("fokus-um") as typeof st.fokusUm; }
  const kadra = () => s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  for (let sez = 0; sez < SEZONY; sez++) {
    const start = new Map(kadra().map((z) => [z.id, { u: z.umiej, wiek: z.wiek }]));
    w.ovrKadry.push(kadra().reduce((a, z) => a + z.umiej, 0) / Math.max(1, kadra().length));
    if (po && arg("indyw")) cisza(() => { // plany indywidualne i mentorzy dla młodych (sprawdzenie, że nie rozsadzają balansu)
      for (const z of kadra().filter((x) => x.wiek <= 21).slice(0, 3)) { ustawPlanIndywidualny(s, z.id, z.poz === "BR" ? "ref" : "wyk"); const m = kandydaciMentora(s, z)[0]; if (m) ustawMentora(s, z.id, m.id); }
    });
    let g = 0;
    while (!s.koniecSezonu && g++ < 600) {
      const d = s.okres ? null : dzisiaj(s);
      const meczDzis = !!d && (d.typ === "mecz" || d.typ === "puchar" || d.typ === "europa");
      const przedK = new Set(kadra().filter((z) => z.kontuzja > 0).map((z) => z.id));
      const przedM = new Map(kadra().map((z) => [z.id, z.mecze ?? 0]));
      const st = s.planTreningu; const kPrzed = st?.tydz.k, minPrzed = st?.tydz.min ?? 0, obPrzed = st?.tydz.obecni ?? 0; const wOkresie = !!s.okres;
      if (meczDzis && po) { const p = przygotowanieMeczu(s); w.atak.push(p.atak); w.obrona.push(p.obrona); if (st) { w.sfgMin.push(st.tydz.sfg); w.rywMin.push(st.tydz.rywal); } }
      cisza(() => { try { dalejDzien(s); } catch (e) { process.stderr.write(`wyjątek: ${(e as Error).message}\n`); } });
      // ekspozycja treningowa: minuty zajęć dnia × obecni (bez odnowy); okres przygotowawczy — szacunek wg szczebla
      const st2 = s.planTreningu;
      if (st2) {
        const nowyT = st2.tydz.k !== kPrzed;
        const dm = st2.tydz.min - (nowyT ? 0 : minPrzed), dob = st2.tydz.obecni - (nowyT ? 0 : obPrzed);
        if (dm > 0 && dob > 0) w.hT += dm / 60 * dob * 0.92; // zawodnikogodziny (≈8% minut to odprawy bez ryzyka)
      }
      let mecz = false;
      for (const z of kadra()) {
        const dm = (z.mecze ?? 0) - (przedM.get(z.id) ?? z.mecze ?? 0);
        if (dm > 0) { mecz = true; w.hM += dm * (s.taktyka.sklad.includes(z.id) ? 1.5 : 0.45); }
      }
      for (const z of kadra()) if (z.kontuzja > 0 && !przedK.has(z.id)) {
        if (mecz || meczDzis) w.urM++; else if (wOkresie || s.okres) w.urO++; else w.urT++;
        w.dniUrazu += z.uraz ? z.uraz.do - z.uraz.od : z.kontuzja * 7;
      }
      if (st2) for (const z of kadra()) { const r = st2.obc[z.id]; if (!r || z.kontuzja > 0 || s.okres) continue; const x = acwr(r); w.acwrStrefy[x < 0.8 ? 0 : x <= 1.3 ? 1 : x <= 1.5 ? 2 : 3]++; w.well.push(r.w); }
    }
    if (st()) w.kary = Object.values(s.planTreningu!.karySezon).reduce((a, b) => a + b, 0);
    w.zawSez += kadra().length;
    for (const z of kadra()) {
      const p = start.get(z.id); if (!p) continue;
      const pas = PASMA.find(([a, b]) => p.wiek >= a && p.wiek <= b); if (!pas) continue;
      (w.dOvr[`${pas[0]}–${pas[1]}`] ??= []).push(z.umiej - p.u);
    }
    const tab = s.ligi[s.kluby[s.mojKlub].poziom - 1];
    w.pkt.push(tab ? 0 : 0);
    if (sez < SEZONY - 1) cisza(() => { try { nowySezon(s); } catch (e) { process.stderr.write(`nowySezon: ${(e as Error).message}\n`); } });
  }
  w.ovrKadry.push(kadra().reduce((a, z) => a + z.umiej, 0) / Math.max(1, kadra().length));
  w.czasS = (performance.now() - t0) / 1000;
  if (!po) w.hT = szacujTreningPrzed(s, SEZONY);
  return w;
  function st() { return s.planTreningu; }
}
/** Wariant PRZED nie liczy minut — ekspozycja z typowej liczby treningów szczebla (×  ~85 min × 20 zawodników × tygodnie). */
function szacujTreningPrzed(s: StanGry, sezony: number): number {
  const p = s.kluby[s.mojKlub].poziom; const tr = [6, 6, 5, 4, 4, 3, 3, 2, 2][Math.min(8, p - 1)];
  return tr * 1.4 * 20 * 40 * sezony;
}

const sr = (t: number[]) => (t.length ? t.reduce((a, b) => a + b, 0) / t.length : NaN);
const f2 = (x: number) => (Number.isFinite(x) ? (x >= 0 ? "+" : "") + x.toFixed(2) : "  —  ");
function drukuj(w: Wynik) {
  out(`\n— ${w.wariant} · poziom ${w.poziom} (${w.liga}) · ${w.sezony} sez. · ${w.czasS.toFixed(0)} s`);
  out(`  śr. OVR kadry na starcie sezonów i na końcu: ${w.ovrKadry.map((x) => x.toFixed(1)).join(" → ")}`);
  for (const k of Object.keys(w.dOvr).sort()) out(`  wiek ${k.padEnd(6)} n=${String(w.dOvr[k].length).padStart(3)}  ΔOVR/sezon ${f2(sr(w.dOvr[k]))}`);
  const T = w.urT / Math.max(1, w.hT) * 1000, Mm = w.urM / Math.max(1, w.hM) * 1000;
  out(`  urazy: trening ${w.urT} (${T.toFixed(1)}/1000 h, ekspozycja ${Math.round(w.hT)} h) · mecz ${w.urM} (${Mm.toFixed(1)}/1000 h, ${Math.round(w.hM)} h) · okres przygotowawczy ${w.urO} · na zawodnika/sezon ${((w.urT + w.urM + w.urO) / Math.max(1, w.zawSez)).toFixed(2)} · śr. przerwa ${Math.round(w.dniUrazu / Math.max(1, w.urT + w.urM + w.urO))} dni`);
  const S = w.acwrStrefy.reduce((a, b) => a + b, 0);
  if (S) out(`  ACWR (dni-zawodnik): <0,8 ${(100 * w.acwrStrefy[0] / S).toFixed(0)}% · 0,8–1,3 ${(100 * w.acwrStrefy[1] / S).toFixed(0)}% · 1,3–1,5 ${(100 * w.acwrStrefy[2] / S).toFixed(0)}% · >1,5 ${(100 * w.acwrStrefy[3] / S).toFixed(0)}% · wellness śr. ${sr(w.well).toFixed(1)}`);
  if (w.atak.length) out(`  przygotowanie meczowe: atak ×${sr(w.atak).toFixed(3)} (${Math.min(...w.atak).toFixed(3)}–${Math.max(...w.atak).toFixed(3)}) · obrona ×${sr(w.obrona).toFixed(3)} · SFG śr. ${sr(w.sfgMin).toFixed(0)} min/tydz. · pod rywala ${sr(w.rywMin).toFixed(0)} min · kary w ostatnim sezonie ${w.kary} zł`);
}

if (WARIANT) {
  const w = przebieg(POZIOMY[0], WARIANT === "po");
  drukuj(w);
  process.stdout.write(`@@${JSON.stringify({ ...w, well: [sr(w.well)] })}\n`);
} else {
  out(`Balans treningu: poziomy ${POZIOMY.join(",")} · ${SEZONY} sezony · szablon ${SZABLON} · ziarno ${ZIARNO}`);
  out("Odniesienie (UEFA ECIS, Ekstrand i in. 2011; amatorzy — van Beijsterveldt 2015): trening 2–5 urazów/1000 h, mecz 15–30/1000 h, zawodowiec ~2 urazy/sezon, ~37% mięśniowe.");
  const TSX = path.join(__dirname, "..", "..", "node_modules", ".bin", "tsx");
  const WSZ: Wynik[] = [];
  process.on("exit", () => {
    out("\n══ PODSUMOWANIE (wszystkie kluby)");
    for (const p of POZIOMY) {
      const lin: string[] = [];
      for (const v of ["PRZED", "PO"]) {
        const L = WSZ.filter((w) => w.poziom === p && w.wariant === v); if (!L.length) continue;
        const pas = [...new Set(L.flatMap((w) => Object.keys(w.dOvr)))].sort();
        const sum = (f: (w: Wynik) => number) => L.reduce((a, w) => a + f(w), 0);
        lin.push(`  ${v.padEnd(5)} ΔOVR/sez: ${pas.map((k) => `${k} ${f2(sr(L.flatMap((w) => w.dOvr[k] ?? [])))}`).join(" · ")} | urazy tren. ${(sum((w) => w.urT) / Math.max(1, sum((w) => w.hT)) * 1000).toFixed(1)}/1000 h · mecz ${(sum((w) => w.urM) / Math.max(1, sum((w) => w.hM)) * 1000).toFixed(1)}/1000 h · na zaw./sez. ${(sum((w) => w.urT + w.urM + w.urO) / Math.max(1, sum((w) => w.zawSez))).toFixed(2)}`);
      }
      out(`— poziom ${p}\n${lin.join("\n")}`);
    }
  });
  for (const p of POZIOMY) for (let kl = 0; kl < KLUBY; kl++) {
    const wyn: Wynik[] = [];
    for (const v of ["przed", "po"]) {
      const r = spawnSync(TSX, [__filename, "--poziom", String(p), "--klub", String(2 + kl * 3), "--sezony", String(SEZONY), "--wariant", v, "--szablon", SZABLON, "--ziarno", String(ZIARNO), ...(argv.includes("--indyw") ? ["--indyw", "1"] : []), ...(arg("fokus-um") ? ["--fokus-um", arg("fokus-um")!] : [])], { cwd: path.join(__dirname, "..", ".."), encoding: "utf8", env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3072" }, maxBuffer: 1 << 26 });
      const l = (r.stdout ?? "").split("\n").find((x) => x.startsWith("@@"));
      if (!l) { out(`  [${v}] błąd: ${(r.stderr ?? "").split("\n").slice(-6).join(" | ")}`); continue; }
      const w = JSON.parse(l.slice(2)) as Wynik; wyn.push(w);
    }
    if (wyn.length === 2) wyn[0].hT = wyn[1].hT; // PRZED nie mierzy minut zajęć — ta sama kadra i rytm tygodnia co PO
    for (const w of wyn) { drukuj(w); WSZ.push(w); }
    if (wyn.length === 2) {
      out(`  ═ różnica PO−PRZED: ΔOVR/sezon ${Object.keys(wyn[1].dOvr).sort().map((k) => `${k}: ${f2(sr(wyn[1].dOvr[k]) - sr(wyn[0].dOvr[k] ?? []))}`).join(" · ")}`);
    }
  }
}
