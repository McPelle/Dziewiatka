// Sterowanie dotykowe nowego meczu 3D (etap B, krok 11 — wersja rozbudowana na prośbę gracza 22.12):
//  • GAŁKA PŁYWAJĄCA: pojawia się tam, gdzie kciuk dotknie lewej części ekranu. Wychylenie do 85% = bieg z płynnym tempem
//    (trucht → bieg), dalej — strefa SPRINTU na zewnętrznym pierścieniu (pierścień się zapala). Bez osobnego przycisku sprintu.
//  • PRZYCISKI KONTEKSTOWE na łuku pod prawym kciukiem: główna akcja największa, przytrzymanie ładuje siłę (pierścień mocy),
//    puszczenie = wykonanie z siłą 0–1. Zestaw zmienia się płynnie: atak / obrona.
//      atak:   STRZAŁ · PODANIE · GÓRĄ · PROSTOPADŁE · ZWÓD · OSŁONA
//      obrona: ODBIÓR · PRESSING · WŚLIZG · ZMIANA · PODWOJENIE · WYJŚCIE BR.
//  Rozstrzygnięcie akcji zostaje w silniku meczu (decyzje „meczu z oczu zawodnika”) — przycisk wybiera decyzję, a w 3D
//  uruchamia ruch ciała (wślizg, zwód, osłona, doskok) w fizyce rdzenia.
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

export type Akcja = "strzal" | "podanieZiemia" | "podanieGora" | "prostopadle" | "zwod" | "oslona" | "odbior" | "pressing" | "wslizg" | "zmiana" | "podwojenie" | "wyjscieBr";
interface DefPrzycisku { akcja: Akcja; podpis: string; kolor: string; ikona: string; /** przytrzymanie ładuje siłę */ sila?: boolean }
export const ZESTAWY: Record<"atak" | "obrona", DefPrzycisku[]> = {
  atak: [
    { akcja: "strzal", podpis: "STRZAŁ", kolor: "#e5383b", sila: true, ikona: "M4 18 L20 6 M14 6 H20 V12" },
    { akcja: "podanieZiemia", podpis: "PODANIE", kolor: "#2f7de1", sila: true, ikona: "M3 15 H17 M13 11 L17 15 L13 19" },
    { akcja: "podanieGora", podpis: "GÓRĄ", kolor: "#18a87b", sila: true, ikona: "M3 18 Q11 0 19 16 M15 14 L19 16 L19.5 11.5" },
    { akcja: "prostopadle", podpis: "PROSTOPADŁE", kolor: "#7b5cff", sila: true, ikona: "M4 19 L18 5 M6 5 V11 M3 8 H9 M12 5 H18 V11" },
    { akcja: "zwod", podpis: "ZWÓD", kolor: "#f08c00", ikona: "M4 18 C10 18 8 6 14 6 S20 12 20 12 M17 9 L20 12 L16 13" },
    { akcja: "oslona", podpis: "OSŁONA", kolor: "#5f6b7a", ikona: "M12 3 L19 6 V12 C19 16 16 19 12 21 C8 19 5 16 5 12 V6 Z" },
  ],
  obrona: [
    { akcja: "odbior", podpis: "ODBIÓR", kolor: "#e5383b", ikona: "M5 17 L12 10 L19 17 M8 7 H16" },
    { akcja: "pressing", podpis: "PRESSING", kolor: "#f08c00", sila: true, ikona: "M4 12 H14 M10 7 L15 12 L10 17 M18 6 V18" },
    { akcja: "wslizg", podpis: "WŚLIZG", kolor: "#c2185b", ikona: "M3 17 H15 L20 12 M6 13 L11 9 L14 12" },
    { akcja: "zmiana", podpis: "ZMIANA", kolor: "#5f6b7a", ikona: "M5 9 H17 L14 6 M19 15 H7 L10 18" },
    { akcja: "podwojenie", podpis: "PODWOJENIE", kolor: "#2f7de1", ikona: "M7 9 A3 3 0 1 0 7.01 9 M17 9 A3 3 0 1 0 17.01 9 M3 19 C4 14 10 14 11 19 M13 19 C14 14 20 14 21 19" },
    { akcja: "wyjscieBr", podpis: "WYJŚCIE BR.", kolor: "#18a87b", ikona: "M6 20 V9 Q6 4 12 4 Q18 4 18 9 V20 M9 13 H15" },
  ],
};
/** Układ na łuku (odległości od prawego dolnego rogu): [right, bottom, średnica]. Pierwszy — główny. */
const UKLAD: [number, number, number][] = [[24, 34, 92], [130, 26, 72], [112, 112, 66], [30, 140, 66], [196, 104, 56], [104, 196, 56]];

