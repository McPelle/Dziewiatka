// Piłka meczu w scenie 3D — cały wybór jest w katalogu gry (engine/pilki), ten sam co na postumencie, w relacji i na ekranach turniejów:
//  • 11 × 11: rozgrywki sezonu i edycje turniejów kadr (pilkaDlaTozsamosci), wersja zimowa z decyzji sędziego;
//  • hala i plaża: piłka ligi, pucharu, finału i superpucharu z danych meczu (pilkaFP — scenaMeczuFP ją podaje), mecze kadr — piłka edycji (pilkaWpisu).
// Rozmiar w scenie bierze się z profilu dyscypliny (rdzen/pilka: R).
import { pilkaRozgrywek, decyzjaPilkiZimowej, type PilkaMeczu } from "../../../../src/engine/pilkaRozgrywek";
import { pilkaDlaTozsamosci, pilkaFP, pilkaWpisu } from "../../../../src/engine/pilki";
import { gospodarzeR } from "../../../../src/engine/naszywkiReprezentacji";
import { oprawaRozgrywek, pilkaZimowaMeczu } from "../../../../src/engine/realizmMeczu";
import type { MeczLive } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import type { EdycjaKadr } from "./edycjaKadr";

/** Piłka tego meczu i to, czy jest w wersji zimowej (tylko płyta pod śniegiem — decyzja sędziego, jedna dla całej gry).
 *  `hala` — scena hali albo plaży: gotowa piłka z danych meczu; `zrodlo.kadry` — mecz reprezentacji. */
export function pilkaSceny(s: StanGry, m: MeczLive, hala: { pilka?: PilkaMeczu; zrodlo: { dyscyplina: string; kadry?: EdycjaKadr } } | undefined, pogoda: string | undefined): { pilka: PilkaMeczu; zima: boolean } {
  if (hala) {
    const dysc = hala.zrodlo.dyscyplina === "plaza" ? "plaza" as const : "futsal" as const, e = hala.zrodlo.kadry;
    if (e) try { return { pilka: pilkaWpisu(s, e.wpis, e.rok, gospodarzeR(e.wpis, e.rok, s), e.etap), zima: false }; } catch { /* edycja bez danych — piłka z meczu */ }
    return { pilka: hala.pilka ?? pilkaFP({ dysc, poziom: m.poziom || 1, nazwa: "", klucz: dysc, sezon: s.sezon }), zima: false };
  }
  const zima = (() => { try { return pilkaZimowaMeczu(s, m); } catch { return undefined; } })() ?? decyzjaPilkiZimowej({ widok3d: pogoda }).zimowa;
  try { const t = oprawaRozgrywek(s, m); if (t) return { pilka: pilkaDlaTozsamosci(s, t, m.dom.klubId), zima }; } catch { /* mecz bez rozgrywek */ }
  return { pilka: pilkaRozgrywek({ klucz: "sparing", rodzaj: "sparing", poziom: m.poziom, zpn: "", nazwa: "" }, {}), zima };
}
