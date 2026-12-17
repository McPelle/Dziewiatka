// Skaner twarzy (łatka 1.17.1) — przycisk w edytorze wyglądu (wspólny dla 3 kreatorów: zawodnik w karierze zawodnika,
// menedżer, zawodnik w karierze menedżera). Mały plik w paczce startowej; okno i silnik ładowane leniwie (leniwe/skaner).
// W aplikacji natywnej (brak przeglądarki/WebAssembly) przycisk jest ukryty — kreator działa jak dotąd.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SkanerTwarzy } from "../leniwe/skaner";
import { K, st } from "../styl";
import { ODST } from "../ds/tokeny";
import { skanerDostepny } from "./dostepnosc";
import type { RolaOsoby } from "../three/twarzParametry";

export function PrzyciskSkanera({ dna, wiek, rola, v, baza, onZastosuj }: {
  dna: number; wiek: number; rola: RolaOsoby; v: Record<string, number>; baza: Record<string, number>; onZastosuj: (v: Record<string, number>) => void;
}) {
  const [otwarty, setOtwarty] = useState(false);
  if (!skanerDostepny()) return null;
  return (
    <View style={{ marginHorizontal: ODST.m, marginTop: 6 }}>
      <Pressable onPress={() => setOtwarty(true)} accessibilityRole="button" accessibilityLabel="Skaner twarzy: wygląd z selfie"
        style={[st.przyciskMaly, { marginBottom: 0, borderColor: "rgba(255,206,71,0.55)", flexDirection: "row", alignItems: "center", gap: 10 }]}>
        <Text style={{ fontSize: 22 }}>📷</Text>
        <View style={{ flex: 1 }}>
          <Text style={[st.przyciskMalyTekst, { textAlign: "left", color: K.akcent }]}>Skaner twarzy — wygląd z selfie</Text>
          <Text style={[st.maly, { fontSize: 12 }]}>Zdjęcie zostaje w urządzeniu; gra zapisuje tylko parametry twarzy.</Text>
        </View>
      </Pressable>
      {otwarty ? <SkanerTwarzy osoba={{ dna, wiek, rola }} v={v} baza={baza} onZastosuj={onZastosuj} onZamknij={() => setOtwarty(false)} /> : null}
    </View>
  );
}
