// 2.1.22 (c): ten sam ekran co EkranRozgrzewki (Rozgrzewka.tsx: pełnoekranowa zasłona + wspólny pasek pobierania), ale BEZ silnika
// portretów — App.tsx wczytuje EkranRozgrzewki (Twarz → pula portretów, ok. 4,5 MB JS) leniwie i do tego czasu pokazuje ten ekran.
// Zmiana wyglądu w Rozgrzewka.tsx → także tutaj (style 1:1).
import type { ReactNode } from "react";
import { View } from "react-native";
import { PasekPobierania } from "./PasekPobierania";
import { TLO_OKNA_PELNEGO } from "../styl";

export function ZaslonaRozgrzewki({ postep, opis, children }: { postep: number; opis: string; children?: ReactNode }) {
  return (
    <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, zIndex: 80, backgroundColor: TLO_OKNA_PELNEGO, justifyContent: "center", paddingHorizontal: 24 }} accessibilityLabel="Wczytywanie">
      {children}
      <View style={{ width: "100%", maxWidth: 480, alignSelf: "center" }}><PasekPobierania postep={postep} opis={opis} /></View>
    </View>
  );
}
