// Sterowanie dotykowe nowego meczu 3D (etap B, krok 11 — wersja rozbudowana na prośbę gracza 22.12):
//  • GAŁKA PŁYWAJĄCA: pojawia się tam, gdzie kciuk dotknie lewej części ekranu. Wychylenie do 85% = bieg z płynnym tempem
//    (trucht → bieg), dalej — strefa SPRINTU na zewnętrznym pierścieniu (pierścień się zapala). Bez osobnego przycisku sprintu.
//  • PRZYCISKI KONTEKSTOWE na łuku pod prawym kciukiem: główna akcja największa, przytrzymanie ładuje siłę (pierścień mocy),
//    puszczenie = wykonanie z siłą 0–1. Zestaw zmienia się płynnie: atak / obrona.
//      atak:   STRZAŁ · PODANIE · GÓRĄ · PROSTOPADŁE · ZWÓD · OSŁONA
//      obrona: PRESSING · WŚLIZG · ZMIANA (główne, jak układ wzorca) · ODBIÓR · PODWOJENIE · WYJŚCIE (bramkarza)
//  Rozstrzygnięcie akcji zostaje w silniku meczu (decyzje „meczu z oczu zawodnika”) — przycisk wybiera decyzję, a w 3D
//  uruchamia ruch ciała (wślizg, zwód, osłona, doskok) w fizyce rdzenia.
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { useUkladPoziomy } from "../PowlokaPozioma";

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
    { akcja: "pressing", podpis: "PRESSING", kolor: "#f08c00", sila: true, ikona: "M4 12 H14 M10 7 L15 12 L10 17 M18 6 V18" },
    { akcja: "wslizg", podpis: "WŚLIZG", kolor: "#c2185b", ikona: "M3 17 H15 L20 12 M6 13 L11 9 L14 12" },
    { akcja: "zmiana", podpis: "ZMIANA", kolor: "#5f6b7a", ikona: "M5 9 H17 L14 6 M19 15 H7 L10 18" },
    { akcja: "odbior", podpis: "ODBIÓR", kolor: "#e5383b", ikona: "M5 17 L12 10 L19 17 M8 7 H16" },
    { akcja: "podwojenie", podpis: "PODWOJENIE", kolor: "#2f7de1", ikona: "M7 9 A3 3 0 1 0 7.01 9 M17 9 A3 3 0 1 0 17.01 9 M3 19 C4 14 10 14 11 19 M13 19 C14 14 20 14 21 19" },
    { akcja: "wyjscieBr", podpis: "WYJŚCIE", kolor: "#18a87b", ikona: "M6 20 V9 Q6 4 12 4 Q18 4 18 9 V20 M9 13 H15" },
  ],
};
/** Układ (odległości od prawego dolnego rogu): [right, bottom, średnica]. Trzy pierwsze — przyciski główne w trójkącie pod
 *  kciukiem (jak układ meczu wzorcowego: 3 przyciski zmieniające funkcję), trzy kolejne — akcje dodatkowe, mniejsze i lżejsze. */
