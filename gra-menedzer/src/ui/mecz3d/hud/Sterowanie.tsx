// Sterowanie dotykowe meczu 3D — język projektowy 1:1 jak w nowszych filmach gracza (Gra B, FILMY_ANALIZA §7.3; decyzja gracza
// 22.12), rysunki NASZE (wektorowe piktogramy zawodnika, bez kopiowanych ikon/bitmap), wszystko ostre w 4K:
//  • GAŁKA PŁYWAJĄCA: półprzezroczysty pierścień z małą pełną gałką, pojawia się pod kciukiem w lewej części ekranu;
//    wychylenie do 85% = bieg z płynnym tempem, strefa zewnętrzna = SPRINT (pierścień się zapala) — bez osobnego przycisku.
//  • 4 PRZYCISKI W ROMB (prawy dół): ciemne półprzezroczyste krążki (krycie ~0,6) z cienką jasną obwódką, biały piktogram
//    zawodnika wykonującego akcję + mały podpis wersalikami; główna akcja z cienkim kolorowym łukiem akcentu; nacisk: skala 0,94
//    + poświata; przytrzymanie: pierścień siły; przycisk przygasa do 0,25, gdy pod nim jest piłka albo zawodnik z piłką.
//      atak:   STRZAŁ (główny) · PODANIE · PROSTOPADŁE · ZWÓD        obrona: PRESSING (główny) · WŚLIZG · PODWOJENIE · ZMIANA
//    + 2 dyskretne akcje dodatkowe obok rombu (decyzja gracza: więcej akcji): GÓRĄ · OSŁONA / ODBIÓR · WYJŚCIE (bramkarza).
//  Rozmiary względem wysokości kadru H. Rozstrzygnięcie akcji — silnik (decyzje „meczu z oczu zawodnika”), w 3D ruch ciała.
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import { useUkladPoziomy } from "../PowlokaPozioma";
import { useWieloDotyk } from "./wieloDotyk";

/** W przeglądarce każdy palec ma swój element (gałka + przycisk naraz); w aplikacji natywnej zostaje „responder”. */
const WWW = Platform.OS === "web";

export type Akcja = "strzal" | "podanieZiemia" | "podanieGora" | "prostopadle" | "zwod" | "oslona" | "odbior" | "pressing" | "wslizg" | "zmiana" | "podwojenie" | "wyjscieBr";