const CIEN = Platform.OS === "web" ? ({ boxShadow: "0 4px 14px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.35)" } as object) : { elevation: 6 };

/** Próg strefy sprintu (wychylenie gałki 0..1). */
export const PROG_SPRINTU = 0.85;
/** Prędkość docelowa z wychylenia gałki: < próg — bieg proporcjonalny (do 68% prędkości maks.), ≥ próg — sprint (100%). */
export function tempoZGalki(w: number): { tempo: number; sprint: boolean } {
  if (w < 0.08) return { tempo: 0, sprint: false };
  if (w >= PROG_SPRINTU) return { tempo: 1, sprint: true };
  return { tempo: 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06, sprint: false };
}

/** Gałka pływająca: obszar dotyku = lewa część ekranu; kierunek × wychylenie (0..1), sprint przy krawędzi. */
export function Galka({ onZmiana, R = 64 }: { onZmiana: (x: number, y: number, sprint: boolean) => void; R?: number }) {
  const [srodek, setSrodek] = useState<[number, number] | null>(null);
  const [p, setP] = useState<[number, number]>([0, 0]);
  const pocz = useRef<[number, number]>([0, 0]);
  const sprint = Math.hypot(p[0], p[1]) / R >= PROG_SPRINTU;
  const ruch = (e: GestureResponderEvent) => {
    const { locationX, locationY } = e.nativeEvent; let dx = locationX - pocz.current[0], dy = locationY - pocz.current[1];
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    setP([dx, dy]); const w = Math.min(1, d / R); onZmiana((dx / R), (dy / R), w >= PROG_SPRINTU);
  };
  const start = (e: GestureResponderEvent) => { const { locationX, locationY } = e.nativeEvent; pocz.current = [locationX, locationY]; setSrodek([locationX, locationY]); setP([0, 0]); };
  const koniec = () => { setSrodek(null); setP([0, 0]); onZmiana(0, 0, false); };
  const [cx, cy] = srodek ?? [96, 0];
  return (
    <View testID="galka" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={start} onResponderMove={ruch} onResponderRelease={koniec} onResponderTerminate={koniec}
      style={{ position: "absolute", left: 0, bottom: 0, width: "45%", height: "55%" }}>
      <View pointerEvents="none" style={srodek ? { position: "absolute", left: cx - R - 14, top: cy - R - 14 } : { position: "absolute", left: 34, bottom: 34 }}>
        <Svg width={(R + 14) * 2} height={(R + 14) * 2}>
          {/* strefa sprintu: zewnętrzny pierścień, zapala się przy wychyleniu ≥ 85% */}
          <Circle cx={R + 14} cy={R + 14} r={R + 8} stroke={sprint ? "#f4c430" : "rgba(255,255,255,0.22)"} strokeWidth={sprint ? 7 : 4} fill="none" />
          <Circle cx={R + 14} cy={R + 14} r={R * PROG_SPRINTU} stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} strokeDasharray="4 6" fill="rgba(10,20,34,0.28)" />
        </Svg>
        <View style={{ position: "absolute", left: R + 14 - 26 + p[0], top: R + 14 - 26 + p[1], width: 52, height: 52, borderRadius: 26, backgroundColor: sprint ? "#f4c430" : "rgba(235,240,246,0.92)", borderWidth: 2, borderColor: "#fff", ...CIEN }} />
        {sprint ? <Text style={{ position: "absolute", top: -6, width: (R + 14) * 2, textAlign: "center", color: "#f4c430", fontWeight: "900", fontSize: 11, letterSpacing: 2 }}>SPRINT</Text> : null}
      </View>
    </View>
  );
}

