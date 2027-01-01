// Klocki grafiki TV (src/ui/realizm/oprawaTV): kroje pisma wg rozgrywek (stosy czcionek systemowych — bez pobierania fontów),
// koszulka wektorowa z numerem (lekka, bez filtrów — 22 sztuki na planszy), jedna oś animacji (kaskada wierszy i koszulek na
// opacity/transform), nagłówek w barwach klubu, znak realizatora. Animacje TYLKO transform/opacity (płynnie na iPhonie).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import Svg, { ClipPath, Defs, G, Path, Rect } from "react-native-svg";
import type { KrojTV, KoszulkaTV, ProfilOprawyTV } from "../../../engine/realizmMeczu/oprawaTV";
import { kontrast, miesz, rgba } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { CZCIONKA, web } from "../../styl";

export const NATYWNIE = Platform.OS !== "web";

/** Stosy krojów wg rodziny (spec. sekcja 8: zwężony grotesk — Ekstraklasa/nadawca publiczny; geometryczny — UEFA; systemowy — streamy). */
const KROJE: Record<KrojTV, string | undefined> = Platform.OS === "web" ? {
  kondensowany: '"Roboto Condensed", "Barlow Semi Condensed", "Arial Narrow", "Avenir Next Condensed", "Helvetica Neue", sans-serif-condensed, ' + (CZCIONKA ?? "sans-serif"),
  geometryczny: '"Montserrat", "Avenir Next", "Century Gothic", "Futura", ' + (CZCIONKA ?? "sans-serif"),
  szeryfowy: 'Georgia, "Times New Roman", serif',
  systemowy: CZCIONKA,
} : { kondensowany: Platform.OS === "android" ? "sans-serif-condensed" : "AvenirNextCondensed-Bold", geometryczny: Platform.OS === "android" ? "sans-serif-medium" : "AvenirNext-Bold", szeryfowy: undefined, systemowy: undefined };

/** Styl tekstu grafiki wg profilu: krój, waga, rozstaw; cyfry o stałej szerokości (zegar, numery). */
export function tekstTV(p: Pick<ProfilOprawyTV, "krój">, extra: TextStyle = {}): TextStyle {
  const rozstaw = p.krój === "geometryczny" ? 0.8 : p.krój === "kondensowany" ? 0.3 : 0;
  return { fontFamily: KROJE[p.krój], fontWeight: "800", letterSpacing: rozstaw, ...(web({ fontVariantNumeric: "tabular-nums" }) as TextStyle), ...extra };
}

/** Kolor tekstu czytelny na tle. */
export const napisNaTle = (tlo: string) => (kontrast("#ffffff", tlo) >= kontrast("#111111", tlo) ? "#ffffff" : "#111111");

/** Jedna oś animacji 0 → 1 (wejście) i opcjonalnie → 2 (wyjście); `czas` w ms. */
export function useOs(czas = 900, start = true): Animated.Value {
  const a = useRef(new Animated.Value(start ? 0 : 1)).current;
  useEffect(() => { if (!start) return; const t = Animated.timing(a, { toValue: 1, duration: czas, easing: Easing.out(Easing.cubic), useNativeDriver: NATYWNIE }); t.start(); return () => t.stop(); }, [start]);
  return a;
}
/** Fragment osi dla i-tego elementu kaskady (opóźnienie ~45–60 ms między wierszami — spec. 3.1). */
export function kaskada(a: Animated.Value, i: number, n: number, od = 0.15, do_ = 0.95) {
  const krok = (do_ - od) / Math.max(1, n + 3); const s = od + i * krok, e = Math.min(1, s + krok * 4);
  return { opacity: a.interpolate({ inputRange: [0, s, e, 1], outputRange: [0, 0, 1, 1] }), tx: a.interpolate({ inputRange: [0, s, e, 1], outputRange: [-18, -18, 0, 0] }), sk: a.interpolate({ inputRange: [0, s, e, 1], outputRange: [0.4, 0.4, 1, 1] }) };
}

