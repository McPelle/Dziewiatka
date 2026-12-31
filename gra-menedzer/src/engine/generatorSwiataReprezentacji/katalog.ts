// Katalog rozgrywek świata: każda edycja ma datę utworzenia (losowanie), budowę (uczestnicy, grupy, terminarz) i logikę
// przejścia do kolejnych etapów. 2026–2030 — formaty i terminy z regulaminów/źródeł (zrodla.ts); od 2031 — cykl tych samych
// formatów (oznaczony „orientacyjnie”). Uczestnicy turniejów — z rozstrzygnięć eliminacji w grze; tam, gdzie eliminacje
// toczą się poza modelem (np. PNA 2028), awans wg siły z czynnikiem losowym (oznaczone w zasadach).
import { EURO2028_KOSZYKI, EURO2028_TERMINY, ME_U21_2027_GRUPY } from "../generatorReprezentacji/dane";
import { dniOdDo, dniOkna, okna, plus, zIso } from "./kalendarz";
import { kodKraju, krajeKonf, PO_KODZIE, type Konf } from "./kraje";
import { mecz, pkt, type Ctx } from "./kontekst";
import { dalejKO, dwumecz, grupaPolskiPZPN, LITERY, rozgrywkiPZPN, lustroGrupy, nowaEdycja, poGrupachTurnieju, terminarzGrupy, utworzTurniej, zwyciezcaDwumeczu, type DefTurnieju } from "./formaty";
import { FINALY_CNL_BC, GRUPY_REALNE, MECZE_REALNE_2026, PARY_ELIM_ZP_2027, PUCHAR_AZJI_2027, TERMINARZ_REALNY } from "./dane/realne";
import { grupa12, grupa6, grupa8 } from "./rozplan";
import { koszyki, losujGrupy, rankingMiejsca, tabela, tabelaBez, zwyciezca, type Rng } from "./silnik";
import { zrodlo } from "./zrodla";
import type { Edycja, GrupaS, KatS, MeczS } from "./typy";
import { gospodarzRegionalny } from "../gospodarzeTurniejow/regionalne";
import { awansGospodarzy, gospodarze, gospodarzLNF } from "../gospodarzeTurniejow/stan";
import type { KluczT } from "../gospodarzeTurniejow/typy";
import { UEFA_ZAKAZ, dalejElGc, dalejElGrupowe, dalejElMlUefa, dalejElOfc, dalejElPary, dniJesieni, dniTurnieju, oknoMies, utworzElGc, utworzElGrupowe, utworzElMlUefa, utworzElOfc, utworzElPary } from "./eliminacje";

export interface Wpis { id: string; data: string; utworz: (c: Ctx) => Edycja | null; dalej: (c: Ctx, e: Edycja) => void;
  /** turniej finałowy; `kw` — edycje, z których pochodzą uczestnicy (eliminacje albo turnieje kwalifikacyjne); `bezEl` — powód braku eliminacji w modelu */
  fin?: true; kw?: string[]; bezEl?: string }

const K = (n: string) => kodKraju(n) ?? n;
/** „Nadmierne podróże” (losowanie el. EURO 2028: lot ≥ 8 h z obsługą naziemną) — w grupie najwyżej jedna taka para. */
export const UEFA_PODROZE: [string, string[]][] = [["KAZ", ["AND", "ENG", "FRA", "GIB", "ISL", "MLT", "NIR", "POR", "IRL", "SCO", "ESP", "WAL"]], ["AZE", ["ISL", "POR"]], ["ISL", ["ARM", "CYP"]]];
/** Grupy „po dwie (lub cztery) z koszyka”: rozdział koszyków na `n` grup z ponawianiem, dopóki w grupie jest para zakazana
 *  (UEFA: konflikty polityczne) albo więcej niż jedna para nadmiernej podróży (≤ 200 prób, potem ostatnie losowanie). */
function grupyZKoszykow(r: Rng, kosz: string[][], n: number): string[][] {
  let g: string[][] = [];
  for (let p = 0; p < 200; p++) {
    g = Array.from({ length: n }, () => []);
    for (const k of kosz) { const t = r.tasuj(k); for (let i = 0; i < t.length; i++) g[i % n].push(t[i]); }
    if (g.every((x) => !UEFA_ZAKAZ.some(([a, b]) => x.includes(a) && x.includes(b)) && paryPodrozy(x) <= 1)) break;
  }
  return g;
}
export const paryPodrozy = (g: string[]) => UEFA_PODROZE.reduce((n, [a, l]) => n + (g.includes(a) ? l.filter((x) => g.includes(x)).length : 0), 0);
const zrodla = (...k: string[]) => k.map(zrodlo).filter(Boolean);
/** Gospodarze edycji z awansem z urzędu (moduł gospodarzeTurniejow: prawdziwi albo wygenerowani; zasada awansu edycji). */
const autoG = (c: Ctx, k: KluczT, rok: number, konf?: Konf) => awansGospodarzy(gospodarze(c.s, k, rok), (x) => pkt(c, x)).filter((x) => PO_KODZIE[x] && !PO_KODZIE[x].zawieszony && (!konf || PO_KODZIE[x].konf === konf));
/** Uczestnicy z gospodarzami: gospodarze na początku, za każdego odpada ostatnia drużyna jego konfederacji (miejsce w puli konfederacji). */
function zGospodarzami(g: string[], lista: string[], n: number): string[] {
  const l = lista.filter((x, i, t) => !g.includes(x) && t.indexOf(x) === i);
  for (const h of g) { const i = l.map((x) => PO_KODZIE[x]?.konf).lastIndexOf(PO_KODZIE[h]?.konf); if (i >= 0 && l.length + g.length > n) l.splice(i, 1); }
  return [...g, ...l].slice(0, n);
}

/** Uczestnicy wg siły z czynnikiem losowym (eliminacje „w tle”): `n` najlepszych z konfederacji po zaszumieniu. */
export function wgSily(c: Ctx, konf: Konf, n: number, r: Rng, wyklucz: string[] = [], szum = 120, kat: KatS = "A"): string[] {
  const s = (k: string) => (kat === "K" ? c.sw.pktK[k] ?? 900 : pkt(c, k));
  return krajeKonf(konf, s, true).filter((k) => !wyklucz.includes(k) && (kat !== "K" || c.sw.pktK[k] != null)).map((k) => [k, s(k) + (r.f() - 0.5) * 2 * szum] as const).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}
const koniec = (e: Edycja) => { e.stan = "koniec"; };
/** Wyniki z dwumeczów/meczów fazy — zwycięzcy w kolejności par. */
const zwycFazy = (e: Edycja, f: string) => [...new Set(e.mecze.filter((m) => m.f === f && m.dw).map((m) => m.dw!))].map((k) => zwyciezcaDwumeczu(e, k)!);

// ════════ UEFA: Liga Narodów 2026/27 (rzeczywista faza ligowa) ════════
const LN27 = "ln2027";
function utworzLN2027(): Edycja {
  const e = nowaEdycja({ id: LN27, def: "ln", nazwa: "Liga Narodów UEFA 2026/27", skrot: "Liga Narodów", kat: "A", konf: "UEFA", rok: 2027, I: [15, 25],
    zasady: ["Ligi A, B, C po 16 drużyn (4 grupy po 4), D — 6 (2 grupy po 3); mecz i rewanż, wrzesień–listopad 2026.",
      "A: zwycięzcy i wicemistrzowie grup → ćwierćfinały (dwumecz, marzec 2027), turniej finałowy (czerwiec 2027).",
      "Spadek z A: dwie najsłabsze czwarte drużyny; baraże A/B: dwie najsłabsze trzecie i dwie najlepsze czwarte z A vs wicemistrzowie grup B; B/C: czwarte z B vs wicemistrzowie grup C.",
      "Awans: zwycięzcy grup B i C oraz wszystkie drużyny ligi D. Od 2028/29: trzy ligi po 18 drużyn.",
      "Kryteria: mecze bezpośrednie → bilans → bramki → bramki na wyjeździe → zwycięstwa → fair play.", "Waga w rankingu FIFA: faza ligowa I = 15, ćwierćfinały, baraże i finały I = 25."],
    zrodla: zrodla("ln", "lnA", "rankingFormula") });
  const gr: Record<string, string[]> = {};
  for (const m of MECZE_REALNE_2026) if (m[5].startsWith("LN-")) { const g = `${m[5].slice(3)}${m[6].replace("Group ", "")}`; for (const k of [m[1], m[2]]) if (!(gr[g] ??= []).includes(k)) gr[g].push(k); }
  e.grupy = Object.keys(gr).sort().map((n) => ({ n, d: gr[n] }));
  for (const m of MECZE_REALNE_2026) if (m[5].startsWith("LN-")) mecz(e, { d: m[0], a: m[1], b: m[2], ga: m[3], gb: m[4], f: `Liga ${m[5].slice(3)}, grupa ${m[5].slice(3)}${m[6].replace("Group ", "")}`, real: 1, st: m[7] || undefined, w: m[8] || undefined });
  e.etap = "liga";
  return e;
}
/** Ranking ligi (pozycja w grupie → punkty → bilans → gole → zwycięstwa). */
function rankingLigi(e: Edycja, liga: string): string[] {
  const gr = e.grupy.filter((g) => g.n.startsWith(liga)); const out: string[] = [];
  const maks = Math.max(...gr.map((g) => g.d.length));
  for (let m = 1; m <= maks; m++) out.push(...rankingMiejsca(gr, e.mecze, m).map((x) => x.d));
  return out;
}
function dalejLN2027(c: Ctx, e: Edycja) {
  const r = c.los(`ln2027|${e.etap}`);
  if (e.etap === "liga") {
    const poz = (liga: string, m: number) => rankingMiejsca(e.grupy.filter((g) => g.n.startsWith(liga)), e.mecze, m).map((x) => x.d);
    const interim = [...rankingLigi(e, "A"), ...rankingLigi(e, "B"), ...rankingLigi(e, "C"), ...rankingLigi(e, "D")];
    e.inne = { interim };
    // ćwierćfinały (rzeczywiste pary z losowania 20.11.2026)
    [["ESP", "FRA", "2027-03-25", "2027-03-28"], ["NOR", "ENG", "2027-03-27", "2027-03-30"], ["NED", "POR", "2027-03-27", "2027-03-30"], ["BEL", "GER", "2027-03-25", "2027-03-28"]]
      .forEach(([a, b, d1, d2], i) => dwumecz(e, a, b, d1, d2, "ćwierćfinał", `QF${i + 1}`));
    // baraże A/B: najsłabsze trzecie i najlepsze czwarte z A vs wicemistrzowie B; B/C: czwarte z B vs wicemistrzowie C
    const a3 = poz("A", 3).slice(-2), a4 = poz("A", 4).slice(0, 2), b2 = poz("B", 2), b4 = poz("B", 4), c2 = poz("C", 2);
    const goraAB = [...a3, ...a4], dolBC = r.tasuj(b4);
    r.tasuj(b2).forEach((x, i) => dwumecz(e, x, goraAB[i], "2027-03-26", "2027-03-29", "baraż A/B", `AB${i + 1}`));
    r.tasuj(c2).forEach((x, i) => dwumecz(e, x, dolBC[i], "2027-03-26", "2027-03-29", "baraż B/C", `BC${i + 1}`));
    e.inne.spadekA = poz("A", 4).slice(-2); e.inne.awansB = poz("B", 1); e.inne.awansC = poz("C", 1); e.inne.awansD = [...poz("D", 1), ...poz("D", 2), ...poz("D", 3)];
    e.etap = "marzec"; return;
  }
  if (e.etap === "marzec") {
    const pol = zwycFazy(e, "ćwierćfinał");
    zamienQF(c, e);
    e.inne!.qfPrzegrani = ["QF1", "QF2", "QF3", "QF4"].map((k) => { const m = e.mecze.find((x) => x.dw === k)!; const w = zwyciezcaDwumeczu(e, k); return w === m.a ? m.b : m.a; });
    e.inne!.ab = ["AB1", "AB2", "AB3", "AB4"].map((k) => zwyciezcaDwumeczu(e, k)!); e.inne!.bc = ["BC1", "BC2", "BC3", "BC4"].map((k) => zwyciezcaDwumeczu(e, k)!);
    e.inne!.abPrz = ["AB1", "AB2", "AB3", "AB4"].map((k) => { const m = e.mecze.find((x) => x.dw === k)!; const w = zwyciezcaDwumeczu(e, k); return w === m.a ? m.b : m.a; });
    e.inne!.bcPrz = ["BC1", "BC2", "BC3", "BC4"].map((k) => { const m = e.mecze.find((x) => x.dw === k)!; const w = zwyciezcaDwumeczu(e, k); return w === m.a ? m.b : m.a; });
    const dLnf = gospodarzLNF(c.s, 2027, (pol.includes("ENG") ? ["ENG"] : pol.filter((k) => ["ESP", "FRA"].includes(k)).concat(pol)).slice(0, 1), "2027-03-28"); const host = dLnf.kraje[0];
    e.stadiony = dLnf.st.map((x) => [x[0], x[1], x[2], host]); e.par = { miejsce: PO_KODZIE[host]?.n, ko: [["półfinał", "2027-06-09"], ["mecz o 3. miejsce", "2027-06-13"], ["finał", "2027-06-13"]], neutral: true };
    e.gosp = [host]; e.zasady.push(`Turniej finałowy 2027: gospodarzem Anglia, jeśli awansuje do półfinału, a w przeciwnym razie zwycięzca ćwierćfinału Hiszpania–Francja (decyzja UEFA z 7.12.2026) — ${PO_KODZIE[host]?.n}.`);
    const p = r.tasuj(pol); mecz(e, { d: "2027-06-09", a: p[0], b: p[1], f: "półfinał", ko: 1, n: p[0] === host ? undefined : 1 }); mecz(e, { d: "2027-06-10", a: p[2], b: p[3], f: "półfinał", ko: 1, n: p[2] === host ? undefined : 1 });
    e.etap = "ko0"; return;
  }
  if (e.etap.startsWith("ko")) {
    if (!dalejKO(c, e)) return;
    // ranking końcowy 1–54 (zasady „final overall ranking”) → ligi 2028/29 (3 × 18)
    const I = e.inne!.interim; const wg = (l: string[]) => [...l].sort((a, b) => I.indexOf(a) - I.indexOf(b));
    const f4 = [e.mistrz!, e.finalista!, e.trzeci!, ...e.mecze.filter((m) => m.f === "półfinał").flatMap((m) => [m.a, m.b]).filter((x) => x !== e.mistrz && x !== e.finalista && x !== e.trzeci)];
    const a3 = rankingMiejsca(e.grupy.filter((g) => g.n.startsWith("A")), e.mecze, 3).slice(0, 2).map((x) => x.d);
    const koncowy = [...new Set([...f4, ...wg(e.inne!.qfPrzegrani), ...a3, ...wg([...e.inne!.awansB, ...e.inne!.ab]), ...wg([...e.inne!.spadekA, ...e.inne!.abPrz]),
      ...rankingMiejsca(e.grupy.filter((g) => g.n.startsWith("B")), e.mecze, 3).map((x) => x.d), ...wg([...e.inne!.awansC, ...e.inne!.bc]), ...wg(e.inne!.bcPrz),
      ...rankingMiejsca(e.grupy.filter((g) => g.n.startsWith("C")), e.mecze, 3).map((x) => x.d), ...rankingMiejsca(e.grupy.filter((g) => g.n.startsWith("C")), e.mecze, 4).map((x) => x.d), ...wg(e.inne!.awansD), ...I])];
    e.inne!.koncowy = koncowy;
  }
}

// ════════ UEFA: Liga Narodów od 2028/29 (3 ligi × 18, grupy po 6 z trzech koszyków) ════════
function utworzLN(c: Ctx, rok: number): Edycja | null {
  const pop = c.sw.edycje[`ln${rok - 2}`]; const r = c.los(`ln${rok}`);
  let ranking = pop?.inne?.koncowy ?? krajeKonf("UEFA", (k) => pkt(c, k));
  ranking = ranking.filter((k) => !PO_KODZIE[k]?.zawieszony);
  const e = nowaEdycja({ id: `ln${rok}`, def: "ln18", nazwa: `Liga Narodów UEFA ${rok - 1}/${String(rok).slice(2)}`, skrot: "Liga Narodów", kat: "A", konf: "UEFA", rok, I: [15, 25], orient: rok > 2029,
    zasady: ["Trzy ligi po 18 drużyn, w każdej trzy grupy po 6 (po dwie drużyny z każdego z trzech koszyków).", "Sześć meczów: mecz i rewanż z drużyną z tego samego koszyka i po jednym meczu z czterema pozostałymi.",
      "A: zwycięzcy i wicemistrzowie grup + dwie najlepsze trzecie → ćwierćfinały (dwumecz, marzec), turniej finałowy (czerwiec).",
      "Spadek: ostatnie drużyny grup A i B; awans: zwycięzcy grup B i C; baraże: 4. i 5. z A vs 2. i 3. z B, 4. i 5. z B vs 2. i 3. z C.", "Wynik ligi ustala koszyki eliminacji (od MŚ 2030: Liga 1 = ligi A i B, Liga 2 = liga C)."],
    zrodla: zrodla("ln2028", "ln") });
  const ligi: Record<string, string[]> = { A: ranking.slice(0, 18), B: ranking.slice(18, 36), C: ranking.slice(36, 54) };
  // lustro: grupa Polski z generatora PZPN — rywale Polski przeniesieni do jej ligi (zamiana z drużynami o podobnym miejscu)
  const pl = grupaPolskiPZPN(c, `ln${rok}`);
  const lPL = Object.keys(ligi).find((l) => ligi[l].includes("POL"));
  if (pl && lPL) for (const k of pl.kody) if (!ligi[lPL].includes(k)) { const lk = Object.keys(ligi).find((l) => ligi[l].includes(k)); if (!lk) continue; const zam = ligi[lPL].filter((x) => !pl.kody.includes(x)).pop()!; ligi[lPL] = ligi[lPL].map((x) => (x === zam ? k : x)); ligi[lk] = ligi[lk].map((x) => (x === k ? zam : x)); }
  const okn = okna(rok - 1).filter((o) => o.od >= `${rok - 1}-09-01`); const daty = okn.flatMap((o) => dniOkna(o));
  for (const l of ["A", "B", "C"]) {
    const kosz = koszyki(ligi[l], 6);
    // dwie z każdego koszyka; pary zakazane (konflikty polityczne) i nadmierne podróże — ponowne losowanie
    const g3 = grupyZKoszykow(r, kosz, 3);
    g3.forEach((g, i) => {
      const grupa = { n: `${l}${i + 1}`, d: g }; e.grupy.push(grupa);
      grupa6(g).forEach((rd, k) => rd.forEach(([a, b]) => mecz(e, { d: daty[k] ?? daty[daty.length - 1], a, b, f: `Liga ${l}, grupa ${grupa.n} — ${k + 1}. kolejka` })));
    });
  }
  if (pl) e.zasady.push("Grupa Polski: rywale z generatora reprezentacji Polski (lustro).");
  e.etap = "liga"; e.inne = { A: ligi.A, B: ligi.B, C: ligi.C };
  return e;
}
function dalejLN(c: Ctx, e: Edycja) {
  const r = c.los(`${e.id}|${e.etap}`); const rok = e.rok;
  const okM = okna(rok).find((o) => o.od.startsWith(`${rok}-03`)) ?? okna(rok)[0]; const [m1, m2] = dniOkna(okM);
  const poz = (l: string, m: number) => rankingMiejsca(e.grupy.filter((g) => g.n.startsWith(l)), e.mecze, m).map((x) => x.d);
  if (e.etap === "liga") {
    const qf = [...poz("A", 1), ...poz("A", 2), ...poz("A", 3).slice(0, 2)];
    for (let i = 0; i < 4; i++) dwumecz(e, qf[7 - i], qf[i], m1, m2, "ćwierćfinał", `QF${i + 1}`);
    const ab = [...poz("A", 4), ...poz("A", 5)], bA = [...poz("B", 2), ...poz("B", 3)], bc = [...poz("B", 4), ...poz("B", 5)], cB = [...poz("C", 2), ...poz("C", 3)];
    r.tasuj(bA).forEach((x, i) => dwumecz(e, x, ab[i], m1, m2, "baraż A/B", `AB${i + 1}`));
    r.tasuj(cB).forEach((x, i) => dwumecz(e, x, bc[i], m1, m2, "baraż B/C", `BC${i + 1}`));
    e.inne = { ...e.inne, spadA: poz("A", 6), spadB: poz("B", 6), awB: poz("B", 1), awC: poz("C", 1), a3: poz("A", 3).slice(2), resztaC: [...poz("C", 4), ...poz("C", 5), ...poz("C", 6)] };
    e.etap = "marzec"; return;
  }
  if (e.etap === "marzec") {
    const pol = zwycFazy(e, "ćwierćfinał");
    const dLnf = gospodarzLNF(c.s, rok, pol, plus(m2, 1)); const host = dLnf.kraje[0]; e.stadiony = dLnf.st.map((x) => [x[0], x[1], x[2], host]);
    const czerw = okna(rok).find((o) => o.od >= `${rok}-05-25` && o.od < `${rok}-07-01`); const d0 = czerw ? dniOkna(czerw)[0] : `${rok}-06-06`;
    e.gosp = [host]; e.par = { ...e.par, miejsce: PO_KODZIE[host]?.n, neutral: true, ko: [["półfinał", d0], ["mecz o 3. miejsce", plus(d0, 4)], ["finał", plus(d0, 4)]] };
    const p = r.tasuj(pol); mecz(e, { d: d0, a: p[0], b: p[1], f: "półfinał", ko: 1, n: p[0] === host ? undefined : 1 }); mecz(e, { d: plus(d0, 1), a: p[2], b: p[3], f: "półfinał", ko: 1, n: p[2] === host ? undefined : 1 });
    const ab = (k: string, w: boolean) => [1, 2, 3, 4, 5, 6].map((i) => { const m = e.mecze.find((x) => x.dw === `${k}${i}`); if (!m) return null; const z = zwyciezcaDwumeczu(e, `${k}${i}`)!; return w ? z : z === m.a ? m.b : m.a; }).filter(Boolean) as string[];
    e.inne = { ...e.inne, abW: ab("AB", true), abP: ab("AB", false), bcW: ab("BC", true), bcP: ab("BC", false), qfP: [1, 2, 3, 4].map((i) => { const m = e.mecze.find((x) => x.dw === `QF${i}`)!; const z = zwyciezcaDwumeczu(e, `QF${i}`); return z === m.a ? m.b : m.a; }) };
    e.etap = "ko0"; return;
  }
  if (!dalejKO(c, e)) return;
  const x = e.inne!; const sf = e.mecze.filter((m) => m.f === "półfinał").flatMap((m) => [m.a, m.b]);
  const A = [...new Set([e.mistrz!, e.finalista!, ...sf, ...x.qfP, ...x.a3, ...x.awB, ...x.abW])].slice(0, 18);
  const B = [...new Set([...x.spadA, ...x.abP, ...e.inne!.B.filter((k) => !x.awB.includes(k) && !x.spadB.includes(k) && !x.abW.includes(k) && !x.bcP.includes(k)), ...x.awC, ...x.bcW])].filter((k) => !A.includes(k)).slice(0, 18);
  const C = [...new Set([...x.spadB, ...x.bcP, ...x.resztaC, ...e.inne!.C])].filter((k) => !A.includes(k) && !B.includes(k));
  e.inne!.koncowy = [...A, ...B, ...C];
}

const QF_LN27 = ["ESP", "FRA", "NOR", "ENG", "NED", "POR", "BEL", "GER"];
const QF_PARY: [string, string][] = [["ESP", "FRA"], ["NOR", "ENG"], ["NED", "POR"], ["BEL", "GER"]];
/** Drużyny zajęte w marcu 2027 (ćwierćfinały i baraże Ligi Narodów 2026/27). */
const zajeciWMarcu = (c: Ctx) => [...QF_LN27, ...(c.sw.edycje[LN27]?.mecze ?? []).filter((m) => /^(AB|BC)/.test(m.dw ?? "")).flatMap((m) => [m.a, m.b])];
/** Losowanie el. EURO 2028 wg ograniczeń UEFA: grupy A–F po 4 (koszyki 1–4), G–L po 5 (koszyki 1–5); para ćwierćfinału LN:
 *  „zwycięzca” do grupy 4-zespołowej, „pokonany” do 5-zespołowej (w grze: tymczasowo wg kolejności pary, po ćwierćfinałach —
 *  zamiana); w grupie 5-zespołowej najwyżej jedna drużyna zajęta w marcu; gospodarze i Irlandia Płn. osobno; pary zakazane;
 *  najwyżej dwie drużyny „zimowe” w grupie. */
function losujEuro2028(r: Rng, kos: string[][], zajeci: string[]): string[][] {
  const zimowe = ["EST", "FRO", "FIN", "ISL", "LVA", "LTU", "NOR"]; const gosp = ["ENG", "IRL", "SCO", "WAL", "NIR"];
  const zw = QF_PARY.map((p) => p[0]), pok = QF_PARY.map((p) => p[1]);
  for (let proba = 0; proba < 500; proba++) {
    const g: string[][] = Array.from({ length: 12 }, () => []); const wz = g.map(() => new Set<number>()); let ok = true;
    kos.forEach((k, ki) => {
      if (!ok) return;
      // najpierw drużyny z ograniczeniami (para LN, zajęci), potem reszta
      const lista = r.tasuj(k).sort((a, b) => Number(QF_LN27.includes(b) || zajeci.includes(b)) - Number(QF_LN27.includes(a) || zajeci.includes(a)));
      for (const d of lista) {
        const mozna = g.map((_, i) => i).filter((i) => {
          const cap = i < 6 ? 4 : 5; if (g[i].length >= cap || wz[i].has(ki)) return false;
          if (ki === 4 && i < 6) return false;
          if (zw.includes(d) && i >= 6) return false; if (pok.includes(d) && i < 6) return false;
          if (i >= 6 && zajeci.includes(d) && g[i].some((x) => zajeci.includes(x))) return false;
          if (UEFA_ZAKAZ.some((p) => p.includes(d) && g[i].some((x) => p.includes(x) && x !== d))) return false;
          if (gosp.includes(d) && g[i].some((x) => gosp.includes(x))) return false;
          if (zimowe.includes(d) && g[i].filter((x) => zimowe.includes(x)).length >= 2) return false;
          if (paryPodrozy([...g[i], d]) > 1) return false;
          return true;
        });
        if (!mozna.length) { ok = false; return; }
        const min = Math.min(...mozna.map((j) => g[j].length)); const i = r.wybierz(mozna.filter((j) => g[j].length === min)); g[i].push(d); wz[i].add(ki);
      }
    });
    if (ok) return g;
  }
  return losujGrupy(r, kos, 12, { rozdziel: UEFA_ZAKAZ, maks: 5 });
}
/** Po ćwierćfinałach LN 2026/27: zwycięzca pary trafia do grupy 4-zespołowej, pokonany do 5-zespołowej (zamiana miejsc w
 *  terminarzu el. EURO 2028 — żaden z ich meczów nie został jeszcze rozegrany). Grupy z lustrem Polski bez zmian. */
