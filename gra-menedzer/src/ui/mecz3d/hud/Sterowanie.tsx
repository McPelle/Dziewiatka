// Sterowanie dotykowe meczu 3D — język projektowy 1:1 jak w nowszych filmach gracza (Gra B, FILMY_ANALIZA §7.3; decyzja gracza
// 22.12), rysunki NASZE: przyciski i gałka wyrenderowane w 3D z modelu zawodnika tej gry (hud/ikony3d, scripts/sterowanie-dotyk/ikony3d):
//  • GAŁKA PŁYWAJĄCA: szklana podstawa z metalową obręczą i wypukłą gałką, zawsze widoczna, przeskakuje pod kciuk. SPRINT JEST
//    W GAŁCE (gracz 29.12: bez osobnego przycisku, wszędzie): wychylenie od połowy w dowolną stronę = pełna prędkość zawodnika,
//    złoty łuk pokazuje kierunek; mniejsze wychylenie = spokojne prowadzenie. Podstawa idzie za kciukiem, gdy ten wyjedzie dalej.
//  • 4 PRZYCISKI W ROMB (prawy dół): chromowane, w kolorze akcji, zawodnik z piłką w całości w tarczy, podpis na
//    tabliczce; główny większy, wypełniony kolorem; nacisk: skala 0,93 + poświata; przytrzymanie: pierścień siły i pasek siły na dole ekranu (dłużej = mocniej i dalej); przycisk
//    przygasa do 0,25, gdy pod nim jest piłka albo zawodnik z piłką.
//      atak:   STRZAŁ (główny) · PODANIE · PROSTOPADŁE · ZWÓD        obrona: PRESSING (główny) · WŚLIZG · PODWOJENIE · ZMIANA
//    + 2 dyskretne akcje dodatkowe obok rombu (decyzja gracza: więcej akcji): GÓRĄ · OSŁONA / ODBIÓR · WYJŚCIE (bramkarza).
//  Rozmiary względem wysokości kadru H. Rozstrzygnięcie akcji — silnik (decyzje „meczu z oczu zawodnika”), w 3D ruch ciała.
import { memo, useEffect, useRef, useState } from "react";
import { Animated, Image, Platform, Text, View, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from "react-native-svg";
import { useUkladPoziomy } from "../PowlokaPozioma";
import { useWieloDotyk } from "./wieloDotyk";
import { IKONY3D } from "./ikony3d";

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
  strzal: ["#ff9a5c", "#ff2436", "#7a0018"], podanieZiemia: ["#8dffa0", "#0fc25b", "#00502b"], prostopadle: ["#6fe0ff", "#1477ff", "#04216e"], zwod: ["#ffe978", "#ff9d00", "#7a3300"],
  podanieGora: ["#7dfff0", "#00b8ad", "#00434a"], oslona: ["#e6b0ff", "#9038ff", "#33077a"],
  pressing: ["#6fe0ff", "#1477ff", "#04216e"], wslizg: ["#ffb066", "#ff3d1f", "#7a0f00"], podwojenie: ["#8dffa0", "#0fc25b", "#00502b"], zmiana: ["#ffe978", "#ff9d00", "#7a3300"],
  odbior: ["#7dfff0", "#00b8ad", "#00434a"], wyjscieBr: ["#f0ff7a", "#93c700", "#345000"],
};
/** Ruch warstw po stronie przeglądarki (klatki CSS: sam obrót / przesunięcie / krycie, bez pracy JS i odrysowywania); natywnie — nieruchomo. */
const ruchCss = (klatki: Record<string, object>, czas: number, o: { zwloka?: number; raz?: boolean; tempo?: string } = {}) => (WWW ? { animationKeyframes: [klatki], animationDuration: `${czas}s`, animationIterationCount: o.raz ? 1 : "infinite", animationTimingFunction: o.tempo ?? "linear", animationDelay: `${o.zwloka ?? 0}s`, ...(o.raz ? { animationFillMode: "both" } : {}) } : { opacity: o.raz ? 0 : 1 }) as object;
const OBROT = { "0%": { transform: "rotate(0deg)" }, "100%": { transform: "rotate(360deg)" } };

