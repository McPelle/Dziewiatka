// Podgląd na żywo obok kreatora (łatka 1.12) — JEDEN układ dla kreatora zawodnika (oba tryby: kariera zawodnika i menedżer
// tworzący piłkarza) i kreatora menedżera:
//   UkladPodgladu  — telefon (pion): podgląd przypięty u góry (position: sticky), opcje przewijają się pod nim;
//                    szeroki ekran (≥ 820 px): podgląd w kolumnie obok opcji, też przypięty.
//   Sterowanie360  — obrót o 45° w lewo/prawo, auto-obrót, przybliżenie +/−, Przód / Plecy (Api360 sceny 3D).
// Scena 3D powstaje RAZ (Stroj360 → Widok360); zmiana opcji podaje nowy klucz `odswiez` i scena podmienia samą postać
// (tekstury stroju z pamięci, wspólne geometrie modelu) — bez tworzenia renderera, sceny i kamery przy każdym suwaku.
import { useState, type ReactNode } from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import type { Api360 } from "../stroj360/typy";
import { CZCIONKA, K, web } from "../styl";

/** Szerokość, od której podgląd stoi obok opcji (tablet poziomo, komputer). */
export const SZEROKI_KREATOR = 820;
export const useSzerokiKreator = () => useWindowDimensions().width >= SZEROKI_KREATOR;

/** Wysokość sceny 3D podglądu: na telefonie ok. 30% ekranu (opcje muszą być widoczne pod spodem), na szerokim do 520 px. */
export function wysokoscPodgladu(w: number, h: number, szeroki: boolean): number {
  if (szeroki) return Math.max(360, Math.min(520, Math.round(h * 0.62)));
  return Math.max(200, Math.min(300, Math.round(h * 0.3)));
}

export function UkladPodgladu({ podglad, children }: { podglad: ReactNode; children: ReactNode }) {
  const szeroki = useSzerokiKreator();
  if (szeroki) {
    return (
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
        <View style={[{ width: 380 }, web({ position: "sticky", top: 8, alignSelf: "flex-start", zIndex: 5 })]}>{podglad}</View>
      </View>
    );
  }
  return (
    <View>
      {/* przypięty u góry: przewijane opcje wjeżdżają pod podgląd (tło kryje, by tekst nie prześwitywał) */}
      <View style={[{ zIndex: 5, backgroundColor: "#07101b", borderBottomWidth: 1, borderBottomColor: K.linia, paddingBottom: 4 }, web({ position: "sticky", top: 0, boxShadow: "0 6px 14px rgba(0,0,0,0.45)" })]}>{podglad}</View>
      {children}
    </View>
  );
}

const Btn = ({ t, a11y, on, akt }: { t: string; a11y: string; on: () => void; akt?: boolean }) => (
  <Pressable onPress={on} hitSlop={4} accessibilityRole="button" accessibilityLabel={a11y} accessibilityState={{ selected: !!akt }}
    style={{ minWidth: 34, height: 30, paddingHorizontal: 8, borderRadius: 15, alignItems: "center", justifyContent: "center", marginHorizontal: 2, marginBottom: 4,
      borderWidth: 1, borderColor: akt ? K.akcent : "rgba(255,255,255,0.22)", backgroundColor: akt ? "rgba(255,206,71,0.2)" : "rgba(5,8,13,0.55)" }}>
    <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{t}</Text>
  </Pressable>
);

/** Przyciski obrotu i przybliżenia pod sceną 3D (obok gestów: przeciąganie, szczypanie, kółko). */
export function Sterowanie360({ api }: { api: Api360 | null }) {
  const [auto, setAuto] = useState(true);
  const a = api;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 4 }}>
      <Btn t="⟲" a11y="Obróć w lewo" on={() => { a?.obroc?.(-Math.PI / 4); setAuto(false); }} />
      <Btn t={auto ? "⏸" : "▶"} a11y={auto ? "Zatrzymaj obrót" : "Obracaj automatycznie"} akt={auto} on={() => { const n = !auto; a?.auto?.(n); setAuto(n); }} />
      <Btn t="⟳" a11y="Obróć w prawo" on={() => { a?.obroc?.(Math.PI / 4); setAuto(false); }} />
      <Btn t="−" a11y="Oddal" on={() => a?.przybliz?.(0.8)} />
      <Btn t="+" a11y="Przybliż" on={() => a?.przybliz?.(1.25)} />
      <Btn t="Przód" a11y="Pokaż przód" on={() => { a?.pokaz("przod"); setAuto(false); }} />
      <Btn t="Plecy" a11y="Pokaż plecy" on={() => { a?.pokaz("plecy"); setAuto(false); }} />
    </View>
  );
}
