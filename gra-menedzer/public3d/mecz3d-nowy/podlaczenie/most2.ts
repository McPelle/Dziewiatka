// Most sceny MeczGrany3D z nowym silnikiem: te same funkcje co src/ui/mecz3d/most.ts, ale odgrywaczMeczu daje silnik grywalny.
// Podstawiany za "./most" przy budowaniu (narzedzia/buduj.mjs); w grze — jeden warunek w most.ts (DO_PODPIECIA.md).
import * as most from "../../../src/ui/mecz3d/most";
import type { MeczLive } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";
import type { Odgrywacz, OpcjeOdgrywacza } from "../../../src/ui/mecz3d/rdzen/odgrywacz";
import { OdgrywaczGry, type OpcjeGry } from "../silnik/odgrywaczGry";
import { nrBoiska, podlaczBoisko } from "./hakBoiska";

export { nastepnaMinuta, wejscieMinuty, znani } from "../../../src/ui/mecz3d/most";
/** Ustawienia meczu granego: minuty prawdziwego czasu na połowę i poziom rywala (0 łatwy … 3 mistrz). */
export const ustawieniaGry = { minuty: 3, poziom: 1, nowySilnik: true };

export const kluczMinuty = (m: MeczLive) => `${most.kluczMinuty(m)}|${nrBoiska(m)}`;
export const przedMinuta = (m: MeczLive): most.PrzedMinuta => ({ ...most.przedMinuta(m), klucz: kluczMinuty(m) });

type Opcje = Partial<OpcjeOdgrywacza> & { aiSesji6?: boolean; graczSd?: 0 | 1; sedziowie?: boolean; klasyczny?: boolean };
export function odgrywaczMeczu(s: StanGry, m: MeczLive, o: Opcje = {}): Odgrywacz {
  if (o.klasyczny || o.dyscyplina || !ustawieniaGry.nowySilnik) return most.odgrywaczMeczu(s, m, o); // powtórki akcji z zapisu, hala i plaża — dotychczasowy odgrywacz
  const dane: OpcjeGry["dane"] = (id) => { const z = s.zawodnicy[id], a = z?.atrybuty, u = z?.umiej ?? 50, w = (x?: number) => Math.round(x ?? u);
    return { nazwisko: z?.nazwisko ?? "", numer: z?.numer ?? 0, wzrost: z?.wzrost ?? 181, atrybuty: { szyb: w(a?.szy), przysp: w(a?.prz ?? a?.szy), zwin: w(a?.dry), sila: w(a?.fiz), rown: w(a?.fiz), wytrz: w(z?.kondycja), skocz: w(a?.fiz), strz: w(a?.str), pod: w(a?.pod), drb: w(a?.dry), obr: w(a?.obr), bram: w(a?.br) } }; };
  const od = new OdgrywaczGry({ sklady: most.skladyMeczu(s, m), sloty: () => most.skladyMeczu(s, m), ziarno: `${most.kluczMinuty(m)}|${(m as { los?: { ziarno: number } }).los?.ziarno ?? 0}`, m, dane, pogoda: o.pogoda, minuty: ustawieniaGry.minuty, poziom: ustawieniaGry.poziom,
    zablokowany: !!(s as { karieraZawodnika?: unknown }).karieraZawodnika, aiSedziow: o.sedziowie ? most.aiSedziow(s, m) as OpcjeGry["aiSedziow"] : undefined,
    cieszynka: undefined });
  podlaczBoisko(m, od); (globalThis as unknown as { __boisko: OdgrywaczGry }).__boisko = od; // testy i pomiary
  return od as unknown as Odgrywacz;
}
