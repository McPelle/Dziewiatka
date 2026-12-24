// Rezerwy klubu — przepisy o grze w drużynach jednego klubu (ZPN 2026/27), minuty (450 / 48 h), plan gracza na kolejkę,
// stałe przesunięcia, sekcja rezerw (trener rezerw bez własnych sponsorów i sklepu). README: scripts/rezerwy/README.md.
// Zasady powołań i limity: engine/rezerwy.ts (blokadaPowolania, powolaniaAI, limitPolitykiKlubu) — ten moduł je zasila.
import { awansujPonadLigeWSezonie } from "./silaRezerw";
import { odswiezLiczniki, przytnijLiczniki, stanRezerw } from "./minuty";
import { kolejkaSekcji } from "./sekcja";
import { planRezerw } from "./gracz";
import { korygujSileRezerw } from "./silaRezerw";
import type { StanGry } from "../types";

export * from "./przepisy";
export * from "./matka";
export * from "./minuty";
export * from "./gracz";
export { kolejkaSekcji } from "./sekcja";
export { korygujSileRezerw, korygujRezerwe, ZAPAS_SILY, awansujPonadLigeWSezonie } from "./silaRezerw";
export type { StanRezerwKlubu, MeczRezerw } from "./typy";

/** Hak przed każdą kolejką (sezon.ts → zagrajKolejke). Lekki: liczniki półrocza, sekcja rezerw gracza, porządek planu. */
export function kolejkaRezerw(s: StanGry): void {
  // stary zapis (sprzed korekty siły rezerw): raz — drużyny rezerw AI do poziomu ligi
  if (s.rezerwyKlubu?.silaSezon === undefined) try { korygujSileRezerw(s, { bezGracza: true }); } catch (e) { console.warn("rezerwyKlubu — siła", e); }
  try { awansujPonadLigeWSezonie(s); } catch (e) { console.warn("rezerwyKlubu — awans w sezonie", e); } // poprawka S6 w obszarze rezerw
  const moj = s.kluby[s.mojKlub];
  if (!moj || (!moj.rezerwaId && !moj.rezerwaDla && !s.rezerwyKlubu)) return;
  odswiezLiczniki(s, moj.poziom);
  try { kolejkaSekcji(s); } catch (e) { console.warn("rezerwyKlubu — sekcja", e); }
  const st = s.rezerwyKlubu;
  if (st?.plan) st.plan.doRezerw = planRezerw(s); // zawodnicy, którzy odeszli z kadry — poza planem
}

/** Przełom sezonu (i wczytanie zapisu): liczniki tylko obecnych zawodników klubów wielozespołowych. */
export function porzadkiRezerw(s: StanGry): void {
  try { korygujSileRezerw(s, { bezGracza: true }); } catch (e) { console.warn("rezerwyKlubu — siła", e); } // nowy sezon: kadry rezerw AI
  if (!s.rezerwyKlubu) return;
  przytnijLiczniki(s);
  stanRezerw(s);
}
