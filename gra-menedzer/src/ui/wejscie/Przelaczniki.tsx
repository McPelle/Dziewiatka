// EW1 (2.4.0): muzyka i dźwięki — dwa okrągłe przyciski w rogu menu i te same przełączniki w ustawieniach (jeden stan: muzyka.ts).
import { useSyncExternalStore } from "react";
import { Pressable, Text, View } from "react-native";
import { Ikona } from "../Ikona";
import { dzwiekiWlaczone, muzykaWlaczona, ustawDzwieki, ustawMuzyke } from "../muzyka";
import { CZCIONKA, K, web } from "../styl";

const sluch = new Set<() => void>(), zmiana = () => sluch.forEach((f) => f()), sub = (f: () => void) => { sluch.add(f); return () => { sluch.delete(f); }; };
const usePrzelaczniki = () => useSyncExternalStore(sub, () => (muzykaWlaczona() ? 1 : 0) + (dzwiekiWlaczone() ? 2 : 0), () => 3);
const LISTA = [{ ikona: "sluchawki", nazwa: "Muzyka", bit: 1, na: () => ustawMuzyke(!muzykaWlaczona()) }, { ikona: "glosnik", nazwa: "Dźwięki", bit: 2, na: () => ustawDzwieki(!dzwiekiWlaczone()) }] as const;

/** Róg menu: słuchawki (muzyka) i głośnik (dźwięki); wyłączone — przekreślone i przygaszone. */
export function RogDzwieku({ rozmiar }: { rozmiar: number }) {
  const s = usePrzelaczniki();
  return <View style={{ flexDirection: "row", gap: Math.max(8, rozmiar * 0.2) }}>{LISTA.map((p) => { const wl = !!(s & p.bit); return (
    <Pressable key={p.nazwa} onPress={() => { p.na(); zmiana(); }} accessibilityRole="switch" accessibilityState={{ checked: wl }} accessibilityLabel={`${p.nazwa}: ${wl ? "wł." : "wył."}`}
      style={({ pressed }) => ({ width: rozmiar, height: rozmiar, borderRadius: rozmiar * 0.3, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,17,28,0.66)", borderWidth: 1, borderColor: wl ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.12)", transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      <Ikona nazwa={p.ikona} rozmiar={rozmiar * 0.48} kolor={wl ? "#e6eef8" : "#7e8da0"} />
      {wl ? null : <View pointerEvents="none" style={{ position: "absolute", width: rozmiar * 0.62, height: 2.5, borderRadius: 2, backgroundColor: "#e6eef8", ...web({ transform: "rotate(-45deg)", boxShadow: "0 0 0 1.5px rgba(10,17,28,.9)" }) }} />}
    </Pressable>); })}</View>;
}
/** Ustawienia: dwa przełączniki z podpisem. */
export function PrzelacznikiDzwieku() {
  const s = usePrzelaczniki();
  return <View style={{ flexDirection: "row", gap: 10 }}>{LISTA.map((p) => { const wl = !!(s & p.bit); return (
    <Pressable key={p.nazwa} onPress={() => { p.na(); zmiana(); }} accessibilityRole="switch" accessibilityState={{ checked: wl }} accessibilityLabel={`${p.nazwa}: ${wl ? "wł." : "wył."}`}
      style={({ pressed }) => ({ flex: 1, minHeight: 52, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1, borderColor: wl ? "rgba(255,206,71,0.55)" : K.liniaMocna, backgroundColor: wl ? "rgba(255,206,71,0.10)" : "rgba(255,255,255,0.03)", transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Ikona nazwa={p.ikona} rozmiar={20} kolor={wl ? K.akcent : K.szary} /><Text style={{ color: wl ? K.akcent : K.szary, fontSize: 14, fontWeight: "800", fontFamily: CZCIONKA }}>{p.nazwa}: {wl ? "wł." : "wył."}</Text>
    </Pressable>); })}</View>;
}
