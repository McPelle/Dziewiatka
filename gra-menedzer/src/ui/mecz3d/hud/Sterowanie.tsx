// Sterowanie dotykowe meczu 3D — język projektowy 1:1 jak w nowszych filmach gracza (Gra B, FILMY_ANALIZA §7.3; decyzja gracza
// 22.12), rysunki NASZE (wektorowe piktogramy zawodnika, bez kopiowanych ikon/bitmap), wszystko ostre w 4K:
//  • GAŁKA PŁYWAJĄCA: szklana podstawa z metalową obręczą i wypukłą gałką, zawsze widoczna, przeskakuje pod kciuk. SPRINT JEST
//    W GAŁCE (gracz 29.12: bez osobnego przycisku, wszędzie): wychylenie od połowy w dowolną stronę = pełna prędkość zawodnika,
//    złoty łuk pokazuje kierunek; mniejsze wychylenie = spokojne prowadzenie. Podstawa idzie za kciukiem, gdy ten wyjedzie dalej.
//  • 4 PRZYCISKI W ROMB (prawy dół): szklane, w kolorze akcji, z pełną sylwetką zawodnika (hud/ikonySterowania) i podpisem na
//    tabliczce; główny większy, wypełniony kolorem; nacisk: skala 0,93 + poświata; przytrzymanie: pierścień siły; przycisk
//    przygasa do 0,25, gdy pod nim jest piłka albo zawodnik z piłką.
//      atak:   STRZAŁ (główny) · PODANIE · PROSTOPADŁE · ZWÓD        obrona: PRESSING (główny) · WŚLIZG · PODWOJENIE · ZMIANA
//    + 2 dyskretne akcje dodatkowe obok rombu (decyzja gracza: więcej akcji): GÓRĄ · OSŁONA / ODBIÓR · WYJŚCIE (bramkarza).
//  Rozmiary względem wysokości kadru H. Rozstrzygnięcie akcji — silnik (decyzje „meczu z oczu zawodnika”), w 3D ruch ciała.
import { memo, useEffect, useRef, useState } from "react";
import { Animated, Platform, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from "react-native-svg";
import { useUkladPoziomy } from "../PowlokaPozioma";
import { useWieloDotyk } from "./wieloDotyk";
import { IKONY, latyPilki, type Ikona } from "./ikonySterowania";

/** W przeglądarce każdy palec ma swój element (gałka + przycisk naraz); w aplikacji natywnej zostaje „responder”. */
const WWW = Platform.OS === "web";

export type Akcja = "strzal" | "podanieZiemia" | "podanieGora" | "prostopadle" | "zwod" | "oslona" | "odbior" | "pressing" | "wslizg" | "zmiana" | "podwojenie" | "wyjscieBr";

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
/** Kolory akcji: [jasny, pełny, ciemny]. */
const KOLOR: Record<Akcja, readonly [string, string, string]> = {
  strzal: ["#ff8a6b", "#e5262b", "#5c0710"], podanieZiemia: ["#7df0a4", "#17a556", "#063d20"], prostopadle: ["#7cc6ff", "#1c74e0", "#08264f"], zwod: ["#ffd978", "#e79a0c", "#573502"],
  podanieGora: ["#8ff0e6", "#12a094", "#043b37"], oslona: ["#d3b4ff", "#7d49dd", "#2a1258"],
  pressing: ["#6fb6ff", "#1a63e6", "#071f58"], wslizg: ["#ff9d7a", "#e2452a", "#571205"], podwojenie: ["#8df0c0", "#14a068", "#053b27"], zmiana: ["#ffe08a", "#dfa010", "#523602"],
  odbior: ["#8fe6f5", "#1493b5", "#053443"], wyjscieBr: ["#d9ef7d", "#86a814", "#2f3c04"],
};

/** Próg strefy sprintu (wychylenie gałki 0..1). */
export const PROG_SPRINTU = 0.5;
/** Prędkość docelowa z wychylenia gałki: < próg — bieg proporcjonalny (do 68% prędkości maks.), ≥ próg — sprint (100%). */
export function tempoZGalki(w: number): { tempo: number; sprint: boolean } {
  if (w < 0.08) return { tempo: 0, sprint: false };
  if (w >= PROG_SPRINTU) return { tempo: 1, sprint: true };
  return { tempo: 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06, sprint: false };
}

/** Podstawa gałki (nieruchoma — rysowana raz): szkło, metalowa obręcz, podziałka i strzałki czterech stron. */
const PodstawaGalki = memo(function PodstawaGalki({ R, S }: { R: number; S: number }) {
  const C = S / 2, kr = Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, d = i % 9 === 0 ? 0 : 1, r1 = R * 0.87, r2 = R * (i % 3 === 0 ? 0.815 : 0.84); return d ? `M${C + r1 * Math.cos(a)} ${C + r1 * Math.sin(a)}L${C + r2 * Math.cos(a)} ${C + r2 * Math.sin(a)}` : ""; }).join("");
  const g = R * 0.075, st = [0, 90, 180, 270];
  return (
    <Svg width={S} height={S} style={{ position: "absolute", left: 0, top: 0 }}>
      <Defs>
        <RadialGradient id="gk-szklo" cx="50%" cy="42%" r="58%"><Stop offset="0" stopColor="#40597f" stopOpacity={0.22} /><Stop offset="0.62" stopColor="#101a2b" stopOpacity={0.42} /><Stop offset="1" stopColor="#03060c" stopOpacity={0.72} /></RadialGradient>
        <LinearGradient id="gk-obrecz" x1="0.15" y1="0" x2="0.85" y2="1"><Stop offset="0" stopColor="#ffffff" stopOpacity={0.95} /><Stop offset="0.35" stopColor="#8d9db4" stopOpacity={0.6} /><Stop offset="0.6" stopColor="#2a3547" stopOpacity={0.6} /><Stop offset="1" stopColor="#d5deea" stopOpacity={0.75} /></LinearGradient>
        <RadialGradient id="gk-cien" cx="50%" cy="50%" r="50%"><Stop offset="0.8" stopColor="#000" stopOpacity={0.42} /><Stop offset="1" stopColor="#000" stopOpacity={0} /></RadialGradient>
      </Defs>
      <Circle cx={C} cy={C + R * 0.03} r={R * 1.14} fill="url(#gk-cien)" />
      <Circle cx={C} cy={C} r={R} fill="url(#gk-szklo)" />
      <Circle cx={C} cy={C} r={R * 0.985} fill="none" stroke="#05080e" strokeOpacity={0.75} strokeWidth={R * 0.075} />
      <Circle cx={C} cy={C} r={R * 0.985} fill="none" stroke="url(#gk-obrecz)" strokeWidth={R * 0.035} />
      <Path d={kr} stroke="#fff" strokeOpacity={0.3} strokeWidth={1} strokeLinecap="round" />
      {st.map((a) => <Path key={a} d={`M${C - g} ${C - R * 0.75}L${C} ${C - R * 0.75 - g}L${C + g} ${C - R * 0.75}`} transform={`rotate(${a} ${C} ${C})`} stroke="#fff" strokeOpacity={0.85} strokeWidth={Math.max(1.4, R * 0.03)} strokeLinecap="round" strokeLinejoin="round" fill="none" />)}
      <Circle cx={C} cy={C} r={R * PROG_SPRINTU} fill="none" stroke="#fff" strokeOpacity={0.13} strokeWidth={1} />
    </Svg>
  );
});
/** Wypukła gałka: metal z zagłębieniem pod kciuk; w sprincie złota. */
const GlowkaGalki = memo(function GlowkaGalki({ K, sprint }: { K: number; sprint: boolean }) {
  const S = K * 3, C = S / 2, id = sprint ? "gk-zloto" : "gk-metal", [a, b, c, d] = sprint ? ["#fff6cf", "#ffc933", "#b97a05", "#6b4300"] : ["#ffffff", "#ccd6e4", "#77869c", "#2b3546"];
  return (
    <Svg width={S} height={S}>
      <Defs>
        <LinearGradient id={id} x1="0.2" y1="0" x2="0.8" y2="1"><Stop offset="0" stopColor={a} /><Stop offset="0.4" stopColor={b} /><Stop offset="0.75" stopColor={c} /><Stop offset="1" stopColor={d} /></LinearGradient>
        <LinearGradient id={`${id}-w`} x1="0.2" y1="0" x2="0.8" y2="1"><Stop offset="0" stopColor={c} /><Stop offset="0.55" stopColor={b} /><Stop offset="1" stopColor={a} /></LinearGradient>
        <RadialGradient id={`${id}-c`} cx="50%" cy="50%" r="50%"><Stop offset="0.55" stopColor={sprint ? "#ffb400" : "#000"} stopOpacity={0.55} /><Stop offset="1" stopColor={sprint ? "#ffb400" : "#000"} stopOpacity={0} /></RadialGradient>
      </Defs>
      <Circle cx={C} cy={C + (sprint ? 0 : K * 0.12)} r={K * (sprint ? 1.48 : 1.32)} fill={`url(#${id}-c)`} />
      <Circle cx={C} cy={C} r={K} fill={`url(#${id})`} stroke="#0a0f18" strokeOpacity={0.55} strokeWidth={1} />
      <Circle cx={C} cy={C} r={K * 0.72} fill={`url(#${id}-w)`} />
      <Circle cx={C} cy={C} r={K * 0.72} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={0.8} />
      <Ellipse cx={C} cy={C - K * 0.82} rx={K * 0.42} ry={K * 0.09} fill="#fff" fillOpacity={0.75} />
    </Svg>
  );
});

