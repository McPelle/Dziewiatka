import { LOGO_TARCZA, LOGO_TARCZA_WH } from "./zasoby/logo";
import { Image, View, Text } from "react-native";
import { CZCIONKA, K } from "./styl";

// Tło w pasy skoszonej murawy (jak boisko) — subtelne, kładzione pod treść nagłówka.
export function MurawaTlo({ pasy = 10, mocne = false }: { pasy?: number; mocne?: boolean }) {
  const a = mocne ? 0.06 : 0.04;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, flexDirection: "row", overflow: "hidden" }}>
      {Array.from({ length: pasy }).map((_, i) => (
        <View key={i} style={{ flex: 1, backgroundColor: i % 2 === 0 ? `rgba(255,255,255,${a})` : "transparent" }} />
      ))}
      {/* Delikatna poświata u góry + cień u dołu dla głębi. */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, backgroundColor: "rgba(255,255,255,0.12)" }} />
      <View style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 24, backgroundColor: "rgba(0,0,0,0.18)" }} />
    </View>
  );
}

// Herb gry „DZIEWIĄTKA” — tarcza w barwach murawy z wielką złotą 9 i piłką. Rysowany wektorowo (ostry wszędzie).
export function HerbGry({ rozmiar = 96 }: { rozmiar?: number }) {
  // aktualne logo gry: tarcza z „9” i piłką (LOGO_TARCZA, render z Blendera) — to samo co ikona aplikacji
  const w = (rozmiar * LOGO_TARCZA_WH[0]) / LOGO_TARCZA_WH[1];
  return <View style={{ width: w, height: rozmiar, alignItems: "center", justifyContent: "center" }}><Image source={{ uri: LOGO_TARCZA }} style={{ width: w, height: rozmiar }} resizeMode="contain" /></View>;
}

// P10: dawny „Emblemat” gry (piłka ⚽ w złotym pierścieniu) usunięty — jedyny herb gry to tarcza z „9” (HerbGry / LOGO_TARCZA).