/** Próg strefy sprintu (wychylenie gałki 0..1). */
export const PROG_SPRINTU = 0.5;
/** Prędkość docelowa z wychylenia gałki: < próg — bieg proporcjonalny (do 68% prędkości maks.), ≥ próg — sprint (100%). */
export function tempoZGalki(w: number): { tempo: number; sprint: boolean } {
  if (w < 0.08) return { tempo: 0, sprint: false };
  if (w >= PROG_SPRINTU) return { tempo: 1, sprint: true };
  return { tempo: 0.68 * ((w - 0.08) / (PROG_SPRINTU - 0.08)) ** 0.85 + 0.06, sprint: false };
}

/** Obraz 3D: oprawa ma średnicę 1/1,04 boku obrazu. */
const Obraz = memo(function Obraz({ plik, D, S = D }: { plik: keyof typeof IKONY3D; D: number; S?: number }) {
  const B = D * 1.04; return <Image source={{ uri: IKONY3D[plik] }} style={{ position: "absolute", left: (S - B) / 2, top: (S - B) / 2, width: B, height: B }} />;
});
/** Miękki cień i kolorowa poświata pod elementem. */
const Poswiata = memo(function Poswiata({ id, S, r, kolor, moc }: { id: string; S: number; r: number; kolor: string; moc: number }) {
  const C = S / 2, q = `${(r / C) * 0.9}`;
  return <Svg width={S} height={S} style={{ position: "absolute", left: 0, top: 0 }}><Defs>
    <RadialGradient id={`${id}-p`} cx="50%" cy="50%" r="50%"><Stop offset={q} stopColor={kolor} stopOpacity={moc} /><Stop offset="1" stopColor={kolor} stopOpacity={0} /></RadialGradient>
    <RadialGradient id={`${id}-c`} cx="50%" cy="50%" r="50%"><Stop offset="0.82" stopColor="#000" stopOpacity={0.6} /><Stop offset="1" stopColor="#000" stopOpacity={0} /></RadialGradient>
  </Defs><Circle cx={C} cy={C} r={C} fill={`url(#${id}-p)`} /><Circle cx={C} cy={C + r * 0.09} r={r * 1.08} fill={`url(#${id}-c)`} /></Svg>;
});

