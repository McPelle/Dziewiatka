// Wspólny przycisk zamknięcia okien i arkuszy (prośba gracza #1039: „X u góry całkiem nie widać”). Zamiast znaku czcionki „✕”
// (na części Androidów i w trybie wysokiego kontrastu brak glifu albo cienka kreska ginąca na granatowym tle) — ikona wektorowa
// z grubą kreską, jasne kółko z obrysem i cieniem: kontrast ikony do tła ≥ 7:1, cel dotyku 44 px (DOTYK), etykieta dostępności.
import { memo } from "react";
import { Pressable, View } from "react-native";
import { Ikona } from "../Ikona";
import { DOTYK, KOL, WEB } from "./tokeny";

export const PrzyciskZamknij = memo(function PrzyciskZamknij({ onPress, etykieta = "Zamknij", jasny, rozmiar = DOTYK }: { onPress: () => void; etykieta?: string; /** na jasnym/zdjęciowym tle: ciemna szyba */ jasny?: boolean; rozmiar?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etykieta} hitSlop={6}
      style={({ pressed }) => ({ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: jasny ? (pressed ? "rgba(0,0,0,0.75)" : "rgba(0,0,0,0.55)") : pressed ? KOL.pow3 : "#22334d", borderWidth: 1.5, borderColor: "rgba(255,255,255,0.38)",
        transform: [{ scale: pressed ? 0.94 : 1 }],
        ...(WEB ? { boxShadow: "0 2px 10px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.16)" } : {}) })}>
      <View pointerEvents="none"><Ikona nazwa="zamknij" rozmiar={Math.round(rozmiar * 0.45)} kolor="#ffffff" grubosc={2.8} wypelnienie={0} /></View>
    </Pressable>
  );
});
