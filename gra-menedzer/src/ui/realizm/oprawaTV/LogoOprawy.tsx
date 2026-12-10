// Logo rozgrywek na grafice TV (osobny moduł — bez cyklu importów OprawaTV ↔ oprawaTV/*; OprawaTV re-eksportuje).
import { View } from "react-native";
import type { OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { LogoLigi } from "../../LogoLigi";
import { LogoEdycji } from "../../reprezentacje/NaszywkiMeczuR";

/** Logo rozgrywek na grafice TV: logo EDYCJI turnieju reprezentacji (wektor bez tła, <LogoEdycji>) albo emblemat ligi/pucharu (<LogoLigi>). */
export function LogoOprawy({ o, rozmiar, maxSzer, plakietka, cien, znak }: { o: OprawaRozgrywek; rozmiar: number; maxSzer?: number; plakietka?: boolean; cien?: boolean; znak?: boolean }) {
  if (o.logoObraz) {
    const wys = Math.round(Math.min(rozmiar * 1.25, (maxSzer ?? 999) / Math.max(0.2, o.logoObraz.prop)));
    return <View style={plakietka ? { backgroundColor: "rgba(255,255,255,0.94)", borderRadius: 3, padding: 1.5 } : undefined}><LogoEdycji o={o.logoObraz} wys={wys} /></View>;
  }
  return o.logo ? <LogoLigi nazwa={o.logo.nazwa} poziom={o.logo.poziom} rozmiar={rozmiar} maxSzer={maxSzer} plakietka={plakietka} cien={cien} znak={znak} /> : null;
}
