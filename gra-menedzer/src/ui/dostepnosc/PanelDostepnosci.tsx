// P118 (2.1.18): panel „Dostępność” — ten sam w „Więcej” kariery menedżera i kariery zawodnika (ustawienie urządzenia).
import { useEffect, useState } from "react";
import { Pressable, Switch, Text, View } from "react-native";
import { SKALA_KROK, SKALA_MAX, SKALA_MIN, SKALE_TEKSTU, dostepnosc, skalaSystemowa, skalaTekstu, sluchajDostepnosci, ustawDostepnosc } from "./index";
import { TRYBY_DALTONIZMU, type TrybDaltonizmu } from "./kolory";
import { Sekcja } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";

const NAZWA_TRYBU: Record<TrybDaltonizmu, string> = { brak: "wyłączony", deuteranopia: "deuteranopia (zielony)", protanopia: "protanopia (czerwony)", tritanopia: "tritanopia (niebieski)" };

function Opcja({ on, t, onPress }: { on: boolean; t: string; onPress: () => void }) {
  return <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={onPress} style={{ paddingHorizontal: 12, minHeight: 40, justifyContent: "center", borderRadius: 20, borderWidth: 1, borderColor: on ? K.akcent : K.linia }}><Text style={{ color: on ? K.akcent : K.tekst, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{t}</Text></Pressable>;
}

/** G2-C: suwak skali tekstu (bez zależności): przeciągnięcie albo dotknięcie toru; czytnik ekranu — „zwiększ / zmniejsz”. */
function SuwakSkali({ wartosc, onZmiana }: { wartosc: number; onZmiana: (x: number) => void }) {
  const [szer, setSzer] = useState(0);
  const zX = (x: number) => { if (szer <= 0) return; onZmiana(Math.round((SKALA_MIN + Math.max(0, Math.min(1, x / szer)) * (SKALA_MAX - SKALA_MIN)) * 100) / 100); };
  const krok = (d: number) => onZmiana(Math.round(Math.min(SKALA_MAX, Math.max(SKALA_MIN, wartosc + d * SKALA_KROK)) * 100) / 100);
  const pos = (wartosc - SKALA_MIN) / (SKALA_MAX - SKALA_MIN);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
      <Pressable accessibilityLabel="Mniejszy tekst" onPress={() => krok(-1)} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><Text style={[st.tekst, { fontSize: 14 }]}>A−</Text></Pressable>
      <View accessibilityRole="adjustable" accessibilityLabel="Rozmiar tekstu" accessibilityValue={{ min: Math.round(SKALA_MIN * 100), max: Math.round(SKALA_MAX * 100), now: Math.round(wartosc * 100), text: `${Math.round(wartosc * 100)}%` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => krok(e.nativeEvent.actionName === "increment" ? 1 : -1)}
        onLayout={(e) => setSzer(e.nativeEvent.layout.width)} onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => zX(e.nativeEvent.locationX)} onResponderMove={(e) => zX(e.nativeEvent.locationX)}
        style={{ flex: 1, height: 44, justifyContent: "center" }}>
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: K.linia }}>
          <View style={{ width: `${pos * 100}%`, height: 6, borderRadius: 3, backgroundColor: K.akcent }} />
        </View>
        <View pointerEvents="none" style={{ position: "absolute", left: Math.max(0, pos * szer - 11), width: 22, height: 22, borderRadius: 11, backgroundColor: K.akcent, borderWidth: 2, borderColor: K.tekst }} />
      </View>
      <Pressable accessibilityLabel="Większy tekst" onPress={() => krok(1)} style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><Text style={[st.tekst, { fontSize: 18 }]}>A+</Text></Pressable>
    </View>
  );
}

export function PanelDostepnosci() {
  const [, setW] = useState(0);
  useEffect(() => sluchajDostepnosci(() => setW((x) => x + 1)), []);
  const u = dostepnosc();
  return (
    <Sekcja tytul="Dostępność" ikona="♿">
      <Text style={st.maly}>Rozmiar tekstu: {Math.round(skalaTekstu() * 100)}%{u.skalaTekstu === "system" ? " (jak w ustawieniach systemu)" : ""}</Text>
      <View accessibilityRole="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        <Opcja on={u.skalaTekstu === "system"} t={`Systemowy (${Math.round(skalaSystemowa() * 100)}%)`} onPress={() => ustawDostepnosc({ skalaTekstu: "system" })} />
        {SKALE_TEKSTU.map((x) => <Opcja key={x} on={u.skalaTekstu === x} t={`${Math.round(x * 100)}%`} onPress={() => ustawDostepnosc({ skalaTekstu: x })} />)}
      </View>
      <SuwakSkali wartosc={skalaTekstu()} onZmiana={(x) => ustawDostepnosc({ skalaTekstu: x })} />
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