// ——— koszulka wektorowa ———
let licznik = 0;
const KORPUS = "M13 5 L19 3 Q24 8 29 3 L35 5 L44 13 L39 20 L35 17 L35 44 Q24 46 13 44 L13 17 L9 20 L4 13 Z";
const REKAW_L = "M13 5 L4 13 L9 20 L13 17 Z", REKAW_P = "M35 5 L44 13 L39 20 L35 17 Z";
/** Koszulka (48×48 w układzie) w barwach kompletu z numerem — bramkarz w innym kolorze. */
export function KoszulkaWektor({ kit, nr, rozmiar = 30, cien = true }: { kit: KoszulkaTV; nr?: number | string; rozmiar?: number; cien?: boolean }) {
  const id = useMemo(() => `ktv${++licznik}`, []);
  const b = kit.baza, d = kit.dodatek; const wz = (kit.wzorSvg ?? kit.wzor) as string;
  const napis = napisNaTle(b === d ? b : b);
  const obw = kontrast(b, "#0b1220") < 1.6 ? rgba("#ffffff", 0.55) : rgba("#000000", 0.45);
  const wzor = wz === "pasy" || wz === "prazki" ? [0, 1, 2, 3, 4].map((i) => <Rect key={i} x={10 + i * 6.4} y={0} width={3.2} height={48} fill={d} />)
    : wz === "poziome" ? [0, 1, 2, 3].map((i) => <Rect key={i} x={0} y={10 + i * 9} width={48} height={4.5} fill={d} />)
    : wz === "pasSzeroki" ? [<Rect key="o" x={16} y={0} width={16} height={48} fill={d} />]
    : wz === "polowki" ? [<Rect key="p" x={24} y={0} width={24} height={48} fill={d} />]
    : wz === "pasPiers" ? [<Rect key="g" x={0} y={18} width={48} height={9} fill={d} />]
    : wz === "pasSrodek" ? [<Rect key="o" x={20.5} y={0} width={7} height={48} fill={d} />]
    : wz === "szarfa" ? [<Path key="s" d="M8 6 L16 4 L42 40 L34 44 Z" fill={d} />]
    : wz === "szachownica" ? [0, 1, 2, 3, 4, 5].flatMap((i) => [0, 1, 2, 3, 4, 5].filter((j) => (i + j) % 2 === 0).map((j) => <Rect key={`${i}-${j}`} x={i * 8} y={j * 8} width={8} height={8} fill={d} />))
    : [];
  return (
    <View style={{ width: rozmiar, height: rozmiar }}>
      <Svg width={rozmiar} height={rozmiar} viewBox="0 0 48 48">
        {cien ? <Path d={KORPUS} fill="rgba(0,0,0,0.35)" transform="translate(0.8 1.6)" /> : null}
        <Defs><ClipPath id={id}><Path d={KORPUS} /></ClipPath></Defs>
        <Path d={KORPUS} fill={b} />
        <G clipPath={`url(#${id})`}>{wzor}{wz === "rekaw" ? <><Path d={REKAW_L} fill={d} /><Path d={REKAW_P} fill={d} /></> : null}</G>
        <Path d="M19 3 Q24 8 29 3" stroke={d === b ? miesz(b, "#000000", 0.3) : d} strokeWidth={2} fill="none" />
        <Path d={KORPUS} fill="none" stroke={obw} strokeWidth={1.1} />
      </Svg>
      {nr != null && nr !== "" && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: rozmiar * 0.3, alignItems: "center" }}>
          <Text style={[{ color: wzor.length ? napisNaTle(miesz(b, d, 0.5)) : napis, fontSize: rozmiar * 0.36, fontWeight: "900", fontFamily: CZCIONKA, lineHeight: rozmiar * 0.42 },
            web({ textShadow: wzor.length ? `0 0 2px ${napisNaTle(miesz(b, d, 0.5)) === "#ffffff" ? "#000" : "#fff"}` : "none", fontVariantNumeric: "tabular-nums" })]}>{nr}</Text>
        </View>)}
    </View>
  );
}

