// SYMULATOR SEZONÓW — realizm wyników meczów (model wyniku: src/engine/modelWyniku).
// N sezonów na każdym szczeblu (Ekstraklasa → klasa C): pełne terminarze (mecz i rewanż), składy AI jak w sezon.ts,
// atut boiska z frekwencji, derby; mecze szybkim modelem kolejki (zagrajMecz) i/lub modelem meczu na żywo / 3D
// (zagrajMeczTla → krokMinuty — ten sam silnik, który gra obejrzany mecz). Raport vs realne normy polskich lig.
// Scenariusz „dominator”: w IV lidze jeden klub ~10 OVR silniejszy od reszty (przypadek Zenitu Łęczyce).
//   npx tsx scripts/model-wyniku/symulator.ts [--sezony 50] [--model szybki|zywy|oba] [--ziarno 1] [--poziomy 1,5,9]
//        [--zywe-sezony 6] [--dominator 10] [--json plik]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { autoSklad, zagrajMecz } from "../../src/engine/mecz";
import { formacjaAI } from "../../src/engine/sezon";
import { atutBoiska, jestDerby } from "../../src/engine/derby";
import { zagrajMeczTla } from "../../src/engine/silnikSymulacja";
import type { Nastawienie, StanGry } from "../../src/engine/types";
import { NORMY, type Norma } from "./normy";
import { przerwanieMeczu, SZCZEBLE } from "../../src/engine/modelWyniku";
import { poKolejceLigi } from "../../src/engine/generatorAwansowSpadkow/wydarzenia";
import type { Wynik } from "../../src/engine/types";

const A = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = A.indexOf(`--${n}`); return i >= 0 ? A[i + 1] : d; };
const SEZONY = Number(opt("sezony", "50")), ZIARNO = Number(opt("ziarno", "1")), MODEL = opt("model", "oba");
const ZYWE_SEZONY = Number(opt("zywe-sezony", String(Math.max(2, Math.round(SEZONY / 8)))));
const DOM_OVR = Number(opt("dominator", "10"));
const POZIOMY = opt("poziomy", "1,2,3,4,5,6,7,8,9").split(",").map(Number);
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };

export interface StatPoz {
  mecze: number; gole: number; dom: number; gosc: number; wd: number; rem: number; wg: number; zero: number; piecPlus: number; kw?: number;
  roznica4: number; dwucyfr: number; maxGoli: number; maxWynik: string; walk: number; rozk: Record<string, number>;
  mistrzPkt: number[]; mistrzGole: number[]; mistrzStr: number[]; mistrzMecze: number; maxPktMistrz: number; maxGoliMistrz: number;
  ostatniPkt: number[];
  dom_: { pkt: number[]; gz: number[]; gs: number[]; por: number[]; rem: number[]; mecze: number; maxWin: number[]; wysokie: number[] };
}
const nowy = (): StatPoz => ({ mecze: 0, gole: 0, dom: 0, gosc: 0, wd: 0, rem: 0, wg: 0, zero: 0, piecPlus: 0, roznica4: 0, dwucyfr: 0, maxGoli: 0, maxWynik: "", walk: 0, rozk: {},
  mistrzPkt: [], mistrzGole: [], mistrzStr: [], mistrzMecze: 0, maxPktMistrz: 0, maxGoliMistrz: 0, ostatniPkt: [], dom_: { pkt: [], gz: [], gs: [], por: [], rem: [], mecze: 0, maxWin: [], wysokie: [] } });

function izoluj(s: StanGry, ...kluby: string[]) {
  const kop = kluby.flatMap((k) => s.kluby[k].zawodnicy).map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => JSON.parse(JSON.stringify(z)));
  const kl = kluby.map((k) => JSON.parse(JSON.stringify(s.kluby[k])));
  return () => { for (const z of kop) s.zawodnicy[z.id] = z; for (const k of kl) s.kluby[k.id] = k; };
}
function nastawienieAI(s: StanGry, a: string, b: string): Nastawienie {
  const d = s.kluby[a].renoma - s.kluby[b].renoma; return d > 0.25 ? "ofensywne" : d < -0.25 ? "obronne" : "zrownowazone";
}
const ovrKlubu = (s: StanGry, k: string) => { const zs = s.kluby[k].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 14); return zs.reduce((a, z) => a + z.umiej, 0) / Math.max(1, zs.length); };

