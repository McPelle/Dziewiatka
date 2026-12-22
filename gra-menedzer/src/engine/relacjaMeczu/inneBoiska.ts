// P51 — mecze innych drużyn z relacją na żywo („wyniki z innych boisk”) i tabela na żywo, gdy kolejka jest rozgrywana
// jednocześnie. Źródła (KROK 0): regulaminy rozgrywek ZPN 2026/27 (np. Podkarpacki ZPN pkt 13, Kujawsko-Pomorski ZPN,
// Regulamin Rozgrywek „RRM”): organ prowadzący rozgrywki wyznacza obligatoryjny termin ostatniej kolejki sezonu, a w
// uzasadnionych przypadkach — dwóch ostatnich kolejek (w grze: komunikat realia5 #29 o dwóch ostatnich kolejkach ZPN).
// Szczebel centralny: Regulamin 1., 2. i 3. Ligi 2026/27 art. 16 ust. 3 — DRK PZPN może wyznaczyć obligatoryjny termin;
// jednoczesną ostatnią kolejkę przyjęto w grze (pewne: false — przepisu o jednym terminie nie znaleziono).
// Jak liczone: przed kolejką (w obu torach — mecz oglądany i symulowany) mecze ligi gracza w tej kolejce są rozgrywane raz
// tym samym silnikiem meczu na żywo (tryb tła, ziarno meczu P43) na kopiach zawodników obu klubów; gracz widzi ich gole
// minuta po minucie, a kolejka rozlicza dokładnie te mecze (wynikInnegoBoiska) — to, co widać, jest wynikiem kolejki.
import type { Liga, StanGry, Wynik } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../meczNaZywo";
import { meczZeScenariusza } from "../mecz";
import { trybTla } from "../silnikSymulacja/hakTla";
import { jestDerby } from "../derby";
import { tabelaLigi } from "../swiat";
import { hash32, ziarnoLosuMeczu, zLosem } from "../statystykiMeczu/los";
import { ustawHakInnychBoisk, type DruzynaKolejki } from "./hakInneBoiska";

export const JEDNOCZESNE = { zpnOstatnie: 2, centralneOstatnie: 1, pewneCentralne: false } as const;

/** Czy kolejka `r` ligi jest rozgrywana jednocześnie (jeden termin dla wszystkich meczów). */
let WYMUS = false;
/** Testy i laboratorium: każda kolejka traktowana jak jednoczesna. */
export function wymusJednoczesne(t: boolean) { WYMUS = t; }
export function kolejkaJednoczesna(liga: Liga, r: number): boolean {
  if (WYMUS) return true;
  const n = liga.terminarz.length; if (!n) return false;
  return r >= n - (liga.poziom >= 5 ? JEDNOCZESNE.zpnOstatnie : JEDNOCZESNE.centralneOstatnie);
}

interface Podglad { m: MeczLive; zaw: Record<string, unknown>; kluby: Record<string, unknown>; uzyty?: boolean }
const STAN = new WeakMap<StanGry, { znak: string; mecze: Map<string, Podglad> }>();
const mojaLiga = (s: StanGry) => s.ligi.find((l) => l.kluby.includes(s.mojKlub));

function przygotuj(s: StanGry, druz: DruzynaKolejki) {
  const liga = mojaLiga(s); const r = s.kolejka; if (!liga || r >= liga.terminarz.length) return;
  const znak = `${s.sezon}|${r}`;
  const st = STAN.get(s); if (st?.znak === znak) return;
  const mecze = new Map<string, Podglad>(); STAN.set(s, { znak, mecze });
  if (!kolejkaJednoczesna(liga, r) || trybTla(s) === "szybki") return;
  for (const [a, b] of liga.terminarz[r] ?? []) {
    if (a === s.mojKlub || b === s.mojKlub || !s.kluby[a] || !s.kluby[b]) continue;
    // skład z własnym ziarnem pary (nie rusza losowania świata — ten sam skład przed meczem gracza i na starcie kolejki)
    const [dD, dG] = zLosem({ v: hash32(`inne-boiska|${ziarnoLosuMeczu(s, a, b)}`) }, () => [druz(s, a, b), druz(s, b, a)]);
    if (dD.sklad.length < 7 || dG.sklad.length < 7) continue; // braki kadrowe — reguły walkowera w zwykłym trybie kolejki
    // kopie zawodników i klubów: podgląd nie zmienia świata, dopóki kolejka nie rozliczy meczu
    const zaw: Record<string, unknown> = {}; const kluby: Record<string, unknown> = {};
    for (const kid of [a, b]) { kluby[kid] = structuredClone(s.kluby[kid]); for (const id of s.kluby[kid].zawodnicy) if (s.zawodnicy[id]) zaw[id] = structuredClone(s.zawodnicy[id]); }
    const s2 = { ...s, zawodnicy: { ...s.zawodnicy, ...zaw }, kluby: { ...s.kluby, ...kluby } } as StanGry;
    try {
      const m = rozpocznijMeczNaZywo(s2, a, b, { tlo: true, dom: dD, gosc: dG, derby: !!jestDerby(s, a, b) });
      dograjDoKonca(s2, m);
      mecze.set(`${a}|${b}`, { m, zaw, kluby });
    } catch { /* mecz zostaje w zwykłym trybie kolejki */ }
  }
}