// ——— piktogramy (viewBox 0 0 24 24, linia 1,6): zawodnik w trakcie akcji — nasze rysunki ———
const GLOWA = (x: number, y: number) => `M${x + 1.9} ${y} A1.9 1.9 0 1 0 ${x - 1.9} ${y} A1.9 1.9 0 1 0 ${x + 1.9} ${y}`;
const PILKA = (x: number, y: number, r = 1.7) => `M${x + r} ${y} A${r} ${r} 0 1 0 ${x - r} ${y} A${r} ${r} 0 1 0 ${x + r} ${y}`;
export const PIKTOGRAMY: Record<Akcja, string> = {
  strzal: `${GLOWA(8, 4.2)} M8.3 6.4 L9.6 12.4 M8.8 8.4 L4.8 10.2 M8.8 8.4 L12.6 7.2 M9.6 12.4 L7.6 16.4 L8.4 20.4 M9.6 12.4 L15.2 13.6 L17.4 12.2 ${PILKA(20.4, 11.4)} M22.6 9.2 L23.6 8.4`,
  podanieZiemia: `${GLOWA(7, 4.2)} M7.2 6.4 L8 12.6 M7.6 8.6 L4.2 11 M7.6 8.6 L10.8 10.4 M8 12.6 L6.6 20.2 M8 12.6 L12.4 17.6 L14.6 18 ${PILKA(17.4, 18.6)} M19.6 18.6 H23.2 M21.6 17 L23.2 18.6 L21.6 20.2`,
  podanieGora: `${GLOWA(6, 6)} M6.2 8.2 L7 14 M6.6 10.2 L3.4 12.4 M6.6 10.2 L9.4 11.6 M7 14 L5.8 20.6 M7 14 L11 18.6 ${PILKA(13.4, 18.6)} M13.6 15.6 Q17 3.4 22.6 9.6 M21 9.8 L22.6 9.6 L22.4 8`,
  prostopadle: `${GLOWA(5.6, 4.6)} M5.8 6.8 L6.6 12.8 M6.2 8.8 L3 11 M6.2 8.8 L9 10.4 M6.6 12.8 L5.4 20.2 M6.6 12.8 L10.6 17.2 ${PILKA(12.6, 18)} M15.2 18 L17 18 M18.4 16.4 L20 18 L18.4 19.6 M20.8 16.4 L22.4 18 L20.8 19.6`,
  zwod: `${GLOWA(11, 3.8)} M11.2 6 L11.6 12 M11.4 8 L7.4 6.8 M11.4 8 L15 10.6 M11.6 12 L8 16.2 L9.6 20.4 M11.6 12 L14.4 16.6 L13.6 20.4 ${PILKA(18.4, 19)} M3 14 Q5.4 11.4 3.6 9 Q2.2 6.8 4.6 4.6 M3.4 5.8 L4.6 4.6 L5.8 5.6`,
  oslona: `${GLOWA(9, 4)} M9.2 6.2 L10 12.2 M9.6 8.2 L4.8 9.4 M9.6 8.2 L13.8 9.4 M10 12.2 L7.4 20.2 M10 12.2 L12.6 20.2 ${PILKA(15.6, 19.6)} M19.6 5.6 Q22.6 9.6 19.6 13.6`,
  odbior: `${GLOWA(7.4, 4.2)} M7.6 6.4 L8.6 12 M8 8.4 L4.4 9.6 M8 8.4 L11.6 9 M8.6 12 L7 20.2 M8.6 12 L13.6 15.4 L17 18.6 ${PILKA(19.8, 18.8)} M16.6 14.4 L18.4 13 M18 16 L20.2 15`,
  pressing: `${GLOWA(9.6, 4.4)} M9.4 6.6 L11.6 12 M10.2 8.6 L6.6 9.8 M10.2 8.6 L14 7.6 M11.6 12 L8.6 15.4 L6 15 M11.6 12 L14.6 16.4 L13.6 20.4 ${PILKA(19.6, 19)} M2.4 9.4 H5.2 M1.6 12.4 H4.8 M2.8 15.4 H5.4`,
  wslizg: `${GLOWA(5, 12.6)} M6.8 13.6 L11.8 16.6 M8.4 14.6 L6.8 18.6 M11.8 16.6 L18.2 18.6 M11.8 16.6 L16 13.8 ${PILKA(20.8, 17.6)} M2 21 H22`,
  podwojenie: `${GLOWA(6, 5)} M6.2 7.2 L6.8 13 M6.4 9.2 L3.4 11.2 M6.6 9.2 L9.2 10.6 M6.8 13 L5.6 20.4 M6.8 13 L8.6 20.4 ${GLOWA(15.6, 5)} M15.8 7.2 L16.4 13 M16 9.2 L13.2 10.8 M16.2 9.2 L19.4 10.8 M16.4 13 L15.2 20.4 M16.4 13 L18.2 20.4 ${PILKA(11.4, 19.6, 1.4)}`,
  zmiana: `${GLOWA(12, 8.6)} M12.2 10.8 L12.6 15.6 M12.4 12.4 L9.6 14 M12.4 12.4 L15.2 14 M12.6 15.6 L11.2 21 M12.6 15.6 L14 21 M4.6 9.4 A8.6 8.6 0 0 1 17.8 3.6 M17.8 3.6 L16 3 M17.8 3.6 L17.6 5.4 M19.6 14.4 A8.6 8.6 0 0 1 6.2 20.2`,
  wyjscieBr: `${GLOWA(12, 5.6)} M12 7.8 L12 14 M12 9.6 L6.4 5 M12 9.6 L17.6 5 M12 14 L9 20.6 M12 14 L15 20.6 M4.4 3.6 L6.4 5 M19.6 3.6 L17.6 5`,
};
interface DefPrzycisku { akcja: Akcja; podpis: string; /** przytrzymanie ładuje siłę */ sila?: boolean }
/** Romb: [0] prawy (główny), [1] dolny, [2] lewy, [3] górny; [4], [5] — dodatkowe obok rombu. */
export const ZESTAWY: Record<"atak" | "obrona", DefPrzycisku[]> = {
  atak: [
    { akcja: "strzal", podpis: "STRZAŁ", sila: true }, { akcja: "podanieZiemia", podpis: "PODANIE", sila: true },
    { akcja: "prostopadle", podpis: "PROSTOPADŁE", sila: true }, { akcja: "zwod", podpis: "ZWÓD" },
    { akcja: "podanieGora", podpis: "GÓRĄ", sila: true }, { akcja: "oslona", podpis: "OSŁONA" },
  ],
  obrona: [
    { akcja: "pressing", podpis: "PRESSING", sila: true }, { akcja: "wslizg", podpis: "WŚLIZG" },
    { akcja: "podwojenie", podpis: "PODWOJENIE" }, { akcja: "zmiana", podpis: "ZMIANA" },
    { akcja: "odbior", podpis: "ODBIÓR" }, { akcja: "wyjscieBr", podpis: "WYJŚCIE" },
  ],
};
/** Akcent zestawu (nasza oprawa): atak — czerwień, obrona — błękit. */
const AKCENT = { atak: "#ff5a4e", obrona: "#4d95ff" } as const;

