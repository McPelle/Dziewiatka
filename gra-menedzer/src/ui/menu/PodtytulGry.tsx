import { Text, View } from "react-native";
import { PODTYTUL_GRY } from "../nazwaGry";
import { CZCIONKA, K, web } from "../styl";

/** Podtytuł pod napisem DZIEWIĄTKA: „PIŁKARSKI ŚWIAT” (nazwa gry od 2.0.0) — złote wersaliki z rozstrzeleniem i liniami po bokach. */
export function PodtytulGry({ rozmiar = 13 }: { rozmiar?: number }) {
  return (
    <View accessibilityRole="text" accessibilityLabel={PODTYTUL_GRY} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 }}>
      <View style={{ width: 26, height: 1.5, backgroundColor: "rgba(255,206,71,0.7)" }} />
      <Text style={{ color: K.akcent, fontSize: rozmiar, fontWeight: "900", letterSpacing: rozmiar * 0.32, textTransform: "uppercase", fontFamily: CZCIONKA, ...web({ textShadow: "0 2px 10px rgba(0,0,0,0.85)" }) }}>{PODTYTUL_GRY}</Text>
      <View style={{ width: 26, height: 1.5, backgroundColor: "rgba(255,206,71,0.7)" }} />
    </View>
  );
}