function Przycisk({ d, uklad, onAkcja }: { d: DefPrzycisku; uklad: [number, number, number]; onAkcja: (a: Akcja, sila: number) => void }) {
  const [right, bottom, D] = uklad;
  const [sila, setSila] = useState(0); const t0 = useRef(0); const raf = useRef(0);
  const skala = useRef(new Animated.Value(1)).current;
  const wcisk = () => {
    Animated.spring(skala, { toValue: 0.9, useNativeDriver: Platform.OS !== "web", speed: 40 }).start();
    t0.current = Date.now();
    if (d.sila) { const k = () => { setSila(Math.min(1, (Date.now() - t0.current) / 900)); raf.current = requestAnimationFrame(k); }; raf.current = requestAnimationFrame(k); }
  };
  const pusc = () => {
    Animated.spring(skala, { toValue: 1, useNativeDriver: Platform.OS !== "web", speed: 30, bounciness: 8 }).start();
    cancelAnimationFrame(raf.current);
    const s = d.sila ? Math.max(0.15, Math.min(1, (Date.now() - t0.current) / 900)) : 1; setSila(0); onAkcja(d.akcja, s);
  };
  const r = D / 2, obw = 2 * Math.PI * (r - 3);
  return (
    <Animated.View testID={`przycisk-${d.akcja}`} onStartShouldSetResponder={() => true} onResponderGrant={wcisk} onResponderRelease={pusc} onResponderTerminate={pusc}
      style={{ position: "absolute", right, bottom, width: D, height: D, transform: [{ scale: skala }] }}>
      <View style={{ width: D, height: D, borderRadius: r, backgroundColor: d.kolor, borderWidth: 2, borderColor: "rgba(255,255,255,0.85)", alignItems: "center", justifyContent: "center", ...CIEN }}>
        <Svg width={D * 0.36} height={D * 0.36} viewBox="0 0 24 24"><Path d={d.ikona} stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: "#fff", fontWeight: "900", fontSize: D > 80 ? 12 : D > 60 ? 10 : 8.5, letterSpacing: 0.6, marginTop: 1, maxWidth: D - 8 }}>{d.podpis}</Text>
      </View>
      {d.sila && sila > 0 ? (
        <Svg pointerEvents="none" width={D} height={D} style={{ position: "absolute", left: 0, top: 0, transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={r} cy={r} r={r - 3} stroke={sila > 0.85 ? "#ff4d4d" : "#f4c430"} strokeWidth={5} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" />
        </Svg>
      ) : null}
    </Animated.View>
  );
}

/** Przyciski kontekstowe na łuku: płynne przejście między zestawem ataku i obrony. */
export function PrzyciskiMeczu({ tryb, onAkcja }: { tryb: "atak" | "obrona"; onAkcja: (a: Akcja, sila: number) => void }) {
  const zanik = useRef(new Animated.Value(1)).current; const [widoczny, setWidoczny] = useState(tryb);
  useEffect(() => {
    if (tryb === widoczny) return;
    Animated.timing(zanik, { toValue: 0, duration: 110, useNativeDriver: Platform.OS !== "web" }).start(() => { setWidoczny(tryb); Animated.timing(zanik, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== "web" }).start(); });
  }, [tryb]);
  return (
    <Animated.View pointerEvents="box-none" testID={`przyciski-${widoczny}`} style={{ position: "absolute", right: 0, bottom: 0, width: 270, height: 270, opacity: zanik }}>
      {ZESTAWY[widoczny].map((d, i) => <Przycisk key={d.akcja} d={d} uklad={UKLAD[i]} onAkcja={onAkcja} />)}
    </Animated.View>
  );
}
