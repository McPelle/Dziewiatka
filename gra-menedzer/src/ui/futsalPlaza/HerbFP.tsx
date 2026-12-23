// Herb klubu hali i plaży: prawdziwy herb klubu z oficjalnego źródła ligi (data/herbyFutsal.ts — także z logo sponsora,
// decyzja gracza 23.12), a gdy go brak — emblemat gry w barwach z nazwy (jak dotąd, bez dziury w wierszu).
import { Image, View } from "react-native";
import { HERBY_FUTSAL } from "../../data/herbyFutsal";
import { barwyKlubu } from "../../data/barwy";
import { HerbGenerowany } from "../HerbGen";

/** Ten sam herb sekcji futsalu dla klubu o nazwie z tabeli ligi (np. „Legia Warszawa” w futsalu = herb sekcji futsalu). */
export const maHerbFP = (nazwa: string) => !!HERBY_FUTSAL[nazwa.trim()];
export function HerbFP({ nazwa, rozmiar = 16 }: { nazwa: string; rozmiar?: number }) {
  const z = HERBY_FUTSAL[nazwa.trim()];
  if (z) return <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}><Image source={z} style={{ width: rozmiar, height: rozmiar }} resizeMode="contain" /></View>;
  const [t, a] = barwyKlubu(nazwa);
  return <HerbGenerowany nazwa={nazwa} tlo={t} akcent={a} rozmiar={rozmiar} />;
}
