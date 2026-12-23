// Zgłoszenie zawodników do rozgrywek UEFA (Regulamin LM 2026/27, art. 31 — zrodla REG_LM): Lista A — maks. 25 zawodników,
// w tym min. 8 „szkolonych lokalnie” (w tym maks. 4 „szkolonych w federacji”; miejsc dla nich nie można zająć innymi —
// bez nich lista A ma odpowiednio mniej miejsc), min. 2 bramkarzy; Lista B — zawodnicy urodzeni 1.01.(rok−21) lub później
// (2026/27: od 1.01.2005) i od 15. urodzin 2 lata nieprzerwanie w klubie (art. 31.12), bez limitu. Terminy zgłoszeń 2026/27: 2.07 (I runda), 16.07 (II), 30.07 (III), 13.08 (play-off),
// 2.09 (faza ligowa), zimowe okno — 3.02 (faza pucharowa, maks. 3 nowe nazwiska). W grze: lista ustawiana automatycznie
// przez asystenta w każdym terminie (najlepsi dostępni), bez zgłoszenia zawodnik nie może zagrać w meczu UEFA.
import type { StanGry, Zawodnik } from "../types";
import { przesunDate } from "./terminy";
import { inicjalINazwisko } from "../odmiana";
import { odm } from "../losuj";
import { limitListyA } from "../ksiegaFinansow/uefaKosztyKadry";

export const TERMINY_ZGLOSZEN_2026 = ["2026-07-02", "2026-07-16", "2026-07-30", "2026-08-13", "2026-09-02", "2027-02-03"];
export const terminyZgloszen = (rok: number) => TERMINY_ZGLOSZEN_2026.map((d) => przesunDate(d, rok));

export interface KadraUefa { A: string[]; B: string[]; data: string; uwagi: string[]; klubowo: number; federacyjnie: number }

const rokUr = (z: Zawodnik, rokSezonu: number): number => {
  const m = z.dataUr?.match(/(\d{4})$/); return m ? Number(m[1]) : rokSezonu - z.wiek;
};
/** 2.1.20 P105 — art. 31.06–31.07: sezony zarejestrowania między 15. a 21. rokiem życia (bez względu na obywatelstwo):
 *  „szkolony w klubie” — min. 3 pełne sezony w obecnym klubie, „szkolony w federacji” — min. 3 sezony w klubach tej samej
 *  federacji (kluby polskiej piramidy świata gry). Z historii kariery; brak historii — wychowanek klubu = szkolony w klubie. */
export function sezonyWWieku15do21(s: StanGry, z: Zawodnik, pasuje: (klub: string) => boolean): number {
  let n = 0; const ur = s.sezon - z.wiek; // sezon, w którym kończył 0 lat (przybliżenie gry)
  for (const e of z.kariera ?? []) {
    if (!e?.klub || !pasuje(e.klub)) continue;
    const od = Math.max(e.od, ur + 15), doS = Math.min(e.do ?? s.sezon, ur + 21, s.sezon);
    if (doS >= od) n += doS - od + (e.do == null && doS === s.sezon ? 0 : 1); // bieżący sezon niepełny
  }
  return n;
}
export function szkolenie(z: Zawodnik, nazwaKlubu: string, s?: StanGry): "klub" | "federacja" | null {
  if (s && z.kariera?.length) {
    const pl = polskieKluby(s);
    if (sezonyWWieku15do21(s, z, (k) => k === nazwaKlubu) >= 3) return "klub";
    if (sezonyWWieku15do21(s, z, (k) => pl.has(k)) >= 3) return "federacja";
    return z.wychowanek === nazwaKlubu && !z.kariera.some((e) => e.klub && e.klub !== nazwaKlubu) ? "klub" : null;
  }
  if (z.wychowanek && z.wychowanek === nazwaKlubu) return "klub";
  return null;
}
let _pl: { n: number; set: Set<string> } | null = null;
function polskieKluby(s: StanGry): Set<string> {
  const n = Object.keys(s.kluby).length; if (_pl && _pl.n === n) return _pl.set;
  _pl = { n, set: new Set(Object.values(s.kluby).filter((k) => !(k as { goscUefa?: number }).goscUefa).map((k) => k.nazwa)) }; return _pl.set;
}
/** Art. 31.12: lista B — urodzony 1.01.(rok−21) lub później i od 15. urodzin uprawniony do gry w klubie przez nieprzerwane 2 lata
 *  (obecny okres w klubie od sezonu `od`, liczony od 15. roku życia). */