const UKLAD: [number, number, number][] = [[26, 34, 90], [128, 24, 78], [58, 132, 78], [206, 92, 54], [160, 176, 54], [70, 226, 54]];
/** Akcent zestawu (nasza oprawa): atak — czerwień, obrona — błękit. */
const AKCENT = { atak: "#ff4b3e", obrona: "#3d8bff" } as const;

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
  // współrzędne z pageX/pageY przeliczane do układu poziomego (obrót 90° na iPhonie w pionie) — locationX przeglądarki
  // jest liczone w układzie ekranu i pod obrotem byłoby błędne
  const uk = useUkladPoziomy();
  const lok = (e: GestureResponderEvent): [number, number] => { const ne = e.nativeEvent as unknown as { pageX: number; pageY: number }; const [x, y] = uk.mapuj(ne.pageX, ne.pageY); return [x - uk.strefy.l, y - (uk.H - uk.strefy.b) * 0.45]; };
  const sprint = Math.hypot(p[0], p[1]) / R >= PROG_SPRINTU;
  const ruch = (e: GestureResponderEvent) => {
    const [locationX, locationY] = uk.W ? lok(e) : [e.nativeEvent.locationX, e.nativeEvent.locationY]; let dx = locationX - pocz.current[0], dy = locationY - pocz.current[1];
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    setP([dx, dy]); const w = Math.min(1, d / R); onZmiana((dx / R), (dy / R), w >= PROG_SPRINTU);
  };
  const start = (e: GestureResponderEvent) => { const [locationX, locationY] = uk.W ? lok(e) : [e.nativeEvent.locationX, e.nativeEvent.locationY]; pocz.current = [locationX, locationY]; setSrodek([locationX, locationY]); setP([0, 0]); };
  const koniec = () => { setSrodek(null); setP([0, 0]); onZmiana(0, 0, false); };
  const [cx, cy] = srodek ?? [96, 0];
  const S = (R + 14) * 2, C = R + 14, w = Math.min(1, Math.hypot(p[0], p[1]) / R);
  return (
    <View testID="galka" onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={start} onResponderMove={ruch} onResponderRelease={koniec} onResponderTerminate={koniec}
      style={{ position: "absolute", left: uk.strefy.l, bottom: uk.strefy.b, width: "42%", height: "55%" }}>
      <View pointerEvents="none" style={srodek ? { position: "absolute", left: cx - C, top: cy - C } : { position: "absolute", left: 30, bottom: 30, opacity: 0.75 }}>
        <Svg width={S} height={S}>
          <Defs>
            <RadialGradient id="gszklo" cx="50%" cy="38%" r="62%"><Stop offset="0" stopColor="#2a3547" stopOpacity={0.55} /><Stop offset="1" stopColor="#070b12" stopOpacity={0.72} /></RadialGradient>
            <RadialGradient id="ggalka" cx="50%" cy="30%" r="70%"><Stop offset="0" stopColor={sprint ? "#ffe27a" : "#ffffff"} /><Stop offset="1" stopColor={sprint ? "#f4b400" : "#c9d2de"} /></RadialGradient>
          </Defs>
          {/* podstawa: szkło + obwódka */}
          <Circle cx={C} cy={C} r={R} fill="url(#gszklo)" stroke="rgba(255,255,255,0.45)" strokeWidth={1.5} />
          {/* granica strefy sprintu (85%) */}
          <Circle cx={C} cy={C} r={R * PROG_SPRINTU} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1} strokeDasharray="3 5" />
          {/* pierścień sprintu: zapala się przy wychyleniu ≥ 85%, wcześniej rośnie wskaźnik tempa */}
          <Circle cx={C} cy={C} r={R + 7} fill="none" stroke={sprint ? "#ffc61a" : "rgba(255,255,255,0.12)"} strokeWidth={sprint ? 5 : 3} />
          {!sprint && w > 0.05 ? <Circle cx={C} cy={C} r={R + 7} fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth={3} strokeDasharray={`${2 * Math.PI * (R + 7) * (w / PROG_SPRINTU)} 9999`} transform={`rotate(-90 ${C} ${C})`} strokeLinecap="round" /> : null}
          {/* kciuk */}
          <Circle cx={C + p[0]} cy={C + p[1]} r={25} fill="url(#ggalka)" stroke="rgba(255,255,255,0.95)" strokeWidth={1.5} />
          <Circle cx={C + p[0]} cy={C + p[1]} r={17} fill="none" stroke="rgba(10,20,34,0.18)" strokeWidth={1} />
        </Svg>
        {sprint ? <Text style={{ position: "absolute", top: -4, width: S, textAlign: "center", color: "#ffc61a", fontWeight: "900", fontSize: 11, letterSpacing: 3 }}>SPRINT</Text> : null}
      </View>
    </View>
  );
}

