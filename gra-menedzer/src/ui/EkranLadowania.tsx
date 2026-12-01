// Ekran ładowania z logo gry (Inkscape) — przy starcie aplikacji i wczytywaniu kariery.
import { ActivityIndicator, Image, Text, View } from "react-native";
import { LOGO_NAPIS, LOGO_NAPIS_WH, LOGO_TARCZA, LOGO_TARCZA_WH } from "./zasoby/logo";
import { CZCIONKA, K } from "./styl";

export function EkranLadowania({ tekst }: { tekst?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Image source={{ uri: LOGO_TARCZA }} style={{ width: 120, height: 120 * LOGO_TARCZA_WH[1] / LOGO_TARCZA_WH[0] }} resizeMode="contain" />
      <Image source={{ uri: LOGO_NAPIS }} style={{ width: 260, height: 260 * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0], marginTop: 10 }} resizeMode="contain" />
      <ActivityIndicator color={K.akcent} style={{ marginTop: 22 }} />
      {tekst ? <Text style={{ color: K.szary, marginTop: 10, fontFamily: CZCIONKA, fontSize: 13 }}>{tekst}</Text> : null}
    </View>
  );
}