/** Gałka pływająca: podstawa ~0,31 H średnicy, gałka ~0,13 H; sprint od połowy wychylenia w każdą stronę. */
export function Galka({ onZmiana }: { onZmiana: (x: number, y: number, sprint: boolean) => void }) {
  const uk = useUkladPoziomy();
  const H = uk.H || 440, R = Math.round(H * 0.165), K = Math.round(H * 0.068);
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
  const iskry = [-26, -15, -5, 5, 15, 26].map((q, i) => { const a = (q * Math.PI) / 180, r1 = R * 1.03, r2 = R * (1.09 + (i % 2) * 0.05); return `M${C + r1 * Math.cos(a)} ${C + r1 * Math.sin(a)}L${C + r2 * Math.cos(a)} ${C + r2 * Math.sin(a)}`; }).join("");
  const luk = (r: number, pol: number) => { const a = (pol * Math.PI) / 180; return `M${C + r * Math.cos(-a)} ${C + r * Math.sin(-a)}A${r} ${r} 0 0 1 ${C + r * Math.cos(a)} ${C + r * Math.sin(a)}`; };
  return (
    <View testID="galka" {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => true, onMoveShouldSetResponder: () => true, onResponderGrant: start, onResponderMove: ruch, onResponderRelease: koniec, onResponderTerminate: koniec })}
      style={{ position: "absolute", left: uk.strefy.l, bottom: uk.strefy.b, width: "42%", height: "55%" }}>
      <View pointerEvents="none" style={srodek ? { position: "absolute", left: cx - C, top: cy - C, width: S, height: S } : { position: "absolute", left: Math.round(H * 0.06), bottom: Math.round(H * 0.05), width: S, height: S, opacity: 0.94 }}>
        <Poswiata id="gk" S={S} r={R} kolor="#1477ff" moc={0.32} /><Obraz plik="podstawa" D={R * 2} S={S} />
        <View style={{ position: "absolute", left: 0, top: 0, width: S, height: S, ...ruchCss(OBROT, sprint ? 1.6 : 7) }}><Svg width={S} height={S}><Path d={luk(R * 0.845, 24)} stroke={sprint ? "#fff1b0" : "#e6fbff"} strokeOpacity={0.9} strokeWidth={R * 0.03} strokeLinecap="round" fill="none" /></Svg></View>
        {w > 0.08 ? <Svg width={S} height={S} style={{ position: "absolute", left: 0, top: 0 }}>
          <G transform={`rotate(${kat} ${C} ${C})`} fill="none" strokeLinecap="round">
            {sprint ? <><Path d={`M${C} ${C}L${C + R * 0.86 * Math.cos(0.5)} ${C - R * 0.86 * Math.sin(0.5)}A${R * 0.86} ${R * 0.86} 0 0 1 ${C + R * 0.86 * Math.cos(0.5)} ${C + R * 0.86 * Math.sin(0.5)}Z`} fill="#ffc93d" fillOpacity={0.14} />
              <Path d={luk(R * 0.93, 46)} stroke="#ff8a00" strokeOpacity={0.4} strokeWidth={R * 0.24} /><Path d={luk(R * 0.93, 42)} stroke="#ffb400" strokeWidth={R * 0.12} /><Path d={luk(R * 0.93, 34)} stroke="#fff6cf" strokeWidth={R * 0.045} />
              <Path d={iskry} stroke="#ffe27a" strokeWidth={R * 0.035} /></>
              : <Path d={luk(R * 0.845, 12 + 50 * w)} stroke="#d8f8ff" strokeWidth={R * 0.055} />}
          </G>
        </Svg> : null}
        <View testID={sprint ? "galka-sprint" : "galka-glowka"} style={{ position: "absolute", left: C - K * 1.5, top: C - K * 1.5, transform: [{ translateX: p[0] * 0.72 }, { translateY: p[1] * 0.72 }] }}><Poswiata id={sprint ? "gg-s" : "gg"} S={K * 3} r={K} kolor={sprint ? "#ffb400" : "#2f9bff"} moc={sprint ? 0.9 : 0.4} /><Obraz plik={sprint ? "glowka-sprint" : "glowka"} D={K * 2} S={K * 3} /></View>
      </View>
    </View>
  );
}

/** Pasek siły na dole ekranu (jak w grach na konsole): kciuk zasłania przycisk, więc siła strzału, podania i wrzutki jest też tutaj. */
export interface StanSily { akcja: Akcja; podpis: string; sila: number }
const kolorSily = (s: number) => (s > 0.88 ? "#ff2436" : s > 0.55 ? "#ffb400" : "#1fe06a");
const SEGMENTY = 24;
function PasekSily({ s, H, W, dol }: { s: StanSily; H: number; W: number; dol: number }) {
  const szer = Math.round(H * 0.5), wys = Math.max(9, Math.round(H * 0.03)), fs = Math.max(9, H * 0.027), n = Math.round(s.sila * SEGMENTY);
  return (
    <View testID="pasek-sily" pointerEvents="none" style={{ position: "absolute", left: (W - szer) / 2, bottom: dol + Math.round(H * 0.255) /* nad mini-mapą, pod napisami komentarza */, width: szer, transform: [{ skewX: "-12deg" }] }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 3 }}>
        {[s.podpis, `${Math.round(s.sila * 100)}%`].map((x, i) => <Text key={i} style={{ color: i ? kolorSily(s.sila) : "#ffffff", fontWeight: "900", fontSize: fs, lineHeight: fs * 1.2, textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } }}>{x}</Text>)}
      </View>
      <View style={{ height: wys + 6, padding: 3, borderRadius: 4, backgroundColor: "rgba(4,8,16,0.82)", borderWidth: 1.2, borderColor: "#dfe8f5", flexDirection: "row", gap: 1.5 }}>
        {Array.from({ length: SEGMENTY }, (_, i) => <View key={i} style={{ flex: 1, borderRadius: 1.5, backgroundColor: i < n ? kolorSily((i + 1) / SEGMENTY) : "rgba(255,255,255,0.13)" }} />)}
      </View>
    </View>
  );
}