/** Jeden sezon jednej ligi; zwraca tabelę. */
function sezonLigi(s: StanGry, poziom: number, zywy: boolean, P: StatPoz, dominator?: string) {
  const l = s.ligi.find((x) => x.poziom === poziom); if (!l) return;
  const tab: Record<string, { pkt: number; gz: number; gs: number; w: number; r: number; p: number; m: number }> = {};
  for (const k of l.kluby) tab[k] = { pkt: 0, gz: 0, gs: 0, w: 0, r: 0, p: 0, m: 0 };
  let maxWinDom = 0, wysokieDom = 0;
  l.wyniki = [];
  l.terminarz.forEach((kol, r) => {
    const wyniki: Wynik[] = [];
    for (const [d, g] of kol) {
      const przywroc = izoluj(s, d, g);
      const dD = { klubId: d, sklad: autoSklad(s, d, formacjaAI(d)), formacja: formacjaAI(d), nastawienie: nastawienieAI(s, d, g) };
      const dG = { klubId: g, sklad: autoSklad(s, g, formacjaAI(g)), formacja: formacjaAI(g), nastawienie: nastawienieAI(s, g, d) };
      const derby = !!jestDerby(s, d, g);
      const fill = Math.min(1, 0.35 + Math.random() * 0.5 + (derby ? 0.3 : 0));
      const atut = atutBoiska(fill * 1000, 1000, derby);
      const w = zywy ? zagrajMeczTla(s, dD, dG, { domAtut: atut, derby }) : zagrajMecz(s, dD, dG, false, { domAtut: atut, derby });
      przywroc();
      const prz = przerwanieMeczu(poziom, w.gd, w.gg); // to samo co hak w sezon.ts (mecze tła)
      wyniki.push(prz ? { dom: d, gosc: g, gd: prz.gd, gg: prz.gg, walkower: true } : { dom: d, gosc: g, gd: w.gd, gg: w.gg });
    }
    l.wyniki[r] = wyniki;
    poKolejceLigi(s, l, r); // walkowery i skreślenia klas A–C (generatorAwansowSpadkow) — jak w grze
    for (const w of l.wyniki[r]) {
      if (w.anulowany) continue;
      const { dom: d, gosc: g, gd, gg } = w, walk = !!w.walkower;
      P.mecze++; P.gole += gd + gg; P.kw = (P.kw ?? 0) + (gd + gg) ** 2; P.dom += gd; P.gosc += gg; if (walk) P.walk++;
      if (gd > gg) P.wd++; else if (gd === gg) P.rem++; else P.wg++;
      if (gd + gg === 0) P.zero++; if (gd + gg >= 5) P.piecPlus++; if (Math.abs(gd - gg) >= 4) P.roznica4++; if (Math.max(gd, gg) >= 10) P.dwucyfr++;
      if (gd + gg > P.maxGoli) { P.maxGoli = gd + gg; P.maxWynik = `${gd}:${gg}`; }
      const k = `${Math.min(gd, 6)}:${Math.min(gg, 6)}`; P.rozk[k] = (P.rozk[k] ?? 0) + 1;
      const T = (id: string, z: number, s_: number) => { const t = tab[id]; t.m++; t.gz += z; t.gs += s_; if (z > s_) { t.w++; t.pkt += 3; } else if (z === s_) { t.r++; t.pkt++; } else t.p++; };
      T(d, gd, gg); T(g, gg, gd);
      if (dominator && (d === dominator || g === dominator)) { const z = d === dominator ? gd : gg, st = d === dominator ? gg : gd; maxWinDom = Math.max(maxWinDom, z - st); if (z - st >= 5) wysokieDom++; }
    }
  });
  const t = Object.entries(tab).sort((a, b) => b[1].pkt - a[1].pkt || (b[1].gz - b[1].gs) - (a[1].gz - a[1].gs));
  const [, m] = t[0];
  P.mistrzPkt.push(m.pkt); P.mistrzGole.push(m.gz); P.mistrzStr.push(m.gs); P.mistrzMecze = m.m;
  P.maxPktMistrz = Math.max(P.maxPktMistrz, m.pkt); P.maxGoliMistrz = Math.max(P.maxGoliMistrz, m.gz);
  P.ostatniPkt.push(t[t.length - 1][1].pkt);
  if (dominator) { const x = tab[dominator]; P.dom_.pkt.push(x.pkt); P.dom_.gz.push(x.gz); P.dom_.gs.push(x.gs); P.dom_.por.push(x.p); P.dom_.rem.push(x.r); P.dom_.mecze = x.m; P.dom_.maxWin.push(maxWinDom); P.dom_.wysokie.push(wysokieDom); }
}

