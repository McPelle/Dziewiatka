// Słuchacze meczów W GRZE (liść bez importów wykonawczych — bez cyklu mecz.ts ↔ sezon.ts ↔ rezerwyKlubu).
// mecz.ts wywołuje je po każdym meczu (szybka symulacja i mecz na żywo); testy czyszczą tylko obserwatorzyMeczu.
import type { StanGry, Zdarzenie } from "../types";

export type ObserwatorMeczu = (m: { dom: string; gosc: string; gd: number; gg: number; zdarzenia: Zdarzenie[]; naBoisku: Record<string, Set<string>>; s?: StanGry; puchar?: boolean }) => void;
/** Minuty klubów wielozespołowych (rezerwyKlubu/minuty.ts) i dziennik meczów rezerw (rezerwyKlubu/gracz.ts). */
export const sluchaczeMeczu: ObserwatorMeczu[] = [];