/** Gałka pływająca: podstawa ~0,31 H średnicy, gałka ~0,13 H; sprint od połowy wychylenia w każdą stronę. */
export function Galka({ onZmiana }: { onZmiana: (x: number, y: number, sprint: boolean) => void }) {
  const uk = useUkladPoziomy();
  const H = uk.H || 440, R = Math.round(H * 0.155), K = Math.round(H * 0.064);
  const [srodek, setSrodek] = useState<[number, number] | null>(null);
  const [p, setP] = useState<[number, number]>([0, 0]);
  const pocz = useRef<[number, number]>([0, 0]);
  const w = Math.min(1, Math.hypot(p[0], p[1]) / R), sprint = w >= PROG_SPRINTU;
  // współrzędne z pageX/pageY przeliczane do układu poziomego (obrót 90° na iPhonie w pionie)
  const lok = (e: GestureResponderEvent): [number, number] => { const ne = e.nativeEvent as unknown as { pageX: number; pageY: number }; const [x, y] = uk.mapuj(ne.pageX, ne.pageY); return [x - uk.strefy.l, y - (H - uk.strefy.b) * 0.45]; };
  const ruch = (e: GestureResponderEvent) => {
    const [lx, ly] = lok(e); let dx = lx - pocz.current[0], dy = ly - pocz.current[1];
    const d = Math.hypot(dx, dy), M = R * 1.3; // kciuk daleko za obręczą: podstawa idzie za nim, więc zwrot w drugą stronę działa od razu
    if (d > M) { pocz.current = [pocz.current[0] + dx * (1 - M / d), pocz.current[1] + dy * (1 - M / d)]; setSrodek(pocz.current); }
    if (d > R) { dx *= R / d; dy *= R / d; }
    setP([dx, dy]); onZmiana(dx / R, dy / R, Math.min(1, d / R) >= PROG_SPRINTU);
  };
  const start = (e: GestureResponderEvent) => { const l = lok(e); pocz.current = l; setSrodek(l); setP([0, 0]); };
  const koniec = () => { setSrodek(null); setP([0, 0]); onZmiana(0, 0, false); };
  const dotyk = useWieloDotyk({ start: start as never, ruch: ruch as never, koniec });
  const S = Math.round(R * 2.4), C = S / 2, kat = (Math.atan2(p[1], p[0]) * 180) / Math.PI, [cx, cy] = srodek ?? [0, 0];
  const luk = (r: number, pol: number) => { const a = (pol * Math.PI) / 180; return `M${C + r * Math.cos(-a)} ${C + r * Math.sin(-a)}A${r} ${r} 0 0 1 ${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`; };
  return (
    <View testID="galka" {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => true, onMoveShouldSetResponder: () => true, onResponderGrant: start, onResponderMove: ruch, onResponderRelease: koniec, onResponderTerminate: koniec })}
      style={{ position: "absolute", left: uk.strefy.l, bottom: uk.strefy.b, width: "42%", height: "55%" }}>
      <View pointerEvents="none" style={srodek ? { position: "absolute", left: cx - C, top: cy - C, width: S, height: S } : { position: "absolute", left: Math.round(H * 0.06), bottom: Math.round(H * 0.05), width: S, height: S, opacity: 0.85 }}>
        <PodstawaGalki R={R} S={S} />
        {w > 0.08 ? <Svg width={S} height={S} style={{ position: "absolute", left: 0, top: 0 }}>
          <G transform={`rotate(${kat} ${C} ${C})`} fill="none" strokeLinecap="round">
            {sprint ? <Path d={luk(R * 0.985, 40)} stroke="#ffb400" strokeOpacity={0.35} strokeWidth={R * 0.17} /> : null}
            <Path d={luk(R * 0.985, sprint ? 38 : 12 + 40 * w)} stroke={sprint ? "#ffd44d" : "#ffffff"} strokeOpacity={sprint ? 1 : 0.8} strokeWidth={R * (sprint ? 0.075 : 0.045)} />
          </G>
        </Svg> : null}
        <View testID={sprint ? "galka-sprint" : "galka-glowka"} style={{ position: "absolute", left: C - K * 1.5, top: C - K * 1.5, transform: [{ translateX: p[0] * 0.72 }, { translateY: p[1] * 0.72 }] }}><GlowkaGalki K={K} sprint={sprint} /></View>
      </View>
    </View>
  );
}

