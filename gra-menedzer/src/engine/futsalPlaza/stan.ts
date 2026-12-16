// Futsal i piłka plażowa — stan (s.futsalPlaza, leniwie), los z ziarna świata.
import type { StanGry } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import { stanSwiata } from "../generatorSwiata/stan";
import type { OsobaFP, StanFP } from "./typy";

export function stanFP(s: StanGry): StanFP { const x = s as StanGry & { futsalPlaza?: StanFP }; return (x.futsalPlaza ??= { v: 1, osoby: {}, ligi: {}, wnioski: [] }); }
export const odczytFP = (s: StanGry): StanFP | undefined => (s as StanGry & { futsalPlaza?: StanFP }).futsalPlaza;
export const losFP = (s: StanGry, ...cz: (string | number)[]): Rng => { let z = 0; try { z = stanSwiata(s).ziarno; } catch { /* świat bez kroniki */ } return rng(`futsalPlaza|${z}|${cz.join("|")}`); };
export function osobaFP(s: StanGry, zid: string): OsobaFP {
  const st = stanFP(s);
  return (st.osoby[zid] ??= { zid, zgody: {}, oferty: [], udzial: {}, historia: [], kluby: {}, licz: { futsal: 0, plaza: 0 }, nawyki: [], boost: {}, boostSezon: 0, kadry: [], rating: { futsal: 0, plaza: 0 }, turnieje: [] });
}
export const osobaFPOdczyt = (s: StanGry, zid: string): OsobaFP | undefined => odczytFP(s)?.osoby[zid];
/** Termin (miesiąc, dzień) „wypada” w ciągu 6 dni od daty i nie był jeszcze obsłużony — dni gry potrafią przeskakiwać. */
export function terminDzis(o: OsobaFP, dt: Date, m: number, d: number, klucz: string): boolean {
  const cel = new Date(dt.getFullYear(), m - 1, d); const roz = (dt.getTime() - cel.getTime()) / 864e5;
  if (roz < 0 || roz >= 6) return false;
  const k = `${klucz}|${dt.getFullYear()}|${m}|${d}`; const z = (o.zrobione ??= []);
  if (z.includes(k)) return false;
  z.push(k); if (z.length > 40) z.splice(0, z.length - 40); return true;
}
