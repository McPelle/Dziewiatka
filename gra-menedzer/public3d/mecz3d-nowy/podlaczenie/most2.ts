// Most sceny MeczGrany3D z nowym silnikiem: te same funkcje co src/ui/mecz3d/most.ts, ale odgrywaczMeczu daje silnik grywalny.
// Podstawiany za "./most" przy budowaniu (narzedzia/buduj.mjs); w grze — jeden warunek w most.ts (DO_PODPIECIA.md).
import * as most from "../../../src/ui/mecz3d/most";
import { tempoGoli, type MeczLive } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";
import type { Odgrywacz, OpcjeOdgrywacza } from "../../../src/ui/mecz3d/rdzen/odgrywacz";
import { detale, IDX, KLUCZE_UM, type KluczUm } from "../../../src/engine/umiejetnosci";
import { cieszynkaNaGol } from "../../../src/engine/kreatorZawodnika/api3d";
import { OdgrywaczGra, type OpcjeGry } from "../silnik/odgrywaczGra";
import { nrBoiska, podlaczBoisko } from "./hakBoiska";

export { nastepnaMinuta, wejscieMinuty, znani } from "../../../src/ui/mecz3d/most";
/** Ustawienia meczu granego: minuty prawdziwego czasu na połowę i poziom rywala (0 łatwy … 3 mistrz), pomoc przy podaniach (0 pełna, 1 częściowa, 2 ręczna). */
export const ustawieniaGry: { minuty: number; poziom: number; pomoc: 0 | 1 | 2; nowySilnik: boolean } = { minuty: 3, poziom: 1, pomoc: 0, nowySilnik: true };

export const kluczMinuty = (m: MeczLive) => `${most.kluczMinuty(m)}|${nrBoiska(m)}`;
export const przedMinuta = (m: MeczLive): most.PrzedMinuta => ({ ...most.przedMinuta(m), klucz: kluczMinuty(m) });

type Opcje = Partial<OpcjeOdgrywacza> & { aiSesji6?: boolean; graczSd?: 0 | 1; sedziowie?: boolean; klasyczny?: boolean };
export function odgrywaczMeczu(s: StanGry, m: MeczLive, o: Opcje = {}): Odgrywacz {
  if (o.klasyczny || o.dyscyplina) return most.odgrywaczMeczu(s, m, o); // powtórki akcji z zapisu, hala i plaża — dotychczasowy odgrywacz
  if (!ustawieniaGry.nowySilnik) { const st = most.odgrywaczMeczu(s, m, o); (globalThis as unknown as { __boiskoStare: Odgrywacz }).__boiskoStare = st; return st; } // porównania stary–nowy (narzedzia/film.mjs)
  const dane: OpcjeGry["dane"] = (id) => { const z = s.zawodnicy[id], d = z ? detale(z) : null, u = {} as Record<KluczUm, number>; for (const k of KLUCZE_UM) u[k] = d?.[IDX[k]] ?? 50;
    return { nazwisko: z?.nazwisko ?? "", numer: z?.numer ?? 0, wzrost: z?.wzrost ?? 181, lewa: (z as { noga?: string } | undefined)?.noga === "lewa", slaba: u.slabN || 3, kondycja: z?.kondycja ?? 90, u }; };
  const od = new OdgrywaczGra({ sloty: () => most.skladyMeczu(s, m), kondycja: (id) => s.zawodnicy[id]?.kondycja ?? 85, ziarno: `${most.kluczMinuty(m)}|${(m as { los?: { ziarno: number } }).los?.ziarno ?? 0}`, m, dane, pogoda: o.pogoda, minuty: ustawieniaGry.minuty, poziom: ustawieniaGry.poziom, pomoc: ustawieniaGry.pomoc,
    zablokowany: !!(s as { karieraZawodnika?: unknown }).karieraZawodnika, aiSedziow: o.sedziowie ? most.aiSedziow(s, m) as OpcjeGry["aiSedziow"] : undefined,
    tempo: () => tempoGoli(s, m),
    cieszynka: (kto, klucz) => { const z = s.zawodnicy[kto]; try { return z ? cieszynkaNaGol(z, { wazny: false, klucz: `${m.dom.klubId}|${m.gosc.klubId}|${klucz}` }).id3d : 0; } catch { return 0; } } });
  podlaczBoisko(m, od); (globalThis as unknown as { __boisko: OdgrywaczGra }).__boisko = od; // testy i pomiary
  return od as unknown as Odgrywacz;
}