function zamienQF(c: Ctx, ln: Edycja) {
  const el = c.sw.edycje.eleuro2028; if (!el) return;
  QF_PARY.forEach((_, i) => {
    const m = ln.mecze.find((x) => x.dw === `QF${i + 1}`)!; const w = zwyciezcaDwumeczu(ln, `QF${i + 1}`); if (!w) return; const p = w === m.a ? m.b : m.a;
    const gw = el.grupy.find((g) => g.d.includes(w)), gp = el.grupy.find((g) => g.d.includes(p)); if (!gw || !gp) return;
    if (gw.d.length === 4 || gp.d.length === 5 && gw.d.length === 5) return;
    if (el.mecze.some((x) => (x.pl && [x.a, x.b].some((k) => k === w || k === p)) || ((x.a === w || x.b === w || x.a === p || x.b === p) && x.ga != null))) return;
    const zam = (k: string) => (k === w ? p : k === p ? w : k);
    gw.d = gw.d.map(zam); gp.d = gp.d.map(zam); for (const x of el.mecze) { x.a = zam(x.a); x.b = zam(x.b); }
  });
}
// ════════ UEFA: eliminacje EURO 2028 (12 grup, prawdziwe koszyki i terminy) + baraże (marzec 2028) ════════
function utworzElEuro2028(c: Ctx): Edycja {
  const r = c.los("eleuro2028");
  const e = nowaEdycja({ id: "eleuro2028", def: "eleuro", nazwa: "Eliminacje EURO 2028", skrot: "el. EURO 2028", kat: "A", konf: "UEFA", rok: 2028, I: [25, 25],
    zasady: ["12 grup: A–F po 4 drużyny (ćwierćfinaliści Ligi Narodów), G–L po 5; mecz i rewanż w 2027 r.", "Awans: 12 zwycięzców grup i 8 najlepszych drugich drużyn (w grupach 5-zespołowych bez meczów z piątą drużyną).",
      "Dwa miejsca dla najwyżej sklasyfikowanych gospodarzy (Anglia, Irlandia, Szkocja, Walia), którzy nie awansują bezpośrednio.", "Pozostałe 2–4 miejsca: baraże w marcu 2028 (pozostałe drugie drużyny i zwycięzcy grup Ligi Narodów 2026/27).",
      "Losowanie 6.12.2026 (Belfast): gospodarze i Irlandia Północna w różnych grupach; pary wykluczone: Armenia/Azerbejdżan, Białoruś/Ukraina, Gibraltar/Hiszpania, Kosowo/BiH, Kosowo/Serbia; najwyżej dwie drużyny „zimowe” w grupie; najwyżej jedna para „nadmiernej podróży” w grupie (Kazachstan, Azerbejdżan, Islandia).",
      "Kolejność w grupie: punkty, mecze bezpośrednie (punkty, bilans, gole — ponownie dla wciąż równych), bilans, gole, gole na wyjeździe, zwycięstwa, zwycięstwa na wyjeździe.",
      "Ranking gospodarzy do miejsc zarezerwowanych: tylko mecze z drużynami z miejsc 1–4 w grupie; miejsce w grupie, punkty, bilans, gole, gole na wyjeździe, zwycięstwa.",
      "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("euro2028El", "euro2028") });
  e.losowanie = { data: "2026-12-06", miejsce: "Belfast", koszyki: EURO2028_KOSZYKI.map((k) => k.map(K)) };
  const pl = grupaPolskiPZPN(c, "eleuro2028");
  let grupy: string[][];
  if (pl?.wszystkie && pl.wszystkie.length === 12) { grupy = pl.wszystkie; e.losowanie.miejsce = "Belfast (grupy z generatora reprezentacji Polski)"; }
  else grupy = losujEuro2028(r, EURO2028_KOSZYKI.map((k) => k.map(K)), zajeciWMarcu(c));
  // grupy 4-zespołowe (A–F) na początek
  grupy.sort((a, b) => a.length - b.length);
  e.grupy = grupy.map((g, i) => ({ n: LITERY[i], d: g }));
  for (const g of e.grupy) {
    if (pl && g.d.includes("POL")) { lustroGrupy(e, g, pl.mecze); continue; }
    terminarzGrupy(e, g, g.d.length === 5 ? EURO2028_TERMINY : EURO2028_TERMINY.slice(4), r, { dwumecz: true }); // grupy 4-zespołowe: kolejki 5–10 (od września)
    // regulamin losowania: ćwierćfinalista LN (zajęty w marcu 2027) w grupie 5-zespołowej pauzuje w obu marcowych kolejkach
    const zajeci = zajeciWMarcu(c);
    const qf = g.d.find((k) => zajeci.includes(k));
    if (qf && g.d.length === 5) {
      const mg = e.mecze.filter((m) => m.f.startsWith(`Grupa ${g.n} —`)); const kol = (m: MeczS) => Number(/— (\d+)\./.exec(m.f)![1]);
      const rundy = [...new Set(mg.map(kol))].sort((a, b) => a - b); const daty = rundy.map((k) => mg.find((m) => kol(m) === k)!.d);
      const wolne = rundy.filter((k) => !mg.some((m) => kol(m) === k && (m.a === qf || m.b === qf)));
      const kolejnosc = [...wolne, ...rundy.filter((k) => !wolne.includes(k))];
      for (const m of mg) { const i = kolejnosc.indexOf(kol(m)); m.d = daty[i]; m.f = `Grupa ${g.n} — ${i + 1}. kolejka`; }
    }
  }
  return e;
}
function dalejElEuro(c: Ctx, e: Edycja, gosp: string[], miejsc: number, ln: Edycja | undefined, okM: string[]) {
  const r = c.los(`${e.id}|${e.etap}`);
  if (e.etap === "grupy") {
    const zw = rankingMiejsca(e.grupy, e.mecze, 1).map((x) => x.d);
    const drudzy = rankingMiejsca(e.grupy, e.mecze, 2, true).map((x) => x.d);
    const awans = [...zw, ...drudzy.slice(0, 8)];
    // ranking gospodarzy (regulamin el. EURO 2028): tylko mecze z drużynami z miejsc 1–4; miejsce w grupie, punkty, bilans, gole, gole na wyjeździe, zwycięstwa, zwycięstwa na wyjeździe
    const gospRank = e.grupy.flatMap((g) => { const t = tabela(g, e.mecze); const ost = t.slice(4).map((x) => x.d);
      const bez5 = tabelaBez(g, e.mecze, ost); return t.map((x, i) => ({ ...bez5[x.d], poz: i + 1 })).filter((x) => gosp.includes(x.d) && !awans.includes(x.d)); })
      .sort((a, b) => a.poz - b.poz || b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || b.wyj - a.wyj || b.w - a.w || b.wyjW - a.wyjW);
    const miejscaGosp = gospRank.slice(0, 2).map((x) => x.d);
    awans.push(...miejscaGosp);
    const wolne = miejsc - awans.length;
    e.awans = awans; e.inne = { gospodarze: miejscaGosp };
    if (wolne <= 0) { e.awans = awans.slice(0, miejsc); koniec(e); return; }
    const resztaDrugich = drudzy.slice(8).filter((d) => !awans.includes(d));
    const interim = ln?.inne?.interim ?? krajeKonf("UEFA", (k) => pkt(c, k));
    const zwLN = ln ? ["A", "B", "C"].flatMap((l) => rankingMiejsca(ln.grupy.filter((g) => g.n.startsWith(l)), ln.mecze, 1).map((x) => x.d)) : [];
    const potrzeba = wolne === 4 ? 8 : wolne * 4;
    const lnKand = [...zwLN.sort((a, b) => interim.indexOf(a) - interim.indexOf(b)), ...interim].filter((d, i, t) => t.indexOf(d) === i && !awans.includes(d) && !resztaDrugich.includes(d));
    const uczestnicy = [...resztaDrugich, ...lnKand.slice(0, potrzeba - resztaDrugich.length)].slice(0, potrzeba);
    e.inne.baraze = uczestnicy;
    const s = [...uczestnicy].sort((a, b) => pkt(c, b) - pkt(c, a));
    if (wolne === 4) { for (let i = 0; i < 4; i++) dwumecz(e, s[7 - i], s[i], okM[0], okM[1], "baraż", `PO${i + 1}`); e.etap = "baraz2"; }
    else { // ścieżki: koszyki 1–4 (po `wolne` drużyn), w ścieżce po jednej z koszyka; półfinały 1–4 i 2–3 u wyżej rozstawionego
      const kos = [0, 1, 2, 3].map((k) => r.tasuj(s.slice(k * wolne, (k + 1) * wolne)));
      for (let i = 0; i < wolne; i++) { const f = `baraż — ścieżka ${LITERY[i]}, półfinał`; mecz(e, { d: okM[0], a: kos[0][i], b: kos[3][i], f }); mecz(e, { d: okM[0], a: kos[1][i], b: kos[2][i], f }); }
      e.etap = "baraz1"; }
    return;
  }
  if (e.etap === "baraz1") {
    const sciezki = [...new Set(e.mecze.filter((m) => m.f.includes("półfinał") && m.f.startsWith("baraż")).map((m) => m.f.split(",")[0]))];
    // finał ścieżki: gospodarz losowany (regulamin baraży UEFA)
    for (const s of sciezki) { const [a, b] = r.tasuj(e.mecze.filter((m) => m.f === `${s}, półfinał`).map((m) => zwyciezca(m)!)); mecz(e, { d: okM[1], a, b, f: `${s}, finał`, ko: 1 }); }
    e.etap = "baraz2"; return;
  }
  const zw = e.mecze.some((m) => m.dw) ? [1, 2, 3, 4].map((i) => zwyciezcaDwumeczu(e, `PO${i}`)!).filter(Boolean) : e.mecze.filter((m) => m.f.endsWith("finał") && m.f.startsWith("baraż")).map((m) => zwyciezca(m)!);
  e.awans = [...(e.awans ?? []), ...zw].slice(0, miejsc); koniec(e);
}
// pozwól na półfinały ścieżek bez dogrywki-błędu: oznacz jako mecze pucharowe
function oznaczKO(e: Edycja) { for (const m of e.mecze) if (m.f.startsWith("baraż") && !m.dw) m.ko = 1; }

// ════════ Turnieje finałowe — definicje ════════
const T = (o: Partial<DefTurnieju> & Pick<DefTurnieju, "id" | "nazwa" | "skrot" | "rok" | "start" | "grup" | "ko">): DefTurnieju =>
  ({ def: "turniej", kat: "A", konf: "UEFA", I: [35, 40], wych: 2, trzecie: 0, gosp: [], zasady: [], zrodla: [], ...o, rozdziel: o.rozdziel ?? ((o.konf ?? "UEFA") === "UEFA" ? UEFA_ZAKAZ : undefined) }) as DefTurnieju; // UEFA: pary zakazane także w turniejach
const KO48: [string, number][] = [["1/16 finału", 17], ["1/8 finału", 22], ["ćwierćfinał", 26], ["półfinał", 30], ["finał", 38]];
const KO24: [string, number][] = [["1/8 finału", 17], ["ćwierćfinał", 22], ["półfinał", 26], ["finał", 30]];
const KO16: [string, number][] = [["ćwierćfinał", 13], ["półfinał", 17], ["finał", 21]];
const KO12: [string, number][] = [["ćwierćfinał", 12], ["półfinał", 15], ["finał", 19]];
const KO8: [string, number][] = [["półfinał", 11], ["finał", 14]];
const KO32: [string, number][] = [["1/8 finału", 14], ["ćwierćfinał", 19], ["półfinał", 24], ["finał", 31]];
/** ME U-21 (2027: 16.06–3.07 — ćwierćfinały 27–28.06, półfinały 30.06–1.07, finał i mecz barażowy o igrzyska 3.07). */
const KO_U21: [string, number][] = [["ćwierćfinał", 11], ["półfinał", 14], ["finał", 17]];
/** ME U-19 / U-17 (2027: 18.06–1.07 i 24.05–6.06 — 13 dni od startu do finału). */
const KO_ME8: [string, number][] = [["półfinał", 10], ["finał", 13]];
/** MŚ U-17 (2026: 19.11–13.12 — 24 dni). */
const KO_U17: [string, number][] = [["1/16 finału", 12], ["1/8 finału", 15], ["ćwierćfinał", 18], ["półfinał", 21], ["finał", 24]];

/** Pula uczestników z zakończonej edycji eliminacji (albo zastępczo wg siły). */
const zElim = (c: Ctx, id: string, konf: Konf, n: number, r: Rng, gosp: string[] = []) => {
  const e = c.sw.edycje[id]; const a = (e?.awans ?? []).filter((x) => !gosp.includes(x));
  return [...gosp, ...a, ...wgSily(c, konf, n, r, [...gosp, ...a], 60)].slice(0, n + gosp.length);
};

/** Uczestnicy z zakończonych eliminacji (`awans` = dokładnie liczba miejsc, z gospodarzami) albo zastępczo (np. edycja eliminacji
 *  sprzed zapisu / przycięta). */
const zKw = (c: Ctx, id: string, zast: () => string[]) => { const e = c.sw.edycje[id]; return e?.stan === "koniec" && e.awans?.length ? [...e.awans] : zast(); };
/** Eliminacje turniejów młodzieżowych i CHAN w modelu — od edycji, których eliminacje zaczynają się po starcie gry (2027/28). */
const EL_OD = 2028;

// ════════ MŚ 2030: eliminacje wszystkich konfederacji + baraż międzykontynentalny ════════
const GOSP_2030 = ["MAR", "POR", "ESP", "ARG", "PAR", "URU"];
/** Podział miejsc (założenie gry jak MŚ 2026, gospodarze w puli swojej konfederacji): UEFA 16, CAF 9, AFC 8, CONMEBOL 6, CONCACAF 6, OFC 1, +2 z baraży. */
/** MŚ kobiet od 2031 (48 drużyn): miejsca konfederacji z gospodarzami (orientacyjnie). */
const MSK_KONF: [Konf, number][] = [["UEFA", 16], ["AFC", 9], ["CAF", 8], ["CONCACAF", 7], ["CONMEBOL", 6], ["OFC", 2]];
export const MIEJSCA_MS: Record<Konf, number> = { UEFA: 16, CAF: 9, AFC: 8, CONMEBOL: 6, CONCACAF: 6, OFC: 1 };

function elimUefaLigi(c: Ctx, id: string, rok: number, nazwa: string, cel: string, gospAuto: string[], miejsc: number, start: string): Edycja {
  const r = c.los(id); const ln = c.sw.edycje[`ln${rok - 1}`];
  const rank = (ln?.inne?.koncowy ?? krajeKonf("UEFA", (k) => pkt(c, k))).filter((k) => !PO_KODZIE[k]?.zawieszony);
  const L1 = rank.slice(0, 36), L2 = rank.slice(36, 54);
  // miejsca do obsadzenia: 3 grupy Ligi 1 po `k` drużyn bezpośrednio + `s` ścieżek baraży (4–6), razem dokładnie miejsc − gospodarze
  const P = miejsc - gospAuto.length, k = Math.max(1, Math.floor((P - 4) / 3)), s = P - 3 * k;
  const e = nowaEdycja({ id, def: "el-uefa-ligi", nazwa, skrot: `el. ${cel}`, kat: "A", konf: "UEFA", rok, I: [25, 25], orient: true,
    zasady: ["Nowy format UEFA (od eliminacji MŚ 2030): Liga 1 — 36 drużyn (ligi A i B Ligi Narodów) w trzech grupach po 12, każdy gra 6 meczów (z dwoma rywalami z każdego koszyka).",
      "Liga 2 — 18 drużyn (liga C) w trzech grupach po 6 (mecz i rewanż z drużyną z tego samego koszyka + po jednym meczu z czterema pozostałymi).",
      `Gospodarze (${gospAuto.map((k) => PO_KODZIE[k]?.n).join(", ") || "—"}) mają awans z urzędu, ale grają w eliminacjach.`,
      `Szczegóły awansu i baraży UEFA ogłosi na przełomie 2026/27 — w grze (założenie): ${k} najlepsze drużyny każdej grupy Ligi 1 (bez gospodarzy) awansują bezpośrednio; ${s} ścieżek baraży (półfinał i finał, mecz) — najwyżej notowane z dalszych miejsc Ligi 1 oraz dwie najlepsze drużyny każdej grupy Ligi 2.`,
      "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2030Uefa", "ln2028") });
  const daty = dniOdDo(start, plus(start, 90));
  const kos = koszyki(L1, 12); const g1 = grupyZKoszykow(r, kos, 3);
  const kf = cel.startsWith("MŚ") ? { k: "b" as const } : {}; // eliminacje MŚ — kryteria FIFA (bilans przed meczami bezpośrednimi)
  g1.forEach((g, i) => { const gr: GrupaS = { n: `L1-${LITERY[i]}`, d: g, ...kf }; e.grupy.push(gr); grupa12(g).forEach((rd, k) => rd.forEach(([a, b]) => mecz(e, { d: daty[k] ?? daty[daty.length - 1], a, b, f: `Liga 1, grupa ${LITERY[i]} — ${k + 1}. kolejka` }))); });
  const kos2 = koszyki(L2, 6); const g2 = grupyZKoszykow(r, kos2, 3);
  g2.forEach((g, i) => { if (g.length < 6) return; const gr: GrupaS = { n: `L2-${LITERY[i]}`, d: g, ...kf }; e.grupy.push(gr); grupa6(g).forEach((rd, k) => rd.forEach(([a, b]) => mecz(e, { d: daty[k] ?? daty[daty.length - 1], a, b, f: `Liga 2, grupa ${LITERY[i]} — ${k + 1}. kolejka` }))); });
  e.inne = { gospAuto, miejsc: [String(miejsc)], ks: [String(k), String(s)] };
  return e;
}
function dalejUefaLigi(c: Ctx, e: Edycja) {
  const r = c.los(`${e.id}|${e.etap}`); const gospAuto = e.inne!.gospAuto; const miejsc = Number(e.inne!.miejsc[0]);
  const marz = okna(e.rok).find((o) => o.od.startsWith(`${e.rok}-03`)) ?? okna(e.rok)[0]; const [d1, d2] = dniOkna(marz);
  if (e.etap === "grupy") {
    const L1 = e.grupy.filter((g) => g.n.startsWith("L1")), L2 = e.grupy.filter((g) => g.n.startsWith("L2"));
    // trzy najlepsze drużyny (bez gospodarzy z awansem z urzędu — ich miejsce przechodzi na kolejną drużynę grupy)
    const [k, s] = (e.inne!.ks ?? ["3", String(miejsc - gospAuto.length - 9)]).map(Number);
    const bezp = L1.flatMap((g) => tabela(g, e.mecze).map((x) => x.d).filter((d) => !gospAuto.includes(d)).slice(0, k));
    // Liga 1: kolejne miejsca w grupach (najpierw wyższe miejsce, potem ranking) + dwie najlepsze drużyny każdej grupy Ligi 2
    const k1 = L1.flatMap((g) => tabela(g, e.mecze).map((x, i) => ({ d: x.d, i }))).filter((x) => !gospAuto.includes(x.d) && !bezp.includes(x.d)).sort((a, b) => a.i - b.i || pkt(c, b.d) - pkt(c, a.d)).map((x) => x.d);
    const k2 = L2.flatMap((g) => tabela(g, e.mecze).slice(0, 2).map((x) => x.d)).filter((d) => !gospAuto.includes(d));
    const sciezek = Math.max(1, Math.min(s, Math.floor((k1.length + k2.length) / 4)));
    const uczest = [...k2.slice(0, sciezek * 4), ...k1.slice(0, Math.max(0, sciezek * 4 - k2.length))].sort((a, b) => pkt(c, b) - pkt(c, a));
    e.awans = [...gospAuto, ...bezp]; e.inne = { ...e.inne, baraze: uczest };
    const sc = uczest.slice(0, sciezek), reszta = r.tasuj(uczest.slice(sciezek));
    for (let i = 0; i < sciezek; i++) { const x = reszta.splice(0, 3); if (x.length < 3) break; mecz(e, { d: d1, a: sc[i], b: x[0], f: `baraż — ścieżka ${LITERY[i]}, półfinał`, ko: 1 }); mecz(e, { d: d1, a: x[1], b: x[2], f: `baraż — ścieżka ${LITERY[i]}, półfinał`, ko: 1 }); }
    e.etap = "baraz1"; return;
  }
  if (e.etap === "baraz1") {
    const sc = [...new Set(e.mecze.filter((m) => m.f.endsWith("półfinał")).map((m) => m.f.split(",")[0]))];
    for (const s of sc) { const [a, b] = e.mecze.filter((m) => m.f === `${s}, półfinał`).map((m) => zwyciezca(m)!); mecz(e, { d: d2, a, b, f: `${s}, finał`, ko: 1 }); }
    e.etap = "baraz2"; return;
  }
  e.awans = [...(e.awans ?? []), ...e.mecze.filter((m) => m.f.endsWith(", finał")).map((m) => zwyciezca(m)!)]; koniec(e);
}

/** Eliminacje grupowe konfederacji (mecz i rewanż na kolejnych dniach okien od–do). Wynik: `awans` (bezpośrednio) i `inne.baraz`. */
function elimGrupowe(c: Ctx, o: { id: string; nazwa: string; skrot: string; konf: Konf; rok: number; druzyny: string[]; grup: number; od: string; do: string; zasady: string[]; zrodla: string[]; bezp: number; baraz: number; najlepsze?: number; orient?: boolean }): Edycja {
  const r = c.los(o.id);
  const e = nowaEdycja({ id: o.id, def: "elim", nazwa: o.nazwa, skrot: o.skrot, kat: "A", konf: o.konf, rok: o.rok, I: [25, 25], zasady: o.zasady, zrodla: o.zrodla, orient: o.orient ?? true });
  const lista = [...o.druzyny].sort((a, b) => pkt(c, b) - pkt(c, a));
  const gr = losujGrupy(r, koszyki(lista, o.grup), o.grup, {});
  const daty = dniOdDo(o.od, o.do, o.konf === "UEFA" ? "uefa" : "inne");
  // eliminacje MŚ (regulamin FIFA fazy wstępnej): punkty → bilans → gole → mecze bezpośrednie
  gr.forEach((g, i) => { const grupa: GrupaS = { n: LITERY[i], d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { dwumecz: true }); });
  e.inne = { par: [String(o.bezp), String(o.baraz), String(o.najlepsze ?? 0)] };
  return e;
}
function dalejGrupowe(e: Edycja) {
  const [bezp, baraz, najl] = e.inne!.par.map(Number);
  const awans: string[] = []; for (let m = 1; m <= bezp; m++) awans.push(...rankingMiejsca(e.grupy, e.mecze, m).map((x) => x.d));
  if (najl) awans.push(...rankingMiejsca(e.grupy, e.mecze, bezp + 1).slice(0, najl).map((x) => x.d));
  const nast = rankingMiejsca(e.grupy, e.mecze, bezp + 1).map((x) => x.d).filter((d) => !awans.includes(d));
  e.awans = awans; e.inne!.baraz = nast.slice(0, baraz); koniec(e);
}

// CONCACAF — format ogłoszony 6.02.2026 (runda 1: pary 14.–35.; runda 2: 6 grup po 4; runda finałowa: 3 grupy po 4; baraż „play-in”)
function utworzConcacaf2030(c: Ctx, rok: number, bez: string[] = []): Edycja {
  const r = c.los(`elms${rok}-concacaf`); const lista = krajeKonf("CONCACAF", (k) => pkt(c, k)).filter((k) => !bez.includes(k)); // gospodarze MŚ nie grają
  const e = nowaEdycja({ id: `elms${rok}-concacaf`, def: "concacaf", nazwa: `Eliminacje MŚ ${rok} (CONCACAF)`, skrot: `el. MŚ ${rok}`, kat: "A", konf: "CONCACAF", rok, I: [25, 25], orient: rok > 2030,
    zasady: ["Runda 1: drużyny z miejsc 14.–35. rankingu CONCACAF w parach (mecz i rewanż, pierwsza połowa okna wrzesień/październik).", "Runda 2: 13 najlepszych + 11 zwycięzców par — 6 grup po 4 (mecz i rewanż), awans dwóch pierwszych.",
      "Runda finałowa: 3 grupy po 4 (mecz i rewanż) — dwie pierwsze drużyny awansują na MŚ, dwie najlepsze trzecie grają baraż „play-in”; zwycięzca → baraż międzykontynentalny.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2030Concacaf") });
  const o1 = okna(rok - 3).find((o) => o.mecze === 4)!; const [a1, a2, b1, b2] = dniOkna(o1, "inne");
  const r1 = lista.slice(13, 35); for (let i = 0; i < r1.length / 2; i++) dwumecz(e, r1[r1.length - 1 - i], r1[i], a1, a2, "runda 1", `R1-${i + 1}`);
  e.inne = { top13: lista.slice(0, 13), r2: [b1, b2], gosp: bez };
  if (bez.length) e.zasady.push(`Gospodarze MŚ z CONCACAF (${bez.map((k) => PO_KODZIE[k]?.n ?? k).join(", ")}) zajmują ${bez.length} z 6 miejsc strefy — z rundy finałowej awansuje ${Math.max(0, 6 - bez.length)} drużyn (najpierw zwycięzcy grup).`);
  e.etap = "r1"; return e;
}
function dalejConcacaf(c: Ctx, e: Edycja) {
  const r = c.los(`${e.id}|${e.etap}`); const rok = e.rok;
  if (e.etap === "r1") {
    const zw = [...new Set(e.mecze.filter((m) => m.dw?.startsWith("R1")).map((m) => m.dw!))].map((k) => zwyciezcaDwumeczu(e, k)!);
    const druz = [...e.inne!.top13, ...zw].sort((a, b) => pkt(c, b) - pkt(c, a));
    const gr = losujGrupy(r, koszyki(druz, 6), 6, {});
    const daty = [...e.inne!.r2, ...dniOkna(okna(rok - 3).find((o) => o.od.startsWith(`${rok - 3}-11`))!, "inne"), ...dniOkna(okna(rok - 2).find((o) => o.od.startsWith(`${rok - 2}-03`))!, "inne")];
    gr.forEach((g, i) => { const grupa: GrupaS = { n: `R2-${LITERY[i]}`, d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { dwumecz: true, etykieta: "Runda 2, grupa" }); });
    e.etap = "r2"; return;
  }
  if (e.etap === "r2") {
    const gr2 = e.grupy.filter((g) => g.n.startsWith("R2"));
    const awans = [...rankingMiejsca(gr2, e.mecze, 1), ...rankingMiejsca(gr2, e.mecze, 2)].map((x) => x.d).sort((a, b) => pkt(c, b) - pkt(c, a));
    const gr = losujGrupy(r, koszyki(awans, 3), 3, {});
    const czerw = okna(rok - 2).find((o) => o.od >= `${rok - 2}-05-25` && o.od < `${rok - 2}-07-01`)!; const wrz = okna(rok - 1).find((o) => o.mecze === 4)!;
    const daty = [...dniOkna(czerw, "inne"), ...dniOkna(wrz, "inne")];
    gr.forEach((g, i) => { const grupa: GrupaS = { n: `F-${LITERY[i]}`, d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { dwumecz: true, etykieta: "Runda finałowa, grupa" }); });
    e.etap = "final"; return;
  }
  if (e.etap === "final") {
    const gf = e.grupy.filter((g) => g.n.startsWith("F-"));
    e.awans = [...rankingMiejsca(gf, e.mecze, 1), ...rankingMiejsca(gf, e.mecze, 2)].map((x) => x.d);
    const [a, b] = rankingMiejsca(gf, e.mecze, 3).slice(0, 2).map((x) => x.d);
    const lis = dniOkna(okna(rok - 1).find((o) => o.od.startsWith(`${rok - 1}-11`))!, "inne");
    dwumecz(e, b, a, lis[0], lis[1], "baraż play-in", "PI"); e.etap = "pi"; return;
  }
  e.inne!.baraz = [zwyciezcaDwumeczu(e, "PI")!]; miejscaZGosp(e, "CONCACAF"); koniec(e);
}
/** Miejsca konfederacji na MŚ obejmują gospodarzy z tej konfederacji — z eliminacji awansuje tylu, ilu brakuje (ostatni w kolejności odpadają). */
function miejscaZGosp(e: Edycja, k: Konf) {
  const h = (e.inne?.gosp ?? []).filter((x) => PO_KODZIE[x]?.konf === k).length;
  if (h && e.awans) e.awans = e.awans.slice(0, Math.max(0, MIEJSCA_MS[k] - h));
}

// AFC (rundy 1–2 w tle: do rundy 3 wchodzi 18 najwyżej notowanych), runda 3: 3 grupy po 6 (2 pierwsze → MŚ), runda 4: 2 grupy po 3 (zwycięzcy → MŚ), runda 5: baraż.
function utworzAfc(c: Ctx, rok: number, bez: string[] = []): Edycja {
  // runda 1 (w tle): 22 najniżej notowane w parach → 11 zwycięzców (wg siły z czynnikiem losowym); runda 2: 36 drużyn, 9 grup po 4
  const r = c.los(`afc-r1|${rok}`); const wszystkie = krajeKonf("AFC", (k) => pkt(c, k)).filter((k) => !bez.includes(k)); // gospodarze MŚ nie grają
  const top = wszystkie.slice(0, Math.max(0, wszystkie.length - 22)); const r1 = wszystkie.slice(top.length);
  const zw1: string[] = []; for (let i = 0; i < r1.length / 2; i++) { const a = r1[i], b = r1[r1.length - 1 - i]; if (!b || a === b) { zw1.push(a); continue; } zw1.push(pkt(c, a) + (r.f() - 0.5) * 240 >= pkt(c, b) ? a : b); }
  const ucz = [...top, ...zw1].slice(0, 36);
  const e = elimGrupowe(c, { id: `elms${rok}-afc`, nazwa: `Eliminacje MŚ ${rok} (AFC)`, skrot: `el. MŚ ${rok}`, konf: "AFC", rok, druzyny: ucz, grup: 9, od: `${rok - 3}-11-01`, do: `${rok - 2}-06-30`,
    zasady: ["Struktura eliminacji MŚ 2026 w strefie AFC (format 2030 nieogłoszony — orientacyjnie): runda 1 — 22 najniżej notowane drużyny w parach (w grze rozstrzygnięta w tle wg siły).",
      "Runda 2: 36 drużyn, 9 grup po 4 (mecz i rewanż) — dwie pierwsze → runda 3 (i awans do Pucharu Azji).", "Runda 3: 3 grupy po 6, mecz i rewanż — dwie pierwsze drużyny awansują na MŚ.",
      "Runda 4: drużyny z miejsc 3–4 w dwóch grupach po 3 (turniej w jednym kraju) — zwycięzcy awansują; runda 5: wicemistrzowie grup — dwumecz o baraż międzykontynentalny.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2030", "ms2026Miejsca"), bezp: 2, baraz: 0 });
  e.grupy.forEach((g) => { const st = g.n; g.n = `R2-${st}`; for (const m of e.mecze) if (m.f.startsWith(`Grupa ${st} —`)) m.f = m.f.replace(`Grupa ${st} —`, `Runda 2, grupa ${st} —`); });
  e.inne = { ...e.inne, gosp: bez };
  if (bez.length) e.zasady.push(`Gospodarze MŚ z AFC (${bez.map((k) => PO_KODZIE[k]?.n ?? k).join(", ")}) zajmują ${bez.length === 1 ? "jedno z 8 miejsc" : `${bez.length} z 8 miejsc`} strefy — w eliminacjach awansuje ${8 - bez.length} drużyn (zwycięzcy rundy 4 kolejno tracą miejsce).`);
  e.def = "afc"; e.etap = "r2"; return e;
}
function dalejAfc(c: Ctx, e: Edycja) {
  const r = c.los(`${e.id}|${e.etap}`); const rok = e.rok;
  if (e.etap === "r2") {
    const g2 = e.grupy.filter((g) => g.n.startsWith("R2"));
    const d = [...rankingMiejsca(g2, e.mecze, 1), ...rankingMiejsca(g2, e.mecze, 2)].map((x) => x.d).sort((a, b) => pkt(c, b) - pkt(c, a));
    const gr = losujGrupy(r, koszyki(d, 3), 3, {}); const daty = dniOdDo(`${rok - 2}-09-01`, `${rok - 1}-06-30`, "inne");
    gr.forEach((g, i) => { const grupa: GrupaS = { n: `R3-${LITERY[i]}`, d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { dwumecz: true, etykieta: "Runda 3, grupa" }); });
    e.etap = "r3"; return;
  }
  if (e.etap === "r3") {
    const gr3 = e.grupy.filter((g) => g.n.startsWith("R3"));
    e.awans = [...rankingMiejsca(gr3, e.mecze, 1), ...rankingMiejsca(gr3, e.mecze, 2)].map((x) => x.d);
    const d = [...rankingMiejsca(gr3, e.mecze, 3), ...rankingMiejsca(gr3, e.mecze, 4)].map((x) => x.d).sort((a, b) => pkt(c, b) - pkt(c, a));
    const gr = losujGrupy(r, koszyki(d, 2), 2, {}); const okt = okna(rok - 1).find((o) => o.mecze === 4)!; const dd = dniOkna(okt, "inne");
    gr.forEach((g, i) => { const grupa: GrupaS = { n: `R4-${LITERY[i]}`, d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, [dd[0], dd[1], dd[2]], r, { neutral: true, etykieta: "Runda 4, grupa" }); });
    e.etap = "r4"; return;
  }
  if (e.etap === "r4") {
    const g4 = e.grupy.filter((g) => g.n.startsWith("R4")); e.awans!.push(...rankingMiejsca(g4, e.mecze, 1).map((x) => x.d));
    const [a, b] = rankingMiejsca(g4, e.mecze, 2).map((x) => x.d); const lis = dniOkna(okna(rok - 1).find((o) => o.od.startsWith(`${rok - 1}-11`))!, "inne");
    dwumecz(e, a, b, lis[0], lis[1], "runda 5", "R5"); e.etap = "r5"; return;
  }
  e.inne!.baraz = [zwyciezcaDwumeczu(e, "R5")!]; miejscaZGosp(e, "AFC"); koniec(e);
}
// CAF: 8 grup po 6 (mecz i rewanż) — zwycięzcy na MŚ; 4 najlepsze drugie → baraż CAF (półfinały i finał) → baraż międzykontynentalny.
function utworzCaf(c: Ctx, rok: number, gosp: string[]): Edycja {
  // 9 miejsc CAF (z gospodarzami z CAF) — po jednej grupie na każde miejsce do zdobycia
  const grup = Math.max(1, MIEJSCA_MS.CAF - gosp.length);
  const ucz = wgSily(c, "CAF", grup * 6, c.los(`caf-wst|${rok}`), gosp, 30);
  const e = elimGrupowe(c, { id: `elms${rok}-caf`, nazwa: `Eliminacje MŚ ${rok} (CAF)`, skrot: `el. MŚ ${rok}`, konf: "CAF", rok, druzyny: ucz, grup, od: `${rok - 2}-03-01`, do: `${rok - 1}-10-31`,
    zasady: [`Format wzorowany na eliminacjach MŚ 2026 (CAF: 9 grup po 6, zwycięzcy na MŚ, 4 najlepsze drugie → baraż). W grze ${grup} grup po 6${gosp.length ? ` (miejsce gospodarzy — ${gosp.map((k) => PO_KODZIE[k]?.n ?? k).join(", ")} — w puli CAF)` : ""}${grup * 6 < 54 ? ", runda wstępna w tle" : ""}.`,
      "Mecz i rewanż; awans: zwycięzcy grup; 4 najlepsze drugie drużyny — baraż CAF (półfinały, finał), zwycięzca → baraż międzykontynentalny.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2030", "ms2026Miejsca"), bezp: 1, baraz: 4, orient: true });
  e.def = "caf"; return e;
}
function dalejCaf(c: Ctx, e: Edycja) {
  if (e.etap === "grupy") {
    e.awans = rankingMiejsca(e.grupy, e.mecze, 1).map((x) => x.d);
    // 4 najlepsze drugie drużyny (ranking drugich miejsc), pary półfinałów wg rankingu FIFA: najwyżej notowany z najniżej (jak 2026)
    const b = rankingMiejsca(e.grupy, e.mecze, 2).slice(0, 4).map((x) => x.d).sort((x, y) => pkt(c, y) - pkt(c, x)); const lis = dniOkna(okna(e.rok - 1).find((o) => o.od.startsWith(`${e.rok - 1}-11`))!, "inne");
    mecz(e, { d: lis[0], a: b[0], b: b[3], f: "baraż CAF — półfinał", ko: 1, n: 1 }); mecz(e, { d: lis[0], a: b[1], b: b[2], f: "baraż CAF — półfinał", ko: 1, n: 1 });
    e.etap = "b1"; e.inne = { ...e.inne, lis: lis }; return;
  }
  if (e.etap === "b1") { const [a, b] = e.mecze.filter((m) => m.f === "baraż CAF — półfinał").map((m) => zwyciezca(m)!); mecz(e, { d: e.inne!.lis[1], a, b, f: "baraż CAF — finał", ko: 1, n: 1 }); e.etap = "b2"; return; }
  // do baraży międzykontynentalnych idzie tylko zwycięzca; finalista — rezerwa na ewentualne 6. miejsce (podział 2030 nieogłoszony)
  const f = e.mecze.find((m) => m.f === "baraż CAF — finał")!; const w = zwyciezca(f)!; e.inne!.baraz = [w]; e.inne!.zapas = [w === f.a ? f.b : f.a]; koniec(e);
}
// OFC (format eliminacji MŚ 2026): runda 1 — 4 najniżej notowane drużyny, turniej pucharowy w jednym kraju (wrzesień, 2 lata przed MŚ);
// runda 2 — 8 drużyn (7 najwyżej notowanych + zwycięzca rundy 1), 2 grupy po 4, jedna runda (październik–listopad);
// runda 3 — półfinały i finał w jednym kraju (marzec roku przed MŚ): zwycięzca → MŚ, finalista → baraż międzykontynentalny.
function utworzOfc(c: Ctx, rok: number, bez: string[] = []): Edycja {
  const lista = krajeKonf("OFC", (k) => pkt(c, k)).filter((k) => !bez.includes(k));
  const e = nowaEdycja({ id: `elms${rok}-ofc`, def: "ofc", nazwa: `Eliminacje MŚ ${rok} (OFC)`, skrot: `el. MŚ ${rok}`, kat: "A", konf: "OFC", rok, I: [25, 25], orient: true,
    zasady: ["Jak w eliminacjach MŚ 2026 (OFC): runda 1 — cztery najniżej notowane drużyny, półfinały i finał w jednym kraju (wrzesień); zwycięzca → runda 2.",
      "Runda 2: 8 drużyn w 2 grupach po 4, jedna runda (październik–listopad); dwie pierwsze z grupy → runda 3.",
      "Runda 3 (marzec, jeden kraj): półfinały (zwycięzca grupy z drugim drugiej grupy) i finał — zwycięzca awansuje na MŚ, finalista gra w barażu międzykontynentalnym.",
      "Kolejność w grupie wg regulaminu FIFA: punkty, bilans, gole, mecze bezpośrednie. Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2026Ofc", "ms2026Miejsca", "ofc") });
  const wrz = dniOkna(okna(rok - 2).find((o) => o.mecze === 4)!, "inne");
  const r1 = lista.slice(-4); const top = lista.slice(0, lista.length - 4);
  if (r1.length === 4) { mecz(e, { d: wrz[0], a: r1[0], b: r1[3], f: "runda 1 — półfinał", ko: 1, n: 1 }); mecz(e, { d: wrz[0], a: r1[1], b: r1[2], f: "runda 1 — półfinał", ko: 1, n: 1 }); }
  e.inne = { top, wrz }; e.etap = "r1"; return e;
}
function dalejOfc(c: Ctx, e: Edycja) {
  const r = c.los(`${e.id}|${e.etap}`); const rok = e.rok;
  if (e.etap === "r1") {
    const sf = e.mecze.filter((m) => m.f === "runda 1 — półfinał");
    if (sf.length && !e.mecze.some((m) => m.f === "runda 1 — finał")) { const [a, b] = sf.map((m) => zwyciezca(m)!); mecz(e, { d: e.inne!.wrz[1], a, b, f: "runda 1 — finał", ko: 1, n: 1 }); return; }
    const f = e.mecze.find((m) => m.f === "runda 1 — finał"); const ucz = [...e.inne!.top, ...(f ? [zwyciezca(f)!] : [])].slice(0, 8).sort((a, b) => pkt(c, b) - pkt(c, a));
    const lis = okna(rok - 2).find((o) => o.od.startsWith(`${rok - 2}-11`)); const daty = [e.inne!.wrz[2], e.inne!.wrz[3], ...(lis ? dniOkna(lis, "inne") : [])];
    losujGrupy(r, koszyki(ucz, 2), 2, {}).forEach((g, i) => { const grupa: GrupaS = { n: LITERY[i], d: g, k: "b" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { neutral: true, etykieta: "Runda 2, grupa" }); });
    e.etap = "grupy"; return;
  }
  const mar = dniOkna(okna(rok - 1).find((o) => o.od.startsWith(`${rok - 1}-03`))!, "inne");
  if (e.etap === "grupy") { const [x1, y1] = e.grupy.map((g) => tabela(g, e.mecze)[0].d); const [a2, b2] = e.grupy.map((g) => tabela(g, e.mecze)[1].d);
    mecz(e, { d: mar[0], a: x1, b: b2, f: "półfinał", ko: 1, n: 1 }); mecz(e, { d: mar[0], a: y1, b: a2, f: "półfinał", ko: 1, n: 1 }); e.etap = "sf"; return; }
  if (e.etap === "sf") { const [a, b] = e.mecze.filter((m) => m.f === "półfinał").map((m) => zwyciezca(m)!); mecz(e, { d: plus(mar[0], 3), a, b, f: "finał", ko: 1, n: 1 }); e.etap = "f"; return; }
  const f = e.mecze.find((m) => m.f === "finał")!; const w = zwyciezca(f)!; e.awans = [w]; e.inne = { ...e.inne, baraz: [w === f.a ? f.b : f.a] }; koniec(e);
}
// CONMEBOL: bez trzech współgospodarzy — pozostałe 7 drużyn, mecz i rewanż; 3 pierwsze → MŚ, 4. → baraż (założenie).
function utworzConmebol(c: Ctx, rok: number, gosp: string[]): Edycja {
  const ucz = krajeKonf("CONMEBOL", (k) => pkt(c, k)).filter((k) => !gosp.includes(k));
  const e = elimGrupowe(c, { id: `elms${rok}-conmebol`, nazwa: `Eliminacje MŚ ${rok} (CONMEBOL)`, skrot: `el. MŚ ${rok}`, konf: "CONMEBOL", rok, druzyny: ucz, grup: 1, od: `${rok - 3}-09-01`, do: `${rok - 1}-10-31`,
    zasady: ["Jedna grupa „każdy z każdym”, mecz i rewanż (jak eliminacje MŚ 2026 w Ameryce Południowej).", gosp.length ? `${gosp.map((k) => PO_KODZIE[k]?.n).join(", ")} — współgospodarze (mecze stulecia) z awansem z urzędu, nie grają w eliminacjach.` : "",
      "Podział miejsc na 2030 nieogłoszony — w grze (założenie jak 2026): 6 miejsc dla konfederacji łącznie z gospodarzami, następna drużyna → baraż międzykontynentalny.", "Waga w rankingu FIFA: I = 25."].filter(Boolean),
    zrodla: zrodla("ms2030", "ms2026Miejsca"), bezp: 0, baraz: 0, orient: true });
  e.def = "conmebol"; e.inne!.miejsc = [String(MIEJSCA_MS.CONMEBOL - gosp.length)]; return e;
}
function dalejConmebol(e: Edycja) { const t = tabela(e.grupy[0], e.mecze).map((x) => x.d); const n = Number(e.inne!.miejsc[0]); e.awans = t.slice(0, n); e.inne!.baraz = [t[n]]; koniec(e); }

// Baraż międzykontynentalny (6 drużyn: dwie najwyżej notowane czekają w finałach, cztery grają półfinały; mecze na neutralnym terenie)
function utworzIC(c: Ctx, rok: number): Edycja {
  const kand = ["afc", "caf", "concacaf", "conmebol", "ofc"].flatMap((k) => c.sw.edycje[`elms${rok}-${k}`]?.inne?.baraz ?? []).filter(Boolean);
  // 6. uczestnik: w 2026 drugie miejsce dostała konfederacja gospodarzy (CONCACAF); podział na 2030 nieogłoszony — w grze finalista baraży CAF
  for (const k of ["caf", "afc", "conmebol", "concacaf"]) { if (kand.length >= 6) break; for (const x of c.sw.edycje[`elms${rok}-${k}`]?.inne?.zapas ?? []) if (kand.length < 6 && !kand.includes(x)) kand.push(x); }
  while (kand.length < 6) { const x = wgSily(c, "CAF", 1, c.los(`ic|${kand.length}`), [...kand, ...(c.sw.edycje[`elms${rok}-caf`]?.awans ?? [])])[0]; if (!x) break; kand.push(x); }
  const s = [...kand].sort((a, b) => pkt(c, b) - pkt(c, a));
  const e = nowaEdycja({ id: `ic${rok}`, def: "ic", nazwa: `Baraż międzykontynentalny o MŚ ${rok}`, skrot: "baraż interkont.", kat: "A", konf: "FIFA", rok, I: [25, 25], orient: true,
    zasady: ["Sześć drużyn spoza UEFA; dwie najwyżej w rankingu FIFA rozstawione — czekają w finałach ścieżek, cztery pozostałe grają półfinały (mecz, teren neutralny).", "Najwyżej notowany trafia do finału ścieżki 1, drugi — ścieżki 2; nierozstawieni losowani z jednego koszyka do półfinałów (drużyny z tej samej konfederacji w różnych ścieżkach).", "Remis — dogrywka (szósta zmiana) i karne.", "Dwaj zwycięzcy finałów awansują na MŚ (format z MŚ 2026).", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("ms2026Miejsca", "ms2026Ic") });
  const mar = dniOkna(okna(rok).find((o) => o.od.startsWith(`${rok}-03`))!, "inne");
  // losowanie ścieżek: rozstawiony + para półfinałowa; unikanie dwóch drużyn jednej konfederacji w ścieżce (≤ 50 prób)
  const r = c.los(`ic${rok}|los`); const kf = (k: string) => PO_KODZIE[k]?.konf;
  let sc: string[] = [];
  for (let p = 0; p < 50; p++) { const n = r.tasuj(s.slice(2)); const z = s.slice(0, 2); /* rozstawieni: 1. → finał 1, 2. → finał 2 (bez losowania) */ sc = [z[0], n[0], n[1], z[1], n[2], n[3]];
    if (new Set(sc.slice(0, 3).map(kf)).size === 3 && new Set(sc.slice(3).map(kf)).size === 3) break; }
  mecz(e, { d: mar[0], a: sc[1], b: sc[2], f: "półfinał", ko: 1, n: 1 }); mecz(e, { d: mar[0], a: sc[4], b: sc[5], f: "półfinał", ko: 1, n: 1 });
  e.inne = { rozst: [sc[0], sc[3]], d: [mar[1]] }; e.etap = "sf"; return e;
}
function dalejIC(e: Edycja) {
  if (e.etap === "sf") { const [a, b] = e.mecze.filter((m) => m.f === "półfinał").map((m) => zwyciezca(m)!); const [s1, s2] = e.inne!.rozst; mecz(e, { d: e.inne!.d[0], a: s1, b: a, f: "finał", ko: 1, n: 1 }); mecz(e, { d: e.inne!.d[0], a: s2, b: b, f: "finał", ko: 1, n: 1 }); e.etap = "f"; return; }
  e.awans = e.mecze.filter((m) => m.f === "finał").map((m) => zwyciezca(m)!); koniec(e);
}

/** Start turnieju po czerwcowym oknie FIFA (eliminacje MŚ grają w oknie — turniej konfederacji zaczyna się po nim). */
const poCzerwcowymOknie = (rok: number) => { const o = okna(rok).find((x) => x.od >= `${rok}-05-20` && x.od < `${rok}-07-01`); return o ? plus(o.do, 4) : `${rok}-06-16`; };

// ════════ Katalog ════════
const turniejWpis = (d: DefTurnieju, data: string, ucz: (c: Ctx, r: Rng) => string[], po?: (c: Ctx, e: Edycja) => void): Wpis => ({
  id: d.id, data, fin: true,
  utworz: (c) => {
    const r = c.los(`ucz|${d.id}`); let u = [...new Set(ucz(c, r))]; const n = d.grup * 4;
    // uzupełnienie (np. brak rankingu kobiet / kadr młodzieżowych w małej konfederacji) — kolejne drużyny wg siły z innych konfederacji
    if (!d.grupyStale && !d.bezUzup) for (const k of ["UEFA", "CONMEBOL", "AFC", "CAF", "CONCACAF", "OFC"] as Konf[]) { if (u.length >= n) break; u = [...u, ...wgSily(c, k, n - u.length, r, u, 0, d.kat)]; }
    return utworzTurniej(c, d, u.slice(0, d.grupyStale || d.bezUzup ? undefined : n));
  },
  dalej: (c, e) => {
    if (e.etap === "grupy" && !e.par?.ko?.length) { // turniej „każdy z każdym” bez fazy pucharowej (np. EAFF E-1) — decyduje tabela
      const t = tabela(e.grupy[0], e.mecze); e.mistrz = t[0]?.d; e.finalista = t[1]?.d; e.trzeci = t[2]?.d; e.awans = t.map((w) => w.d); koniec(e); po?.(c, e); return;
    }
    if (e.etap === "grupy") { poGrupachTurnieju(c, e); return; } if (dalejKO(c, e)) po?.(c, e);
  },
});

// ════════ Turnieje regionalne, młodzieżowe i zaproszeniowe (wszystkie konfederacje) ════════
// Składy regionów (członkowie federacji regionalnych — en.wikipedia, artykuły turniejów w `zrodla.ts`). Kody FIFA.
const REG = {
  UNAF: ["ALG", "EGY", "LBY", "MAR", "TUN"],
  WAFU_A: ["CPV", "GAM", "GNB", "GUI", "LBR", "MLI", "MTN", "SEN", "SLE"],
  WAFU_B: ["BEN", "BFA", "CIV", "GHA", "NIG", "NGA", "TOG"],
  UNIFFAC: ["CMR", "CTA", "CHA", "CGO", "COD", "EQG", "GAB", "STP"],
  CECAFA: ["BDI", "DJI", "ERI", "ETH", "KEN", "RWA", "SOM", "SSD", "SDN", "TAN", "UGA"],
  COSAFA: ["ANG", "BOT", "COM", "SWZ", "LES", "MAD", "MWI", "MRI", "MOZ", "NAM", "SEY", "RSA", "ZAM", "ZIM"],
  GULF: ["BHR", "IRQ", "KUW", "OMA", "QAT", "KSA", "UAE", "YEM"],
  AFF: ["BRU", "CAM", "IDN", "LAO", "MAS", "MYA", "PHI", "SGP", "THA", "TLS", "VIE"],
  SAFF: ["BAN", "BHU", "IND", "MDV", "NEP", "PAK", "SRI"],
  EAFF_F: ["JPN", "KOR", "CHN"],
  EAFF_W: ["HKG", "TPE", "PRK", "GUM", "MAC", "MNG"],
  UAFA: ["ALG", "BHR", "COM", "DJI", "EGY", "IRQ", "JOR", "KUW", "LBN", "LBY", "MTN", "MAR", "OMA", "PLE", "QAT", "KSA", "SOM", "SDN", "SYR", "TUN", "UAE", "YEM"],
};
/** Lista wg siły z czynnikiem losowym (gospodarze z przodu). */
function zListy(c: Ctx, lista: string[], n: number, r: Rng, gosp: string[] = [], szum = 100): string[] {
  const g = gosp.filter((k) => lista.includes(k));
  return [...g, ...lista.filter((k) => !g.includes(k) && PO_KODZIE[k]).map((k) => [k, pkt(c, k) + (r.f() - 0.5) * 2 * szum] as const).sort((a, b) => b[1] - a[1]).map(([k]) => k)].slice(0, n);
}
/** Najlepsi z zakończonego turnieju: mistrz, finalista, 3., potem kolejne fazy od końca (zwycięzca pary przed pokonanym), na końcu `awans`. */
function najlepsi(c: Ctx, id: string, n: number): string[] {
  const e = c.sw.edycje[id]; if (!e || e.stan !== "koniec") return [];
  const out: string[] = []; const push = (k?: string) => { if (k && !out.includes(k)) out.push(k); };
  push(e.mistrz); push(e.finalista); push(e.trzeci);
  for (const [f] of [...(e.par?.ko ?? [])].reverse()) for (const m of e.mecze.filter((x) => x.f === f && (!x.dw || x.ko))) { const w = m.dw ? zwyciezcaDwumeczu(e, m.dw) : zwyciezca(m); push(w); push(w === m.a ? m.b : m.a); }
  for (const k of e.awans ?? []) push(k);
  return out.slice(0, n);
}
/** Awans z turnieju kontynentalnego + uzupełnienie wg siły (gdy turniej poza oknem gry / przycięty). */
const zTurnieju = (c: Ctx, id: string, n: number, r: Rng, konf: Konf, kat: KatS, wykl: string[] = []) => { const a = najlepsi(c, id, n + wykl.length).filter((k) => !wykl.includes(k)).slice(0, n); return [...a, ...wgSily(c, konf, n - a.length, r, [...a, ...wykl], 150, kat)]; };
/** Pierwszy termin od `od` (co tydzień), w którym żadna z drużyn nie gra w danej kategorii, a dla reprezentacji A — poza oknami FIFA
 *  (turnieje regionalne nie są w kalendarzu FIFA: kluby nie muszą zwalniać zawodników). */
function wolnyTermin(c: Ctx, druzyny: string[], od: string, dni: number, kat: KatS = "A", omijajOkna = kat === "A"): string {
  const zaj = new Set(druzyny); let d = od;
  for (let i = 0; i < 60; i++, d = plus(d, 7)) {
    const kon = plus(d, dni);
    if (omijajOkna && [...okna(Number(d.slice(0, 4))), ...okna(Number(kon.slice(0, 4)))].some((o) => o.od <= kon && o.do >= d)) continue;
    if (Object.values(c.sw.edycje).some((e) => e.kat === kat && e.mecze.some((m) => m.d >= plus(d, -2) && m.d <= plus(kon, 2) && (zaj.has(m.a) || zaj.has(m.b))))) continue;
    // turnieje w toku: faza pucharowa jeszcze bez meczów — cały okres turnieju zajęty dla jego uczestników
    if (Object.values(c.sw.edycje).some((e) => e.kat === kat && e.stan !== "koniec" && e.par?.start && e.par.ko?.length && e.par.start <= plus(kon, 2) && e.par.ko[e.par.ko.length - 1][1] >= plus(d, -2) && e.grupy.some((g) => g.d.some((x) => zaj.has(x))))) continue;
    return d;
  }
  return od;
}
const dalejTurnieju = (po?: (c: Ctx, e: Edycja) => void) => (c: Ctx, e: Edycja) => {
  if (e.etap === "grupy" && !e.par?.ko?.length) {
    if (e.grupy.length > 1) { e.awans = rankingMiejsca(e.grupy, e.mecze, 1).map((w) => w.d); koniec(e); po?.(c, e); return; } // kwalifikacje: zwycięzcy grup
    const t = tabela(e.grupy[0], e.mecze); e.mistrz = t[0]?.d; e.finalista = t[1]?.d; e.trzeci = t[2]?.d; e.awans = t.map((w) => w.d); koniec(e); po?.(c, e); return;
  }
  if (e.etap === "grupy") { poGrupachTurnieju(c, e); return; } if (dalejKO(c, e)) po?.(c, e);
};
/** Turniej, którego termin i skład ustala się w chwili utworzenia (wolny termin, awans z innych turniejów). */
const turniejDyn = (id: string, data: string, f: (c: Ctx, r: Rng) => { d: DefTurnieju; ucz: string[] }, po?: (c: Ctx, e: Edycja) => void): Wpis => ({
  id, data, fin: true, utworz: (c) => { const { d, ucz } = f(c, c.los(`ucz|${id}`)); return utworzTurniej(c, d, ucz); }, dalej: dalejTurnieju(po),
});
/** Format CONMEBOL młodzieżowy (Sudamericano Sub-20/Sub-17, Preolímpico): 2 grupy po 5 w kraju gospodarza → faza finałowa
 *  „każdy z każdym” (`fin` drużyn; punkty z grup nie przechodzą); kolejność fazy finałowej = mistrz i awanse. */
function wpisConmebolMl(o: { id: string; nazwa: string; skrot: string; kat: KatS; rok: number; od: string; data: string; gosp: string[]; fin: number; zasady: string[]; zrodla: string[]; orient?: boolean }): Wpis {
  return {
    id: o.id, data: o.data, fin: true,
    utworz: (c) => {
      const d = T({ id: o.id, nazwa: o.nazwa, skrot: o.skrot, kat: o.kat, konf: "CONMEBOL", rok: o.rok, start: wolnyTermin(c, krajeKonf("CONMEBOL", (k) => pkt(c, k)), o.od, 40, o.kat), grup: 2, ko: [], gosp: o.gosp, I: [0, 0], bezUzup: true, dniKol: 3, orient: o.orient, zasady: o.zasady, zrodla: o.zrodla });
      return utworzTurniej(c, d, krajeKonf("CONMEBOL", (k) => pkt(c, k)));
    },
    dalej: (c, e) => {
      if (e.etap === "grupy") {
        const ile = o.fin / 2; const fin = Array.from({ length: ile }, (_, i) => rankingMiejsca(e.grupy, e.mecze, i + 1).map((w) => w.d)).flat();
        for (const x of e.grupy) x.f = "Grupa"; // tabele grup tylko z meczów fazy grupowej
        const g: GrupaS = { n: "finałowa", d: fin, f: "Faza finałowa", k: "b" }; e.grupy.push(g);
        const od = plus(e.mecze.reduce((x, m) => (m.d > x ? m.d : x), ""), 4);
        terminarzGrupy(e, g, Array.from({ length: fin.length - 1 }, (_, k) => plus(od, k * 3)), c.los(`fin|${e.id}`), { neutral: true, gosp: e.gosp, etykieta: "Faza" });
        e.etap = "finał"; return;
      }
      const t = tabela(e.grupy[e.grupy.length - 1], e.mecze); e.mistrz = t[0]?.d; e.finalista = t[1]?.d; e.trzeci = t[2]?.d; e.awans = t.map((w) => w.d); koniec(e);
    },
  };
}
/** FIFA Series (marzec, lata parzyste): mini-turnieje po 4 drużyny z różnych konfederacji w jednym miejscu, każda gra dwa mecze.
 *  Uczestnicy: drużyny bez meczów o punkty w marcowym oknie (zaproszenia FIFA — w grze losowo spośród wolnych, poza czołówką). */
function utworzFifaSeries(c: Ctx, rok: number): Edycja | null {
  const o = okna(rok).find((x) => x.od.slice(5, 7) === "03"); if (!o) return null;
  const e = nowaEdycja({ id: `fseries${rok}`, def: "seria", nazwa: `FIFA Series ${rok}`, skrot: "FIFA Series", kat: "A", konf: "FIFA", rok, I: [10, 10], orient: true,
    zasady: ["Turniej zaproszeniowy FIFA w marcowym oknie lat parzystych (od 2024): mini-turnieje po cztery drużyny z różnych konfederacji w jednym miejscu; FIFA finansuje udział.", "Każda drużyna rozgrywa dwa mecze; mecze liczą się do rankingu jak towarzyskie w oknie (I = 10).", "W grze: uczestnicy losowani spośród drużyn bez meczów o punkty w tym oknie (bez czołowej trzydziestki rankingu), gospodarz serii — pierwsza wylosowana drużyna."],
    zrodla: zrodla("fifaSeries") });
  const zaj = new Set(Object.values(c.sw.edycje).filter((x) => x.kat === "A").flatMap((x) => x.mecze.filter((m) => m.d >= plus(o.od, -3) && m.d <= plus(o.do, 3)).flatMap((m) => [m.a, m.b])));
  // drużyny, które mogą jeszcze zagrać o punkty w tym oknie (eliminacje w toku, kandydaci do baraży międzykontynentalnych)
  for (const x of Object.values(c.sw.edycje)) if (x.kat === "A" && x.def !== "tow") { if (x.stan !== "koniec" && x.mecze.some((m) => m.d >= o.od)) x.grupy.forEach((g) => g.d.forEach((k) => zaj.add(k))); (x.inne?.baraz ?? []).forEach((k) => zaj.add(k)); }
  const r = c.los(`fseries|${rok}`);
  const top = new Set(Object.entries(c.sw.pkt).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k]) => k));
  const pule: Record<string, string[]> = {};
  for (const k of ["UEFA", "CONMEBOL", "AFC", "CAF", "CONCACAF", "OFC"] as Konf[]) pule[k] = r.tasuj(krajeKonf(k, (x) => pkt(c, x), true).filter((x) => !zaj.has(x) && !top.has(x) && PO_KODZIE[x]?.fifa));
  for (let i = 0; i < 6; i++) {
    const konf = r.tasuj(Object.keys(pule).filter((k) => pule[k].length)).slice(0, 4); if (konf.length < 4) break;
    const d = konf.map((k) => pule[k].shift()!); const g: GrupaS = { n: `${i + 1}`, d }; e.grupy.push(g);
    const d1 = plus(o.od, 3 + (i % 2)), d2 = plus(d1, 3);
    [[d[0], d[1], d1], [d[2], d[3], d1], [d[0], d[2], d2], [d[1], d[3], d2]].forEach(([a, b, dd]) => mecz(e, { d: dd, a, b, f: `Seria ${g.n} (gospodarz: ${nazwaKraju(d[0])})`, n: a === d[0] ? undefined : 1 }));
  }
  e.etap = "seria"; return e.grupy.length ? e : null;
}
const nazwaKraju = (k: string) => PO_KODZIE[k]?.n ?? k;

/** Gospodarz CHAN (generator gospodarzy CAF; zastępczo — wg siły z listy). */
const gospChan = (c: Ctx, rok: number) => gospodarze(c.s, "chan", rok)?.kraje.filter((k) => PO_KODZIE[k]) ?? zListy(c, ["MAR", "ALG", "RSA", "CMR", "CIV", "SEN", "NGA", "KEN", "TAN", "UGA"], 1, c.los(`chan-gosp|${rok}`), [], 400);
type Strefa = "UNAF" | "WAFU_A" | "WAFU_B" | "UNIFFAC" | "CECAFA" | "COSAFA";
const STREFY_CHAN: [Strefa, number][] = [["UNAF", 2], ["WAFU_A", 2], ["WAFU_B", 3], ["UNIFFAC", 3], ["CECAFA", 3], ["COSAFA", 2]];
const STREFY_U20: [Strefa, number][] = [["UNAF", 2], ["WAFU_A", 2], ["WAFU_B", 2], ["UNIFFAC", 2], ["CECAFA", 2], ["COSAFA", 2]];
const STREFY_U17: [Strefa, number][] = [["UNAF", 3], ["WAFU_A", 3], ["WAFU_B", 3], ["UNIFFAC", 2], ["CECAFA", 2], ["COSAFA", 3]];
/** Eliminacje młodzieżowych Pucharów Azji: wszyscy członkowie AFC w grupach po 4 (mini-turnieje w oknie FIFA); awans zwycięzców
 *  grup i najlepszych drużyn z drugich miejsc (16 drużyn z gospodarzem). */
const elAfc = (idT: string, kat: KatS, rok: number, nazwa: string, gospStaly: string[] | null, mies: string): Wpis => ({
  id: `el${idT}`, data: `${rok - 1}-07-20`, dalej: dalejElGrupowe,
  utworz: (c) => utworzElGrupowe(c, { id: `el${idT}`, def: "elim-grupy", nazwa: `Eliminacje ${nazwa} ${rok}`, skrot: `el. ${nazwa.replace("Pucharu Azji", "PA")}`, kat, konf: "AFC", rok, miejsca: 16, gosp: gospStaly ?? autoG(c, idT.replace(/-\d+$/, "") as KluczT, rok),
    dni: dniTurnieju(rok - 1, mies), turniej: true, zasady: [`Wszyscy członkowie AFC w grupach po 4 — mini-turnieje w jednym kraju (okno FIFA ${mies === "09" ? "wrzesień/październik" : "listopad"} ${rok - 1}); awans: zwycięzcy grup i najlepsze drużyny z drugich miejsc (16 drużyn z gospodarzem).`], zrodla: [] }),
});

function katalogRegionalny(add: (w: Wpis) => void, rokDo: number) {
  const I5: [number, number] = [5, 5]; // turnieje regionalne poza kalendarzem FIFA — w grze waga meczu towarzyskiego poza oknem
  for (let rok = 2027; rok <= Math.max(2031, rokDo); rok++) {
    // —— CAF ——
    // CHAN: eliminacje strefowe (mini-turnieje w połowie kwietnia — poza oknami FIFA, tylko zawodnicy lig krajowych)
    if (rok % 2 === 1 && rok >= EL_OD) add({ id: `elchan${rok}`, data: `${rok}-02-01`, utworz: (c) => { const g = gospChan(c, rok);
      return utworzElGrupowe(c, { id: `elchan${rok}`, def: "elim-chan", nazwa: `Eliminacje CHAN ${rok}`, skrot: `el. CHAN ${rok}`, kat: "A", konf: "CAF", rok, miejsca: 16, gosp: g, I: [5, 5], dni: [`${rok}-04-14`, `${rok}-04-17`, `${rok}-04-20`], turniej: true,
        zasady: ["Eliminacje strefowe CAF (podział miejsc 2011–2021): Północ 2, Zachód A 2, Zachód B 3, Centrum 3, Centrum-Wschód 3, Południe 2 — mini-turnieje w strefach (połowa kwietnia, poza oknami FIFA); gospodarz z urzędu ponad pulę strefy.", "Tylko zawodnicy lig krajowych."], zrodla: [],
        strefy: STREFY_CHAN.map(([n, m]) => [n, REG[n], m + (g.some((k) => REG[n].includes(k)) ? 1 : 0)] as [string, string[], number]) }); }, dalej: dalejElGrupowe });
    if (rok % 2 === 1) add(turniejDyn(`chan${rok}`, `${rok}-06-20`, (c, r) => {
      const gosp = gospChan(c, rok);
      const strefy: [string[], number][] = [[REG.UNAF, 2], [REG.WAFU_A, 2], [REG.WAFU_B, 3], [REG.UNIFFAC, 3], [REG.CECAFA, 3], [REG.COSAFA, 2]];
      const ucz = zKw(c, `elchan${rok}`, () => [...gosp, ...strefy.flatMap(([l, n]) => zListy(c, l.filter((k) => !gosp.includes(k)), n, r, [], 150))]);
      return { ucz, d: T({ id: `chan${rok}`, nazwa: `Mistrzostwa Afryki Narodów (CHAN) ${rok}`, skrot: "CHAN", konf: "CAF", rok, start: wolnyTermin(c, ucz, `${rok}-08-02`, 28), grup: 4, ko: KO16, mecz3: 20, gosp, I: I5, bezUzup: true, zwol: "krajowi", orient: true,
        zasady: ["Turniej CAF wyłącznie dla zawodników grających w lidze własnego kraju (powołania tylko z ligi krajowej — kluby zagraniczne, także polskie, nie oddają zawodników).", "Eliminacje strefowe (podział miejsc 2011–2021): Północ 2, Zachód A 2, Zachód B 3, Centrum 3, Centrum-Wschód 3, Południe 2 + gospodarz = 16 drużyn; w grze w tle wg siły.", "4 grupy po 4 → ćwierćfinały, półfinały, mecz o 3. miejsce, finał.", "Historia: od 2009 (8 drużyn; od 2011 — 16, od 2022 — 18); rekordzista Maroko (3 tytuły, także obrońca tytułu), DR Konga 2; od 2014 mecze CHAN liczą się do rankingu FIFA.", "Termin i gospodarz orientacyjne (edycja 2024 rozegrana w sierpniu 2025 w Kenii, Tanzanii i Ugandzie)."], zrodla: zrodla("chan") }) };
    }));
    if (rok % 4 === 3 && rok >= EL_OD) add({ id: `elpnau23-${rok}`, data: `${rok}-02-01`, utworz: (c) => utworzElPary(c, { id: `elpnau23-${rok}`, def: "elim-pary", nazwa: `Eliminacje PNA U-23 ${rok}`, skrot: "el. PNA U-23", kat: "U23", konf: "CAF", rok, miejsca: 8, gosp: autoG(c, "pnau23", rok),
      dni: [dniOkna(oknoMies(rok, "03"), "inne") as [string, string], dniOkna(oknoMies(rok, "06"), "inne") as [string, string]],
      zasady: ["Dwie rundy dwumeczów (marzec i czerwiec): 4 drużyny na każde miejsce — najwyżej notowane w 1. rundzie z rozstawieniem; zwycięzcy 2. rundy → turniej finałowy (8 drużyn z gospodarzem).", "Format eliminacji PNA U-23 2023/2027."], zrodla: [] }), dalej: dalejElPary });
    if (rok % 4 === 3) add(turniejDyn(`pnau23-${rok}`, `${rok}-09-01`, (c, r) => {
      const gosp = rok === 2027 ? ["EGY"] : []; // PNA U-23 2027: Egipt, 19.11–4.12.2027 (CAF)
      const ucz = zKw(c, `elpnau23-${rok}`, () => [...gosp, ...wgSily(c, "CAF", 8 - gosp.length, r, gosp, 150, "U23")]);
      return { ucz, d: T({ id: `pnau23-${rok}`, nazwa: `Puchar Narodów Afryki U-23 ${rok}`, skrot: "PNA U-23", kat: "U23", konf: "CAF", rok, start: wolnyTermin(c, ucz, rok === 2027 ? "2027-11-19" : `${rok}-10-25`, 16, "U23"), gosp, grup: 2, ko: [["półfinał", 11], ["finał", 15]], mecz3: 14, I: [0, 0], orient: true,
        zasady: ["8 drużyn (eliminacje w tle), 2 grupy po 4, półfinały, mecz o 3. miejsce, finał.", rok === 2027 ? "Turniej kwalifikacyjny do IO 2028: dwie najlepsze drużyny jadą do Los Angeles (FIFA i MKOl zmniejszyły liczbę miejsc CAF z trzech do dwóch)." : "Turniej kwalifikacyjny do igrzysk olimpijskich (co cztery lata).", "Historia: od 2011; po jednym tytule Gabon, Maroko (obrońca, 2023), Egipt i Nigeria."], zrodla: zrodla("pnaU23", "io2028") }) };
    }));
    if (rok % 2 === 1 && rok >= EL_OD) add({ id: `elpnau20-${rok}`, data: `${rok - 1}-08-01`, utworz: (c) => utworzElGrupowe(c, { id: `elpnau20-${rok}`, def: "elim-strefy", nazwa: `Eliminacje PNA U-20 ${rok}`, skrot: "el. PNA U-20", kat: "U20", konf: "CAF", rok, miejsca: 12, gosp: autoG(c, "pnau20", rok),
      dni: dniTurnieju(rok - 1, "09"), turniej: true, strefy: STREFY_U20.map(([n, m]) => [n, REG[n], m] as [string, string[], number]),
      zasady: ["Turnieje stref CAF (UNAF, WAFU A, WAFU B, UNIFFAC, CECAFA, COSAFA) — po 2 miejsca, mini-turnieje grup po 4 (okno wrzesień/październik); miejsce gospodarza odejmowane jego strefie."], zrodla: [] }), dalej: dalejElGrupowe });
    if (rok % 2 === 1) add(turniejDyn(`pnau20-${rok}`, `${rok}-03-01`, (c, r) => {
      const gosp = rok === 2027 ? ["GHA"] : [];
      const ucz = zKw(c, `elpnau20-${rok}`, () => [...gosp, ...wgSily(c, "CAF", 12 - gosp.length, r, gosp, 150, "U20")]);
      return { ucz, d: T({ id: `pnau20-${rok}`, nazwa: `Puchar Narodów Afryki U-20 ${rok}${rok === 2027 ? " (Ghana)" : ""}`, skrot: "PNA U-20", kat: "U20", konf: "CAF", rok, start: wolnyTermin(c, ucz, `${rok}-04-26`, 20, "U20"), grup: 3, trzecie: 2, ko: KO12, mecz3: 18, gosp, I: [0, 0], orient: rok !== 2027,
        zasady: ["12 drużyn (eliminacje strefowe w tle), 3 grupy po 4; dwie pierwsze + 2 najlepsze trzecie → ćwierćfinały.", "Półfinaliści awansują na MŚ U-20.", rok === 2027 ? "Gospodarz: Ghana (decyzja CAF z 28.04.2026) — drugi turniej w Ghanie, w 70. rocznicę niepodległości; termin orientacyjny." : "Termin i gospodarz orientacyjne.", "Historia: eliminacje od 1979, turniej finałowy od 1991; rekordzista Nigeria (7 tytułów), obrońca — RPA (1. tytuł)."], zrodla: zrodla("pnaU20") }) };
    }));
    if (rok >= EL_OD) add({ id: `elpnau17-${rok}`, data: `${rok - 1}-08-01`, utworz: (c) => utworzElGrupowe(c, { id: `elpnau17-${rok}`, def: "elim-strefy", nazwa: `Eliminacje PNA U-17 ${rok}`, skrot: "el. PNA U-17", kat: "U17", konf: "CAF", rok, miejsca: 16, gosp: autoG(c, "pnau17", rok),
      dni: dniTurnieju(rok - 1, "11"), turniej: true, strefy: STREFY_U17.map(([n, m]) => [n, REG[n], m] as [string, string[], number]),
      zasady: ["Turnieje stref CAF: UNAF 3, WAFU A 3, WAFU B 3, UNIFFAC 2, CECAFA 2, COSAFA 3 — mini-turnieje grup po 4 (okno listopadowe); miejsce gospodarza odejmowane jego strefie."], zrodla: [] }), dalej: dalejElGrupowe });
    add(turniejDyn(`pnau17-${rok}`, `${rok}-02-20`, (c, r) => {
      const ucz = zKw(c, `elpnau17-${rok}`, () => wgSily(c, "CAF", 16, r, [], 150, "U17"));
      return { ucz, d: T({ id: `pnau17-${rok}`, nazwa: `Puchar Narodów Afryki U-17 ${rok}`, skrot: "PNA U-17", kat: "U17", konf: "CAF", rok, start: wolnyTermin(c, ucz, `${rok}-04-05`, 21, "U17"), grup: 4, ko: KO16, I: [0, 0], orient: true,
        zasady: ["16 drużyn (eliminacje strefowe w tle), 4 grupy po 4 → ćwierćfinały, półfinały, finał; turniej coroczny (MŚ U-17 co roku).", "Ćwierćfinaliści i najlepsi z pozostałych awansują na MŚ U-17 (podział miejsc CAF w grze orientacyjny).", "Historia: od 1995; po 2 tytuły: Kamerun, Gambia, Ghana, Mali, Nigeria, Senegal (obrońca)."], zrodla: zrodla("pnaU17") }) };
    }));
    add(turniejDyn(`cosafa${rok}`, `${rok}-05-01`, (c, r) => {
      const ucz = zListy(c, REG.COSAFA, 12, r, [], 150);
      return { ucz, d: T({ id: `cosafa${rok}`, nazwa: `Puchar COSAFA ${rok}`, skrot: "COSAFA", konf: "CAF", rok, gosp: gospodarzRegionalny(c.s, "caf:cosafa", rok), start: wolnyTermin(c, ucz, `${rok}-06-20`, 16), grup: 3, wych: 1, trzecie: 1, ko: KO8, I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Coroczny turniej Rady Federacji Afryki Południowej (COSAFA) — od 1997 (poprzednik od 1983); poza kalendarzem FIFA, często z rezerwowymi składami.", "W grze: 12 drużyn, 3 grupy po 4; zwycięzcy grup + najlepsza druga drużyna → półfinały, finał.", "Historia: rekordzista Zambia (7 tytułów), Zimbabwe 6; obrońca — Angola (5. tytuł)."], zrodla: zrodla("cosafa") }) };
    }));
    if (rok % 2 === 1) add(turniejDyn(`cecafa${rok}`, `${rok}-11-05`, (c, r) => {
      const ucz = zListy(c, REG.CECAFA, 11, r, [], 150);
      return { ucz, d: T({ id: `cecafa${rok}`, nazwa: `Puchar CECAFA ${rok}`, skrot: "CECAFA", konf: "CAF", rok, gosp: gospodarzRegionalny(c.s, "caf:cecafa", rok), start: wolnyTermin(c, ucz, `${rok}-11-25`, 16), grup: 3, wych: 1, trzecie: 1, ko: [["półfinał", 11], ["finał", 15]], mecz3: 14, I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Najstarszy turniej piłkarski Afryki: Gossage Cup (1926–1966), East and Central African Senior Challenge Cup (1967–1971), od 1973 — Puchar CECAFA.", "W grze: 11 członków FIFA (Zanzibar nie jest członkiem FIFA — pominięty), 3 grupy; zwycięzcy + najlepsza druga → półfinały, mecz o 3. miejsce, finał; termin orientacyjny.", "Historia: Uganda — 40 tytułów (z Gossage Cup) i obrońca."], zrodla: zrodla("cecafa") }) };
    }));
    if (rok % 2 === 1 && rok >= 2029) add(turniejDyn(`wafu${rok}`, `${rok}-05-15`, (c, r) => {
      const ucz = [...REG.WAFU_A, ...REG.WAFU_B].filter((k) => PO_KODZIE[k]);
      return { ucz, d: T({ id: `wafu${rok}`, nazwa: `Puchar Narodów WAFU ${rok}`, skrot: "WAFU", konf: "CAF", rok, gosp: gospodarzRegionalny(c.s, "caf:wafu", rok), start: wolnyTermin(c, ucz, poCzerwcowymOknie(rok), 18), grup: 4, ko: KO16, mecz3: 20, I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Turniej Zachodnioafrykańskiej Unii Piłkarskiej (strefy A i B, 16 drużyn), trofeum ufundowane w 1974; obecna formuła od 2002.", "W grze: 4 grupy po 4 → ćwierćfinały; termin orientacyjny (turniej nieregularny).", "Historia: rekordzista Ghana (2 tytuły), obrońca Senegal."], zrodla: zrodla("wafu") }) };
    }));
    // —— AFC ——
    if (rok % 4 === 0 && rok >= EL_OD) add(elAfc(`pau23-${rok}`, "U23", rok, "Pucharu Azji U-23", rok === 2028 ? ["JPN"] : null, "09"));
    if (rok % 4 === 0) add(turniejDyn(`pau23-${rok}`, `${rok - 1}-11-01`, (c, r) => {
      const gosp = rok === 2028 ? ["JPN"] : []; // Puchar Azji U-23 2028: Japonia, 4–22.01.2028 (AFC)
      const ucz = zKw(c, `elpau23-${rok}`, () => [...gosp, ...wgSily(c, "AFC", 16 - gosp.length, r, gosp, 150, "U23")]);
      return { ucz, d: T({ id: `pau23-${rok}`, nazwa: `Puchar Azji U-23 ${rok}`, skrot: "PA U-23", kat: "U23", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-01-04`, 18, "U23"), gosp, grup: 4, ko: KO16, mecz3: 20, I: [0, 0], orient: true,
        zasady: ["16 drużyn (eliminacje w tle), 4 grupy po 4 → ćwierćfinały, półfinały, mecz o 3. miejsce, finał.", "Od 2028 turniej co cztery lata, tylko jako kwalifikacje olimpijskie: dwie najlepsze drużyny awansują na igrzyska.", "Historia: od 2013 (pierwsza edycja w Omanie); rekordzista i obrońca — Japonia (3 tytuły)."], zrodla: zrodla("paU23", "io2028") }) };
    }));
    if (rok % 2 === 1 && rok >= EL_OD) add(elAfc(`pau20-${rok}`, "U20", rok, "Pucharu Azji U-20", null, "09"));
    if (rok % 2 === 1) add(turniejDyn(`pau20-${rok}`, `${rok}-01-05`, (c, r) => {
      const ucz = zKw(c, `elpau20-${rok}`, () => wgSily(c, "AFC", 16, r, [], 150, "U20"));
      return { ucz, d: T({ id: `pau20-${rok}`, nazwa: `Puchar Azji U-20 ${rok}`, skrot: "PA U-20", kat: "U20", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-02-12`, 20, "U20"), grup: 4, ko: KO16, I: [0, 0], orient: true,
        zasady: ["16 drużyn (eliminacje otwarte dla wszystkich członków AFC — w tle), 4 grupy po 4 → ćwierćfinały, półfinały, finał.", "Półfinaliści awansują na MŚ U-20.", "Historia: od 1959 (do 1978 corocznie), od 1980 co dwa lata; rekordzista Korea Płd. (12 tytułów), obrońca Australia (1. tytuł)."], zrodla: zrodla("paU20") }) };
    }));
    if (rok >= EL_OD) add(elAfc(`pau17-${rok}`, "U17", rok, "Pucharu Azji U-17", null, "09"));
    add(turniejDyn(`pau17-${rok}`, `${rok}-02-20`, (c, r) => {
      const ucz = zKw(c, `elpau17-${rok}`, () => wgSily(c, "AFC", 16, r, [], 150, "U17"));
      return { ucz, d: T({ id: `pau17-${rok}`, nazwa: `Puchar Azji U-17 ${rok}`, skrot: "PA U-17", kat: "U17", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-04-03`, 20, "U17"), grup: 4, ko: KO16, I: [0, 0], orient: true,
        zasady: ["16 drużyn, 4 grupy po 4 → ćwierćfinały, półfinały, finał; od 2026 turniej coroczny (MŚ U-17 co roku).", "Ćwierćfinaliści awansują na MŚ U-17 (podział miejsc AFC w grze orientacyjny).", "Historia: od 1985; rekordzista i obrońca Japonia (5 tytułów)."], zrodla: zrodla("paU17") }) };
    }));
    if (rok % 2 === 0) add(turniejDyn(`gulf${rok}`, `${rok}-11-20`, (c, r) => {
      const ucz = REG.GULF;
      return { ucz, d: T({ id: `gulf${rok}`, nazwa: `Puchar Zatoki Perskiej ${rok}`, skrot: "Puchar Zatoki", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-12-21`, 15), grup: 2, ko: KO8, gosp: gospodarzRegionalny(c.s, "afc:gulf", rok), I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Turniej Federacji Piłkarskiej Zatoki (8 członków): 2 grupy po 4 → półfinały, finał; zwykle co dwa lata, przełom grudnia i stycznia.", "Historia: pomysł z IO 1968, pierwsza edycja 1970 (zwycięzca Kuwejt); rekordzista Kuwejt (10 tytułów); obrońca — Arabia Saudyjska (4. tytuł na 27. edycji).", "Gospodarz i termin orientacyjne."], zrodla: zrodla("gulf") }) };
    }));
    if (rok % 2 === 0) add(turniejDyn(`asean${rok}`, `${rok}-10-15`, (c, r) => {
      const ucz = zListy(c, REG.AFF, 10, r, [], 120); // 9 najwyżej notowanych + zwycięzca dwumeczu 10.–11. (w tle)
      return { ucz, d: T({ id: `asean${rok}`, nazwa: `Mistrzostwa ASEAN ${rok}`, skrot: "ASEAN", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-12-08`, 30), grup: 2, ko: [["półfinał", 17], ["finał", 24]], uSiebie: true, koDw: true, dniKol: 3, I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Turniej Federacji Piłkarskiej ASEAN, co dwa lata (od 1996): 9 najwyżej notowanych bezpośrednio, 10. i 11. grają dwumecz o ostatnie miejsce (w grze w tle).", "2 grupy po 5, każdy gra 2 mecze u siebie i 2 na wyjeździe; półfinały i finał dwumeczem (gole na wyjeździe stosowano 2010–2022 — w grze bez nich).", "Poza kalendarzem FIFA (grudzień) — kluby nie muszą zwalniać zawodników.", "Historia: rekordzista Tajlandia (7 tytułów), obrońca Wietnam (4. tytuł); FIFA zapowiedziała nowy format (FIFA ASEAN Cup, dwie dywizje) — szczegóły nieznane, w grze format klasyczny."], zrodla: zrodla("asean") }) };
    }));
    if (rok % 2 === 0) add(turniejDyn(`saff${rok}`, `${rok}-05-01`, (c, r) => {
      const ucz = REG.SAFF;
      return { ucz, d: T({ id: `saff${rok}`, nazwa: `Mistrzostwa SAFF ${rok}`, skrot: "SAFF", konf: "AFC", rok, start: wolnyTermin(c, ucz, poCzerwcowymOknie(rok), 14), grup: 2, ko: KO8, gosp: gospodarzRegionalny(c.s, "afc:saff", rok), I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Mistrzostwa Federacji Piłkarskiej Azji Południowej (Bangladesz, Bhutan, Indie, Malediwy, Nepal, Pakistan, Sri Lanka), mniej więcej co dwa lata; Afganistan grał 2005–2015.", "2 grupy (4 i 3 drużyny) → półfinały, finał; termin i gospodarz orientacyjne.", "Historia: od 1993 (SAARC Gold Cup); rekordzista i obrońca Indie (10 tytułów), Malediwy 2."], zrodla: zrodla("saff") }) };
    }));
    if (rok % 2 === 0) add(turniejDyn(`eaff${rok}`, `${rok}-05-20`, (c, r) => {
      const ucz = [...REG.EAFF_F, ...zListy(c, REG.EAFF_W, 1, r, [], 120)];
      return { ucz, d: T({ id: `eaff${rok}`, nazwa: `Mistrzostwa Azji Wschodniej EAFF E-1 ${rok}`, skrot: "EAFF E-1", konf: "AFC", rok, start: wolnyTermin(c, ucz, `${rok}-07-07`, 8), grup: 1, ko: [], gosp: gospodarzRegionalny(c.s, "afc:eaff", rok), dniKol: 3, I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Runda wstępna (Hongkong, Tajwan, Korea Płn., Guam, Makau, Mongolia) — w grze w tle; zwycięzca dołącza do Japonii, Korei Płd. i Chin.", "Turniej finałowy: 4 drużyny „każdy z każdym”, decyduje tabela; poza kalendarzem FIFA (lipiec) — zwykle zawodnicy lig krajowych.", "Historia: od 2003 (wcześniej Dynasty Cup); rekordzista Korea Płd. (5 tytułów), obrońca Japonia (3. tytuł, 2025)."], zrodla: zrodla("eaff") }) };
    }));
    // —— CONMEBOL (młodzież) ——
    if (rok % 2 === 1) add(wpisConmebolMl({ id: `sudu20-${rok}`, nazwa: `Sudamericano Sub-20 ${rok}${rok === 2027 ? " (Kolumbia)" : ""}`, skrot: "Sudamericano U-20", kat: "U20", rok, od: `${rok}-01-17`, data: `${rok - 1}-12-01`, gosp: rok === 2027 ? ["COL"] : [], fin: 6, orient: true,
      zasady: ["Wszystkie 10 drużyn CONMEBOL w kraju gospodarza: 2 grupy po 5 (każdy z każdym), trzy najlepsze z grup → faza finałowa (6 drużyn, każdy z każdym; punkty z grup nie przechodzą).", "Cztery najlepsze drużyny fazy finałowej awansują na MŚ U-20.", "Historia: od 1954 (Wenezuela); rekordzista i obrońca Brazylia (13 tytułów)."], zrodla: zrodla("sudU20") }));
    add(wpisConmebolMl({ id: `sudu17-${rok}`, nazwa: `Sudamericano Sub-17 ${rok}`, skrot: "Sudamericano U-17", kat: "U17", rok, od: `${rok}-03-27`, data: `${rok}-02-01`, gosp: [], fin: 6, orient: true,
      zasady: ["10 drużyn CONMEBOL: 2 grupy po 5 → faza finałowa 6 drużyn (każdy z każdym).", "Najlepsze drużyny fazy finałowej awansują na MŚ U-17 (podział miejsc w grze orientacyjny).", "Historia: od 1985; rekordzista Brazylia (14 tytułów), obrońca Kolumbia (2. tytuł, 2026 w Paragwaju)."], zrodla: zrodla("sudU17") }));
    if (rok % 4 === 3) add(wpisConmebolMl({ id: `preo${rok}`, nazwa: `Preolímpico CONMEBOL ${rok}${rok === 2027 ? " (Ekwador)" : ""}`, skrot: "Preolímpico", kat: "U23", rok, od: `${rok}-06-05`, data: `${rok}-04-01`, gosp: rok === 2027 ? ["ECU"] : [], fin: 4, orient: true,
      zasady: ["Kwalifikacje olimpijskie CONMEBOL (U-23): 10 drużyn, 2 grupy po 5 → faza finałowa 4 drużyn (każdy z każdym).", "Dwie najlepsze drużyny fazy finałowej jadą na igrzyska.", "Turniej nie odbywał się 2007–2015 (kwalifikacją było Sudamericano Sub-20)."], zrodla: zrodla("preolimpico", "io2028") }));
    // —— CONCACAF (młodzież) ——
    if (rok % 2 === 0 && rok >= EL_OD) add({ id: `elconcu20-${rok}`, data: `${rok - 1}-08-01`, utworz: (c) => utworzElGrupowe(c, { id: `elconcu20-${rok}`, def: "elim-grupy", nazwa: `Eliminacje mistrzostw CONCACAF U-20 ${rok}`, skrot: "el. CONCACAF U-20", kat: "U20", konf: "CONCACAF", rok, miejsca: 12, gosp: autoG(c, "concu20", rok),
      dni: dniTurnieju(rok - 1, "11"), turniej: true, bilans: true, zasady: ["Runda kwalifikacyjna: wszystkie federacje CONCACAF w grupach po 4 (mini-turnieje, okno listopadowe); awans: zwycięzcy grup i najlepsze drużyny z kolejnych miejsc (12 drużyn z gospodarzem)."], zrodla: [] }), dalej: dalejElGrupowe });
    if (rok % 2 === 0) add(turniejDyn(`concu20-${rok}`, `${rok}-06-01`, (c, r) => {
      const ucz = zKw(c, `elconcu20-${rok}`, () => wgSily(c, "CONCACAF", 12, r, [], 150, "U20"));
      return { ucz, d: T({ id: `concu20-${rok}`, nazwa: `Mistrzostwa CONCACAF U-20 ${rok}`, skrot: "CONCACAF U-20", kat: "U20", konf: "CONCACAF", rok, start: wolnyTermin(c, ucz, `${rok}-07-19`, 16, "U20"), grup: 4, ko: [["ćwierćfinał", 11], ["półfinał", 14], ["finał", 18]], dniKol: 3, I: [0, 0], orient: true,
        zasady: ["Runda kwalifikacyjna (35 federacji) w tle; turniej: 12 drużyn w 4 grupach po 3, dwie pierwsze → ćwierćfinały, półfinały, finał.", "Półfinaliści awansują na MŚ U-20.", "Historia: od 1962; rekordzista i obrońca Meksyk (15 tytułów)."], zrodla: zrodla("concacafU20") }) };
    }));
    add(turniejDyn(`concu17-${rok}`, `${rok}-01-10`, (c, r) => {
      const ucz = wgSily(c, "CONCACAF", 32, r, [], 150, "U17");
      return { ucz, d: T({ id: `concu17-${rok}`, nazwa: `Eliminacje MŚ U-17 ${rok} (CONCACAF)`, skrot: "CONCACAF U-17", kat: "U17", konf: "CONCACAF", rok, start: wolnyTermin(c, ucz, `${rok}-02-08`, 8, "U17"), grup: 8, ko: [], I: [0, 0], bezUzup: true, orient: true,
        zasady: ["Od 2025 mistrzostwa U-17 zastąpiono turniejami grupowymi w kilku miejscach: zwycięzcy 8 grup awansują na MŚ U-17 (48 drużyn).", "W grze: 32 drużyny w 8 grupach po 4, jednocześnie; bez meczu o mistrzostwo.", "Historia: mistrzostwa od 1983; rekordzista Meksyk (9 tytułów)."], zrodla: zrodla("concacafU17") }) };
    }));
    // —— OFC (młodzież): mistrzostwa U-19 (lata parzyste → MŚ U-20 rok później) i U-16 (lata nieparzyste → MŚ U-17) ——
    if (rok % 2 === 0 && rok >= EL_OD) add({ id: `elofcu19-${rok}`, data: `${rok - 1}-12-01`, utworz: (c) => utworzElOfc(c, { id: `elofcu19-${rok}`, nazwa: `Eliminacje mistrzostw OFC U-19 ${rok}`, skrot: "el. OFC U-19", kat: "U19", rok, miejsca: 8, gosp: autoG(c, "ofcu19", rok), dni: dniTurnieju(rok, "03") }), dalej: dalejElOfc });
    if (rok % 2 === 0 && rok >= 2028) add(turniejDyn(`ofcu19-${rok}`, `${rok}-06-01`, (c, r) => {
      const ucz = zKw(c, `elofcu19-${rok}`, () => wgSily(c, "OFC", 8, r, [], 150, "U20"));
      return { ucz, d: T({ id: `ofcu19-${rok}`, nazwa: `Mistrzostwa OFC U-19 ${rok}`, skrot: "OFC U-19", kat: "U19", konf: "OFC", rok, start: wolnyTermin(c, ucz, `${rok}-07-10`, 14, "U19"), grup: 2, ko: KO8, I: [0, 0], bezUzup: true, orient: true,
        zasady: ["8 drużyn (runda wstępna najsłabszych w tle), 2 grupy po 4 → półfinały, finał.", "Finaliści awansują na MŚ U-20 w następnym roku.", "Historia: od 1974; rekordzistą Australia (do 2006), potem dominacja Nowej Zelandii."], zrodla: zrodla("ofc") }) };
    }));
    if (rok % 2 === 1 && rok >= EL_OD) add({ id: `elofcu16-${rok}`, data: `${rok - 1}-12-01`, utworz: (c) => utworzElOfc(c, { id: `elofcu16-${rok}`, nazwa: `Eliminacje mistrzostw OFC U-16 ${rok}`, skrot: "el. OFC U-16", kat: "U17", rok, miejsca: 8, gosp: autoG(c, "ofcu16", rok), dni: dniTurnieju(rok, "03") }), dalej: dalejElOfc });
    if (rok % 2 === 1) add(turniejDyn(`ofcu16-${rok}`, `${rok}-06-01`, (c, r) => {
      const ucz = zKw(c, `elofcu16-${rok}`, () => wgSily(c, "OFC", 8, r, [], 150, "U17"));
      return { ucz, d: T({ id: `ofcu16-${rok}`, nazwa: `Mistrzostwa OFC U-16 ${rok}`, skrot: "OFC U-16", kat: "U17", konf: "OFC", rok, start: wolnyTermin(c, ucz, `${rok}-07-20`, 14, "U17"), grup: 2, ko: KO8, I: [0, 0], bezUzup: true, orient: true,
        zasady: ["8 drużyn, 2 grupy po 4 → półfinały, finał.", "Najlepsze drużyny awansują na MŚ U-17 (turniej coroczny od 2025 — w latach parzystych miejsca OFC wg siły).", "Historia: od 1983; rekordzistą Nowa Zelandia."], zrodla: zrodla("ofc") }) };
    }));
    // —— FIFA: Puchar Arabski, FIFA Series ——
    if (rok % 4 === 1) add(turniejDyn(`arab${rok}`, `${rok}-10-01`, (c, r) => {
      const top = [...REG.UAFA].sort((a, b) => pkt(c, b) - pkt(c, a)); const bezp = ["QAT", ...top.filter((k) => k !== "QAT").slice(0, 8)];
      const resz = top.filter((k) => !bezp.includes(k)); const elim: string[] = []; // kwalifikacje jednomeczowe w Katarze (w tle): pary 10.–23. wg rankingu
      for (let i = 0; i < Math.floor(resz.length / 2) && elim.length < 7; i++) { const a = resz[i], b = resz[resz.length - 1 - i]; elim.push(r.f() < 1 / (1 + 10 ** ((pkt(c, b) - pkt(c, a)) / 400)) ? a : b); }
      const ucz = [...bezp, ...elim];
      return { ucz, d: T({ id: `arab${rok}`, nazwa: `Puchar Arabski FIFA ${rok} (Katar)`, skrot: "Puchar Arabski", konf: "FIFA", rok, start: wolnyTermin(c, ucz, `${rok}-12-01`, 18), grup: 4, ko: KO16, mecz3: 20, gosp: ["QAT"], I: I5, bezUzup: true, zwol: "brak", orient: true,
        zasady: ["Turniej FIFA (od 2021, wcześniej UAFA) dla członków Związku Arabskich Federacji z Azji i Afryki; Katar gospodarzem w 2025, 2029 i 2033.", "16 drużyn: gospodarz i najwyżej notowani bezpośrednio, pozostali w jednomeczowych kwalifikacjach w Katarze (w grze w tle); 4 grupy po 4 → ćwierćfinały.", "Turniej zaproszeniowy poza kalendarzem FIFA — kluby nie muszą zwalniać zawodników.", "Historia: od 1963 (Liban); rekordzista Irak (4 tytuły), obrońca Maroko (2. tytuł, 2025)."], zrodla: zrodla("arabCup") }) };
    }));
    if (rok % 2 === 0) add({ id: `fseries${rok}`, data: `${rok}-02-25`, utworz: (c) => utworzFifaSeries(c, rok), dalej: (_c, e) => koniec(e) });
  }
}

/** Baraż międzykonfederacyjny rozegrany w tle (MŚ U-20, MŚ kobiet): `n` awansujących spośród kandydatów — siła z czynnikiem losowym. */
function zBarazu(c: Ctx, kand: string[], n: number, r: Rng, kat: KatS): string[] {
  const s = (k: string) => (kat === "K" ? c.sw.pktK[k] ?? 900 : pkt(c, k));
  return [...new Set(kand)].map((k) => [k, s(k) + (r.f() - 0.5) * 240] as const).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}
/** Kolejni (po `n` awansujących) z turnieju kontynentalnego — kandydaci do baraży. */
const kolejny = (c: Ctx, id: string, n: number, r: Rng, konf: Konf, kat: KatS, wykl: string[] = []) => zTurnieju(c, id, n + 1, r, konf, kat, wykl)[n];
/** Wielka Brytania nie zgłasza drużyny olimpijskiej — Anglia, Szkocja, Walia, Irlandia Płn. nie mają prawa do miejsc olimpijskich UEFA. */
const WB = ["ENG", "SCO", "WAL", "NIR"];
/** Przegrani meczów fazy (pojedyncze mecze). */
const przegraniFazy = (e: Edycja | undefined, f: string) => (e?.mecze ?? []).filter((m) => m.f === f && m.ga != null).map((m) => { const w = zwyciezca(m); return w === m.a ? m.b : m.a; });
/** UEFA na igrzyskach (regulamin ME U-21 2025–27, art. 19): trzy najlepsze uprawnione drużyny — finaliści, a gdy obaj przegrani
 *  półfinaliści są uprawnieni — zwycięzca meczu barażowego o igrzyska (jeden mecz, dogrywka, karne). */
function uefaIO(c: Ctx, rokMe: number): string[] {
  const u = c.sw.edycje[`meu21-${rokMe}`]; if (!u) return [];
  const po = c.sw.edycje[`iopo${rokMe}`]?.mecze[0]; const poW = po ? zwyciezca(po) : undefined;
  return [u.mistrz, u.finalista, poW, ...przegraniFazy(u, "półfinał"), ...przegraniFazy(u, "ćwierćfinał")].filter((x): x is string => !!x && !WB.includes(x)).filter((x, i, t) => t.indexOf(x) === i).slice(0, 3);
}
/** Mecz barażowy o igrzyska (ME U-21): tworzony po półfinałach, gdy uprawnieni są obaj finaliści i obaj przegrani półfinaliści. */
function utworzIoPo(c: Ctx, rokMe: number, d: string): Edycja | null {
  const u = c.sw.edycje[`meu21-${rokMe}`]; if (!u) return null;
  const fin = u.mecze.filter((m) => m.f === "finał").flatMap((m) => [m.a, m.b]); const sf = przegraniFazy(u, "półfinał");
  if (fin.some((x) => WB.includes(x)) || sf.length !== 2 || sf.some((x) => WB.includes(x))) return null; // trzy miejsca obsadzone bez baraży
  const e = nowaEdycja({ id: `iopo${rokMe}`, def: "iopo", nazwa: `Baraż o igrzyska olimpijskie ${rokMe + 1} (ME U-21)`, skrot: "baraż olimpijski", kat: "U21", konf: "UEFA", rok: rokMe, I: [0, 0], orient: rokMe > 2027,
    zasady: ["Przegrani półfinaliści ME U-21 grają jeden mecz o trzecie miejsce UEFA na igrzyskach (gdy wszyscy półfinaliści są uprawnieni — Wielka Brytania nie wystawia drużyny).", "Remis — dogrywka 2 × 15 min, potem rzuty karne."],
    zrodla: zrodla("meU21Olimp", "io2028") });
  e.par = { neutral: true }; mecz(e, { d, a: sf[0], b: sf[1], f: "baraż o igrzyska", ko: 1, n: 1 }); e.etap = "f"; return e;
}

export function katalog(rokOd: number, rokDo: number): Wpis[] {
  const W: Wpis[] = [];
  const add = (w: Wpis) => { const r = Number(w.data.slice(0, 4)); if (r >= rokOd - 1 && r <= rokDo) W.push(w); };
  // —— 2026/27: kontynuacja rzeczywistości ——
  add({ id: LN27, data: "2026-07-01", utworz: () => utworzLN2027(), dalej: dalejLN2027 });
  add({ id: "eleuro2028", data: "2026-12-06", utworz: utworzElEuro2028, dalej: (c, e) => { dalejElEuro(c, e, ["ENG", "IRL", "SCO", "WAL"], 24, c.sw.edycje[LN27], dniOkna(okna(2028)[0])); oznaczKO(e); } });
  add({ id: "cnl2027", data: "2026-07-01", utworz: (c) => utworzCnl2027(c), dalej: (c, e) => { if (e.etap.startsWith("ko")) dalejKO(c, e); else koniec(e); } });
  add(turniejWpis(T({ id: "pa2027", def: "turniej", nazwa: "Puchar Azji 2027 (Arabia Saudyjska)", skrot: "Puchar Azji", konf: "AFC", rok: 2027, start: "2027-12-23", grup: 6, trzecie: 4, ko: [["1/8 finału", 14], ["ćwierćfinał", 19], ["półfinał", 23], ["finał", 29]], gosp: ["KSA"],
    grupyStale: PUCHAR_AZJI_2027, zasady: ["24 drużyny, 6 grup po 4; dwie pierwsze + 4 najlepsze trzecie → 1/8 finału.", "Turniej przełożony z 7.01–5.02.2027 na 23.12.2027–21.01.2028 (decyzja AFC).", "Grupy z losowania (rzeczywiste).", "Waga FIFA: I = 35 (do ćwierćfinału), 40 (od ćwierćfinału)."], zrodla: zrodla("pa2027") }), "2026-07-01", () => Object.values(PUCHAR_AZJI_2027).flat()));
  add(turniejWpis(T({ id: "pna2027", nazwa: "Puchar Narodów Afryki 2027 (Kenia, Tanzania, Uganda)", skrot: "PNA", konf: "CAF", rok: 2027, start: "2027-06-19", grup: 6, trzecie: 4, ko: [["1/8 finału", 13], ["ćwierćfinał", 18], ["półfinał", 22], ["finał", 28]], mecz3: 27, gosp: ["KEN", "TAN", "UGA"],
    zasady: ["24 drużyny, 6 grup po 4; dwie pierwsze + 4 najlepsze trzecie → 1/8 finału; mecz o 3. miejsce.", "Uczestnicy z eliminacji 2026–27 (12 grup po 4); gospodarze z urzędu.", "Waga FIFA: I = 35 / 40."], zrodla: zrodla("pna2027", "pnaEl2027") }),
    "2027-04-01", (c, r) => zElim(c, "elpna2027", "CAF", 21, r, GOSP_PNA27)));
  add({ id: "elpna2027", data: "2026-07-01", utworz: () => utworzElPna2027(), dalej: dalejElPna2027 });
  add({ id: "cnlb2027", data: "2026-07-01", utworz: () => utworzCnlBC("B"), dalej: dalejCnlBC });
  add({ id: "cnlc2027", data: "2026-07-01", utworz: () => utworzCnlBC("C"), dalej: dalejCnlBC });
  add({ id: "iopo2027", data: "2027-07-02", utworz: (c) => utworzIoPo(c, 2027, "2027-07-03"), dalej: (_c, e) => koniec(e) });
  add({ id: "elgc2027", data: "2026-12-01", utworz: (c) => utworzElGc2027(c), dalej: (_c, e) => { e.awans = e.inne!.klucze.map((k) => zwycDw(e, k)!).filter(Boolean); koniec(e); } });
  add({ id: "gc2027", data: "2027-04-05", fin: true, utworz: (c) => utworzGoldCup(c, 2027, "2027-06-17"), dalej: dalejGoldCup });
  add(turniejWpis(T({ id: "meu21-2027", nazwa: "ME U-21 2027 (Albania i Serbia)", skrot: "ME U-21", kat: "U21", rok: 2027, start: "2027-06-16", grup: 4, ko: KO_U21, dniKol: 3, mecz3: undefined, gosp: ["ALB", "SRB"], lustro: "meu21-2027", I: [0, 0],
    grupyStale: Object.fromEntries(ME_U21_2027_GRUPY.map(([n, d]) => [n, d.map(K)])), zasady: ["16 drużyn, 4 grupy po 4 (rzeczywiste losowanie 26.11.2026); dwie pierwsze → ćwierćfinały.", "Turniej wyłania 3 drużyny UEFA na igrzyska olimpijskie 2028: finaliści i — gdy obaj przegrani półfinaliści są uprawnieni — zwycięzca meczu barażowego (3.07.2027, Bačka Topola).", "Faza pucharowa: remis — dogrywka 2 × 15 min, potem karne."], zrodla: zrodla("meU21", "io2028") }), "2026-12-01", () => []));
  add(turniejWpis(T({ id: "meu19-2027", nazwa: "ME U-19 2027 (Czechy)", skrot: "ME U-19", kat: "U19", rok: 2027, start: "2027-06-18", grup: 2, ko: KO_ME8, dniKol: 3, gosp: ["CZE"], lustro: "meu19-2027", I: [0, 0], zasady: ["8 drużyn (gospodarz + 7 z eliminacji), 2 grupy po 4, półfinały i finał (remis — dogrywka 2 × 15 min, potem karne).", "Uczestnicy spoza Polski: eliminacje w tle (wg siły)."], zrodla: zrodla("meU19") }), "2027-04-05", (c, r) => ["CZE", ...wgSily(c, "UEFA", 7, r, ["CZE"], 150, "U19")]));
  add(turniejWpis(T({ id: "meu17-2027", nazwa: "ME U-17 2027 (Łotwa)", skrot: "ME U-17", kat: "U17", rok: 2027, start: "2027-05-24", grup: 2, ko: KO_ME8, dniKol: 3, gosp: ["LVA"], lustro: "meu17-2027", I: [0, 0], bezDg: "wszystkie", zasady: ["8 drużyn, 2 grupy po 4, półfinały i finał.", "Remis w półfinale lub finale — od razu rzuty karne, bez dogrywki (regulamin ME U-17).", "Uczestnicy spoza Polski: eliminacje w tle (wg siły)."], zrodla: zrodla("meU17") }), "2027-04-01", (c, r) => ["LVA", ...wgSily(c, "UEFA", 7, r, ["LVA"], 150, "U17")]));
  add(turniejWpis(T({ id: "msk2027", nazwa: "MŚ kobiet 2027 (Brazylia)", skrot: "MŚ kobiet", kat: "K", konf: "FIFA", rok: 2027, start: "2027-06-24", grup: 8, ko: KO32, mecz3: 30, gosp: ["BRA"], konfLimit: true, I: [0, 0], zasady: ["32 drużyny, 8 grup po 4; dwie pierwsze → 1/8 finału.", "Podział miejsc (FIFA): AFC 6, CAF 4, CONCACAF 4, CONMEBOL 2 + gospodarz Brazylia, OFC 1, UEFA 11 + 3 miejsca z turnieju barażowego 10 drużyn (luty 2027).", "Kwalifikacje konfederacji i baraże w tle (wg rankingu FIFA kobiet z czynnikiem losowym)."], zrodla: zrodla("msK2027", "msK2027Miejsca", "rankingKobiet") }),
    "2027-03-01", (c, r) => { // podział FIFA: AFC 6, CAF 4, CONCACAF 4, CONMEBOL 2 + Brazylia, OFC 1, UEFA 11 + 3 z turnieju barażowego (10 drużyn: AFC 2, CAF 2, CONCACAF 2, CONMEBOL 2, OFC 1, UEFA 1; luty 2027)
      const pule: [Konf, number, number][] = [["UEFA", 11, 1], ["AFC", 6, 2], ["CONCACAF", 4, 2], ["CONMEBOL", 2, 2], ["CAF", 4, 2], ["OFC", 1, 1]];
      const lis = Object.fromEntries(pule.map(([k, n, b]) => [k, wgSily(c, k, n + b, r, ["BRA"], 80, "K")]));
      const po = zBarazu(c, pule.flatMap(([k, n]) => lis[k].slice(n)), 3, c.los("msk2027|baraz"), "K");
      return ["BRA", ...pule.flatMap(([k, n]) => lis[k].slice(0, n)), ...po].slice(0, 32); }));
  add(turniejWpis(T({ id: "msu20-2027", nazwa: "MŚ U-20 2027 (Azerbejdżan i Uzbekistan)", skrot: "MŚ U-20", kat: "U20", konf: "FIFA", rok: 2027, start: "2027-09-17", grup: 6, trzecie: 4, ko: [["1/8 finału", 10], ["ćwierćfinał", 14], ["półfinał", 18], ["finał", 22]], mecz3: 21, dniKol: 3, gosp: ["AZE", "UZB"], konfLimit: true, lustro: "msu20-2027", I: [0, 0],
    zasady: ["24 drużyny, 6 grup po 4; dwie pierwsze + 4 najlepsze trzecie → 1/8 finału.", "Podział miejsc (FIFA): AFC 5 (z Uzbekistanem), CAF 4, CONCACAF 4, CONMEBOL 4, OFC 1, UEFA 5 (z Azerbejdżanem) + 1 miejsce z turnieju barażowego (AFC, CONMEBOL, OFC, UEFA — w grze w tle).", "Gospodarze w puli swoich konfederacji; kwalifikacje: Puchar Azji U-20 2027, PNA U-20 2027, Sudamericano 2027, mistrzostwa CONCACAF U-20 2026, OFC U-19 2026, ME U-19 2026."], zrodla: zrodla("msU20") }),
    "2027-06-01", (c, r) => { // podział FIFA: AFC 5 (z Uzbekistanem), CAF 4, CONCACAF 4, CONMEBOL 4, OFC 1, UEFA 5 (z Azerbejdżanem) + 1 z baraży (AFC, CONMEBOL, OFC, UEFA)
      const uefa = wgSily(c, "UEFA", 5, r, ["AZE"], 150, "U20"); const ofc = wgSily(c, "OFC", 2, r, [], 150, "U20");
      const po = zBarazu(c, [uefa[4], kolejny(c, "sudu20-2027", 4, r, "CONMEBOL", "U20"), kolejny(c, "pau20-2027", 4, r, "AFC", "U20", ["UZB"]), ofc[1]].filter(Boolean), 1, c.los("msu20-2027|baraz"), "U20");
      return ["AZE", "UZB", ...po, ...uefa.slice(0, 4), ...zTurnieju(c, "sudu20-2027", 4, r, "CONMEBOL", "U20"), ...zTurnieju(c, "pnau20-2027", 4, r, "CAF", "U20"), ...zTurnieju(c, "pau20-2027", 4, r, "AFC", "U20", ["UZB"]), ...wgSily(c, "CONCACAF", 4, r, [], 150, "U20"), ofc[0]].filter((x, i, t) => x && t.indexOf(x) === i).slice(0, 24); }));
  for (let rok = 2027; rok <= Math.max(2029, rokDo); rok++) {
    add(turniejWpis(T({ id: `msu17-${rok}`, nazwa: `MŚ U-17 ${rok}${rok <= 2029 ? " (Katar)" : ""}`, skrot: "MŚ U-17", kat: "U17", konf: "FIFA", rok, start: `${rok}-11-19`, grup: 12, trzecie: 8, ko: KO_U17, dniKol: 3, mecz3: undefined, gosp: rok <= 2029 ? ["QAT"] : [], konfLimit: true, lustro: `msu17-${rok}`, I: [0, 0], orient: true, bezDg: "wszystkie",
      zasady: [rok <= 2029 ? "48 drużyn, 12 grup po 4; dwie pierwsze + 8 najlepszych trzecich → 1/16 finału (turniej coroczny w Katarze 2025–2029)." : "48 drużyn, 12 grup po 4; dwie pierwsze + 8 najlepszych trzecich → 1/16 finału; turniej coroczny, gospodarz wybierany przez FIFA (awans z urzędu).", "Faza pucharowa bez dogrywki — remis po 90 minutach rozstrzygają rzuty karne (od edycji 2025).", "Podział miejsc (Rada FIFA, 2024): AFC 9 (z gospodarzem), CAF 10, CONCACAF 8, CONMEBOL 7, OFC 3, UEFA 11.", "Termin orientacyjny (jak edycja 2026: 19.11–13.12); kwalifikacje w tle."], zrodla: zrodla("msU17") }),
      `${rok}-09-01`, (c, r) => { const g = rok <= 2029 ? ["QAT"] : autoG(c, "msu17", rok);
        return zGospodarzami(g, [...zTurnieju(c, `meu17-${rok}`, 11, r, "UEFA", "U17", g), ...zTurnieju(c, `pau17-${rok}`, 8, r, "AFC", "U17", g), ...zTurnieju(c, `pnau17-${rok}`, 10, r, "CAF", "U17", g), ...zTurnieju(c, `concu17-${rok}`, 8, r, "CONCACAF", "U17", g), ...zTurnieju(c, `sudu17-${rok}`, 7, r, "CONMEBOL", "U17", g),
          ...(rok % 2 === 1 ? zTurnieju(c, `ofcu16-${rok}`, 3, r, "OFC", "U17", g) : wgSily(c, "OFC", 3, r, g, 150, "U17"))], 48); }));
  }
  // —— 2028 ——
  add(turniejWpis(T({ id: "euro2028", nazwa: "EURO 2028 (Anglia, Irlandia, Szkocja, Walia)", skrot: "EURO 2028", rok: 2028, start: "2028-06-09", grup: 6, trzecie: 4, ko: KO24, gosp: ["ENG", "IRL", "SCO", "WAL"], lustro: "euro2028", rozdziel: UEFA_ZAKAZ,
    zasady: ["24 drużyny, 6 grup po 4; dwie pierwsze + 4 najlepsze trzecie → 1/8 finału; bez meczu o 3. miejsce.", "Uczestnicy: eliminacje EURO 2028 i baraże (marzec 2028).", "Waga FIFA: I = 35 / 40 (turniej konfederacji)."], zrodla: zrodla("euro2028", "euro2028El") }),
    "2028-04-01", (c, r) => zElim(c, "eleuro2028", "UEFA", 24, r).slice(0, 24)));
  add({ id: "ln2029", data: "2028-07-03", utworz: (c) => utworzLN(c, 2029), dalej: dalejLN });
  add({ id: "copa2028", data: "2027-12-01", fin: true, utworz: (c) => utworzTurniej(c, T({ id: "copa2028", nazwa: "Copa América 2028 (USA)", skrot: "Copa América", konf: "CONMEBOL", rok: 2028, start: "2028-06-09", grup: 4, ko: KO16, mecz3: 20, gosp: ["USA"], bezDg: "pozaFinalem",
    zasady: ["16 drużyn: 10 z CONMEBOL i 6 z CONCACAF (kwalifikacja przez Złoty Puchar 2027 — w grze sześć najlepszych drużyn turnieju).", "4 grupy po 4; dwie pierwsze → ćwierćfinały; mecz o 3. miejsce.",
      "Kolejność w grupie (regulamin CONMEBOL): punkty, bilans, gole, potem mecze bezpośrednie.", "Faza pucharowa: remis po 90 minutach — od razu rzuty karne; dogrywka tylko w finale (jak Copa América 2024).", "Waga FIFA: I = 35 / 40."], zrodla: zrodla("copa2028", "goldCup2027") }),
    [...krajeKonf("CONMEBOL", (k) => pkt(c, k)), ...najlepsiGoldCup(c, "gc2027", 6)]), dalej: (c, e) => { if (e.etap === "grupy") poGrupachTurnieju(c, e); else dalejKO(c, e); } });
  add(turniejWpis(T({ id: "pna2028", nazwa: "Puchar Narodów Afryki 2028", skrot: "PNA", konf: "CAF", rok: 2028, start: "2028-06-16", grup: 6, trzecie: 4, ko: [["1/8 finału", 13], ["ćwierćfinał", 18], ["półfinał", 22], ["finał", 28]], mecz3: 27, orient: true,
    zasady: ["W kalendarzu FIFA: czerwiec–lipiec 2028 (możliwe przesunięcie na grudzień 2028–styczeń 2029, zależnie od gospodarza — nieustalony).", "24 drużyny, format jak 2027; eliminacje: runda wstępna (czerwiec 2027) i 12 grup po 4 (wrzesień–listopad 2027).", "CAF (29.10.2026): turniej pozostaje co dwa lata."], zrodla: zrodla("kalendarz", "pna") }),
    "2028-04-05", (c, r) => zElim(c, "elpna2028", "CAF", 24, r)));
  add({ id: "elpna2028", data: "2027-05-01", utworz: (c) => utworzElPna(c, 2028, autoG(c, "pna", 2028), dniMies(2027, "-06"), [...dniMies(2027, "-09"), ...dniMies(2027, "-11")]), dalej: dalejElPna });
  add(turniejWpis(T({ id: "ofc2028", nazwa: "Puchar Narodów OFC 2028", skrot: "Puchar OFC", konf: "OFC", rok: 2028, start: "2028-06-15", grup: 2, ko: KO8, orient: true, zasady: ["8 drużyn, 2 grupy po 4, półfinały i finał (format edycji 2024).", "Termin wg kalendarza FIFA (czerwiec–lipiec 2028), gospodarz nieustalony."], zrodla: zrodla("ofc", "kalendarz") }),
    "2028-03-01", (c, r) => zKw(c, "elofc2028", () => wgSily(c, "OFC", 8, r, [], 40))));
  add({ id: "elofc2028", data: "2027-08-15", utworz: (c) => utworzElOfc(c, { id: "elofc2028", nazwa: "Eliminacje Pucharu Narodów OFC 2028", skrot: "el. Pucharu OFC", kat: "A", rok: 2028, miejsca: 8, gosp: autoG(c, "ofc", 2028), dni: dniTurnieju(2027, "11") }), dalej: dalejElOfc });
  add(turniejWpis(T({ id: "io2028", nazwa: "Igrzyska olimpijskie 2028 — turniej mężczyzn (Los Angeles)", skrot: "IO 2028", kat: "U23", konf: "FIFA", rok: 2028, start: "2028-07-10", grup: 3, trzecie: 2, ko: KO12, mecz3: 18, gosp: ["USA"], konfLimit: true, I: [0, 0],
    zasady: ["12 drużyn (U-23 + do trzech starszych): USA, AFC 2 (Puchar Azji U-23 2028), CAF 2 (PNA U-23 2027), CONCACAF 1 (Meksyk), CONMEBOL 2 (Preolímpico 2027, Ekwador), OFC 1, UEFA 3 (finaliści ME U-21 2027 i zwycięzca meczu barażowego przegranych półfinalistów; Wielka Brytania nie startuje).", "3 grupy po 4; dwie pierwsze + 2 najlepsze trzecie → ćwierćfinały; mecz o brązowy medal.", "Nie wpływa na ranking FIFA."], zrodla: zrodla("io2028") }),
    "2028-05-20", (c, r) => ["USA", "MEX", ...uefaIO(c, 2027),
      ...zTurnieju(c, "pau23-2028", 2, r, "AFC", "U23"), ...zTurnieju(c, "pnau23-2027", 2, r, "CAF", "U23"), ...zTurnieju(c, "preo2027", 2, r, "CONMEBOL", "U23"), ...wgSily(c, "OFC", 1, r, [], 150, "U23"), ...wgSily(c, "UEFA", 3, r, ["ENG", "SCO", "WAL", "NIR"], 150, "U23")].filter((x, i, t) => t.indexOf(x) === i).slice(0, 12)));
  // —— MŚ 2030 ——
  add({ id: "elms2030-concacaf", data: "2027-08-01", utworz: (c) => utworzConcacaf2030(c, 2030), dalej: dalejConcacaf });
  add({ id: "elms2030-conmebol", data: "2027-08-01", utworz: (c) => utworzConmebol(c, 2030, ["ARG", "PAR", "URU"]), dalej: (_c, e) => dalejConmebol(e) });
  add({ id: "elms2030-caf", data: "2028-02-01", utworz: (c) => utworzCaf(c, 2030, ["MAR"]), dalej: dalejCaf });
  add({ id: "elms2030-afc", data: "2027-10-15", utworz: (c) => utworzAfc(c, 2030), dalej: dalejAfc });
  add({ id: "elms2030-ofc", data: "2028-08-01", utworz: (c) => utworzOfc(c, 2030), dalej: dalejOfc });
  add({ id: "elms2030-uefa", data: "2029-07-01", utworz: (c) => elimUefaLigi(c, "elms2030-uefa", 2030, "Eliminacje MŚ 2030 (UEFA)", "MŚ 2030", ["ESP", "POR"], MIEJSCA_MS.UEFA, "2029-09-01"), dalej: dalejUefaLigi });
  add({ id: "ic2030", data: "2029-12-01", utworz: (c) => utworzIC(c, 2030), dalej: (_c, e) => dalejIC(e) });
  add(turniejWpis(T({ id: "ms2030", nazwa: "Mistrzostwa Świata 2030 (Maroko, Portugalia, Hiszpania)", skrot: "MŚ 2030", konf: "FIFA", rok: 2030, start: "2030-06-08", grup: 12, trzecie: 8, ko: KO48.map(([n, o]) => [n, o + 3] as [string, number]), mecz3: 40, gosp: GOSP_2030, konfLimit: true, lustro: "ms2030", I: [50, 60],
    zasady: ["Turniej na stulecie MŚ: Maroko, Portugalia, Hiszpania; mecze stulecia w Urugwaju, Argentynie i Paragwaju (pierwsze mecze tych drużyn).", "W grze 48 drużyn (liczba drużyn nieogłoszona): 12 grup po 4, dwie pierwsze + 8 najlepszych trzecich → 1/16 finału, mecz o 3. miejsce.",
      "Losowanie: 4 koszyki po 12 wg rankingu FIFA (gospodarze w koszyku 1); w grupie najwyżej jedna drużyna z konfederacji (UEFA — dwie).", "Waga FIFA: I = 50 (do ćwierćfinału), 60 (od ćwierćfinału)."], zrodla: zrodla("ms2030", "ms2026Losowanie", "ms2026Miejsca") }),
    "2030-04-01", (c) => [...GOSP_2030, ...["uefa", "conmebol", "concacaf", "caf", "afc", "ofc"].flatMap((k) => c.sw.edycje[`elms2030-${k}`]?.awans ?? []), ...(c.sw.edycje.ic2030?.awans ?? [])].filter((x, i, t) => t.indexOf(x) === i).concat(krajeKonf("UEFA", (k) => pkt(c, k))).filter((x, i, t) => t.indexOf(x) === i).slice(0, 48)));
  add(turniejWpis(T({ id: "gc2029x", nazwa: "", skrot: "", rok: 2099, start: "2099-01-01", grup: 1, ko: [] }), "2099-01-01", () => []));
  add({ id: "gc2029", data: "2029-04-05", fin: true, utworz: (c) => utworzGoldCup(c, 2029, "2029-06-16"), dalej: dalejGoldCup });
  add({ id: "finalissima2029", data: "2029-04-02", utworz: (c) => utworzFinalissima(c, 2029), dalej: (c, e) => { e.mistrz = zwyciezca(e.mecze[0]); e.finalista = e.mistrz === e.mecze[0].a ? e.mecze[0].b : e.mecze[0].a; koniec(e); } });
  /** ME U-19 i ME U-17 (od 2028, co roku) z eliminacjami (runda 1 i runda elitarna). */
  const mlUefa = (rok: number) => {
    add(turniejWpis(T({ id: `meu19-${rok}`, nazwa: `ME U-19 ${rok}`, skrot: "ME U-19", kat: "U19", rok, start: `${rok}-06-18`, grup: 2, ko: KO_ME8, dniKol: 3, lustro: `meu19-${rok}`, I: [0, 0], orient: true, zasady: ["8 drużyn, 2 grupy po 4, półfinały i finał."], zrodla: zrodla("meU19") }), `${rok}-04-05`, (c, r) => zKw(c, `elmeu19-${rok}`, () => wgSily(c, "UEFA", 8, r, [], 150, "U19"))));
      add({ id: `elmeu19-${rok}`, data: `${rok - 1}-08-20`, utworz: (c) => utworzElMlUefa(c, "U19", rok, autoG(c, "meu19", rok)), dalej: dalejElMlUefa });
      add({ id: `elmeu17-${rok}`, data: `${rok - 1}-08-20`, utworz: (c) => utworzElMlUefa(c, "U17", rok, autoG(c, "meu17", rok)), dalej: dalejElMlUefa });
      add(turniejWpis(T({ id: `meu17-${rok}`, nazwa: `ME U-17 ${rok}`, skrot: "ME U-17", kat: "U17", rok, start: `${rok}-05-24`, grup: 2, ko: KO_ME8, dniKol: 3, lustro: `meu17-${rok}`, I: [0, 0], orient: true, bezDg: "wszystkie", zasady: ["8 drużyn, 2 grupy po 4, półfinały i finał.", "Remis w półfinale lub finale — od razu rzuty karne, bez dogrywki."], zrodla: zrodla("meU17") }), `${rok}-04-05`, (c, r) => zKw(c, `elmeu17-${rok}`, () => wgSily(c, "UEFA", 8, r, [], 150, "U17"))));
  };
  mlUefa(2028);
  // —— cykl od 2029 (formaty jak wyżej; oznaczone „orientacyjnie”) ——
  for (let rok = 2029; rok <= rokDo + 1; rok++) {
    if (rok % 2 === 1) add(turniejWpis(T({ id: `meu21-${rok}`, nazwa: `ME U-21 ${rok}`, skrot: "ME U-21", kat: "U21", rok, start: `${rok}-06-15`, grup: 4, ko: KO_U21, dniKol: 3, lustro: `meu21-${rok}`, I: [0, 0], orient: true, zasady: ["16 drużyn, 4 grupy po 4 → ćwierćfinały (format 2027); eliminacje: 9 grup po 6 i baraże; gospodarz nieustalony."], zrodla: zrodla("meU21") }), `${rok}-01-15`, (c, r) => zElim(c, `elmeu21-${rok}`, "UEFA", 16, r)));
    if (rok % 4 === 3 && rok >= 2031) add({ id: `iopo${rok}`, data: plus(`${rok}-06-15`, 16), utworz: (c) => utworzIoPo(c, rok, plus(`${rok}-06-15`, 17)), dalej: (_c, e) => koniec(e) });
    if (rok % 2 === 1 && rok >= 2029) add({ id: `elmeu21-${rok}`, data: `${rok - 2}-08-20`, utworz: (c) => utworzElU21(c, rok, autoG(c, "meu21", rok)), dalej: dalejElU21 });
    mlUefa(rok);
    if (rok >= 2029 && rok % 2 === 1) add(turniejWpis(T({ id: `msu20-${rok}`, nazwa: `MŚ U-20 ${rok}`, skrot: "MŚ U-20", kat: "U20", konf: "FIFA", rok, start: `${rok}-09-17`, grup: 6, trzecie: 4, ko: [["1/8 finału", 10], ["ćwierćfinał", 14], ["półfinał", 18], ["finał", 22]], dniKol: 3, konfLimit: true, lustro: `msu20-${rok}`, I: [0, 0], orient: true, zasady: ["24 drużyny, format 2027; gospodarz nieustalony.", "Podział miejsc jak 2027 (orientacyjnie): AFC 5, CAF 4, CONCACAF 4, CONMEBOL 4, OFC 1, UEFA 5 + 1 z baraży."], zrodla: zrodla("msU20") }),
      `${rok}-06-01`, (c, r) => { // podział jak 2027: AFC 5, CAF 4, CONCACAF 4, CONMEBOL 4, OFC 1, UEFA 5 + 1 z baraży (AFC, CONMEBOL, OFC, UEFA); gospodarz w puli swojej konfederacji
        const po = zBarazu(c, [kolejny(c, `meu19-${rok - 1}`, 5, r, "UEFA", "U20"), kolejny(c, `sudu20-${rok}`, 4, r, "CONMEBOL", "U20"), kolejny(c, `pau20-${rok}`, 5, r, "AFC", "U20"), kolejny(c, `ofcu19-${rok - 1}`, 1, r, "OFC", "U20")].filter(Boolean), 1, c.los(`msu20-${rok}|baraz`), "U20");
        return zGospodarzami(autoG(c, "msu20", rok), [...po, ...zTurnieju(c, `meu19-${rok - 1}`, 5, r, "UEFA", "U20", po), ...zTurnieju(c, `sudu20-${rok}`, 4, r, "CONMEBOL", "U20", po), ...zTurnieju(c, `pnau20-${rok}`, 4, r, "CAF", "U20"), ...zTurnieju(c, `pau20-${rok}`, 5, r, "AFC", "U20", po), ...zTurnieju(c, `concu20-${rok - 1}`, 4, r, "CONCACAF", "U20"), ...zTurnieju(c, `ofcu19-${rok - 1}`, 1, r, "OFC", "U20", po)], 24); }));
    if (rok >= 2030 && rok % 2 === 0) add({ id: `ln${rok + 1}`, data: `${rok}-07-03`, utworz: (c) => utworzLN(c, rok + 1), dalej: dalejLN });
    if (rok >= 2029 && rok % 2 === 1) add({ id: `elgc${rok}`, data: `${rok - 1}-08-01`, utworz: (c) => utworzElGc(c, rok, autoG(c, "gc", rok)), dalej: dalejElGc });
    if (rok >= 2031 && rok % 2 === 1) add({ id: `gc${rok}`, data: `${rok}-04-05`, fin: true, utworz: (c) => utworzGoldCup(c, rok, `${rok}-06-16`), dalej: dalejGoldCup });
    if (rok >= 2031 && rok % 2 === 1) add(turniejWpis(T({ id: `pna${rok}`, nazwa: `Puchar Narodów Afryki ${rok}`, skrot: "PNA", konf: "CAF", rok, start: `${rok}-01-10`, grup: 6, trzecie: 4, ko: [["1/8 finału", 13], ["ćwierćfinał", 18], ["półfinał", 22], ["finał", 28]], mecz3: 27, orient: true, zasady: ["CAF (29.10.2026): po edycji 2028 turniej co dwa lata w latach nieparzystych (2031, 2033, …); termin orientacyjny, gospodarz z wyboru CAF (generator gospodarzy).", "24 drużyny z eliminacji (runda wstępna i grupy w oknach FIFA na półtora roku przed turniejem, poza terminami eliminacji MŚ)."], zrodla: zrodla("pna") }), `${rok - 1}-11-28`, (c, r) => zElim(c, `elpna${rok}`, "CAF", 24, r)));
    // igrzyska od 2032 (Brisbane 2032 — MKOl; dalej generator gospodarzy): podział miejsc jak LA 2028, gospodarz z urzędu w puli swojej konfederacji
    if (rok >= 2032 && rok % 4 === 0) add(turniejWpis(T({ id: `io${rok}`, nazwa: `Igrzyska olimpijskie ${rok} — turniej mężczyzn`, skrot: `IO ${rok}`, kat: "U23", konf: "FIFA", rok, start: `${rok}-07-21`, grup: 3, trzecie: 2, ko: KO12, mecz3: 18, konfLimit: true, I: [0, 0], orient: true,
      zasady: ["12 drużyn (U-23 + do trzech starszych): gospodarz z urzędu, UEFA 3 (półfinaliści ME U-21), AFC 2 (Puchar Azji U-23), CAF 2 (PNA U-23), CONMEBOL 2 (Preolímpico), CONCACAF 2, OFC 1 — podział orientacyjny (jak 2028); gospodarz zajmuje miejsce swojej konfederacji.", "3 grupy po 4; dwie pierwsze + 2 najlepsze trzecie → ćwierćfinały; mecz o brązowy medal.", "Nie wpływa na ranking FIFA."], zrodla: zrodla("io2028") }),
      `${rok}-05-20`, (c, r) => { const wb = WB; // Wielka Brytania nie zgłasza drużyny
        const uefa = uefaIO(c, rok - 1);
        return zGospodarzami(autoG(c, "io", rok), [...uefa, ...wgSily(c, "UEFA", 3 - uefa.length, r, [...uefa, ...wb], 150, "U23"), ...zTurnieju(c, `pau23-${rok}`, 2, r, "AFC", "U23"), ...zTurnieju(c, `pnau23-${rok - 1}`, 2, r, "CAF", "U23"), ...zTurnieju(c, `preo${rok - 1}`, 2, r, "CONMEBOL", "U23"), ...wgSily(c, "CONCACAF", 2, r, [], 150, "U23"), ...wgSily(c, "OFC", 1, r, [], 150, "U23")], 12); }));
    if (rok >= 2032 && rok % 4 === 0) add(turniejWpis(T({ id: `ofc${rok}`, nazwa: `Puchar Narodów OFC ${rok}`, skrot: "Puchar OFC", konf: "OFC", rok, start: `${rok}-06-15`, grup: 2, ko: KO8, orient: true, zasady: ["8 drużyn, 2 grupy po 4, półfinały i finał (format edycji 2024); termin orientacyjny.", "Gospodarz wybierany przez OFC (generator gospodarzy)."], zrodla: zrodla("ofc", "kalendarz") }),
      `${rok}-03-01`, (c, r) => zKw(c, `elofc${rok}`, () => wgSily(c, "OFC", 8, r, [], 40))));
    if (rok >= 2032 && rok % 4 === 0) add({ id: `elofc${rok}`, data: `${rok - 1}-08-15`, utworz: (c) => utworzElOfc(c, { id: `elofc${rok}`, nazwa: `Eliminacje Pucharu Narodów OFC ${rok}`, skrot: "el. Pucharu OFC", kat: "A", rok, miejsca: 8, gosp: autoG(c, "ofc", rok), dni: dniTurnieju(rok - 1, "11") }), dalej: dalejElOfc });
    // MŚ kobiet od 2031: 48 drużyn (decyzja FIFA z 2025); 2031 USA, Meksyk, Kostaryka, Jamajka; 2035 Wielka Brytania; dalej generator
    if (rok >= 2031 && rok % 4 === 3) add(turniejWpis(T({ id: `msk${rok}`, nazwa: `MŚ kobiet ${rok}`, skrot: "MŚ kobiet", kat: "K", konf: "FIFA", rok, start: `${rok}-06-12`, grup: 12, trzecie: 8, ko: KO48, mecz3: 37, konfLimit: true, I: [0, 0], orient: true, zasady: ["48 drużyn, 12 grup po 4; dwie pierwsze + 8 najlepszych trzecich → 1/16 finału.", "Gospodarze z urzędu; kwalifikacje konfederacji w tle (ranking FIFA kobiet z czynnikiem losowym; podział miejsc orientacyjny)."], zrodla: zrodla("rankingKobiet") }),
      `${rok}-03-01`, (c, r) => { const g = autoG(c, "msk", rok);
        const kw = MSK_KONF.flatMap(([k]) => c.sw.edycje[`elmsk${rok}-${k.toLowerCase()}`]?.stan === "koniec" ? c.sw.edycje[`elmsk${rok}-${k.toLowerCase()}`].awans ?? [] : []);
        if (kw.length) return zGospodarzami(g, [...kw, ...MSK_KONF.flatMap(([k, n]) => wgSily(c, k, n, r, [...g, ...kw], 80, "K"))], 48);
        return zGospodarzami(g, [...wgSily(c, "UEFA", 16, r, g, 80, "K"), ...wgSily(c, "AFC", 9, r, g, 80, "K"), ...wgSily(c, "CAF", 8, r, g, 80, "K"), ...wgSily(c, "CONCACAF", 7, r, g, 80, "K"), ...wgSily(c, "CONMEBOL", 6, r, g, 80, "K"), ...wgSily(c, "OFC", 2, r, g, 80, "K")], 48); }));
    // eliminacje MŚ kobiet w konfederacjach (mecz i rewanż, jesień dwa lata przed turniejem); gospodarze w puli swojej konfederacji
    if (rok >= 2031 && rok % 4 === 3) for (const [k, n] of MSK_KONF) add({ id: `elmsk${rok}-${k.toLowerCase()}`, data: `${rok - 2}-08-15`, dalej: dalejElGrupowe,
      utworz: (c) => utworzElGrupowe(c, { id: `elmsk${rok}-${k.toLowerCase()}`, def: "elim-msk", nazwa: `Eliminacje MŚ kobiet ${rok} (${k})`, skrot: `el. MŚ kobiet ${rok}`, kat: "K", konf: k, rok, miejsca: n, gosp: autoG(c, "msk", rok, k), I: [0, 0],
        dni: dniJesieni(rok - 2), bilans: k === "CONMEBOL" || k === "CONCACAF", zasady: [`Drużyny ${k} z rankingiem kobiet w grupach po 4 (koszyki wg rankingu), mecz i rewanż w oknach wrzesień–listopad ${rok - 2}; awans: zwycięzcy grup, potem najlepsze drużyny z kolejnych miejsc — ${n} miejsc ${k} (z gospodarzami).`, "Podział 48 miejsc: UEFA 16, AFC 9, CAF 8, CONCACAF 7, CONMEBOL 6, OFC 2 (orientacyjnie)."], zrodla: [] }) });
    if (rok >= 2031 && rok % 2 === 1) add({ id: `elpna${rok}`, data: `${rok - 2}-05-01`, utworz: (c) => {
      // cykl nieparzysty (od czerwca roku R−2 do listopada R−1): dni okien FIFA wolne od meczów eliminacji MŚ strefy CAF
      const zaj = new Set(Object.values(c.sw.edycje).filter((x) => x.id.startsWith("elms") && x.konf === "CAF").flatMap((x) => x.mecze.map((m) => m.d)));
      // okres eliminacji MŚ strefy CAF z barażami (marzec R−2 przed MŚ … marzec roku MŚ) — także etapy tworzone później
      const cyklMs = (d: string) => { const y = Number(d.slice(0, 4)); return [y, y + 1, y + 2].some((M) => M % 4 === 2 && d >= `${M - 2}-03-01` && d <= `${M}-03-31`); };
      const wszystkie = dniOdDo(`${rok - 2}-06-01`, `${rok - 1}-11-30`, "inne"); const wolne = wszystkie.filter((d) => !zaj.has(d) && !cyklMs(d));
      const dni = wolne.length >= 8 ? wolne : wszystkie;
      return utworzElPna(c, rok, autoG(c, "pna", rok), dni.slice(0, 2), dni.slice(2, 8)); }, dalej: dalejElPna });
    if (rok >= 2031 && rok % 4 === 3) {
      add({ id: `eleuro${rok + 1}`, data: `${rok}-07-01`, utworz: (c) => elimUefaLigi(c, `eleuro${rok + 1}`, rok + 1, `Eliminacje EURO ${rok + 1}`, `EURO ${rok + 1}`, autoG(c, "euro", rok + 1), 24, `${rok}-09-01`), dalej: dalejUefaLigi });
      add(turniejWpis(T({ id: `euro${rok + 1}`, nazwa: rok + 1 === 2032 ? "EURO 2032 (Włochy i Turcja)" : `EURO ${rok + 1}`, skrot: `EURO ${rok + 1}`, rok: rok + 1, start: `${rok + 1}-06-11`, grup: 6, trzecie: 4, ko: KO24, gosp: rok + 1 === 2032 ? ["ITA", "TUR"] : [], lustro: `euro${rok + 1}`, orient: true, zasady: ["24 drużyny, 6 grup po 4 → 1/8 finału.", "Termin orientacyjny."], zrodla: zrodla("euro2032") }),
        `${rok + 1}-04-01`, (c, r) => zElim(c, `eleuro${rok + 1}`, "UEFA", 24, r).slice(0, 24)));
      add(turniejWpis(T({ id: `copa${rok + 1}`, nazwa: `Copa América ${rok + 1}`, skrot: "Copa América", konf: "CONMEBOL", rok: rok + 1, start: poCzerwcowymOknie(rok + 1), grup: 3, trzecie: 2, ko: KO12, mecz3: 18, orient: true, bezDg: "pozaFinalem", zasady: ["Turniej co cztery lata; format i gospodarz orientacyjne (10 drużyn CONMEBOL + 2 zaproszone).", "Faza pucharowa: remis — od razu karne, dogrywka tylko w finale (regulamin Copa América 2024)."], zrodla: zrodla("copa") }),
        `${rok + 1}-02-01`, (c, r) => { const z = najlepsiGoldCup(c, `gc${rok}`, 2, []); return [...krajeKonf("CONMEBOL", (k) => pkt(c, k)), ...z, ...wgSily(c, "CONCACAF", 2 - z.length, r, z, 60)]; }));
      add(turniejWpis(T({ id: `pa${rok + 1}`, nazwa: `Puchar Azji ${rok + 1}`, skrot: "Puchar Azji", konf: "AFC", rok: rok + 1, start: `${rok + 1}-01-08`, grup: 6, trzecie: 4, ko: [["1/8 finału", 14], ["ćwierćfinał", 19], ["półfinał", 23], ["finał", 29]], orient: true, zasady: ["AFC przenosi turniej na lata parzyste — termin i gospodarz orientacyjne.", "24 drużyny z eliminacji (2. runda eliminacji MŚ i runda 3)."], zrodla: zrodla("pa2027") }), `${rok}-10-01`, (c, r) => zElim(c, `elpa${rok + 1}`, "AFC", 24, r)));
      add({ id: `elpa${rok + 1}`, data: `${rok - 3}-07-15`, utworz: (c) => utworzElPa(c, rok + 1, rok - 1), dalej: dalejElPa });
    }
    if (rok >= 2033 && rok % 4 === 1) {
      const ms = rok + 1;
      // gospodarze MŚ (moduł gospodarzeTurniejow; decyzja ~7 lat przed turniejem) — awans z urzędu: poza UEFA nie grają w eliminacjach
      add({ id: `elms${ms}-concacaf`, data: `${ms - 3}-08-01`, utworz: (c) => utworzConcacaf2030(c, ms, autoG(c, "ms", ms, "CONCACAF")), dalej: dalejConcacaf });
      add({ id: `elms${ms}-conmebol`, data: `${ms - 3}-08-01`, utworz: (c) => utworzConmebol(c, ms, autoG(c, "ms", ms, "CONMEBOL")), dalej: (_c, e) => dalejConmebol(e) });
      add({ id: `elms${ms}-caf`, data: `${ms - 2}-02-01`, utworz: (c) => utworzCaf(c, ms, autoG(c, "ms", ms, "CAF")), dalej: dalejCaf });
      add({ id: `elms${ms}-afc`, data: `${ms - 3}-10-15`, utworz: (c) => utworzAfc(c, ms, autoG(c, "ms", ms, "AFC")), dalej: dalejAfc });
      add({ id: `elms${ms}-ofc`, data: `${ms - 2}-08-01`, utworz: (c) => utworzOfc(c, ms, autoG(c, "ms", ms, "OFC")), dalej: dalejOfc });
      add({ id: `elms${ms}-uefa`, data: `${ms - 1}-07-01`, utworz: (c) => elimUefaLigi(c, `elms${ms}-uefa`, ms, `Eliminacje MŚ ${ms} (UEFA)`, `MŚ ${ms}`, autoG(c, "ms", ms, "UEFA"), MIEJSCA_MS.UEFA, `${ms - 1}-09-01`), dalej: dalejUefaLigi });
      add({ id: `ic${ms}`, data: `${ms - 1}-12-01`, utworz: (c) => utworzIC(c, ms), dalej: (_c, e) => dalejIC(e) });
      const gosp = ms === 2034 ? ["KSA"] : [];
      add(turniejWpis(T({ id: `ms${ms}`, nazwa: ms === 2034 ? "Mistrzostwa Świata 2034 (Arabia Saudyjska)" : `Mistrzostwa Świata ${ms}`, skrot: `MŚ ${ms}`, konf: "FIFA", rok: ms, start: `${ms}-06-11`, grup: 12, trzecie: 8, ko: KO48, mecz3: 37, gosp, konfLimit: true, lustro: `ms${ms}`, I: [50, 60], orient: true, zasady: ["48 drużyn, 12 grup po 4 → 1/16 finału.", "Termin nieogłoszony — orientacyjnie czerwiec–lipiec."], zrodla: zrodla("ms2034") }),
        `${ms}-04-01`, (c) => { const g = autoG(c, "ms", ms); // miejsca gospodarzy wliczone w pulę ich konfederacji
          return [...g, ...(["UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"] as Konf[]).flatMap((k) => (c.sw.edycje[`elms${ms}-${k.toLowerCase()}`]?.awans ?? []).filter((x) => !g.includes(x)).slice(0, Math.max(0, MIEJSCA_MS[k] - g.filter((x) => PO_KODZIE[x].konf === k).length))), ...(c.sw.edycje[`ic${ms}`]?.awans ?? [])].concat(krajeKonf("UEFA", (k) => pkt(c, k))).filter((x, i, t) => t.indexOf(x) === i).slice(0, 48); }));
    }
  }
  katalogRegionalny(add, rokDo);
  for (const w of W) if (w.fin) {
    Object.assign(w, eliminacjeTurnieju(w.id));
    // turniej finałowy czeka na koniec trwających eliminacji (np. ostatnia kolejka w ostatnim dniu okna FIFA)
    const kw = w.kw?.filter((k) => /^(el|ic)/.test(k)); const u = w.utworz;
    if (kw?.length) w.utworz = (c) => kw.some((k) => { const x = c.sw.edycje[k]; return x && x.stan !== "koniec"; }) ? null : u(c);
  }
  return W.filter((w) => !w.id.endsWith("x"));
}

/** Skąd uczestnicy turnieju finałowego (do testera długiego horyzontu i opisu): edycje eliminacji / turniejów kwalifikacyjnych,
 *  albo powód braku eliminacji w modelu (pełny skład konfederacji, turniej zaproszeniowy, edycja z prawdziwego losowania). */
export function eliminacjeTurnieju(id: string): { kw?: string[]; bezEl?: string } {
  const m = /^([a-z]+?)(?:u(\d+))?-?(\d{4,})$/.exec(id); if (!m) return {};
  const [, p, u, rs] = m; const Y = Number(rs); const k = u ? `${p}u${u}` : p;
  const KONF6 = ["uefa", "conmebol", "concacaf", "caf", "afc", "ofc"];
  const odEl = (el: string) => (Y >= 2028 ? { kw: [el] } : { bezEl: "edycja z eliminacjami rozegranymi przed startem gry (uczestnicy z prawdziwych / zakończonych kwalifikacji)" });
  switch (k) {
    case "ms": return { kw: [...KONF6.map((x) => `elms${Y}-${x}`), `ic${Y}`] };
    case "euro": return { kw: [`eleuro${Y}`] };
    case "pna": return { kw: [`elpna${Y}`] };
    case "pa": return Y === 2027 ? { bezEl: "prawdziwe losowanie grup (kwalifikacje zakończone)" } : { kw: [`elpa${Y}`] };
    case "gc": return Y === 2027 ? { kw: ["elgc2027", "cnl2027", "cnlb2027"] } : { kw: [`elgc${Y}`] };
    case "copa": return { kw: [`gc${Y - 1}`] }; // CONMEBOL w komplecie + zaproszeni ze Złotego Pucharu
    case "ofc": return { kw: [`elofc${Y}`] };
    case "meu21": return Y === 2027 ? { bezEl: "prawdziwe losowanie (eliminacje 2025–26 zakończone)" } : { kw: [`elmeu21-${Y}`] };
    case "meu19": case "meu17": return odEl(`el${id}`);
    case "msk": return Y === 2027 ? { bezEl: "eliminacje 2025–27 w toku przed startem gry (w tle)" } : { kw: KONF6.map((x) => `elmsk${Y}-${x}`) };
    case "msu20": return { kw: Y === 2027 ? ["sudu20-2027", "pnau20-2027", "pau20-2027"] : [`meu19-${Y - 1}`, `sudu20-${Y}`, `pnau20-${Y}`, `pau20-${Y}`, `concu20-${Y - 1}`, `ofcu19-${Y - 1}`] };
    case "msu17": return { kw: [`meu17-${Y}`, `pau17-${Y}`, `pnau17-${Y}`, `concu17-${Y}`, `sudu17-${Y}`, ...(Y % 2 === 1 ? [`ofcu16-${Y}`] : [])] };
    case "io": return { kw: [`meu21-${Y - 1}`, `pau23-${Y}`, `pnau23-${Y - 1}`, `preo${Y - 1}`] };
    case "pnau23": case "pnau20": case "pnau17": case "pau23": case "pau20": case "pau17": case "concu20": case "ofcu19": case "ofcu16": case "chan": return odEl(`el${id}`);
    case "sudu20": case "sudu17": case "preo": return { bezEl: "wszystkie federacje CONMEBOL (bez eliminacji)" };
    case "concu17": return { bezEl: "turniej jest eliminacjami MŚ U-17 (wszyscy członkowie CONCACAF)" };
    case "arab": return { bezEl: "kwalifikacje jednomeczowe w Katarze rozgrywane w tle (regulamin turnieju zaproszeniowego)" };
    case "cosafa": case "cecafa": case "wafu": case "gulf": case "saff": case "eaff": case "asean": return { bezEl: "turniej regionalny poza kalendarzem FIFA (zamknięty skład członków)" };
  }
  return {};
}


// ════════ Eliminacje kolejnych edycji (format jak PNA 2027 / Puchar Azji 2027 / ME U-21 2027) ════════
/** Dni okna FIFA z miesiąca (np. „-06”) w roku. */
const dniMies = (rok: number, mies: string, styl: "uefa" | "inne" = "inne") => { const o = okna(rok).find((x) => x.od.slice(4, 7) === mies); return o ? dniOkna(o, styl) : []; };
/** PNA: runda wstępna (miejsca 43.–54. rankingu CAF, 6 dwumeczów) i 12 grup po 4 (4 koszyki, mecz i rewanż); awans dwóch pierwszych
 *  (w grupie gospodarza: gospodarz z urzędu + najlepsza z pozostałych). Daty: `wst` — 2 dni rundy wstępnej, `gr` — 6 dni kolejek. */
function utworzElPna(c: Ctx, rok: number, gosp: string[], wst: string[], gr: string[]): Edycja {
  const id = `elpna${rok}`; const lista = krajeKonf("CAF", (k) => pkt(c, k));
  const e = nowaEdycja({ id, def: "elim-pna", nazwa: `Eliminacje PNA ${rok}`, skrot: `el. PNA ${rok}`, kat: "A", konf: "CAF", rok, I: [25, 25], orient: true,
    zasady: ["Format eliminacji PNA 2027: drużyny z miejsc 43.–54. rankingu CAF w rundzie wstępnej (dwumecze); 48 drużyn w 12 grupach po 4 (cztery koszyki wg rankingu FIFA), mecz i rewanż.",
      "Awans: dwie pierwsze drużyny grupy" + (gosp.length ? `; gospodarz (${gosp.map((k) => PO_KODZIE[k]?.n).join(", ")}) ma awans z urzędu — w jego grupie awansuje też najlepsza z pozostałych drużyn.` : "."),
      "Kolejność w grupie: punkty, mecze bezpośrednie, bilans i gole we wszystkich meczach.", "Terminy w oknach FIFA — orientacyjnie.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("pnaEl2027") });
  const top = lista.slice(0, 42), wst12 = lista.slice(42, 54);
  for (let i = 0; i < wst12.length / 2; i++) dwumecz(e, wst12[wst12.length - 1 - i], wst12[i], wst[0], wst[1], "runda wstępna", `W${i + 1}`);
  e.inne = { top, gosp, gr }; e.etap = "wst"; return e;
}
function dalejElPna(c: Ctx, e: Edycja) {
  const gosp = e.inne!.gosp;
  if (e.etap === "wst") {
    const zw = [...new Set(e.mecze.filter((m) => m.dw?.startsWith("W")).map((m) => m.dw!))].map((k) => zwyciezcaDwumeczu(e, k)!).filter(Boolean);
    const druz = [...e.inne!.top, ...zw].sort((a, b) => pkt(c, b) - pkt(c, a));
    const r = c.los(`${e.id}|grupy`); const gr = losujGrupy(r, koszyki(druz, 12), 12, {});
    gr.forEach((g, i) => { const grupa = { n: LITERY[i], d: g, f: "Grupa" }; e.grupy.push(grupa); terminarzGrupy(e, grupa, e.inne!.gr, r, { dwumecz: true }); });
    e.etap = "grupy"; return;
  }
  const aw: string[] = [];
  for (const g of e.grupy) { const t = tabela(g, e.mecze).map((x) => x.d); const h = t.find((x) => gosp.includes(x)); aw.push(...(h ? [h, t.find((x) => x !== h)!] : t.slice(0, 2))); }
  e.awans = aw; koniec(e);
}

/** Puchar Azji: awans dwóch pierwszych drużyn grup 2. rundy eliminacji MŚ (AFC); runda 3 — drużyny z 3.–4. miejsc 2. rundy
 *  i najlepsi przegrani 1. rundy (24 drużyny, 6 grup po 4, mecz i rewanż), awans zwycięzców grup (format eliminacji Pucharu Azji 2027). */
function utworzElPa(c: Ctx, rok: number, ms: number): Edycja {
  const id = `elpa${rok}`; const r = c.los(id); const wc = c.sw.edycje[`elms${ms}-afc`];
  const g2 = wc?.grupy.filter((g) => g.n.startsWith("R2")) ?? [];
  const e = nowaEdycja({ id, def: "elim-pa", nazwa: `Eliminacje Pucharu Azji ${rok}`, skrot: `el. Pucharu Azji ${rok}`, kat: "A", konf: "AFC", rok, I: [25, 25], orient: true,
    zasady: [`Dwie pierwsze drużyny grup 2. rundy eliminacji MŚ ${ms} (AFC) awansują bezpośrednio.`, "Runda 3: drużyny z 3. i 4. miejsc 2. rundy oraz najlepsi przegrani 1. rundy — 6 grup po 4, mecz i rewanż; awans zwycięzców grup (format eliminacji 2027).", "Terminy w oknach FIFA — orientacyjnie.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("pa2027") });
  const bezp = g2.length ? [...rankingMiejsca(g2, wc!.mecze, 1), ...rankingMiejsca(g2, wc!.mecze, 2)].map((x) => x.d) : wgSily(c, "AFC", 18, r, [], 60);
  const w2 = g2.flatMap((g) => g.d);
  const r3a = g2.length ? [...rankingMiejsca(g2, wc!.mecze, 3), ...rankingMiejsca(g2, wc!.mecze, 4)].map((x) => x.d) : [];
  const przegrani1 = krajeKonf("AFC", (k) => pkt(c, k)).filter((k) => !w2.includes(k) && !bezp.includes(k) && !r3a.includes(k));
  const r3 = [...r3a, ...przegrani1].slice(0, 24).sort((a, b) => pkt(c, b) - pkt(c, a));
  const daty = dniOdDo(`${ms - 2}-09-01`, `${ms - 1}-06-30`, "inne").slice(0, 6);
  losujGrupy(r, koszyki(r3, 6), 6, {}).forEach((g, i) => { const grupa = { n: `R3-${LITERY[i]}`, d: g }; e.grupy.push(grupa); terminarzGrupy(e, grupa, daty, r, { dwumecz: true, etykieta: "Runda 3, grupa" }); });
  e.inne = { bezp }; return e;
}
function dalejElPa(_c: Ctx, e: Edycja) { e.awans = [...e.inne!.bezp, ...rankingMiejsca(e.grupy, e.mecze, 1).map((x) => x.d)]; koniec(e); }

/** ME U-21: 9 grup po 6 (mecz i rewanż, wrzesień roku R−2 – październik R−1), awans zwycięzców i najlepszej drugiej drużyny,
 *  pozostali wiceliderzy — baraże (dwumecze w listopadzie). Grupa Polski i baraż Polski — lustro generatora reprezentacji Polski. */
function utworzElU21(c: Ctx, rok: number, gosp: string[] = []): Edycja {
  const id = `elmeu21-${rok}`; const r = c.los(id); const pl = grupaPolskiPZPN(c, `elu21-${rok}`);
  const e = nowaEdycja({ id, def: "elim-u21", nazwa: `Eliminacje ME U-21 ${rok}`, skrot: "el. ME U-21", kat: "U21", konf: "UEFA", rok, I: [0, 0], orient: true,
    zasady: ["9 grup po 6 drużyn (losowanie z 6 koszyków wg rankingu UEFA U-21), mecz i rewanż: wrzesień – październik roku następnego.", "Awans: zwycięzcy grup i najlepsza drużyna z 2. miejsc (bez meczów z ostatnią drużyną grupy, gdy grupy nierówne); pozostali wiceliderzy — baraże (dwumecze w listopadzie)."],
    zrodla: zrodla("meU21") });
  const nazwaPl = rozgrywkiPZPN(c, `elu21-${rok}`)?.grupy.find((g) => g.druzyny.includes("Polska"))?.nazwa;
  const wszyscy = krajeKonf("UEFA", (k) => pkt(c, k)); const plGr = pl?.kody.filter((k) => PO_KODZIE[k]) ?? [];
  // gospodarze turnieju mają awans z urzędu i nie grają w eliminacjach (`inne.gosp`; liczba miejsc z eliminacji = 16 − gospodarze)
  const g = gosp.filter((k) => !plGr.includes(k));
  const reszta = wszyscy.filter((k) => !plGr.includes(k) && !g.includes(k));
  const ileGr = plGr.length ? 8 : 9; const gr = losujGrupy(r, koszyki(reszta, ileGr), ileGr, { rozdziel: UEFA_ZAKAZ });
  const daty = pl?.mecze.length ? [...new Set(pl.mecze.map((m) => m.d))].sort() : [];
  const dni = daty.length >= 10 ? daty : dniOdDo(`${rok - 2}-09-01`, `${rok - 1}-10-31`).slice(0, 10);
  const litery = "ABCDEFGHI".split("").filter((l) => l !== nazwaPl);
  if (plGr.length) { const g = { n: nazwaPl && /^[A-I]$/.test(nazwaPl) ? nazwaPl : "I", d: plGr }; e.grupy.push(g); lustroGrupy(e, g, pl!.mecze); }
  gr.forEach((d, i) => { const g = { n: litery[i], d }; e.grupy.push(g); terminarzGrupy(e, g, dni, r, { dwumecz: true }); });
  e.grupy.sort((a, b) => a.n.localeCompare(b.n));
  e.inne = { gosp: g, miejsca: [String(16)] };
  return e;
}
function dalejElU21(c: Ctx, e: Edycja) {
  if (e.etap === "grupy") {
    const wygrani = rankingMiejsca(e.grupy, e.mecze, 1).map((x) => x.d); const drudzy = rankingMiejsca(e.grupy, e.mecze, 2, true).map((x) => x.d);
    // miejsca: 16 − gospodarze = zwycięzcy + d najlepszych drugich + zwycięzcy baraży pozostałych drugich (9 grup, 2 gospodarzy: d = 1)
    const P = 16 - (e.inne?.gosp?.length ?? 0); let d = Math.max(0, Math.min(drudzy.length, 2 * (P - wygrani.length) - drudzy.length)); if ((drudzy.length - d) % 2) d++;
    e.awans = [...(e.inne?.gosp ?? []), ...wygrani, ...drudzy.slice(0, d)]; let baraz = drudzy.slice(d);
    const lis = dniMies(e.rok - 1, "-11", "uefa"); const [d1, d2] = lis.length ? lis : [`${e.rok - 1}-11-13`, `${e.rok - 1}-11-17`];
    // baraż Polski z generatora PZPN (ta sama para i daty)
    const bp = rozgrywkiPZPN(c, `barazu21-${e.rok}`); const pm = bp?.mecze.map((id) => c.pzpn!.mecze[id]).filter(Boolean) ?? [];
    let k = 1;
    if (pm.length === 2 && baraz.includes("POL")) {
      const [m1, m2] = pm.sort((a, b) => a.data.localeCompare(b.data)); const ryw = kodKraju(m1.dom === "Polska" ? m1.gosc : m1.dom);
      if (ryw) { mecz(e, { d: m1.data, a: kodKraju(m1.dom)!, b: kodKraju(m1.gosc)!, f: "baraż", dw: "B1", pl: m1.id }); mecz(e, { d: m2.data, a: kodKraju(m2.dom)!, b: kodKraju(m2.gosc)!, f: "baraż", dw: "B1", ko: 1, pl: m2.id }); k = 2;
        baraz = baraz.filter((x) => x !== "POL" && x !== ryw); if (baraz.length % 2) baraz.pop(); }
    }
    const r = c.los(`${e.id}|baraz`); const lista = baraz.sort((a, b) => pkt(c, b) - pkt(c, a)); const nier = r.tasuj(lista.slice(lista.length / 2));
    lista.slice(0, lista.length / 2).forEach((a, i) => dwumecz(e, nier[i], a, d1, d2, "baraż", `B${k + i}`));
    e.etap = "baraz"; return;
  }
  e.awans = [...(e.awans ?? []), ...zwycFazy(e, "baraż")]; koniec(e);
}

// ════════ CONCACAF: Liga Narodów 2026/27 (finały marzec 2027) i Złoty Puchar (od 2027: 2 grupy po 8 w pasmach) ════════
function utworzCnl2027(c: Ctx): Edycja {
  const e = nowaEdycja({ id: "cnl2027", def: "cnl", nazwa: "Liga Narodów CONCACAF 2026/27", skrot: "LN CONCACAF", kat: "A", konf: "CONCACAF", rok: 2027, I: [15, 25],
    zasady: ["Liga A: faza grupowa (wrzesień–październik 2026), ćwierćfinały dwumeczem (9–17.11.2026), turniej finałowy (25–29.03.2027).", "Wyniki do listopada 2026 — rzeczywiste.", "Liga Narodów CONCACAF jest kwalifikacją do Złotego Pucharu 2027."],
    zrodla: zrodla("cnl") });
  const gr: Record<string, string[]> = {};
  for (const m of MECZE_REALNE_2026) if (m[5] === "CNL-A") {
    const qf = m[6] === "Matches";
    if (!qf) for (const k of [m[1], m[2]]) if (!(gr[m[6]] ??= []).includes(k)) gr[m[6]].push(k);
    mecz(e, { d: m[0], a: m[1], b: m[2], ga: m[3], gb: m[4], f: qf ? "ćwierćfinał" : `Liga A, ${m[6].replace("Group", "grupa")}`, real: 1, st: m[7] || undefined, w: m[8] || undefined, k: m[9] ?? undefined });
  }
  e.grupy = Object.keys(gr).map((n) => ({ n: n.replace("Group ", ""), d: gr[n], k: "b" as const }));
  // pary ćwierćfinałów z rzeczywistych meczów (dwumecze)
  const qf = e.mecze.filter((m) => m.f === "ćwierćfinał"); const klucze: Record<string, string> = {};
  qf.forEach((m) => { const k = [m.a, m.b].sort().join("-"); klucze[k] ??= `QF${Object.keys(klucze).length + 1}`; m.dw = klucze[k]; });
  for (const k of Object.values(klucze)) { const p = qf.filter((m) => m.dw === k).sort((a, b) => a.d.localeCompare(b.d)); if (p[1]) p[1].ko = 1; }
  // zwycięzcy (reguła bramek na wyjeździe obowiązywała w ćwierćfinałach LN CONCACAF 2026/27 — Meksyk awansował z Jamajką 3:3 dzięki niej)
  const st: Record<string, [number, number, number, number]> = {}; // pkt, bilans, gole, gole na wyjeździe — ranking półfinalistów
  const zw: string[] = [];
  for (const k of Object.values(klucze)) {
    const [m1, m2] = qf.filter((m) => m.dw === k).sort((a, b) => a.d.localeCompare(b.d));
    const a = m1.a, b = m1.b; const ga = m1.ga! + m2.gb!, gb = m1.gb! + m2.ga!; const wyjA = m2.gb!, wyjB = m1.gb!;
    const w = ga !== gb ? (ga > gb ? a : b) : wyjA !== wyjB ? (wyjA > wyjB ? a : b) : (zwyciezcaDwumeczu(e, k) ?? a);
    zw.push(w);
    const pk = (x: MeczS, kto: string) => { const g1 = x.a === kto ? x.ga! : x.gb!, g2 = x.a === kto ? x.gb! : x.ga!; return g1 > g2 ? 3 : g1 === g2 ? 1 : 0; };
    st[w] = [pk(m1, w) + pk(m2, w), w === a ? ga - gb : gb - ga, w === a ? ga : gb, w === a ? wyjA : wyjB];
  }
  zw.sort((x, y) => st[y][0] - st[x][0] || st[y][1] - st[x][1] || st[y][2] - st[x][2] || st[y][3] - st[x][3]);
  e.par = { ko: [["półfinał", "2027-03-25"], ["mecz o 3. miejsce", "2027-03-28"], ["finał", "2027-03-28"]], neutral: true };
  e.zasady.push("Półfinały: drużyny uszeregowane wg wyników ćwierćfinałów — 1. z 4., 2. z 3. (regulamin LN CONCACAF); w ćwierćfinałach obowiązywała reguła bramek na wyjeździe.");
  if (zw.length === 4) { mecz(e, { d: "2027-03-25", a: zw[0], b: zw[3], f: "półfinał", ko: 1, n: 1 }); mecz(e, { d: "2027-03-25", a: zw[1], b: zw[2], f: "półfinał", ko: 1, n: 1 }); e.etap = "ko0"; }
  e.awans = zw; return e;
}
/** Zwycięzca dwumeczu z regułą bramek na wyjeździe (LN CONCACAF, eliminacje Złotego Pucharu), potem karne. */
function zwycDw(e: Edycja, klucz: string): string | undefined {
  const [m1, m2] = e.mecze.filter((m) => m.dw === klucz).sort((a, b) => a.d.localeCompare(b.d)); if (m1?.ga == null || m2?.ga == null) return undefined;
  const a = m1.ga + m2.gb!, b = m1.gb! + m2.ga; if (a !== b) return a > b ? m1.a : m1.b;
  if (m2.gb !== m1.gb) return m2.gb! > m1.gb! ? m1.a : m1.b; // gole na wyjeździe: m1.a strzelał na wyjeździe w rewanżu
  return zwyciezca(m2, m1) ?? m1.b;
}
/** Rzeczywiste mecze z danych → edycja (dwumecze: klucz wg pary, rewanż oznaczony `ko`). */
function realneDoEdycji(e: Edycja, roz: string, f: (m: (typeof MECZE_REALNE_2026)[number]) => string, dw?: string) {
  const pary: Record<string, string> = {};
  for (const m of MECZE_REALNE_2026.filter((x) => x[5] === roz).sort((a, b) => a[0].localeCompare(b[0]))) {
    const x = mecz(e, { d: m[0], a: m[1], b: m[2], ga: m[3], gb: m[4], f: f(m), real: 1, st: m[7] || undefined, w: m[8] || undefined, k: m[9] ?? undefined });
    if (dw) { const k = [m[1], m[2]].sort().join("-"); if (pary[k]) x.ko = 1; else pary[k] = `${dw}${Object.keys(pary).length + 1}`; x.dw = pary[k]; }
  }
  return Object.values(pary);
}

// ════════ CAF: eliminacje PNA 2027 — rzeczywista runda wstępna, losowanie grup (19.05.2026, Kair) i wyniki do listopada 2026 ════════
const GOSP_PNA27 = ["KEN", "TAN", "UGA"];
function utworzElPna2027(): Edycja {
  const e = nowaEdycja({ id: "elpna2027", def: "elim", nazwa: "Eliminacje PNA 2027", skrot: "el. PNA 2027", kat: "A", konf: "CAF", rok: 2027, I: [25, 25],
    zasady: ["Runda wstępna (25–31.03.2026): drużyny z miejsc 43.–54. w sześciu dwumeczach; zwycięzcy dołączyli do 42 drużyn z wolnym losem.",
      "Faza grupowa: 48 drużyn, 12 grup po 4 (losowanie 19.05.2026 w Kairze, cztery koszyki wg rankingu FIFA z kwietnia 2026); mecz i rewanż — wrzesień–październik i listopad 2026 oraz marzec 2027.",
      "Awans: dwie pierwsze drużyny każdej grupy. W grupach współgospodarzy (Kenia, Tanzania, Uganda — awans z urzędu) awansuje gospodarz i najlepsza z pozostałych drużyn.",
      "Kolejność w grupie: punkty, potem mecze bezpośrednie (punkty, bilans, gole), następnie bilans i gole we wszystkich meczach.",
      "Wyniki do listopada 2026 — rzeczywiste; 5. i 6. kolejka według ogłoszonego terminarza.", "Waga w rankingu FIFA: I = 25."],
    zrodla: zrodla("pnaEl2027", "pnaEl2027Grupy") });
  const gr = GRUPY_REALNE["PNA-el"] ?? {};
  realneDoEdycji(e, "PNA-el-W", () => "runda wstępna", "W");
  for (const n of Object.keys(gr).sort()) {
    e.grupy.push({ n, d: gr[n], f: "Grupa" });
    const real = MECZE_REALNE_2026.filter((m) => m[5] === `PNA-el-${n}`).sort((a, b) => a[0].localeCompare(b[0]));
    real.forEach((m, i) => mecz(e, { d: m[0], a: m[1], b: m[2], ga: m[3], gb: m[4], f: `Grupa ${n} — ${Math.floor(i / 2) + 1}. kolejka`, real: 1, st: m[7] || undefined, w: m[8] || undefined }));
    TERMINARZ_REALNY.filter((m) => m[3] === `PNA-el-${n}`).sort((a, b) => a[0].localeCompare(b[0])).forEach((m, i) => mecz(e, { d: m[0], a: m[1], b: m[2], f: `Grupa ${n} — ${Math.floor((real.length + i) / 2) + 1}. kolejka`, st: m[4] && m[4] !== "TBD" ? m[4] : undefined }));
    // brakujące mecze dwurundowego terminarza (gdyby terminarz był niepełny) — w marcowym oknie
    for (const a of gr[n]) for (const b of gr[n]) if (a !== b && !e.mecze.some((m) => m.a === a && m.b === b && m.f.startsWith("Grupa"))) mecz(e, { d: "2027-03-28", a, b, f: `Grupa ${n} — 6. kolejka` });
  }
  return e;
}
function dalejElPna2027(_c: Ctx, e: Edycja) {
  const aw: string[] = [];
  for (const g of e.grupy) { const t = tabela(g, e.mecze).map((x) => x.d); const h = t.find((x) => GOSP_PNA27.includes(x)); aw.push(...(h ? [h, t.find((x) => x !== h)!] : t.slice(0, 2))); }
  e.awans = aw; koniec(e);
}

// ════════ CONCACAF: ligi B i C Ligi Narodów 2026/27 (rzeczywiste grupy i wyniki, Play-in, turnieje finałowe) ════════
function utworzCnlBC(lit: "B" | "C"): Edycja {
  const e = nowaEdycja({ id: `cnl${lit.toLowerCase()}2027`, def: "cnl-bc", nazwa: `Liga Narodów CONCACAF, liga ${lit} 2026/27`, skrot: `LN CONCACAF ${lit}`, kat: "A", konf: "CONCACAF", rok: 2027, I: [15, 25],
    zasady: lit === "B"
      ? ["16 drużyn w 4 grupach po 4, mecz i rewanż w centralnych lokalizacjach (wrzesień–listopad 2026).", "Zwycięzcy grup: awans do ligi A 2028/29, Złoty Puchar 2027 i turniej finałowy ligi B (półfinały, mecz o 3. miejsce, finał — marzec 2027).",
        "Dwie najlepsze drużyny z drugich miejsc → eliminacje Złotego Pucharu; czwarte miejsca — spadek do ligi C.", "Wyniki fazy grupowej — rzeczywiste."]
      : ["9 drużyn w 3 grupach po 3, mecz i rewanż (wrzesień–październik 2026).", "Zwycięzcy grup i najlepsza drużyna z drugich miejsc: awans do ligi B 2028/29, Play-in z drużynami z 5. i 6. miejsc ligi A (listopad 2026) i turniej finałowy ligi C (czerwiec 2027).",
        "Play-in: dwumecze, zwycięzcy → eliminacje Złotego Pucharu 2027; obowiązuje reguła bramek na wyjeździe.", "Turniej finałowy przeniesiony z marca na czerwiec, bo Aruba awansowała do marcowych eliminacji Złotego Pucharu.", "Wyniki fazy grupowej i Play-in — rzeczywiste."],
    zrodla: zrodla("cnl", lit === "B" ? "cnlB" : "cnlC", ...(lit === "C" ? ["cnlPlayIn"] : [])) });
  const gr = GRUPY_REALNE[`CNL-${lit}`] ?? {};
  for (const n of Object.keys(gr).sort()) e.grupy.push({ n, d: gr[n], f: `Liga ${lit}, grupa`, k: "b" });
  realneDoEdycji(e, `CNL-${lit}`, (m) => `Liga ${lit}, ${m[6].replace("Group", "grupa")}`);
  if (lit === "C") realneDoEdycji(e, "CNL-PI", () => "Play-in", "PI");
  for (const [d, a, b] of FINALY_CNL_BC[lit] ?? []) mecz(e, { d, a, b, f: "półfinał", ko: 1, n: 1 });
  const fin = FINALY_CNL_BC[lit]?.[0]?.[0];
  e.par = { ko: fin ? [["półfinał", fin], ["mecz o 3. miejsce", plus(fin, 3)], ["finał", plus(fin, 3)]] : [], neutral: true };
  e.awans = e.grupy.map((g) => tabela(g, e.mecze)[0]?.d).filter((x): x is string => !!x);
  e.inne = { drugie: rankingMiejsca(e.grupy, e.mecze, 2).map((x) => x.d) };
  if (lit === "C") e.inne.playIn = (e.mecze.filter((m) => m.f === "Play-in" && m.ko).map((m) => zwycDw(e, m.dw!)).filter(Boolean) as string[]);
  e.etap = "ko0"; return e;
}
function dalejCnlBC(c: Ctx, e: Edycja) { if (!e.mecze.some((m) => m.f === "półfinał")) { koniec(e); return; } dalejKO(c, e); }

/** Eliminacje Złotego Pucharu 2027 („Prelims”): 7 rzeczywistych par, dwumecze w marcu 2027 (rewanż u wyżej notowanego), reguła bramek na wyjeździe. */
function utworzElGc2027(c: Ctx): Edycja {
  const e = nowaEdycja({ id: "elgc2027", def: "elim-zp", nazwa: "Eliminacje Złotego Pucharu 2027", skrot: "el. Złotego Pucharu", kat: "A", konf: "CONCACAF", rok: 2027, I: [25, 25],
    zasady: ["14 drużyn z Ligi Narodów 2026/27 (przegrani ćwierćfinałów i 3.–4. miejsca grup ligi A, dwie najlepsze drugie drużyny ligi B, zwycięzcy Play-in) w 7 dwumeczach.",
      "Rewanż u wyżej notowanej drużyny; przy remisie w dwumeczu decydują gole na wyjeździe, potem dogrywka (bez tej reguły) i rzuty karne.", "Zwycięzcy → Złoty Puchar 2027.", "Pary — rzeczywiste."],
    zrodla: zrodla("goldCupEl2027") });
  const o = okna(2027).find((x) => x.od.startsWith("2027-03")); const [d1, d2] = o ? dniOkna(o, "inne") : ["2027-03-25", "2027-03-30"];
  const klucze: string[] = [];
  PARY_ELIM_ZP_2027.forEach(([a, b], i) => { const k = `ZP${i + 1}`; klucze.push(k); dwumecz(e, a, b, d1, d2, "eliminacje", k); });
  e.par = { wyjazdowe: true }; e.inne = { klucze }; void c; return e;
}
function najlepsiGoldCup(c: Ctx, id: string, n: number, bez = ["USA"]): string[] {
  const e = c.sw.edycje[id]; if (!e) return wgSily(c, "CONCACAF", n, c.los(`gc|${id}`), bez, 50);
  const kol = [e.mistrz, e.finalista, ...e.mecze.filter((m) => m.f === "półfinał").flatMap((m) => [m.a, m.b]), ...e.mecze.filter((m) => m.f === "ćwierćfinał").flatMap((m) => [m.a, m.b])].filter((x): x is string => !!x);
  return [...new Set(kol)].filter((x) => !bez.includes(x) && PO_KODZIE[x]?.fifa && PO_KODZIE[x]?.konf === "CONCACAF").slice(0, n);
}
function utworzGoldCup(c: Ctx, rok: number, start: string): Edycja {
  const r = c.los(`gc${rok}`); const cnl = c.sw.edycje[`cnl${rok}`];
  // 2027: zwycięzcy ćwierćfinałów ligi A, zwycięzcy grup ligi B, zwycięzcy eliminacji i zaproszona Arabia Saudyjska (rzeczywista kwalifikacja)
  const real27 = rok === 2027 ? [...(cnl?.awans ?? []), ...(c.sw.edycje.cnlb2027?.awans ?? []), ...(c.sw.edycje.elgc2027?.awans ?? []), "KSA"] : [];
  // od 2029: Liga Narodów CONCACAF jako eliminacje (eliminacje.ts) — gospodarze z generatora gospodarzy z awansem z urzędu
  const gosp = rok === 2027 ? ["USA"] : autoG(c, "gc", rok);
  const zast = () => [...gosp, ...real27, ...(cnl?.awans ?? []), ...wgSily(c, "CONCACAF", 16, r, [...gosp, ...real27, ...(cnl?.awans ?? [])], 60)];
  const ucz = (rok === 2027 ? zast() : zKw(c, `elgc${rok}`, zast)).filter((x, i, t) => t.indexOf(x) === i).slice(0, 16).sort((a, b) => pkt(c, b) - pkt(c, a));
  const e = nowaEdycja({ id: `gc${rok}`, def: "goldcup", nazwa: `Złoty Puchar CONCACAF ${rok}`, skrot: "Złoty Puchar", kat: "A", konf: "CONCACAF", rok, I: [35, 40], orient: rok > 2027,
    zasady: ["Od 2027: dwie grupy po 8 drużyn w czterech „pasmach” (po dwie z każdego koszyka); każdy gra jeden mecz z rywalem z każdego pasma (4 mecze).", "Cztery pierwsze drużyny grup → ćwierćfinały, półfinały, finał.",
      rok > 2027 ? `Kwalifikacja: Liga Narodów CONCACAF ${rok - 1}/${String(rok).slice(2)} (zwycięzcy i wicemistrzowie grup ligi A, zwycięzcy grup ligi B, trzecie drużyny ligi A); gospodarze z urzędu.` : rok === 2027 ? "Kwalifikacja: Liga Narodów CONCACAF 2026/27 (zwycięzcy ćwierćfinałów ligi A, zwycięzcy grup ligi B), 7 zwycięzców eliminacji (marzec 2027) i zaproszona Arabia Saudyjska. Sześć najlepszych drużyn CONCACAF zagra w Copa América 2028." : "Format jak 2027 (orientacyjnie).", "Waga FIFA: I = 35 / 40."],
    zrodla: zrodla("goldCup2027", "cnl") });
  e.gosp = gosp.length ? gosp : ["USA"]; e.par = { ko: [["ćwierćfinał", plus(start, 15)], ["półfinał", plus(start, 19)], ["finał", plus(start, 24)]], neutral: true, start };
  const pasma = koszyki(ucz, 4); const g: string[][] = [[], []];
  for (const p of pasma) { const t = r.tasuj(p); g[0].push(t[0], t[1]); g[1].push(t[2], t[3]); }
  g.forEach((d, i) => { const grupa: GrupaS = { n: LITERY[i], d, k: "b" }; e.grupy.push(grupa); grupa8(d).forEach((rd, k) => rd.forEach(([a, b]) => mecz(e, { d: plus(start, k * 3 + i), a, b, f: `Grupa ${grupa.n} — ${k + 1}. kolejka`, n: e.gosp!.includes(a) ? undefined : 1 }))); });
  return e;
}
function dalejGoldCup(c: Ctx, e: Edycja) {
  if (e.etap === "grupy") {
    const [A, B] = e.grupy.map((g) => tabela(g, e.mecze).map((x) => x.d));
    e.etap = "ko0"; const [, d] = e.par!.ko![0];
    [[A[0], B[3]], [B[1], A[2]], [B[0], A[3]], [A[1], B[2]]].forEach(([a, b], j) => mecz(e, { d: plus(d, j % 2), a, b, f: "ćwierćfinał", ko: 1, n: 1 }));
    return;
  }
  dalejKO(c, e);
}
function utworzFinalissima(c: Ctx, rok: number): Edycja | null {
  const eu = c.sw.edycje[`euro${rok - 1}`]?.mistrz, ca = c.sw.edycje[`copa${rok - 1}`]?.mistrz; if (!eu || !ca) return null;
  const e = nowaEdycja({ id: `finalissima${rok}`, def: "finalissima", nazwa: `Finalissima ${rok}`, skrot: "Finalissima", kat: "A", konf: "UEFA-CONMEBOL", rok, I: [10, 10], orient: true,
    zasady: ["Mecz mistrza Europy z mistrzem Ameryki Południowej (CONMEBOL–UEFA); edycja 2026 (Argentyna–Hiszpania) odwołana.", "Termin i miejsce orientacyjne (wolny dzień okna czerwcowego — jak Finalissima 2022, 1 czerwca; teren neutralny); w razie remisu — rzuty karne (bez dogrywki).", "Waga w rankingu — w grze jak mecz towarzyski w oknie (I = 10; FIFA nie publikuje osobnej wagi)."],
    zrodla: zrodla("finalissima") });
  const zaj = (k: string, d: string) => Object.values(c.sw.edycje).some((x) => x.kat === "A" && x.def !== "tow" && x.mecze.some((m) => (m.a === k || m.b === k) && Math.abs(zIso(m.d) - zIso(d)) <= 2));
  const dni = okna(rok).filter((o) => o.od > `${rok}-04-01` && o.od < `${rok}-07-01`).flatMap((o) => { const t: string[] = []; for (let x = o.od; x <= o.do; x = plus(x, 1)) t.push(x); return t; });
  const d = dni.find((x) => !zaj(eu, x) && !zaj(ca, x)) ?? dni[0];
  e.par = { bezDg: "wszystkie", neutral: true }; mecz(e, { d, a: eu, b: ca, f: "finał", ko: 1, n: 1 }); e.etap = "f"; return e;
}
