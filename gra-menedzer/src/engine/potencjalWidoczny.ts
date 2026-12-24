// P62 (2.1.20): niepewny, ale widoczny potencjał — przedział zamiast liczby, pewność rośnie z obserwacjami.
// Szerokość = ta sama formuła co raport skauta (skauting.ts: sporzadzRaport — mgła 9 − poziom×1,3 − (obserwacje−1)×2,
// potencjał ×1,4 + młody wiek; mgła wg poziomu trudności: trudnosc/haki.mglaRaportu). Środek przesunięty deterministycznie
// (los z id zawodnika i sezonu) — sztab też może się mylić, ale widok nie „skacze” przy odświeżeniu.
//  • kariera menedżera: własny zawodnik — ocena sztabu (poziom: lepszy z asystenta i skauta, obserwacje = sezony w klubie);
//    obcy — raport skauta (zapisany przedział) albo „brak raportu”;
//  • kariera zawodnika: postać gracza widzi tylko opinię trenera (asystent klubu, sezony w klubie) i agenta (MODEL: poziom 2,
//    jedna obserwacja na sezon współpracy); koledzy i rywale — jak zawodnik obcy bez raportu (nieznany).
import type { StanGry, Zawodnik } from "./types";
import { mglaRaportu } from "./trudnosc/haki";
import { poziomSztabu } from "./sztab";
import { losDna, haszDna } from "./dna";

export interface OcenaPotencjalu { od: number; do: number; srodek: number; pewnosc: number; zrodlo: "sztab" | "skaut" | "trener" | "agent"; opis: string }
const kl = (x: number) => Math.max(1, Math.min(99, Math.round(x)));

/** Szerokość przedziału potencjału (połowa) — formuła raportu skauta. */
export function polowaPrzedzialu(s: StanGry, z: Zawodnik, lvl: number, obs: number): number {
  const w = mglaRaportu(s, Math.max(0, Math.round(9 - lvl * 1.3 - (obs - 1) * 2)));
  return Math.max(1, Math.round(w * 1.4 + (z.wiek <= 17 ? 3 : z.wiek <= 20 ? 1 : 0)));
}
const sezonyWKlubie = (s: StanGry, z: Zawodnik) => { const k = z.klubId ? s.kluby[z.klubId]?.nazwa : undefined; const w = (z.kariera ?? []).find((x) => x.klub === k && x.do == null); return w ? Math.max(1, s.sezon - w.od + 1) : 1; };
function ocena(s: StanGry, z: Zawodnik, lvl: number, obs: number, zrodlo: OcenaPotencjalu["zrodlo"]): OcenaPotencjalu {
  const wp = polowaPrzedzialu(s, z, lvl, obs);
  const r = losDna(haszDna(`pot|${zrodlo}|${z.id}|${s.sezon}`))();
  const p = z.potencjal + (r - 0.5) * wp; // środek: błąd w granicach połowy przedziału (jak skaut)
  const od = Math.max(kl(z.umiej), kl(p - wp)), doP = Math.max(od, kl(p + wp));
  const pewnosc = Math.max(5, Math.min(95, Math.round(100 - wp * 6)));
  const zapas = (od + doP) / 2 - z.umiej;
  const opis = zapas >= 20 ? "ogromny talent" : zapas >= 12 ? "duży potencjał" : zapas >= 6 ? "spory zapas" : zapas >= 2 ? "blisko sufitu" : "osiągnięty sufit";
  return { od, do: doP, srodek: Math.round((od + doP) / 2), pewnosc, zrodlo, opis };
}

/** Potencjał widziany przez gracza (null = nieznany). */
export function potencjalWidoczny(s: StanGry, z: Zawodnik): OcenaPotencjalu | null {
  const kz = s.karieraZawodnika;
  if (kz) return kz.zawodnikId === z.id ? opinieOPotencjale(s, z).trener : null;
  if (z.klubId && z.klubId === s.mojKlub) return ocena(s, z, Math.max(poziomSztabu(s, "asystent"), poziomSztabu(s, "skaut")), sezonyWKlubie(s, z), "sztab");
  const r = s.raportySkauta?.[z.id];
  if (!r) return null;
  const wp = Math.max(1, (r.potMax - r.potMin) / 2);
  return { od: r.potMin, do: r.potMax, srodek: Math.round((r.potMin + r.potMax) / 2), pewnosc: Math.max(5, Math.min(95, Math.round(100 - wp * 6))), zrodlo: "skaut", opis: `raport skauta (obserwacje: ${r.obs})` };
}
/** Kariera zawodnika: opinia trenera i agenta o potencjale postaci gracza. */
export function opinieOPotencjale(s: StanGry, z: Zawodnik): { trener: OcenaPotencjalu; agent: OcenaPotencjalu } {
  const obs = sezonyWKlubie(s, z);
  return { trener: ocena(s, z, poziomSztabu(s, "asystent"), obs, "trener"), agent: ocena(s, z, 2, Math.max(1, s.sezon - (s.karieraZawodnika?.start.sezon ?? s.sezon) + 1), "agent") };
}
/** Tekst do list (np. „pot. 58–66” albo „pot. ?”). */
export const tekstPotencjalu = (s: StanGry, z: Zawodnik) => { const p = potencjalWidoczny(s, z); return p ? (p.od === p.do ? `${p.od}` : `${p.od}–${p.do}`) : "?"; };