/** Próg strefy sprintu (wychylenie gałki 0..1). */
export const PROG_SPRINTU = 0.85;
/** Prędkość docelowa z wychylenia gałki: < próg — bieg proporcjonalny (do 68% prędkości maks.), ≥ próg — sprint (100%). */
export function tempoZGalki(w: number): { tempo: number; sprint: boolean } {
  if (w < 0.08) return { tempo: 0, sprint: false };
  if (w >= PROG_SPRINTU) return { tempo: 1, sprint: true };
  return { tempo: 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06, sprint: false };
}

/** Gałka pływająca: pierścień ~0,3 H średnicy, gałka ~0,1 H; sprint przy krawędzi. */
export function Galka({ onZmiana }: { onZmiana: (x: number, y: number, sprint: boolean) => void }) {
  const uk = useUkladPoziomy();
  const H = uk.H || 440, R = Math.round(H * 0.15), K = Math.round(H * 0.05);
  const [srodek, setSrodek] = useState<[number, number] | null>(null);
  const [p, setP] = useState<[number, number]>([0, 0]);
  const pocz = useRef<[number, number]>([0, 0]);
  const sprint = Math.hypot(p[0], p[1]) / R >= PROG_SPRINTU;
  // współrzędne z pageX/pageY przeliczane do układu poziomego (obrót 90° na iPhonie w pionie)
  const lok = (e: GestureResponderEvent): [number, number] => { const ne = e.nativeEvent as unknown as { pageX: number; pageY: number }; const [x, y] = uk.mapuj(ne.pageX, ne.pageY); return [x - uk.strefy.l, y - (H - uk.strefy.b) * 0.45]; };
  const ruch = (e: GestureResponderEvent) => {
    const [lx, ly] = lok(e); let dx = lx - pocz.current[0], dy = ly - pocz.current[1];
    const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    setP([dx, dy]); onZmiana(dx / R, dy / R, Math.min(1, d / R) >= PROG_SPRINTU);
  };
  const start = (e: GestureResponderEvent) => { const l = lok(e); pocz.current = l; setSrodek(l); setP([0, 0]); };
  const koniec = () => { setSrodek(null); setP([0, 0]); onZmiana(0, 0, false); };
  const dotyk = useWieloDotyk({ start: start as never, ruch: ruch as never, koniec });
  const S = (R + 10) * 2, C = R + 10, w = Math.min(1, Math.hypot(p[0], p[1]) / R);
  const [cx, cy] = srodek ?? [0, 0];
  return (
    <View testID="galka" {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => true, onMoveShouldSetResponder: () => true, onResponderGrant: start, onResponderMove: ruch, onResponderRelease: koniec, onResponderTerminate: koniec })}
      style={{ position: "absolute", left: uk.strefy.l, bottom: uk.strefy.b, width: "42%", height: "55%" }}>
      <View pointerEvents="none" style={srodek ? { position: "absolute", left: cx - C, top: cy - C } : { position: "absolute", left: Math.round(H * 0.06), bottom: Math.round(H * 0.06), opacity: 0.7 }}>
        <Svg width={S} height={S}>
          <Circle cx={C} cy={C} r={R} fill="rgba(8,12,20,0.28)" stroke="rgba(255,255,255,0.55)" strokeWidth={1.4} />
          <Circle cx={C} cy={C} r={R * PROG_SPRINTU} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={1} />
          {sprint ? <Circle cx={C} cy={C} r={R + 4} fill="none" stroke="#ffc61a" strokeWidth={3} opacity={0.95} />
            : w > 0.05 ? <Circle cx={C} cy={C} r={R + 4} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={2} strokeDasharray={`${2 * Math.PI * (R + 4) * (w / PROG_SPRINTU)} 9999`} transform={`rotate(-90 ${C} ${C})`} strokeLinecap="round" /> : null}
          <Circle cx={C + p[0]} cy={C + p[1]} r={K} fill={sprint ? "#ffd24a" : "rgba(240,244,250,0.92)"} stroke="rgba(255,255,255,0.9)" strokeWidth={1} />
        </Svg>
        {sprint ? <Text style={{ position: "absolute", top: -14, width: S, textAlign: "center", color: "#ffc61a", fontWeight: "800", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, letterSpacing: 2.5 }}>SPRINT</Text> : null}
      </View>
    </View>
  );
}

