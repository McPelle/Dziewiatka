import { Pressable, Text } from "react-native";
import { CZCIONKA, K, szklo3D } from "./styl";
import { M } from "./motyw";
import { useWstecz } from "./ds/wstecz";

/** Wspólny przycisk „‹ Wstecz” paska powrotu (cel dotyku ≥ 40 px) — Nowa gra, Więcej, Wczytaj, Wszystkie ligi, Szybki mecz, Wyzwania. */
export function PrzyciskWstecz({ onPress, etykieta = "Wstecz" }: { onPress: () => void; etykieta?: string }) {
  useWstecz(onPress); // Esc / systemowe „wstecz” Androida robi to samo co ten przycisk (ds/wstecz)
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityRole="button" accessibilityLabel={etykieta}
      style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", minHeight: 40, paddingHorizontal: 12, borderRadius: 12, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.linia, ...szklo3D, opacity: pressed ? 0.8 : 1 }]}>
      <Text style={{ color: M.akcent, fontSize: 17, fontWeight: "900", marginRight: 4, fontFamily: CZCIONKA }}>‹</Text>
      <Text style={{ color: K.tekst, fontSize: 14, fontWeight: "700", fontFamily: CZCIONKA }}>{etykieta}</Text>
    </Pressable>
  );
}
