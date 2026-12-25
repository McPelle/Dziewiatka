// Mecz tła modelem meczu na żywo: rozpocznijMeczNaZywo (tryb „tło” — bez relacji kibiców, studia, opisów akcji) →
// dograjDoKonca (te same minuty, decyzje zawodników, pressing, spalone, trener AI obu drużyn, zmiany, kartki, urazy) →
// meczZeScenariusza (to samo rozliczenie, co mecz obejrzany na żywo: występy, kartki, pauzy, urazy, gole, oceny, statystyki).
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../meczNaZywo";
import { meczZeScenariusza } from "../mecz";
import type { StanGry, Wynik } from "../types";
import type { DruzynaTla, OpcjeTla } from "./hakTla";
import { rnd } from "../losuj";
import { ziarnoMeczuTla } from "../ziarnoMeczuGracza";

export function zagrajMeczTla(s: StanGry, dom: DruzynaTla, gosc: DruzynaTla, o: OpcjeTla): Wynik {
  // 2.1.19 (sesja 3, P43): mecz gracza w tle losuje z ziarna samego meczu (gra, sezon, kolejka, para) — ten sam mecz daje ten sam
  // przebieg w obu karierach, nawet gdy wcześniej tego dnia tryby zużyły różną liczbę losowań (parytet 18: kosa, wpisy o meczu).
  // Jedno losowanie strumienia jest zużywane jak dotąd (ziarno meczu na żywo), więc reszta dnia losuje bez zmian.
  // P43 (sesja 2): baza ziarna przypięta w stanie gry (ziarnoMeczuGracza) — po autozapisie/imporcie (bez slotId) ten sam mecz
  const zm = o.asystent ? (rnd(), ziarnoMeczuTla(s, dom.klubId, gosc.klubId)) : undefined;
  const m = rozpocznijMeczNaZywo(s, dom.klubId, gosc.klubId, { tlo: true, dom, gosc, atut: o.domAtut, pogoda: o.pogoda, derby: o.derby, ...(zm != null ? { ziarno: zm } : {}) });
  if (o.asystent) m.asystent = dom.klubId === s.mojKlub ? "dom" : "gosc"; // mecz gracza w tle: zmiany robi asystent
  dograjDoKonca(s, m);
  const w = meczZeScenariusza(s, m);
  return w;
}