function Przycisk({ d, x, y, D, glowny, akcent, przygas, onAkcja, nieaktywny }: { d: DefPrzycisku; x: number; y: number; D: number; glowny: boolean; akcent: string; przygas: boolean; onAkcja: (a: Akcja, sila: number) => void; /** bez działania w tej chwili — przygaszony, nie reaguje */ nieaktywny?: boolean }) {
  const [sila, setSila] = useState(0); const [wcis, setWcis] = useState(false); const t0 = useRef(0); const raf = useRef(0);
  const skala = useRef(new Animated.Value(1)).current;
  const nd = Platform.OS !== "web";
  const wcisk = () => {
    setWcis(true); Animated.timing(skala, { toValue: 0.94, duration: 70, useNativeDriver: nd }).start();
    t0.current = Date.now();
    if (d.sila) { const k = () => { setSila(Math.min(1, (Date.now() - t0.current) / 900)); raf.current = requestAnimationFrame(k); }; raf.current = requestAnimationFrame(k); }
  };
  const pusc = () => {
    setWcis(false); Animated.spring(skala, { toValue: 1, useNativeDriver: nd, speed: 30, bounciness: 6 }).start();
    cancelAnimationFrame(raf.current);
    const s = d.sila ? Math.max(0.15, Math.min(1, (Date.now() - t0.current) / 900)) : 1; setSila(0); onAkcja(d.akcja, s);
  };
  const dotyk = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny });
  const r = D / 2, obw = 2 * Math.PI * (r - 2);
  const fs = Math.max(5.2, Math.min(glowny ? 8.5 : 7.5, (D - 8) / (d.podpis.length * 0.76))); // szerokość pogrubionych wersalików ≈ 0,76 em
  return (
    <Animated.View testID={`przycisk-${d.akcja}`} accessibilityState={{ disabled: !!nieaktywny }} {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => !nieaktywny, onResponderGrant: wcisk, onResponderRelease: pusc, onResponderTerminate: pusc })}
      style={{ position: "absolute", left: x - r, top: y - r, width: D, height: D, opacity: nieaktywny ? 0.3 : przygas && !wcis ? 0.25 : 1, transform: [{ scale: skala }] }}>
      <Svg width={D} height={D} style={{ position: "absolute", left: 0, top: 0 }}>
        {wcis ? <Circle cx={r} cy={r} r={r - 1} fill="none" stroke={akcent} strokeWidth={4} opacity={0.45} /> : null}
        <Circle cx={r} cy={r} r={r - 2} fill={`rgba(10,14,22,${D >= 50 ? (glowny ? 0.62 : 0.58) : 0.45})`} stroke={`rgba(255,255,255,${D >= 50 ? 0.55 : 0.4})`} strokeWidth={1.1} />
        {glowny ? <Circle cx={r} cy={r} r={r - 2} fill="none" stroke={akcent} strokeWidth={1.8} strokeDasharray={`${obw * 0.32} ${obw}`} transform={`rotate(-150 ${r} ${r})`} strokeLinecap="round" /> : null}
        {d.sila && sila > 0 ? <Circle cx={r} cy={r} r={r - 2} stroke={sila > 0.85 ? "#ff5a4e" : "#ffc61a"} strokeWidth={3} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" transform={`rotate(-90 ${r} ${r})`} /> : null}
      </Svg>
      <View pointerEvents="none" style={{ width: D, height: D, alignItems: "center", justifyContent: "center", paddingTop: 1 }}>
        <Svg width={D * 0.5} height={D * 0.5} viewBox="0 0 24 24"><G stroke="#ffffff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" fill="none"><Path d={PIKTOGRAMY[d.akcja]} /></G></Svg>
        <Text numberOfLines={1} style={{ color: "rgba(255,255,255,0.95)", fontWeight: "700", fontSize: fs, letterSpacing: 0.5, marginTop: 1 }}>{d.podpis}</Text>
      </View>
    </Animated.View>
  );
}