function Przycisk({ d, x, y, D, glowny, przygas, onAkcja, onSila, nieaktywny }: { d: DefPrzycisku; x: number; y: number; D: number; glowny: boolean; przygas: boolean; onAkcja: (a: Akcja, sila: number) => void; onSila?: (s: StanSily | null) => void; /** bez działania w tej chwili — przygaszony, nie reaguje */ nieaktywny?: boolean }) {
  const byl = useRef(false); const [sila, setSila] = useState(0); const [wcis, setWcis] = useState(false); const t0 = useRef(0); const raf = useRef(0);
  const skala = useRef(new Animated.Value(1)).current;
  const nd = Platform.OS !== "web";
  const wcisk = () => {
    setWcis(true); Animated.timing(skala, { toValue: 0.93, duration: 70, useNativeDriver: nd }).start();
    t0.current = Date.now();
    if (d.sila) { const k = () => { const s = Math.min(1, (Date.now() - t0.current) / 900); setSila(s); onSila?.({ akcja: d.akcja, podpis: d.podpis, sila: s }); raf.current = requestAnimationFrame(k); }; raf.current = requestAnimationFrame(k); }
  };
  const pusc = () => {
    setWcis(false); Animated.spring(skala, { toValue: 1, useNativeDriver: nd, speed: 30, bounciness: 6 }).start();
    cancelAnimationFrame(raf.current);
    const s = d.sila ? Math.max(0.15, Math.min(1, (Date.now() - t0.current) / 900)) : 1; setSila(0); if (d.sila) onSila?.(null); onAkcja(d.akcja, s);
  };
  const dotyk = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny });
  const r = D / 2, S = D * 1.4, C = S / 2, rs = r * 1.13, obw = 2 * Math.PI * rs, [j, kol, c] = KOLOR[d.akcja], nr = useRef(0); if (wcis && !byl.current) nr.current++; byl.current = wcis;
  const fs = Math.min(D * (glowny ? 0.105 : 0.12), (D * 1.04) / (d.podpis.length * 0.76 + 1.2)), szer = Math.ceil(d.podpis.length * fs * 0.76 + fs * 1.2); // wersaliki pogrubione ≈ 0,76 em; tabliczka najwyżej na szerokość przycisku, żeby nie wchodziła na sąsiedni
  return (
    <Animated.View testID={`przycisk-${d.akcja}`} accessibilityState={{ disabled: !!nieaktywny }} {...(WWW ? { ref: dotyk as never } : { onStartShouldSetResponder: () => !nieaktywny, onResponderGrant: wcisk, onResponderRelease: pusc, onResponderTerminate: pusc })}
      style={{ position: "absolute", left: x - r, top: y - r, width: D, height: D, opacity: nieaktywny ? 0.38 : przygas && !wcis ? 0.25 : 1, transform: [{ scale: skala }] }}>
      <View pointerEvents="none" style={{ position: "absolute", left: (D - S) / 2, top: (D - S) / 2, width: S, height: S }}><Poswiata id={`pm-${d.akcja}`} S={S} r={r} kolor={kol} moc={glowny ? 0.75 : 0.45} /><Obraz plik={d.akcja} D={D} S={S} /></View>
      {/* światło wędrujące po obręczy i błysk na szkle (sam obrót / przesunięcie warstwy); fala po naciśnięciu */}
      {!nieaktywny ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: D, height: D, ...ruchCss(OBROT, glowny ? 3.2 : 6.5) }}><Svg width={D} height={D}><Path d={`M${r} ${r * 0.162}A${r * 0.838} ${r * 0.838} 0 0 1 ${r + r * 0.838 * Math.sin(0.95)} ${r - r * 0.838 * Math.cos(0.95)}`} stroke="#fff" strokeOpacity={0.95} strokeWidth={r * 0.045} strokeLinecap="round" fill="none" />{glowny ? <Path d={`M${r} ${r * 1.838}A${r * 0.838} ${r * 0.838} 0 0 1 ${r - r * 0.838 * Math.sin(0.95)} ${r + r * 0.838 * Math.cos(0.95)}`} stroke="#fff" strokeOpacity={0.95} strokeWidth={r * 0.045} strokeLinecap="round" fill="none" /> : null}</Svg></View> : null}
      {glowny && !nieaktywny ? <View pointerEvents="none" style={{ position: "absolute", left: r * 0.16, top: r * 0.16, width: D - r * 0.32, height: D - r * 0.32, borderRadius: r, overflow: "hidden" }}><View style={{ position: "absolute", left: -D * 0.5, top: -D * 0.2, width: D * 0.2, height: D * 1.4, backgroundColor: "rgba(255,255,255,0.34)", ...ruchCss({ "0%": { transform: "translateX(0px) rotate(20deg)" }, "26%": { transform: `translateX(${D * 1.8}px) rotate(20deg)` }, "100%": { transform: `translateX(${D * 1.8}px) rotate(20deg)` } }, 3.6, { tempo: "ease-in-out" }) }} /></View> : null}
      {nr.current ? <View key={nr.current} pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: D, height: D, borderRadius: r, borderWidth: Math.max(2, D * 0.05), borderColor: j, ...ruchCss({ "0%": { transform: "scale(0.95)", opacity: 0.95 }, "100%": { transform: "scale(1.65)", opacity: 0 } }, 0.42, { raz: true, tempo: "ease-out" }) }} /> : null}
      {wcis ? <Svg pointerEvents="none" width={S} height={S} style={{ position: "absolute", left: (D - S) / 2, top: (D - S) / 2 }}>
        <Circle cx={C} cy={C} r={r * 0.82} fill="#fff" fillOpacity={0.18} />
        {d.sila ? <><Circle cx={C} cy={C} r={rs} fill="none" stroke="#04070d" strokeOpacity={0.8} strokeWidth={D * 0.1} />
          <Circle cx={C} cy={C} r={rs} stroke={kolorSily(sila)} strokeWidth={D * 0.075} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" transform={`rotate(-90 ${C} ${C})`} />
          <Circle cx={C} cy={C} r={rs} stroke="#fff" strokeOpacity={0.75} strokeWidth={D * 0.018} fill="none" strokeDasharray={`${obw * sila} ${obw}`} strokeLinecap="round" transform={`rotate(-90 ${C} ${C})`} /></> : null}
      </Svg> : null}
      <View pointerEvents="none" style={{ position: "absolute", left: r - szer / 2, width: szer, bottom: -fs * 1.12, height: fs * 1.75, borderRadius: fs * 0.55, backgroundColor: c, borderWidth: 1.2, borderColor: "#ffffff", alignItems: "center", justifyContent: "center", transform: [{ skewX: "-9deg" }] }}>
        <Text numberOfLines={1} style={{ color: "#ffffff", fontWeight: "900", fontSize: fs, lineHeight: fs * 1.25, letterSpacing: 0.3 }}>{d.podpis}</Text>
      </View>
    </Animated.View>
  );
}