/** Tarcza przycisku (nieruchoma — rysowana raz): cień, obręcz, szkło w kolorze akcji, odblask i ikona. */
const Tarcza = memo(function Tarcza({ akcja, D, glowny }: { akcja: Akcja; D: number; glowny: boolean }) {
  const S = D * 1.24, C = S / 2, r = D / 2, [j, k, c] = KOLOR[akcja], ik: Ikona = IKONY[akcja], n = `pm-${akcja}`, sk = (D * (glowny ? 0.74 : 0.73)) / 48, o = C - 24 * sk;
  return (
    <Svg width={S} height={S} style={{ position: "absolute", left: (D - S) / 2, top: (D - S) / 2 }}>
      <Defs>
        <RadialGradient id={`${n}-cien`} cx="50%" cy="50%" r="50%"><Stop offset="0.74" stopColor="#000" stopOpacity={0.5} /><Stop offset="1" stopColor="#000" stopOpacity={0} /></RadialGradient>
        {glowny ? <RadialGradient id={`${n}-tlo`} cx="50%" cy="28%" r="78%"><Stop offset="0" stopColor={j} stopOpacity={0.96} /><Stop offset="0.45" stopColor={k} stopOpacity={0.92} /><Stop offset="1" stopColor={c} stopOpacity={0.95} /></RadialGradient>
          : <RadialGradient id={`${n}-tlo`} cx="50%" cy="108%" r="105%"><Stop offset="0" stopColor={k} stopOpacity={0.95} /><Stop offset="0.42" stopColor={c} stopOpacity={0.86} /><Stop offset="1" stopColor="#0a101b" stopOpacity={0.8} /></RadialGradient>}
        <LinearGradient id={`${n}-obr`} x1="0.2" y1="0" x2="0.8" y2="1"><Stop offset="0" stopColor="#ffffff" stopOpacity={0.95} /><Stop offset="0.4" stopColor={j} stopOpacity={0.75} /><Stop offset="0.7" stopColor={k} stopOpacity={0.55} /><Stop offset="1" stopColor={j} stopOpacity={0.95} /></LinearGradient>
        <LinearGradient id={`${n}-blask`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" stopOpacity={glowny ? 0.55 : 0.34} /><Stop offset="1" stopColor="#fff" stopOpacity={0} /></LinearGradient>
        <LinearGradient id={`${n}-syl`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#ffffff" /><Stop offset="1" stopColor={glowny ? "#f4f7fb" : "#cfdcec"} /></LinearGradient>
      </Defs>
      <Circle cx={C} cy={C + D * 0.03} r={S / 2 - D * 0.03} fill={`url(#${n}-cien)`} />
      <Circle cx={C} cy={C} r={r - 1} fill="#05080e" fillOpacity={0.72} />
      <Circle cx={C} cy={C} r={r * 0.91} fill={`url(#${n}-tlo)`} />
      <Ellipse cx={C} cy={C - r * 0.44} rx={r * 0.66} ry={r * 0.4} fill={`url(#${n}-blask)`} />
      <Circle cx={C} cy={C} r={r - 1.6} fill="none" stroke={`url(#${n}-obr)`} strokeWidth={Math.max(1.2, D * 0.03)} />
      <G transform={`translate(${o} ${o - D * 0.045}) scale(${sk})`}>
        {ik.pelne ? <Path d={ik.pelne} fill={j} stroke="#05080e" strokeOpacity={0.35} strokeWidth={0.8} /> : null}
        {ik.kreski ? <Path d={ik.kreski} fill="none" stroke={glowny ? "#fff3c4" : j} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" /> : null}
        {ik.sylwetki.map((s, i) => <G key={i}><Path d={s.dalej} fill={glowny ? j : "#93a5bd"} fillOpacity={glowny ? 0.95 : 1} /><Path d={s.blizej} fill={`url(#${n}-syl)`} /></G>)}
        {ik.pilka ? <><Circle cx={ik.pilka[0]} cy={ik.pilka[1]} r={ik.pilka[2]} fill="#fff" stroke="#0b111c" strokeWidth={0.9} /><Path d={latyPilki(...ik.pilka)} fill="#0b111c" /></> : null}
      </G>
    </Svg>
  );
});

function Przycisk({ d, x, y, D, glowny, przygas, onAkcja, nieaktywny }: { d: DefPrzycisku; x: number; y: number; D: number; glowny: boolean; przygas: boolean; onAkcja: (a: Akcja, sila: number) => void; /** bez działania w tej chwili — przygaszony, nie reaguje */ nieaktywny?: boolean }) {
  const [sila, setSila] = useState(0); const [wcis, setWcis] = useState(false); const t0 = useRef(0); const raf = useRef(0);
  const skala = useRef(new Animated.Value(1)).current;
  const nd = Platform.OS !== "web";
  const wcisk = () => {
    setWcis(true); Animated.timing(skala, { toValue: 0.93, duration: 70, useNativeDriver: nd }).start();
    t0.current = Date.now();
    if (d.sila) { const k = () => { setSila(Math.min(1, (Date.now() - t0.current) / 900)); raf.current = requestAnimationFrame(k); }; raf.current = requestAnimationFrame(k); }
  };
  const pusc = () => {
    setWcis(false); Animated.spring(skala, { toValue: 1, useNativeDriver: nd, speed: 30, bounciness: 6 }).start();
    cancelAnimationFrame(raf.current);
    const s = d.sila ? Math.max(0.15, Math.min(1, (Date.now() - t0.current) / 900)) : 1; setSila(0); onAkcja(d.akcja, s);
  };
  const dotyk = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny });
  const r = D / 2, S = D * 1.24, C = S / 2, rs = r * 1.1, obw = 2 * Math.PI * rs, [j, k] = KOLOR[d.akcja];
  const fs = Math.min(D * (glowny ? 0.1 : 0.12), (D * 1.04) / (d.podpis.length * 0.76 + 1.2)), szer = Math.ceil(d.podpis.length * fs * 0.76 + fs * 1.2); // wersaliki pogrubione ≈ 0,76 em; tabliczka najwyżej na szerokość przycisku, żeby nie wchodziła na sąsiedni
  return (
    <Animated.View testID={`przycisk-${d.akcja}`} accessibilityState={{ disabled: !!nieaktywny }} {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => !nieaktywny, onResponderGrant: wcisk, onResponderRelease: pusc, onResponderTerminate: pusc })}
      style={{ position: "absolute", left: x - r, top: y - r, width: D, height: D, opacity: nieaktywny ? 0.38 : przygas && !wcis ? 0.25 : 1, transform: [{ scale: skala }] }}>
      <Tarcza akcja={d.akcja} D={D} glowny={glowny} />
      {wcis ? <Svg pointerEvents="none" width={S} height={S} style={{ position: "absolute", left: (D - S) / 2, top: (D - S) / 2 }}>
        <Circle cx={C} cy={C} r={r * 0.91} fill="#fff" fillOpacity={0.16} /><Circle cx={C} cy={C} r={rs} fill="none" stroke={d.sila ? "#05080e" : k} strokeOpacity={d.sila ? 0.6 : 0.7} strokeWidth={D * 0.08} />
        {d.sila ? <Circle cx={C} cy={C} r={rs} stroke={sila > 0.85 ? "#ff4a3d" : sila > 0.5 ? "#ffc61a" : "#5df08d"} strokeWidth={D * 0.065} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" transform={`rotate(-90 ${C} ${C})`} /> : null}
      </Svg> : null}
      <View pointerEvents="none" style={{ position: "absolute", left: r - szer / 2, width: szer, bottom: -fs * 0.55, height: fs * 1.7, borderRadius: fs, backgroundColor: "rgba(6,10,17,0.9)", borderWidth: 1, borderColor: j, alignItems: "center", justifyContent: "center" }}>
        <Text numberOfLines={1} style={{ color: "#ffffff", fontWeight: "800", fontSize: fs, lineHeight: fs * 1.25, letterSpacing: 0.2 }}>{d.podpis}</Text>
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
  const D = Math.round(H * 0.15), Dg = Math.round(H * 0.18), Dd = Math.round(H * 0.112), s = Math.round(H * 0.134); // romb zwarty; główny większy, dodatkowe mniejsze
  // środek rombu (układ poziomy): od prawej krawędzi bezpiecznej ~0,25 H, od dolnej ~0,25 H
  const cx = W - uk.strefy.r - Math.round(H * 0.25), cy = H - uk.strefy.b - Math.round(H * 0.25);
  // dodatkowe przy zewnętrznej (prawej) krawędzi, nad głównym przyciskiem — drugorzędne, nie mieszają się z rombem
  const xe = W - uk.strefy.r - Dd / 2 - 6;
  const poz: [number, number, number][] = [[cx + s, cy, Dg], [cx, cy + s, D], [cx - s, cy, D], [cx, cy - s, D], [xe, cy - s * 1.38, Dd], [xe, cy - s * 1.38 - Dd - 12, Dd]];
  return (
    <Animated.View pointerEvents="box-none" testID={`przyciski-${widoczny}`} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: zanik }}>
      {ZESTAWY[widoczny].map((d, i) => {
        const [x, y, dd] = poz[i]; const przygas = zaslona.some(([px, py]) => Math.hypot(px - x, py - y) < dd / 2 + 10);
        return <Przycisk key={d.akcja} d={d} x={x} y={y} D={dd} glowny={i === 0} przygas={przygas} onAkcja={onAkcja} nieaktywny={!!nieaktywne?.has(d.akcja)} />;
      })}
    </Animated.View>
  );
}
