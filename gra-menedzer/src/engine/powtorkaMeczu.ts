// P50 — powtórka meczu z zapisu zdarzeń (przeniesione z claude/agent-herby-2117 194d93db4, decyzja sesji nadrzędnej):
// tor piłki każdej minuty (m.sekwencja — punkty x/y z nośnikiem i zdarzeniem), zapisywany w trakcie meczu oglądanego
// (hak na końcu meczNaZywo.krokMinuty, poza meczami tła) i odkładany po meczu klubu gracza (ui MeczNaZywo, obie kariery).
// Powtórka nie liczy niczego od nowa — pokazuje dokładnie to, co policzył silnik. Ten sam mecz da się odtworzyć z ziarna
// (P43: ten sam stan gry → ten sam mecz), więc zapis i ponowne rozegranie dają ten sam tor (sprawdza parytet 88).
import type { MeczLive, PunktAkcji } from "./meczNaZywo";
import type { StanGry } from "./types";

export const ZDARZENIA_POWTORKI = ["", "strzal", "gol", "obrona", "slupek", "rozny", "wolny", "karny", "faul", "aut", "spalony"] as const;
/** Minuta powtórki: [minuta, połowa, wynik gosp., wynik gości, …punkty: x, y, indeks nośnika (−1 brak), kod zdarzenia] */
export type MinutaPowtorki = number[];
export interface Powtorka { sezon: number; kolejka: number; dom: string; gosc: string; wynik: string; ziarno?: number; ids: string[]; minuty: MinutaPowtorki[] }

declare module "./meczNaZywo" {
  interface MeczLive {
    /** P50: zapis toru piłki minuta po minucie (powtórka) */
    powt?: { ids: string[]; minuty: MinutaPowtorki[] };
  }
}

/** Hak końca minuty: dopisuje tor tej minuty (zaokrąglony do 0,1 pola). */
export function zapiszMinutePowtorki(m: MeczLive, sek: readonly PunktAkcji[]) {
  const P = (m.powt ??= { ids: [], minuty: [] });
  const ix = new Map(P.ids.map((id, i) => [id, i]));
  const w: number[] = [m.min, m.polowa, m.gd, m.gg];
  for (const p of sek) {
    let i = -1; if (p.nosnik) { i = ix.get(p.nosnik) ?? -1; if (i < 0) { i = P.ids.length; P.ids.push(p.nosnik); ix.set(p.nosnik, i); } }
    w.push(Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, i, Math.max(0, ZDARZENIA_POWTORKI.indexOf((p.zdarzenie ?? "") as (typeof ZDARZENIA_POWTORKI)[number])));
  }
  P.minuty.push(w);
}

export const MAKS_POWTOREK = 10;
type ZPowt = StanGry & { powtorki?: Powtorka[] };
export const powtorki = (s: StanGry): Powtorka[] => (s as ZPowt).powtorki ?? [];
/** Po meczu klubu gracza: zapis powtórki (ostatnie MAKS_POWTOREK meczów). */
export function zapiszPowtorke(s: StanGry, m: MeczLive) {
  if ((m.dom.klubId !== s.mojKlub && m.gosc.klubId !== s.mojKlub) || !m.powt?.minuty.length) return;
  const p: Powtorka = { sezon: s.sezon, kolejka: s.kolejka, dom: m.dom.klubId, gosc: m.gosc.klubId, wynik: `${m.gd}:${m.gg}`, ...((m as { losM0?: number }).losM0 != null ? { ziarno: (m as { losM0?: number }).losM0 }  : {}) /* P43 (ziarno meczu) — gdy silnik je poda */, ids: [...m.powt.ids], minuty: m.powt.minuty.map((x) => [...x]) };
  const x = s as ZPowt;
  x.powtorki = [p, ...(x.powtorki ?? []).filter((a) => !(a.sezon === p.sezon && a.kolejka === p.kolejka && a.dom === p.dom && a.gosc === p.gosc))].slice(0, MAKS_POWTOREK);
}
export function powtorkaDlaWyniku(s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }): Powtorka | undefined {
  return powtorki(s).find((p) => p.sezon === s.sezon && p.dom === w.dom && p.gosc === w.gosc && p.wynik === `${w.gd}:${w.gg}`);
}

export interface PunktPowtorki { x: number; y: number; kto?: string; zd: string }
export interface SytuacjaPowtorki { min: number; polowa: number; wynik: string; punkty: PunktPowtorki[]; zdarzenia: string[] }
/** Sytuacja na boisku w danej minucie (indeks w osi czasu). */
export function sytuacja(p: Powtorka, i: number): SytuacjaPowtorki | null {
  const w = p.minuty[i]; if (!w) return null;
  const punkty: PunktPowtorki[] = [];
  for (let j = 4; j + 3 < w.length; j += 4) punkty.push({ x: w[j], y: w[j + 1], kto: w[j + 2] >= 0 ? p.ids[w[j + 2]] : undefined, zd: ZDARZENIA_POWTORKI[w[j + 3]] ?? "" });
  return { min: w[0], polowa: w[1], wynik: `${w[2]}:${w[3]}`, punkty, zdarzenia: [...new Set(punkty.map((x) => x.zd).filter(Boolean))] };
}
/** Oś czasu: indeksy minut z ważnym zdarzeniem (gol, strzał, karny) — do podświetlenia. */
export function wazneMinuty(p: Powtorka): number[] {
  const out: number[] = [];
  p.minuty.forEach((w, i) => { for (let j = 7; j < w.length; j += 4) if ([2, 7].includes(w[j]) || w[j] === 1) { out.push(i); break; } });
  return out;
}
