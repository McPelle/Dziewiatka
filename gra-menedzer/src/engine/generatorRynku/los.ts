// Deterministyczny los rynku: ziarno = (sezon, dzień gry, kontekst, licznik). Ten sam stan → te same plotki i licytacje.
// Korzysta z tego samego generatora co reżyser wydarzeń (mulberry32 na haszu FNV z dna.ts) — bez dublowania.
import { rng, type Rng } from "../generatorWydarzen/los";
import type { StanGry } from "../types";
import type { StanRynku } from "./typy";

export type { Rng };
export { rng };

/** Los dla zdarzenia rynku: każde wywołanie zwiększa licznik, więc kolejne zdarzenia tego samego dnia się różnią. */
export function losRynku(s: StanGry, st: StanRynku, kontekst: string): Rng {
  st.n = (st.n + 1) >>> 0;
  return rng(`rynek|${s.sezon}|${s.licznikDni ?? 0}|${kontekst}|${st.n}`);
}
/** Los stały dla danej rzeczy (np. profil agenta, kierunek wyjazdu) — bez licznika. */
export const losStaly = (klucz: string): Rng => rng(`rynek-staly|${klucz}`);
