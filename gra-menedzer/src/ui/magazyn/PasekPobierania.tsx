// 2.1.22: pasek postępu strumieniowego pobierania zasobów (magazyn.ts: pobierzZasoby) — dla scen 3D meczu / stadionu.
import { Text, View } from "react-native";
import { CZCIONKA, K } from "../styl";
import { M } from "../motyw";

export function PasekPobierania({ postep, opis = "Pobieram stadion i zawodników…" }: { postep: number; opis?: string }) {
  const p = Math.max(0, Math.min(1, postep));
  return (
    <View style={{ padding: 12, gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}>
      <Text style={{ color: K.tekst, fontSize: 13, fontFamily: CZCIONKA }}>{opis} <Text style={{ fontWeight: "900", color: M.akcent }}>{Math.round(p * 100)}%</Text></Text>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
        <View style={{ width: `${p * 100}%`, height: "100%", backgroundColor: M.akcent }} />
      </View>
    </View>
  );
}
