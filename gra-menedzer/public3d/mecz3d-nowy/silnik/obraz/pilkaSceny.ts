// Piłka meczu w scenie 3D — cały wybór jest w katalogu gry (engine/pilki), ten sam co na postumencie, w relacji i na ekranach turniejów:
//  • 11 × 11: rozgrywki 2026/27, sezony późniejsze i edycje turniejów kadr (pilkaDlaTozsamosci), wersja zimowa z decyzji sędziego;
//  • hala i plaża: ligi z katalogu (rozmiar 4 i 5), mecze kadr — piłka edycji (pilkaHaliPlazy).
// Rozmiar w scenie bierze się z profilu dyscypliny (rdzen/pilka: R).
import { pilkaRozgrywek, decyzjaPilkiZimowej, type PilkaMeczu } from "../../../../src/engine/pilkaRozgrywek";
import { pilkaDlaTozsamosci, pilkaHaliPlazy, type EdycjaKadr } from "../../../../src/engine/pilki";
import { oprawaRozgrywek, pilkaZimowaMeczu } from "../../../../src/engine/realizmMeczu";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";

/** Piłka tego meczu i to, czy jest w wersji zimowej (tylko płyta pod śniegiem — decyzja sędziego, jedna dla całej gry). `hala.kadry` — mecz reprezentacji. */
export function pilkaSceny(s: StanGry, m: MeczLive, hala: { dyscyplina: string; kadry?: EdycjaKadr } | undefined, pogoda: string | undefined): { pilka: PilkaMeczu; zima: boolean } {
  if (hala) { const d = hala.dyscyplina === "plaza" ? "plaza" as const : "futsal" as const; try { return { pilka: pilkaHaliPlazy(d, m.poziom || 1, hala.kadry ? { s, e: hala.kadry } : undefined), zima: false }; } catch { return { pilka: pilkaHaliPlazy(d, m.poziom || 1), zima: false }; } }
  const zima = (() => { try { return pilkaZimowaMeczu(s, m); } catch { return undefined; } })() ?? decyzjaPilkiZimowej({ widok3d: pogoda }).zimowa;
  try { const t = oprawaRozgrywek(s, m); if (t) return { pilka: pilkaDlaTozsamosci(s, t, m.dom.klubId), zima }; } catch { /* mecz bez rozgrywek */ }
  return { pilka: pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {}), zima };
}
