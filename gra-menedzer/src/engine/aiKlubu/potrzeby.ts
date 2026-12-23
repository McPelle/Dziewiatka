// P41 (łatka 2.1.22) — rynek klubów AI według potrzeb taktycznych: kupiec ocenia kandydata nie tylko po OVR, ale po tym,
// ile poprawi NAJSŁABSZE miejsce (rolę) w ustawieniu trenera — luka w jedenastce i brak zmiennika na pozycji.
// Dopasowanie zawodnika do roli: data/pozycje dopasowanieDoSlotu (ta sama funkcja co dobór składu w meczu).
// Wspólne dla klubów AI i klubu postaci w karierze zawodnika (sezon.ts rynekAI, wolni — rownowaga/szczeble indeksWolnegoAI);
// menedżer-gracz kupuje sam (raport potrzeb widzi w asystencie — ta sama funkcja potrzebyKlubu). Wagi: model gry, README.md.
import { dopasowanieDoSlotu } from "../../data/pozycje";
import type { PozycjaSzczegolowa, StanGry, Zawodnik } from "../types";

export const POTRZEBY = { wagaLuki: 1.5, brakZmiennika: 3, minDopasowanie: 0.85 } as const;
export interface PotrzebaRoli { slot: PozycjaSzczegolowa; ovr: number; luka: number; bezZmiennika: boolean }

const ovr = (z: Zawodnik, slot: PozycjaSzczegolowa) => z.umiej * dopasowanieDoSlotu(z, slot);

/** Luki w ustawieniu: każde miejsce formacji (zachłannie najlepszy wolny zawodnik), luka = średnia XI − OVR na miejscu
 *  (+ kara za brak zmiennika na tej roli). Posortowane od największej luki. */
export function potrzebyKlubu(s: StanGry, klubId: string, sloty: readonly PozycjaSzczegolowa[]): PotrzebaRoli[] {
  const k = s.kluby[klubId]; if (!k || !sloty.length) return [];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const wolni = new Set(kadra.map((z) => z.id));
  const miejsca = sloty.map((slot) => {
    let best: Zawodnik | undefined, v = 0;
    for (const z of kadra) if (wolni.has(z.id) && (z.poz === "BR") === (slot === "BR")) { const o = ovr(z, slot); if (o > v || (o === v && best && z.id < best.id)) { v = o; best = z; } }
    if (best) wolni.delete(best.id);
    return { slot, ovr: v };
  });
  const sr = miejsca.reduce((a, m) => a + m.ovr, 0) / Math.max(1, miejsca.length);
  return miejsca.map((m) => {
    const zmiennik = kadra.some((z) => wolni.has(z.id) && dopasowanieDoSlotu(z, m.slot) >= POTRZEBY.minDopasowanie);
    return { slot: m.slot, ovr: Math.round(m.ovr * 10) / 10, luka: Math.round((Math.max(0, sr - m.ovr) + (zmiennik ? 0 : POTRZEBY.brakZmiennika)) * 10) / 10, bezZmiennika: !zmiennik };
  }).sort((a, b) => b.luka - a.luka);
}

/** Premia za łatanie luki: o ile kandydat poprawi najsłabsze miejsca (nie więcej niż sama luka). */
export function premiaZaRole(z: Zawodnik, potrzeby: readonly PotrzebaRoli[]): number {
  let p = 0;
  for (const m of potrzeby) {
    if (m.luka <= 0) break;
    if ((z.poz === "BR") !== (m.slot === "BR")) continue;
    const o = ovr(z, m.slot);
    const glebia = m.bezZmiennika && dopasowanieDoSlotu(z, m.slot) >= POTRZEBY.minDopasowanie && o >= m.ovr * 0.9 ? POTRZEBY.brakZmiennika : 0;
    p = Math.max(p, Math.min(m.luka, Math.max(0, o - m.ovr) + glebia));
  }
  return Math.round(p * POTRZEBY.wagaLuki * 10) / 10;
}

/** Wartość kandydata dla kupca: OVR + premia za brakującą rolę (sortowanie kandydatów w rynku AI). */
export const wartoscDlaKupca = (z: Zawodnik, potrzeby: readonly PotrzebaRoli[]) => z.umiej + premiaZaRole(z, potrzeby);
