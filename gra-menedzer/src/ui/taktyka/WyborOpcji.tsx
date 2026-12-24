// Wybór jednej opcji (chipy) — wspólny komponent ekranów taktyki: 11-osobowa (TaktykaPanel) oraz hala i plaża (TaktykaHaliPlazy).
import { Pressable, Text, View } from "react-native";
import { CZCIONKA, K, st } from "../styl";
import { Ikona } from "../Ikona";

export type Opcja<T extends string> = [T, string];
export function Wybor<T extends string>({ tytul, opis, wartosc, opcje, na, blokada }: { tytul: string; opis?: string; wartosc: T; opcje: Opcja<T>[]; na: (v: T) => void; blokada?: string }) {
  return (
    <View style={{ marginTop: 8, opacity: blokada ? 0.55 : 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>{blokada ? <Ikona nazwa="klodka" rozmiar={14} kolor={K.szary} /> : null}<Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{tytul}</Text></View>
      <View style={[st.wiersz, { flexWrap: "wrap" }]}>
        {opcje.map(([v, et]) => {
          const akt = v === wartosc;
          return (
            <Pressable key={v} disabled={!!blokada} onPress={() => na(v)} style={[st.chip, akt && st.chipAktywny]} accessibilityRole="radio" accessibilityState={{ selected: akt, disabled: !!blokada }}>
              <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600", fontSize: 12.5 }}>{et}</Text>
            </Pressable>
          );
        })}
      </View>
      {blokada ? <Text style={[st.maly, { fontSize: 11 }]}>{blokada}</Text> : opis ? <Text style={[st.maly, { fontSize: 11 }]}>{opis}</Text> : null}
    </View>
  );
}
