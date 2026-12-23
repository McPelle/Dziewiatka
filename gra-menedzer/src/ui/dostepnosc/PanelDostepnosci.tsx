// P118 (2.1.18): panel „Dostępność” — ten sam w „Więcej” kariery menedżera i kariery zawodnika (ustawienie urządzenia).
import { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { SKALE_TEKSTU, dostepnosc, sluchajDostepnosci, ustawDostepnosc } from "./index";
import { TRYBY_DALTONIZMU, type TrybDaltonizmu } from "./kolory";
import { Sekcja } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";

const NAZWA_TRYBU: Record<TrybDaltonizmu, string> = { brak: "wyłączony", deuteranopia: "deuteranopia (zielony)", protanopia: "protanopia (czerwony)", tritanopia: "tritanopia (niebieski)" };

function Opcja({ on, t, onPress }: { on: boolean; t: string; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: on ? K.akcent : K.linia }}><Text style={{ color: on ? K.akcent : K.tekst, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{t}</Text></Pressable>;
}

export function PanelDostepnosci() {
  const [, setW] = useState(0);
  useEffect(() => sluchajDostepnosci(() => setW((x) => x + 1)), []);
  const u = dostepnosc();
  return (
    <Sekcja tytul="Dostępność" ikona="♿">
      <Text style={st.maly}>Rozmiar tekstu</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {SKALE_TEKSTU.map((x) => <Opcja key={x} on={u.skalaTekstu === x} t={`${Math.round(x * 100)}%`} onPress={() => ustawDostepnosc({ skalaTekstu: x })} />)}
      </View>
      <Text style={[st.maly, { marginTop: 10 }]}>Tryb dla daltonistów — barwy drużyn na boisku 2D i w statystykach, strefy tabeli ze znakami ▲ ▼</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {TRYBY_DALTONIZMU.map((x) => <Opcja key={x} on={u.daltonizm === x} t={NAZWA_TRYBU[x]} onPress={() => ustawDostepnosc({ daltonizm: x })} />)}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 }}>
        <Text style={[st.tekst, { flex: 1, fontSize: 14 }]}>Czytnik ekranu: odczytuj komentarz tekstowy meczu</Text>
        <Switch value={u.czytnik} onValueChange={(v) => ustawDostepnosc({ czytnik: v })} accessibilityLabel="Czytnik ekranu dla komentarza tekstowego" />
      </View>
      <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>Działa z VoiceOver, TalkBack i czytnikami w przeglądarce. Ustawienia dotyczą tego urządzenia.</Text>
    </Sekcja>
  );
}