export function mozeNaListeB(s: StanGry, z: Zawodnik, nazwaKlubu: string, rok: number): boolean {
  if (rokUr(z, rok) < rok - 21) return false;
  const e = [...(z.kariera ?? [])].reverse().find((x) => x.klub === nazwaKlubu && x.do == null && !x.wypozyczenie);
  if (!e) return !z.kariera?.length && z.wychowanek === nazwaKlubu; // brak historii — wychowanek
  const ur = s.sezon - z.wiek;
  return s.sezon - Math.max(e.od, ur + 15) >= 2;
}
/** Automatyczne zgłoszenie (asystent): najlepsi wg umiejętności z zachowaniem kwot UEFA. Każdy polski klub w pucharach
 *  (gracz i AI) — ta sama funkcja. `poprz` — zgłoszenie z jesieni: w przerwie zimowej maks. 3 nowe nazwiska na liście A (art. 32.01). */
export function zglosKadre(s: StanGry, klubId: string, rok: number, data: string, poprz?: KadraUefa): KadraUefa {
  const k = s.kluby[klubId]; const uwagi: string[] = [];
  const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const B = zaw.filter((z) => mozeNaListeB(s, z, k.nazwa, rok));
  let doA = zaw.filter((z) => !B.includes(z));
  const zima = data === terminyZgloszen(rok)[5];
  if (zima && poprz) { // art. 32.01: po fazie ligowej maks. 3 nowych zawodników
    const byli = new Set([...poprz.A, ...poprz.B]); let nowi = 0;
    doA = doA.filter((z) => byli.has(z.id) || (nowi < 3 && ++nowi > 0));
  }
  const sz = new Map(doA.map((z) => [z.id, szkolenie(z, k.nazwa, s)] as const));
  const lok = doA.filter((z) => sz.get(z.id));
  const klub = lok.filter((z) => sz.get(z.id) === "klub"), fed = lok.filter((z) => sz.get(z.id) === "federacja");
  const lokWybrani = [...klub.slice(0, 8)];
  for (const z of fed) { if (lokWybrani.length >= 8) break; if (lokWybrani.filter((x) => sz.get(x.id) === "federacja").length < 4) lokWybrani.push(z); }
  const miejscaInni = 17; // 25 − 8 miejsc zarezerwowanych dla szkolonych lokalnie (art. 31.04, 31.08)
  const inni = doA.filter((z) => !lokWybrani.includes(z)).slice(0, miejscaInni);
  let A = [...inni, ...lokWybrani];
  // min. 2 bramkarzy na liście A (jeśli są w kadrze)
  const br = A.filter((z) => z.poz === "BR").length;
  if (br < 2) { const zapas = doA.filter((z) => z.poz === "BR" && !A.includes(z)).slice(0, 2 - br); for (const z of zapas) { const i = A.findIndex((x) => x.poz !== "BR" && !lokWybrani.includes(x)); if (i >= 0) A.splice(i, 1, z); else A.push(z); } }
  A = A.slice(0, limitListyA(s, klubId)); // 25; po istotnym naruszeniu wskaźnika kosztów kadry UEFA — mniej (ksiegaFinansow)
  if (lokWybrani.length < 8) uwagi.push(`Za mało zawodników szkolonych lokalnie (${lokWybrani.length}/8) — lista A ma tylko ${odm(A.length, "miejsce", "miejsca", "miejsc")}.`);
  if (A.filter((z) => z.poz === "BR").length + B.filter((z) => z.poz === "BR").length < 3) uwagi.push("Mniej niż 3 bramkarzy na listach A i B (art. 31.13).");
  const poza = doA.filter((z) => !A.includes(z));
  if (poza.length) uwagi.push(`Poza listą A (nie mogą grać w meczach UEFA): ${poza.slice(0, 6).map((z) => inicjalINazwisko(z)).join(", ")}${poza.length > 6 ? ` i ${poza.length - 6} innych` : ""}.`);
  const wypadli = zaw.filter((z) => !A.includes(z) && !B.includes(z) && !doA.includes(z));
  if (wypadli.length) uwagi.push(`Limit 3 nowych nazwisk zimą — poza zgłoszeniem: ${wypadli.slice(0, 4).map((z) => inicjalINazwisko(z)).join(", ")}${wypadli.length > 4 ? "…" : ""}.`);
  return { A: A.map((z) => z.id), B: B.map((z) => z.id), data, uwagi, klubowo: lokWybrani.filter((z) => sz.get(z.id) === "klub").length, federacyjnie: lokWybrani.filter((z) => sz.get(z.id) === "federacja").length };
}
/** Czy zawodnik jest zgłoszony do rozgrywek UEFA (lista A lub B). */
export const zgloszony = (kd: KadraUefa | undefined, id: string) => !kd || kd.A.includes(id) || kd.B.includes(id);