/** Przyciski kontekstowe: romb (2×2) w prawym dolnym rogu + 2 akcje dodatkowe; płynne przejście atak / obrona.
 *  `zaslona` — punkty ekranu (układ poziomy) piłki i zawodnika z piłką: przycisk nad nimi przygasa do 0,25. */
export function PrzyciskiMeczu({ tryb, onAkcja, zaslona = [], nieaktywne }: { tryb: "atak" | "obrona"; onAkcja: (a: Akcja, sila: number) => void; zaslona?: [number, number][]; /** akcje bez działania w tej chwili */ nieaktywne?: ReadonlySet<Akcja> }) {
  const uk = useUkladPoziomy();
  const zanik = useRef(new Animated.Value(1)).current; const [widoczny, setWidoczny] = useState(tryb), [sily, setSily] = useState<StanSily | null>(null);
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
    <Animated.View pointerEvents="box-none" testID={`przyciski-${widoczny}`} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: zanik, transform: [{ scale: zanik.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }], transformOrigin: `${cx}px ${cy}px` } as never}>
      {ZESTAWY[widoczny].map((d, i) => {
        const [x, y, dd] = poz[i]; const przygas = zaslona.some(([px, py]) => Math.hypot(px - x, py - y) < dd / 2 + 10);
        return <Przycisk key={d.akcja} d={d} x={x} y={y} D={dd} glowny={i === 0} przygas={przygas} onAkcja={onAkcja} onSila={setSily} nieaktywny={!!nieaktywne?.has(d.akcja)} />;
      })}
      {sily ? <PasekSily s={sily} H={H} W={W} dol={uk.strefy.b} /> : null}
    </Animated.View>
  );
}
