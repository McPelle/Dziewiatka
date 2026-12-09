// Morale i forma klubów AI po meczu ligowym — ten sam model co dla klubu gracza (sezon.ts: po_meczu + tygodniowe morale).
// Wcześniej kluby AI miały morale i formę „zamrożone” (~68–70, forma tylko falowa), a jedenastka gracza rosła z każdym
// występem i zwycięstwem (+2/+1,2 na kolejkę, forma ×0,8 ± wynik): gracz bez żadnej decyzji miał ~2–3% siły więcej
// niż jego realna kadra, a seria wyników nakręcała tylko jego. Teraz w każdym klubie: grający zyskują pewność, ławka
// traci cierpliwość (mniej, gdy klub ma rezerwy), wynik działa na całą szatnię, pensja poniżej oczekiwań i „za dobry
// na tę ligę” obniżają morale, lojalni i niespokojni reagują jak u gracza; forma po meczu wraca ku zeru (×0,8) ± wynik.
import { pensjaDla } from "../swiat";
import { zakresUmiej } from "../zakresUmiej";
import { los } from "../losuj";
import type { StanGry, Zawodnik } from "../types";

/** Oczekiwania płacowe zawodnika na szczeblu (jak zadaniePlacowe w sezon.ts — bez importu sezonu). */
function zadanie(z: Zawodnik, poziom: number): number {
  const wiekMn = z.wiek <= 23 ? 0.9 : z.wiek <= 30 ? 1.1 : 0.85;
  const formaMn = 1 + Math.max(0, z.forma) * 0.03;
  return Math.round((pensjaDla(z.umiej, poziom) * wiekMn * formaMn * (z.agent ? 1.12 : 1)) / 10) * 10;
}

/** Po meczu ligowym klubu AI (każda liga, także rywal gracza): forma jedenastki i morale całej kadry. */
export function poMeczuAI(s: StanGry, klubId: string, sklad: readonly string[], strzelone: number, stracone: number): void {
  const k = s.kluby[klubId];
  if (!k || klubId === s.mojKlub) return;
  const wynik = strzelone - stracone;
  const xi = new Set(sklad);
  for (const id of sklad) {
    const z = s.zawodnicy[id]; if (!z) continue;
    z.forma = Math.max(-5, Math.min(5, z.forma * 0.8 + (wynik > 0 ? 0.8 : wynik < 0 ? -0.8 : 0) + los(-0.8, 0.8)));
  }
  const gorna = zakresUmiej(k.poziom)[1];
  const rezerwy = !!k.rezerwaId;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const lojalny = z.cechy?.includes("lojalny"), niespokojny = z.cechy?.includes("niespokojny");
    let d = xi.has(id) ? 2 : rezerwy ? 0.5 : -1.6;
    d += wynik > 0 ? 1.2 : wynik < 0 ? -1.2 : 0.2;
    d += z.pensja >= zadanie(z, k.poziom) ? 0.4 : -1;
    d += 0.3; // kapitan scala szatnię (kluby AI zawsze mają kapitana)
    if (z.umiej > gorna + 4) d -= 0.9;
    if (d < 0) d *= lojalny ? 0.5 : niespokojny ? 1.4 : 1;
    else if (lojalny) d += 0.3;
    z.morale = Math.max(0, Math.min(100, (z.morale ?? 68) + d));
    z.forma = Math.max(-5, Math.min(5, z.forma + (z.morale > 70 ? 0.1 : z.morale < 35 ? -0.1 : 0)));
  }
}
