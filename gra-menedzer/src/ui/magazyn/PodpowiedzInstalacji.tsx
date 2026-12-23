// 2.1.22: podpowiedź instalacji gry na iPhonie (Safari nie pokazuje własnego przycisku „Zainstaluj” — instrukcja Apple:
// Udostępnij › Do ekranu początkowego). Z ekranu początkowego gra startuje na pełnym ekranie, a przeglądarka rzadziej
// czyści jej dane (README modułu). Własne piktogramy (Ikona), polski tekst; raz zamknięta — nie wraca.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ikona } from "../Ikona";
import { CZCIONKA, K } from "../styl";
import { pokazPodpowiedzInstalacji, ukryjPodpowiedzInstalacji } from "./magazyn";

export function PodpowiedzInstalacji() {
  const [widoczna, setWidoczna] = useState(() => pokazPodpowiedzInstalacji());
  if (!widoczna) return null;
  return (
    <View style={{ marginTop: 14, backgroundColor: "rgba(90,169,255,0.10)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(90,169,255,0.35)" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Ikona nazwa="pobierz" rozmiar={16} kolor="#5aa9ff" />
        <Text style={{ color: "#5aa9ff", fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>ZAINSTALUJ GRĘ NA IPHONIE</Text>
      </View>
      <Text style={{ color: K.tekst, fontSize: 13, marginTop: 6, fontFamily: CZCIONKA }}>1. Stuknij <Text style={{ fontWeight: "900" }}>Udostępnij</Text> na pasku Safari (kwadrat ze strzałką w górę).</Text>
      <Text style={{ color: K.tekst, fontSize: 13, marginTop: 2, fontFamily: CZCIONKA }}>2. Wybierz <Text style={{ fontWeight: "900" }}>Do ekranu początkowego</Text> i potwierdź „Dodaj”.</Text>
      <Text style={{ color: K.szary, fontSize: 12, marginTop: 6, fontFamily: CZCIONKA }}>Gra uruchomi się na pełnym ekranie i lepiej zachowa zapisy oraz pliki do gry bez internetu.</Text>
      <Pressable accessibilityRole="button" onPress={() => { ukryjPodpowiedzInstalacji(); setWidoczna(false); }} style={{ alignSelf: "flex-end", marginTop: 8, paddingVertical: 8, paddingHorizontal: 14, minHeight: 44, justifyContent: "center", borderRadius: 10, borderWidth: 1, borderColor: "rgba(90,169,255,0.5)" }}>
        <Text style={{ color: "#5aa9ff", fontWeight: "800", fontFamily: CZCIONKA }}>Rozumiem</Text>
      </Pressable>
    </View>
  );
}
