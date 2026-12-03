// Błędy bramkarzy — rzadkie w Ekstraklasie, częste w klasach A/B/C (słabsza technika, nierówne boiska, brak trenera bramkarzy).
// Generator decyduje, czy WPADNIĘTY już gol był „prezentem” bramkarza — nie zmienia liczby goli.
import type { Zawodnik } from "../types";
import { detale, IDX } from "../umiejetnosci";
import { Los } from "./los";
import type { Formy } from "./osoby";
import { profilSzczebla } from "./profil";
import type { Finisz } from "./akcje";

export function szansaBleduBramkarza(poziom: number, br: Zawodnik | undefined, finisz: Finisz | "wolny"): number {
  const P = profilSzczebla(poziom);
  if (!br) return P.bladBramkarza;
  const d = detale(br);
  const jakosc = (d[IDX.chwyt] * 0.35 + d[IDX.dec] * 0.25 + d[IDX.konc] * 0.25 + d[IDX.ref] * 0.15) - br.umiej; // względem jego poziomu
  const fin = finisz === "dalekie" ? 1.8 : finisz === "wolny" ? 1.3 : finisz === "glowka" ? 1.1 : finisz === "samnasam" ? 0.35 : 0.8;
  return Math.max(0, Math.min(0.5, P.bladBramkarza * fin * (1 - jakosc / 40) * (br.cechy?.includes("nerwowy") ? 1.4 : 1)));
}

/** Opis błędu bramkarza (fragment zdania, po „—”). */
export function opisBleduBramkarza(L: Los, br: Formy, finisz: Finisz | "wolny", poziom: number): string {
  const P = profilSzczebla(poziom);
  const t: string[] = [
    `${br.M} przepuścił piłkę pod brzuchem`, `${br.M} wypuścił piłkę z rąk wprost do siatki`, `${br.M} źle obliczył lot piłki`,
    `${br.M} interweniował za późno — piłka wpada przy krótkim słupku`, `${br.M} odbił piłkę przed siebie, prosto pod nogi strzelca`,
  ];
  if (finisz === "dalekie" || finisz === "wolny") t.push(`${br.M} ustawił się fatalnie — piłka wpada w jego róg`, `strzał był do obrony, ale ${br.M} przepuścił piłkę między rękami`);
  if (finisz === "glowka") t.push(`nieudane wyjście ${br.D} do dośrodkowania — minął się z piłką`, `${br.M} wyszedł z bramki i złapał tylko powietrze`);
  if (finisz === "pole") t.push(`${br.M} zagapił się przy krótkim rogu`, `${br.M} poślizgnął się w momencie strzału`);
  if (P.boisko === "kartoflisko" || P.boisko === "nierowne") t.push(`piłka podskoczyła na nierównej murawie tuż przed ${br.N} i zmyliła go`, `piłka skozłowała przed ${br.N} na dziurawej murawie`);
  if (poziom >= 6) t.push(`${br.M} chciał chwycić pewnie, a piłka wyślizgnęła mu się z rękawic`, `${br.M} wyszedł za daleko i został przelobowany`);
  return L.wez(t);
}
/** Krótki komentarz po błędzie bramkarza. */
export function komentarzBledu(L: Los, br: Formy, poziom: number): string {
  return L.wez(poziom >= 6
    ? [`${br.M} klęka i łapie się za głowę.`, `Koledzy klepią ${br.D} po plecach — zdarza się.`, `Z trybun słychać gwizdy i śmiechy — ${br.M} tego nie zapomni.`, `Trener rezerw już się rozgrzewa?`]
    : [`${br.M} nie może uwierzyć w to, co zrobił.`, `Taki błąd na tym poziomie nie powinien się zdarzyć.`, `Ekspert w studiu będzie to analizował długo.`, `${br.M} patrzy w murawę, jakby szukał winnej kępki trawy.`]);
}