function Przycisk({ d, uklad, onAkcja, akcent }: { d: DefPrzycisku; uklad: [number, number, number]; onAkcja: (a: Akcja, sila: number) => void; akcent: string }) {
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
  const r = D / 2, obw = 2 * Math.PI * (r - 3), glowny = uklad[2] >= 70;
  const fs = Math.min(glowny ? 11 : 8.5, (D - 10) / (d.podpis.length * 0.64));
  return (
    <Animated.View testID={`przycisk-${d.akcja}`} onStartShouldSetResponder={() => true} onResponderGrant={wcisk} onResponderRelease={pusc} onResponderTerminate={pusc}
      style={{ position: "absolute", right, bottom, width: D, height: D, opacity: glowny ? 1 : 0.86, transform: [{ scale: skala }] }}>
      <Svg width={D} height={D} style={{ position: "absolute", left: 0, top: 0 }}>
        <Defs>
          <RadialGradient id={`s-${d.akcja}`} cx="50%" cy="30%" r="75%"><Stop offset="0" stopColor="#334055" stopOpacity={0.82} /><Stop offset="1" stopColor="#060a12" stopOpacity={0.9} /></RadialGradient>
        </Defs>
        <Circle cx={r} cy={r} r={r - 2} fill={`url(#s-${d.akcja})`} stroke={glowny ? akcent : "rgba(255,255,255,0.5)"} strokeWidth={glowny ? 2.5 : 1.5} />
        {/* połysk szkła u góry */}
        <Path d={`M ${r * 0.42} ${r * 0.55} A ${r * 0.78} ${r * 0.78} 0 0 1 ${r * 1.58} ${r * 0.55}`} stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} fill="none" strokeLinecap="round" />
        {d.sila && sila > 0 ? <Circle cx={r} cy={r} r={r - 3} stroke={sila > 0.85 ? "#ff4b3e" : "#ffc61a"} strokeWidth={4} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" transform={`rotate(-90 ${r} ${r})`} /> : null}
      </Svg>
      <View pointerEvents="none" style={{ width: D, height: D, alignItems: "center", justifyContent: "center" }}>
        <Svg width={D * 0.34} height={D * 0.34} viewBox="0 0 24 24"><Path d={d.ikona} stroke={glowny ? "#ffffff" : "rgba(255,255,255,0.92)"} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
        <Text numberOfLines={1} style={{ color: "#fff", fontWeight: "800", fontSize: fs, letterSpacing: 0.4, marginTop: 2 }}>{d.podpis}</Text>
      </View>
    </Animated.View>
  );
}

/** Przyciski kontekstowe na łuku: płynne przejście między zestawem ataku i obrony. */
export function PrzyciskiMeczu({ tryb, onAkcja }: { tryb: "atak" | "obrona"; onAkcja: (a: Akcja, sila: number) => void }) {
  const uk = useUkladPoziomy();
  const zanik = useRef(new Animated.Value(1)).current; const [widoczny, setWidoczny] = useState(tryb);
  useEffect(() => {
    if (tryb === widoczny) return;
    Animated.timing(zanik, { toValue: 0, duration: 110, useNativeDriver: Platform.OS !== "web" }).start(() => { setWidoczny(tryb); Animated.timing(zanik, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== "web" }).start(); });
  }, [tryb]);
  return (
    <Animated.View pointerEvents="box-none" testID={`przyciski-${widoczny}`} style={{ position: "absolute", right: uk.strefy.r, bottom: uk.strefy.b, width: 290, height: 300, opacity: zanik }}>
      {ZESTAWY[widoczny].map((d, i) => <Przycisk key={d.akcja} d={d} uklad={UKLAD[i]} onAkcja={onAkcja} akcent={AKCENT[widoczny]} />)}
    </Animated.View>
  );
}
