// Mecz tła modelem meczu na żywo: rozpocznijMeczNaZywo (tryb „tło” — bez relacji kibiców, studia, opisów akcji) →
// dograjDoKonca (te same minuty, decyzje zawodników, pressing, spalone, trener AI obu drużyn, zmiany, kartki, urazy) →
// meczZeScenariusza (to samo rozliczenie, co mecz obejrzany na żywo: występy, kartki, pauzy, urazy, gole, oceny, statystyki).
import { dograjDoKonca, rozpocznijMeczNaZywo } from "../meczNaZywo";
import { meczZeScenariusza } from "../mecz";
import type { StanGry, Wynik } from "../types";
import type { DruzynaTla, OpcjeTla } from "./hakTla";

export function zagrajMeczTla(s: StanGry, dom: DruzynaTla, gosc: DruzynaTla, o: OpcjeTla): Wynik {
  const m = rozpocznijMeczNaZywo(s, dom.klubId, gosc.klubId, { tlo: true, dom, gosc, atut: o.domAtut, pogoda: o.pogoda, derby: o.derby });
  if (o.asystent) m.asystent = dom.klubId === s.mojKlub ? "dom" : "gosc"; // mecz gracza w tle: zmiany robi asystent
  dograjDoKonca(s, m);
  const w = meczZeScenariusza(s, m);
  return w;
}
