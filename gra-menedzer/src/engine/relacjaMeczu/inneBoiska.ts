// P51 — mecze innych drużyn z relacją na żywo („wyniki z innych boisk”) i tabela na żywo, gdy kolejka jest rozgrywana
// jednocześnie. Źródła (KROK 0): regulaminy rozgrywek ZPN 2026/27 (np. Podkarpacki ZPN pkt 13, Kujawsko-Pomorski ZPN,
// Regulamin Rozgrywek „RRM”): organ prowadzący rozgrywki wyznacza obligatoryjny termin ostatniej kolejki sezonu, a w
// uzasadnionych przypadkach — dwóch ostatnich kolejek (w grze: komunikat realia5 #29 o dwóch ostatnich kolejkach ZPN).
// Szczebel centralny: Regulamin 1., 2. i 3. Ligi 2026/27 art. 16 ust. 3 — DRK PZPN może wyznaczyć obligatoryjny termin;
// jednoczesną ostatnią kolejkę przyjęto w grze (pewne: false — przepisu o jednym terminie nie znaleziono).
// Jak liczone (2.1.23, „jeden organizm”): w KAŻDEJ kolejce ligi gracza (nie tylko jednoczesnej) jej mecze bez klubu gracza
// są rozgrywane raz, na początku dnia meczowego (dzien.ts) albo na starcie meczu oglądanego na żywo — co nastąpi pierwsze —
// tym samym silnikiem meczu na żywo (tryb tła), z tym samym wejściem, co pętla kolejki (sezon.ts: przygotowanie kolejki,
// skład i widownia → atut boiska z frekwencji), losowanym z ziarna pary; kolejka rozlicza dokładnie te mecze. Jednoczesność
// zmienia więc tylko to, czy gracz widzi te mecze na żywo — wyniki są te same, co w zwykłej kolejce.
import type { Liga, StanGry, Wynik } from "../types";
import type { MeczLive } from "../meczNaZywo";
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../meczNaZywo";
import { meczZeScenariusza } from "../mecz";
import { trybTla } from "../silnikSymulacja/hakTla";
import { tabelaLigi } from "../swiat";
import { losPary } from "./hakInneBoiska";
import "./losPary";
import "../silnikSymulacja"; // rejestracja meczów tła modelem meczu na żywo (ten sam model, co kolejka)
import { hash32, ziarnoLosuMeczu, zLosem } from "../statystykiMeczu/los";
import { ustawHakInnychBoisk, wejscieKolejki, type WejscieMeczuTla } from "./hakInneBoiska";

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

interface Podglad { m: MeczLive; odcisk: string; atut: number; los: number; atutKolejki?: number; zmiany: { zaw: Record<string, Record<string, unknown>>; kluby: Record<string, Record<string, unknown>> }; uzyty?: boolean }
const STAN = new WeakMap<StanGry, { znak: string; mecze: Map<string, Podglad>; pominiete: number; rezerwy: [string, string][]; jednoczesna: boolean }>();
const mojaLiga = (s: StanGry) => s.ligi.find((l) => l.kluby.includes(s.mojKlub));

/** Odcisk wejścia meczu tła: skład, atut boiska, derby i stan zawodników obu klubów (kolejka używa podglądu tylko przy
 *  identycznym odcisku — wtedy silnik z ziarnem meczu P43 daje ten sam mecz, co w zwykłej kolejce). */
function odciskWejscia(s: StanGry, a: string, b: string, w: WejscieMeczuTla): string {
  const zaw = [a, b].flatMap((kid) => (s.kluby[kid]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]));
  return JSON.stringify([w.dom, w.gosc, w.domAtut, w.derby, zaw]);
}
/** Pola obiektu zmienione przez silnik (tylko one wracają do świata — reszta zostaje, np. sankcje odbyte w kolejce). */
function zmienionePola(przed: Record<string, unknown>, po: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of new Set([...Object.keys(przed), ...Object.keys(po)])) if (JSON.stringify(przed[k]) !== JSON.stringify(po[k])) out[k] = po[k];
  return out;
}