function wynik(s: StanGry, dom: string, gosc: string): Wynik | null {
  const p = STAN.get(s)?.mecze.get(`${dom}|${gosc}`); if (!p || p.uzyty) return null;
  p.uzyty = true;
  for (const [id, z] of Object.entries(p.zaw)) if (s.zawodnicy[id]) Object.assign(s.zawodnicy[id], z);
  for (const [id, k] of Object.entries(p.kluby)) if (s.kluby[id]) Object.assign(s.kluby[id], k);
  return meczZeScenariusza(s, p.m);
}
ustawHakInnychBoisk({ przygotuj, wynik });

export interface InneBoisko { dom: string; gosc: string; gd: number; gg: number; gole: { min: number; klubId: string; strzelec: string }[]; koniec: boolean }
/** Stan innych boisk w minucie meczu gracza (połowa i minuta jak w meczu gracza). */
export function inneBoiska(s: StanGry, min: number, polowa: number): InneBoisko[] {
  const st = STAN.get(s); if (!st || st.znak !== `${s.sezon}|${s.kolejka}`) return [];
  const out: InneBoisko[] = [];
  for (const [k, p] of st.mecze) {
    const [dom, gosc] = k.split("|");
    // stan meczu w tej samej połowie i minucie — z zapisu minut podglądu (powtorka: [minuta, połowa, gd, gg, …])
    let gd = 0, gg = 0, koniec = false;
    const log = p.m.powt?.minuty ?? [];
    for (const w of log) { if (w[1] < polowa || (w[1] === polowa && w[0] <= min)) { gd = w[2]; gg = w[3]; } else break; }
    if (polowa > (log[log.length - 1]?.[1] ?? 2) || (log.length && polowa === log[log.length - 1][1] && min >= log[log.length - 1][0])) { gd = p.m.gd; gg = p.m.gg; koniec = true; }
    const gole = p.m.gole.slice(0, gd + gg).map((g) => ({ min: g.min, klubId: g.klubId, strzelec: g.strzelec }));
    out.push({ dom, gosc, gd, gg, gole, koniec });
  }
  return out;
}
/** Wynik końcowy podglądu (test: to samo, co rozliczy kolejka). */
export const koncoweInnychBoisk = (s: StanGry) => [...(STAN.get(s)?.mecze ?? new Map<string, Podglad>()).entries()].map(([k, p]) => [k, p.m.gd, p.m.gg] as [string, number, number]);

export interface WierszTabeliKolejki { klubId: string; poz: number; zmiana: number; m: number; pkt: number; bramki: string; gra: boolean }
/** Tabela na żywo z wszystkimi meczami kolejki: tabela przed kolejką + mecz gracza + inne boiska w tej minucie. */
export function tabelaNaZywoKolejki(s: StanGry, mecz: { dom: string; gosc: string; gd: number; gg: number }, inne: InneBoisko[]): WierszTabeliKolejki[] {
  const liga = mojaLiga(s); if (!liga) return [];
  const przed = tabelaLigi(s, liga); const pozPrzed = new Map(przed.map((w, i) => [w.klubId, i + 1]));
  const wyniki = [mecz, ...inne];
  const teraz = przed.map((w) => {
    const x = wyniki.find((q) => q.dom === w.klubId || q.gosc === w.klubId); if (!x) return { ...w, gra: false };
    const dom = x.dom === w.klubId, za = dom ? x.gd : x.gg, pr = dom ? x.gg : x.gd;
    return { ...w, m: w.m + 1, bz: w.bz + za, bs: w.bs + pr, pkt: w.pkt + (za > pr ? 3 : za === pr ? 1 : 0), gra: true };
  }).sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz);
  return teraz.map((w, i) => ({ klubId: w.klubId, poz: i + 1, zmiana: (pozPrzed.get(w.klubId) ?? i + 1) - (i + 1), m: w.m, pkt: w.pkt, bramki: `${w.bz}:${w.bs}`, gra: w.gra }));
}
/** UI: przygotowanie przed meczem gracza (ta sama funkcja, co w kolejce). */
export const przygotujPrzedMeczem = (s: StanGry, druz: DruzynaKolejki) => przygotuj(s, druz);