/** Murawa planszy (widok z góry): pasy koszenia, linie — pionowo (bramka własna na dole) albo poziomo (bramka własna z lewej). */
export function MurawaTV({ szer, wys, pionowo, kolor = "#1d5a2c", children }: { szer: number; wys: number; pionowo: boolean; kolor?: string; children?: ReactNode }) {
  const L = rgba("#ffffff", 0.5); const w = 1;
  const pasy = 8; const jasny = miesz(kolor, "#ffffff", 0.06);
  return (
    <View style={{ width: szer, height: wys, borderRadius: 4, overflow: "hidden", backgroundColor: kolor }}>
      <Svg width={szer} height={wys} style={{ position: "absolute" }}>
        {Array.from({ length: pasy }, (_, i) => i % 2 ? null : pionowo
          ? <Rect key={i} x={0} y={(i * wys) / pasy} width={szer} height={wys / pasy} fill={jasny} />
          : <Rect key={i} x={(i * szer) / pasy} y={0} width={szer / pasy} height={wys} fill={jasny} />)}
        <Rect x={3} y={3} width={szer - 6} height={wys - 6} stroke={L} strokeWidth={w} fill="none" />
        {pionowo ? <>
          <Path d={`M3 ${wys / 2} H${szer - 3}`} stroke={L} strokeWidth={w} />
          <Path d={`M${szer / 2 + szer * 0.13} ${wys / 2} A${szer * 0.13} ${szer * 0.13} 0 1 0 ${szer / 2 - szer * 0.13} ${wys / 2} A${szer * 0.13} ${szer * 0.13} 0 1 0 ${szer / 2 + szer * 0.13} ${wys / 2}`} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={szer * 0.2} y={3} width={szer * 0.6} height={wys * 0.15} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={szer * 0.2} y={wys - 3 - wys * 0.15} width={szer * 0.6} height={wys * 0.15} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={szer * 0.36} y={3} width={szer * 0.28} height={wys * 0.055} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={szer * 0.36} y={wys - 3 - wys * 0.055} width={szer * 0.28} height={wys * 0.055} stroke={L} strokeWidth={w} fill="none" />
        </> : <>
          <Path d={`M${szer / 2} 3 V${wys - 3}`} stroke={L} strokeWidth={w} />
          <Path d={`M${szer / 2} ${wys / 2 - wys * 0.13} A${wys * 0.13} ${wys * 0.13} 0 1 0 ${szer / 2} ${wys / 2 + wys * 0.13} A${wys * 0.13} ${wys * 0.13} 0 1 0 ${szer / 2} ${wys / 2 - wys * 0.13}`} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={3} y={wys * 0.2} width={szer * 0.15} height={wys * 0.6} stroke={L} strokeWidth={w} fill="none" />
          <Rect x={szer - 3 - szer * 0.15} y={wys * 0.2} width={szer * 0.15} height={wys * 0.6} stroke={L} strokeWidth={w} fill="none" />
        </>}
      </Svg>
      {children}
    </View>
  );
}

/** Oznaczenie kapitana w kółku (pakiety organizatora / Ekstraklasa). */
export function KolkoKapitana({ rozmiar = 13, kolor = "#f2c230" }: { rozmiar?: number; kolor?: string }) {
  return <View style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar / 2, backgroundColor: kolor, alignItems: "center", justifyContent: "center" }}>
    <Text style={{ color: napisNaTle(kolor), fontSize: rozmiar * 0.66, fontWeight: "900", fontFamily: CZCIONKA, lineHeight: rozmiar * 0.8 }}>C</Text>
  </View>;
}

/** Znak realizatora (WYGENEROWANY nadawca / kanał streamu) — mały, półprzezroczysty, prawy górny róg planszy lub obrazu. */
export function ZnakRealizatora({ nazwa, akcent, styl }: { nazwa: string; akcent: string; styl?: ViewStyle }) {
  const skrot = nazwa.replace(/^(stream klubowy|kanał wideo|nagranie kibica)\s*/i, "").split(/\s+/).filter((w) => /^[A-ZĄĆĘŁŃÓŚŹŻ0-9]/.test(w)).map((w) => w[0]).join("").slice(0, 4) || nazwa.slice(0, 3).toUpperCase();
  return (
    <View pointerEvents="none" style={[{ flexDirection: "row", alignItems: "center", gap: 4, opacity: 0.85 }, styl]}>
      <View style={{ borderWidth: 1.5, borderColor: akcent, borderRadius: 3, paddingHorizontal: 4, paddingVertical: 1, backgroundColor: rgba("#000000", 0.35) }}>
        <Text style={{ color: "#fff", fontSize: 10, fontWeight: "900", fontFamily: CZCIONKA, letterSpacing: 0.8 }}>{skrot}</Text>
      </View>
    </View>
  );
}

