// Herb klubu jako znak wodny w karcie (jak w FIFA/FM): duży, obrócony, ~8% krycia, przycięty krawędzią karty.
// Jedna warstwa (bez backdrop-filter); karta-rodzic powinna mieć overflow: "hidden".
import { View } from "react-native";
import type { Klub } from "../engine/types";
import { Herb } from "./Herb";
import { motywKlubu, znakWodny } from "./motyw";

export function ZnakWodny({ klub, rozmiar = 170, prawo = -34, gora = -26, krycie = 0.08 }: { klub: Klub; rozmiar?: number; prawo?: number; gora?: number; krycie?: number }) {
  if (!motywKlubu() || !znakWodny()) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", right: prawo, top: gora, width: rozmiar, height: rozmiar, opacity: krycie, transform: [{ rotate: "-14deg" }] }}>
      <Herb klub={klub} rozmiar={rozmiar} />
    </View>
  );
}