/** Klub IV ligi „pompowany” do średniej ligi + DOM_OVR (pierwsza czternastka). */
function zrobDominatora(s: StanGry): string | undefined {
  const l = s.ligi.find((x) => x.poziom === 5); if (!l || DOM_OVR <= 0) return undefined;
  const k = l.kluby[3];
  const sr = l.kluby.filter((x) => x !== k).reduce((a, x) => a + ovrKlubu(s, x), 0) / (l.kluby.length - 1);
  const delta = sr + DOM_OVR - ovrKlubu(s, k);
  for (const id of s.kluby[k].zawodnicy) { const z = s.zawodnicy[id]; z.umiej = Math.max(1, Math.min(99, z.umiej + delta)); z.potencjal = Math.max(z.potencjal, z.umiej); }
  return k;
}

const sr = (t: number[]) => t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0;
const pc = (a: number, b: number) => 100 * a / Math.max(1, b);
const f1 = (x: number) => x.toFixed(1).replace(".", ","), f2 = (x: number) => x.toFixed(2).replace(".", ",");
function ocena(w: number, n?: Norma) { if (!n) return ""; return w < n.min ? " ▼" : w > n.max ? " ▲" : " ✓"; }

export function symuluj(zywy: boolean, sezony: number) {
  const W: Record<number, StatPoz> = {}; for (const p of POZIOMY) W[p] = nowy();
  const t0 = performance.now();
  for (let sz = 0; sz < sezony; sz++) {
    ustawZiarno(ZIARNO * 1000 + sz);
    const s = cisza(() => nowaGra("Symulator"));
    // klub gracza-widmo (poza ligami): wszystkie badane mecze są meczami AI–AI, jak mecze tła u gracza
    const wz = s.kluby[s.ligi[s.ligi.length - 1].kluby[0]];
    s.kluby.__brak__ = { ...JSON.parse(JSON.stringify(wz)), id: "__brak__", nazwa: "Widmo", zawodnicy: [] };
    s.mojKlub = "__brak__";
    const dom = zrobDominatora(s);
    for (const p of POZIOMY) cisza(() => sezonLigi(s, p, zywy, W[p], p === 5 ? dom : undefined));
  }
  return { W, ms: performance.now() - t0 };
}

