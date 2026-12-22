// Przepisy transferowe FIFA / PZPN (2.1.18): badania przed podpisem (P54), płatności warunkowe (P67), agenci FFAR (P71),
// umowy wstępne (P72), rozwiązanie z ważnej przyczyny i odszkodowanie (P73). Wspólne dla obu trybów kariery i klubów AI.
import type { StanGry } from "../types";
import { zlozSpor } from "../kontrakty/spory";
import { stanPT } from "./typy";
import { wstepneKlubowAI } from "./umowaWstepna";
import { zaleglosciKlubowAI } from "./rozwiazanie";
import { odwolaniaAI } from "./wypozyczenia";
import { wymianyAI } from "./wymiana";
import { presjaZarzaduNaSprzedaz } from "./sprzedaz";

/** Codziennie (generatorRynku → dzienRynku); działa raz na kolejkę ligową. */
export function dzienPrzepisowTr(s: StanGry): void {
  if (s.okres || s.koniecSezonu) return;
  const st = stanPT(s); const kl = `${s.sezon}|${s.kolejka}`;
  if (st.kw === kl) return; st.kw = kl;
  wstepneKlubowAI(s);
  odwolaniaAI(s);
  wymianyAI(s);
  presjaZarzaduNaSprzedaz(s); // 2.1.20 (P78)
  zaleglosciKlubowAI(s, (zid) => { zlozSpor(s, zid, "rozwiazanie", { bezOplaty: true }); });
}
export * from "./badania";
export * from "./warunkowe";
export * from "./agenci";
export * from "./umowaWstepna";
export * from "./rozwiazanie";
export * from "./szkolenie";
export * from "./wypozyczenia";
export * from "./wymiana";
export * from "./odsprzedaz";
export * from "./sprzedaz";
export * from "./macierzysty";