function przygotuj(s: StanGry) {
  const W = wejscieKolejki(); const liga = mojaLiga(s); const r = s.kolejka; if (!W || !liga || r >= liga.terminarz.length) return;
  const znak = `${s.sezon}|${r}`;
  const st = STAN.get(s); if (st?.znak === znak) return;
  const mecze = new Map<string, Podglad>(); const rezerwy: [string, string][] = []; const jednoczesna = kolejkaJednoczesna(liga, r);
  STAN.set(s, { znak, mecze, pominiete: 0, rezerwy, jednoczesna });
  if (trybTla(s) === "szybki") return; // szybki model kolejki — mecze liczy pętla kolejki
  W.przedKolejka(s); // to samo przygotowanie kolejki (rezerwy, powołania, urazy), które zagrajKolejke zrobiłaby przed składami
  for (const [a, b] of liga.terminarz[r] ?? []) {
    if (a === s.mojKlub || b === s.mojKlub || !s.kluby[a] || !s.kluby[b]) continue;
    // drugi zespół klubu: jego skład zależy od składu pierwszego zespołu w tej samej kolejce (powołania z kadry, przepis PZPN)
    // — znany dopiero w kolejce, więc taki mecz nie ma relacji na żywo (wynik po kolejce)
    if (s.kluby[a].rezerwaDla || s.kluby[b].rezerwaDla) { rezerwy.push([a, b]); continue; }
    try {
      // to samo wejście, co w pętli kolejki (sezon.ts): widownia → atut boiska i składy, losowane z ziarna pary
      const wid = losPary(s, a, b, true, "widownia", () => W.widownia(s, liga, r, a, b, false));
      const derby = !!wid.derbyNazwa;
      const domAtut = W.atut(wid.widzowie, wid.kd.pojemnosc, derby) * wid.atutGosci;
      const [dD, dG] = losPary(s, a, b, true, "sklad", () => [W.druz(s, a, b), W.druz(s, b, a)]);
      if (dD.sklad.length < 7 || dG.sklad.length < 7) continue; // braki kadrowe — reguły walkowera w zwykłym trybie kolejki
      const wej: WejscieMeczuTla = { dom: dD, gosc: dG, domAtut, derby };
      const odcisk = odciskWejscia(s, a, b, wej);
      // kopie zawodników i klubów: podgląd nie zmienia świata, dopóki kolejka nie rozliczy meczu
      const zaw: Record<string, Record<string, unknown>> = {}; const kluby: Record<string, Record<string, unknown>> = {};
      for (const kid of [a, b]) { kluby[kid] = structuredClone(s.kluby[kid]) as never; for (const id of s.kluby[kid].zawodnicy) if (s.zawodnicy[id]) zaw[id] = structuredClone(s.zawodnicy[id]) as never; }
      const przedZ = structuredClone(zaw), przedK = structuredClone(kluby);
      const s2 = { ...s, zawodnicy: { ...s.zawodnicy, ...zaw }, kluby: { ...s.kluby, ...kluby } } as StanGry;
      // jak silnikSymulacja/meczTla (zagrajMeczTla): tryb tła, atut z widowni, derby
      // strumień losowania meczu z ziarna pary — ten sam, co w kolejce (sezon.ts: losPary „mecz”); rozliczenie go kontynuuje
      const los = { v: hash32(`mecz|${ziarnoLosuMeczu(s, a, b)}`) };
      const m = zLosem(los, () => { const mm = rozpocznijMeczNaZywo(s2, a, b, { tlo: true, dom: dD, gosc: dG, atut: domAtut, derby }); dograjDoKonca(s2, mm); return mm; });
      const zmiany = { zaw: {} as Record<string, Record<string, unknown>>, kluby: {} as Record<string, Record<string, unknown>> };
      for (const id of Object.keys(zaw)) zmiany.zaw[id] = zmienionePola(przedZ[id], zaw[id]);
      for (const id of Object.keys(kluby)) zmiany.kluby[id] = zmienionePola(przedK[id], kluby[id]);
      mecze.set(`${a}|${b}`, { m, odcisk, atut: domAtut, los: los.v, zmiany });
    } catch { /* mecz zostaje w zwykłym trybie kolejki */ }
  }
}

function wynik(s: StanGry, dom: string, gosc: string, wej: WejscieMeczuTla): Wynik | null {
  const st = STAN.get(s); const p = st?.mecze.get(`${dom}|${gosc}`); if (!st || !p || p.uzyty) return null;
  p.uzyty = true; p.atutKolejki = wej.domAtut;
  // inne wejście niż w podglądzie (np. kontuzja, powołanie między podglądem a kolejką) — zwykły tryb kolejki
  // diagnostyka: kolejka (po dniu meczowym) widzi inne wejście niż przed meczem — mecz i tak jest ten z podglądu (składy podane
  // przed pierwszym gwizdkiem), licznik służy testom
  if (odciskWejscia(s, dom, gosc, wej) !== p.odcisk) { st.pominiete++; }
  for (const [id, z] of Object.entries(p.zmiany.zaw)) if (s.zawodnicy[id]) Object.assign(s.zawodnicy[id], z);
  for (const [id, k] of Object.entries(p.zmiany.kluby)) if (s.kluby[id]) Object.assign(s.kluby[id], k);
  return zLosem({ v: p.los }, () => meczZeScenariusza(s, p.m));
}
/** Test/diagnostyka: ile meczów podglądu kolejka policzyła od nowa (inne wejście niż w podglądzie). */
/** Test: atut boiska podglądu i atut, z którym kolejka grała ten mecz. */
export const atutyInnychBoisk = (s: StanGry) => [...(STAN.get(s)?.mecze ?? new Map<string, Podglad>()).entries()].map(([k, p]) => [k, p.atut, p.atutKolejki] as [string, number, number | undefined]);
/** Mecze kolejki bez relacji na żywo (drugie zespoły klubów) — UI pokazuje je jako „wynik po kolejce”. */
export const bezRelacjiInnychBoisk = (s: StanGry): [string, string][] => { const st = STAN.get(s); return st && st.jednoczesna && st.znak === `${s.sezon}|${s.kolejka}` ? st.rezerwy : []; };
export const pominieteInnychBoisk = (s: StanGry) => STAN.get(s)?.pominiete ?? 0;
ustawHakInnychBoisk({ przygotuj, wynik });

export interface InneBoisko { dom: string; gosc: string; gd: number; gg: number; gole: { min: number; klubId: string; strzelec: string }[]; koniec: boolean }
/** Stan innych boisk w minucie meczu gracza (połowa i minuta jak w meczu gracza). */
export function inneBoiska(s: StanGry, min: number, polowa: number): InneBoisko[] {
  const st = STAN.get(s); if (!st || !st.jednoczesna || st.znak !== `${s.sezon}|${s.kolejka}`) return [];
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
export const przygotujPrzedMeczem = (s: StanGry) => przygotuj(s);