export function raport(nazwa: string, R: ReturnType<typeof symuluj>, sezony: number) {
  console.log(`\n══ Model: ${nazwa} — ${sezony} sezonów, ${(R.ms / 1000).toFixed(0)} s ══`);
  console.log("poz | gole/m (norma)     | gosp W/R/P %      | 0:0 % | 5+ % | ±4+ % | war/śr | gosp:gość | 10+ | mistrz pkt/m (max) | mistrz gole (max) / str | ostatni pkt/m | najczęstsze");
  for (const p of POZIOMY) {
    const P = R.W[p], N = NORMY[p]; if (!P.mecze) continue;
    const g = P.gole / P.mecze, wd = pc(P.wd, P.mecze), rm = pc(P.rem, P.mecze), mp = sr(P.mistrzPkt) / Math.max(1, P.mistrzMecze);
    const top = Object.entries(P.rozk).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${f1(pc(v, P.mecze))}`).join(", ");
    console.log(`${p}   | ${f2(g)}${ocena(g, N.gole)} (${f1(N.gole.min)}–${f1(N.gole.max)}) | ${f1(wd)}${ocena(wd, N.gosp)}/${f1(rm)}${ocena(rm, N.remisy)}/${f1(pc(P.wg, P.mecze))} | ${f1(pc(P.zero, P.mecze))}${N.zero ? ocena(pc(P.zero, P.mecze), N.zero) : ""} | ${f1(pc(P.piecPlus, P.mecze))}${ocena(pc(P.piecPlus, P.mecze), N.piecPlus)} | ${f1(pc(P.roznica4, P.mecze))} | ${f2(((P.kw ?? 0) / P.mecze - g * g) / Math.max(0.01, g))} | ${f2(P.dom / Math.max(1, P.gosc))}${N.gospGosc ? ocena(P.dom / Math.max(1, P.gosc), N.gospGosc) : ""} | ${P.dwucyfr} | ${f2(mp)}${ocena(mp, N.mistrzPktM)} (${P.maxPktMistrz}/${P.mistrzMecze * 3}) | ${f1(sr(P.mistrzGole))} (${P.maxGoliMistrz}) / ${f1(sr(P.mistrzStr))} | ${f2(sr(P.ostatniPkt) / Math.max(1, P.mistrzMecze))} | ${top}  [max ${P.maxWynik}, walk. ${P.walk}]`);
  }
  const D = R.W[5]?.dom_;
  if (D?.pkt.length) console.log(`\nDOMINATOR IV ligi (+${DOM_OVR} OVR, ${D.mecze} meczów): pkt ${f1(sr(D.pkt))} (min ${Math.min(...D.pkt)}, max ${Math.max(...D.pkt)}) | gole ${f1(sr(D.gz))} (max ${Math.max(...D.gz)}) – str ${f1(sr(D.gs))} (min ${Math.min(...D.gs)}) | porażki ${f1(sr(D.por))} remisy ${f1(sr(D.rem))} | najwyższe zwycięstwo śr. ${f1(sr(D.maxWin))} (max ${Math.max(...D.maxWin)}) | wygrane różnicą 5+: ${f1(sr(D.wysokie))}/sezon` +
    `\n   norma: gole 80–110, stracone 20–35, porażki+remisy ≥ 4, wygrane 5+ różnicą ≤ ~3/sezon, brak dwucyfrowych`);
  return R;
}

/** Puchary z różnicą klas (szybki model, jak puchar.ts): gospodarzem słabszy, parametry ze średniego szczebla. */
export function puchary(n = 300) {
  const pary: [number, number, string][] = [[9, 1, "klasa C – Ekstraklasa"], [8, 4, "klasa B – III liga"], [7, 5, "klasa A – IV liga"], [9, 6, "klasa C – okręgówka"], [5, 3, "IV liga – 2. Liga"]];
  console.log(`\n══ Puchary (szybki model, ${n} meczów na parę szczebli; gospodarz = słabszy) ══`);
  for (const [pa, pb, nazwa] of pary) {
    let gole = 0, sens = 0, rem = 0, dwu = 0, maxR = 0, max = ""; const rozk: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      if (i % 50 === 0) ustawZiarno(ZIARNO * 7919 + pa * 100 + pb * 10 + i);
      const s = cisza(() => nowaGra("Puchar"));
      const wz = s.kluby[s.ligi[s.ligi.length - 1].kluby[0]];
      s.kluby.__brak__ = { ...JSON.parse(JSON.stringify(wz)), id: "__brak__", nazwa: "Widmo", zawodnicy: [] }; s.mojKlub = "__brak__";
      for (let j = 0; j < 50 && i < n; j++, i++) {
        const la = s.ligi[pa - 1], lb = s.ligi[pb - 1];
        const d = la.kluby[j % la.kluby.length], g = lb.kluby[(j * 7) % lb.kluby.length];
        const przywroc = izoluj(s, d, g);
        const w = cisza(() => zagrajMecz(s, { klubId: d, sklad: autoSklad(s, d, formacjaAI(d)), formacja: formacjaAI(d), nastawienie: "obronne" }, { klubId: g, sklad: autoSklad(s, g, formacjaAI(g)), formacja: formacjaAI(g), nastawienie: "ofensywne" }, false, { domAtut: 1.12, puchar: pb <= 4 ? "polski" : "woj" }));
        przywroc();
        gole += w.gd + w.gg; if (w.gd > w.gg) sens++; else if (w.gd === w.gg) rem++; if (Math.max(w.gd, w.gg) >= 10) dwu++;
        if (w.gg - w.gd > maxR) { maxR = w.gg - w.gd; max = `${w.gd}:${w.gg}`; }
        const k = `${Math.min(w.gd, 9)}:${Math.min(w.gg, 9)}`; rozk[k] = (rozk[k] ?? 0) + 1;
      }
      i--;
    }
    const top = Object.entries(rozk).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} ${f1(pc(v, n))}`).join(", ");
    console.log(`${nazwa.padEnd(24)} gole ${f2(gole / n)} | niespodzianka (wygrana słabszego) ${f1(pc(sens, n))}% | remis po 90' ${f1(pc(rem, n))}% | dwucyfrowe ${f1(pc(dwu, n))}% | najwyższy ${max} | ${top}`);
  }
}

// --param '{"5":{"baza":1.5}}' — próbne parametry szczebli (kalibracja bez edycji modułu)
{ const pr = opt("param", ""); if (pr) for (const [k, v] of Object.entries(JSON.parse(pr) as Record<string, object>)) Object.assign(SZCZEBLE[Number(k) - 1], v); }
if (require.main === module) {
  const json: Record<string, unknown> = {};
  if (MODEL === "szybki" || MODEL === "oba") json.szybki = raport("szybki (kolejka — zagrajMecz)", symuluj(false, SEZONY), SEZONY).W;
  if (MODEL === "zywy" || MODEL === "oba") { const n = MODEL === "zywy" ? SEZONY : ZYWE_SEZONY; json.zywy = raport("na żywo / 3D (krokMinuty)", symuluj(true, n), n).W; }
  if (!A.includes("--bez-pucharow")) puchary(Number(opt("puchar-mecze", "300")));
  const pl = opt("json", ""); if (pl) require("node:fs").writeFileSync(pl, JSON.stringify(json));
}