/** Przyciski kontekstowe: romb (2×2) w prawym dolnym rogu + 2 akcje dodatkowe; płynne przejście atak / obrona.
 *  `zaslona` — punkty ekranu (układ poziomy) piłki i zawodnika z piłką: przycisk nad nimi przygasa do 0,25. */
export function PrzyciskiMeczu({ tryb, onAkcja, zaslona = [], nieaktywne }: { tryb: "atak" | "obrona"; onAkcja: (a: Akcja, sila: number) => void; zaslona?: [number, number][]; /** akcje bez działania w tej chwili */ nieaktywne?: ReadonlySet<Akcja> }) {
  const uk = useUkladPoziomy();
  const zanik = useRef(new Animated.Value(1)).current; const [widoczny, setWidoczny] = useState(tryb);
  useEffect(() => {
    if (tryb === widoczny) return;
    Animated.timing(zanik, { toValue: 0, duration: 110, useNativeDriver: Platform.OS !== "web" }).start(() => { setWidoczny(tryb); Animated.timing(zanik, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== "web" }).start(); });
  }, [tryb]);
  const H = uk.H || 440, W = uk.W || 956;
  const D = Math.round(H * 0.135), Dd = Math.round(D * 0.7), s = Math.round(H * 0.112); // romb zwarty; dodatkowe ≈ 70% głównych
  // środek rombu (układ poziomy): od prawej krawędzi bezpiecznej ~0,22 H, od dolnej ~0,25 H
  const cx = W - uk.strefy.r - Math.round(H * 0.22), cy = H - uk.strefy.b - Math.round(H * 0.25);
  // dodatkowe przy zewnętrznej (prawej) krawędzi, nad głównym przyciskiem — drugorzędne, nie mieszają się z rombem
  const xe = W - uk.strefy.r - Dd / 2 - 6;
  const poz: [number, number, number][] = [[cx + s, cy, D], [cx, cy + s, D], [cx - s, cy, D], [cx, cy - s, D], [xe, cy - s * 1.15, Dd], [xe, cy - s * 1.15 - Dd - 6, Dd]];
  return (
    <Animated.View pointerEvents="box-none" testID={`przyciski-${widoczny}`} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: zanik }}>
      {ZESTAWY[widoczny].map((d, i) => {
        const [x, y, dd] = poz[i]; const przygas = zaslona.some(([px, py]) => Math.hypot(px - x, py - y) < dd / 2 + 10);
        return <Przycisk key={d.akcja} d={d} x={x} y={y} D={dd} glowny={i === 0} akcent={AKCENT[widoczny]} przygas={przygas} onAkcja={onAkcja} nieaktywny={!!nieaktywne?.has(d.akcja)} />;
      })}
    </Animated.View>
  );
}