// ——— 2.1.24: napis dopasowany do ramki (nazwy klubów i krajów na planszach) ———
// Realizacje TV pokazują pełną nazwę klubu („BRUK-BET TERMALICA NIECIECZA”) — krój zwęża się/zmniejsza, nie ucina wielokropkiem.
// Szerokość napisu: web — canvas measureText w tym samym kroju, wadze i rozstawie; natywnie — przybliżenie (i adjustsFontSizeToFit).
let _miara: CanvasRenderingContext2D | null | undefined;
export function szerokoscNapisu(t: string, st: TextStyle): number {
  const fs = st.fontSize ?? 14, ls = typeof st.letterSpacing === "number" ? st.letterSpacing : 0;
  const tx = st.textTransform === "uppercase" ? t.toUpperCase() : t;
  if (Platform.OS === "web" && typeof document !== "undefined") {
    if (_miara === undefined) { try { _miara = document.createElement("canvas").getContext("2d"); } catch { _miara = null; } }
    if (_miara) { _miara.font = `${st.fontStyle === "italic" ? "italic " : ""}${st.fontWeight ?? "400"} ${fs}px ${st.fontFamily ?? "sans-serif"}`; return _miara.measureText(tx).width + ls * tx.length; }
  }
  return tx.length * fs * (st.textTransform === "uppercase" ? 0.68 : 0.58) + ls * tx.length;
}
/** Rozmiar kroju, przy którym `t` mieści się w `szer` px (nie mniej niż `min` × rozmiar wyjściowy). */
export function rozmiarDoSzerokosci(t: string, st: TextStyle, szer: number, min = 0.62): number {
  const fs = st.fontSize ?? 14; if (!(szer > 0)) return fs;
  const w = szerokoscNapisu(t, st) * 1.04; // zapas na zaokrąglenia i cień
  return w <= szer ? fs : Math.max(fs * min, (fs * szer) / w);
}
/** Napis, który zmniejsza krój do szerokości swojej ramki (Text musi mieć szerokość z układu: flex: 1, width albo
 *  alignSelf: "stretch"). `dwaWiersze` — gdy nawet przy `min` rozmiaru się nie mieści, łamie się na dwa wiersze (nagłówki plansz).
 *  Wielokropek dopiero, gdy i to nie wystarczy — ostatnia deska ratunku. */
export function NapisDopasowany({ style, children, min = 0.62, dwaWiersze, warianty }: { style: StyleProp<TextStyle>; children: string; min?: number; dwaWiersze?: boolean;
  /** krótsze formy napisu (np. „K. Johnsson”, „Johnsson”) — pierwsza mieszcząca się w pełnym rozmiarze, inaczej ostatnia zmniejszona */ warianty?: string[] }) {
  const [szer, setSzer] = useState(0); const st = (StyleSheet.flatten(style) ?? {}) as TextStyle; const fs0 = st.fontSize ?? 14;
  if (warianty?.length && szer > 0 && szerokoscNapisu(children, st) * 1.04 > szer) children = warianty.find((w) => szerokoscNapisu(w, st) * 1.04 <= szer) ?? warianty[warianty.length - 1];
  let fs = rozmiarDoSzerokosci(children, st, szer, min), wiersze = 1;
  if (dwaWiersze && szer > 0 && / /.test(children.trim()) && szerokoscNapisu(children, { ...st, fontSize: fs }) * 1.04 > szer) {
    wiersze = 2; fs = Math.min(fs0, Math.max(fs0 * min * 0.9, (fs0 * szer * 2) / (szerokoscNapisu(children, st) * 1.18)));
  }
  return <Text style={[style, { fontSize: fs }, wiersze > 1 ? { lineHeight: Math.round(fs * 1.08) } : null]} numberOfLines={wiersze} adjustsFontSizeToFit={wiersze === 1} minimumFontScale={min} onLayout={(e) => { const w = e.nativeEvent.layout.width; if (Math.abs(w - szer) > 0.5) setSzer(w); }}>{children}</Text>;
}
/** Krótsze formy imienia i nazwiska dla NapisDopasowany: inicjał imienia → samo nazwisko. */
export const krotszeNazwiska = (imie: string, nazwisko: string): string[] => (imie ? [`${imie[0]}. ${nazwisko}`, nazwisko] : []);
/** Imię i nazwisko mieszczące się w `szer` px (zmierzone w kroju `st`): pełne → inicjał imienia → samo nazwisko. */
export function nazwiskoDoSzerokosci(imie: string, nazwisko: string, st: TextStyle, szer: number): string {
  const w = [[imie, nazwisko].filter(Boolean).join(" "), ...krotszeNazwiska(imie, nazwisko)];
  return w.find((t) => szerokoscNapisu(t, st) * 1.03 <= szer) ?? nazwisko;
}
/** Imię i nazwisko mieszczące się w `znakow` znakach: pełne → inicjał imienia → samo nazwisko. */
export function nazwiskoNaPlansze(imie: string, nazwisko: string, znakow: number): string {
  const pelne = [imie, nazwisko].filter(Boolean).join(" ");
  if (pelne.length <= znakow) return pelne;
  const ini = imie ? `${imie[0]}. ${nazwisko}` : nazwisko;
  return ini.length <= znakow ? ini : nazwisko;
}
