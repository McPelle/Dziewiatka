// Przepisy transferowe FIFA / PZPN (2.1.18): badania przed podpisem (P54), płatności warunkowe (P67), agenci FFAR (P71),
// umowy wstępne (P72), rozwiązanie z ważnej przyczyny i odszkodowanie (P73). Wspólne dla obu trybów kariery i klubów AI.
import type { StanGry } from "../types";
import { zlozSpor } from "../kontrakty/spory";
import { stanPT } from "./typy";
import { wstepneKlubowAI } from "./umowaWstepna";
import { zaleglosciKlubowAI } from "./rozwiazanie";

/** Codziennie (generatorRynku → dzienRynku); działa raz na kolejkę ligową. */
export function dzienPrzepisowTr(s: StanGry): void {
  if (s.okres || s.koniecSezonu) return;
  const st = stanPT(s); const kl = `${s.sezon}|${s.kolejka}`;
  if (st.kw === kl) return; st.kw = kl;
  wstepneKlubowAI(s);
  zaleglosciKlubowAI(s, (zid) => { zlozSpor(s, zid, "rozwiazanie", { bezOplaty: true }); });
}
export * from "./badania";
export * from "./warunkowe";
export * from "./agenci";
export * from "./umowaWstepna";
export * from "./rozwiazanie";
