// Grafika kompletu meczowego (SVG, projekt wektorowy jak w Inkscape): koszulka z rękawami, kołnierzem, mankietami
// i wzorem (jednolity, pasy pionowe, obręcze, rękawy w drugim kolorze, szarfa, połówki, szachownica), spodenki z lampasem,
// getry z wywinięciem i korkami. Bramkarz — długie rękawy, łokciówki i rękawice. Kolory zgodnie z danymi strojów (strojeDane.ts).
import { useId } from "react";
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";

export type WzorStroju = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica";
export interface StrojRysunek { baza: string; dodatek: string; wzor: string; wzorSvg?: string; spodenki?: string; getry?: string }

const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0); };
const jasny = (h: string) => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };

// Kontury (viewBox 0 0 100 150): koszulka 0–78, spodenki 80–113, getry 115–150
const KORPUS = "M36 5 Q50 12 64 5 L79 9 L77 33 L77 74 Q50 78.5 23 74 L23 33 L21 9 Z";
const REKAW_L = "M21 9 L3 29 L14 41 L23 33 Z", REKAW_P = "M79 9 L97 29 L86 41 L77 33 Z";
const MANKIET_L = "M3 29 L6.2 26 L16.8 38.2 L14 41 Z", MANKIET_P = "M97 29 L93.8 26 L83.2 38.2 L86 41 Z";
const DLUGI_L = "M21 9 L6 30 L2 62 L12 64 L17 40 L23 33 Z", DLUGI_P = "M79 9 L94 30 L98 62 L88 64 L83 40 L77 33 Z";
const SPODENKI = "M24 81 L76 81 L79.5 109 L55 112 L50 97 L45 112 L20.5 109 Z";

/** Komplet (koszulka + spodenki + getry) albo sama koszulka (`tylkoKoszulka`). Szerokość w px; wysokość wynika z proporcji. */
export function StrojSvg({ kit, szer = 60, bramkarz, tylkoKoszulka, numer, tyl }: { kit: StrojRysunek; szer?: number; bramkarz?: boolean; tylkoKoszulka?: boolean; numer?: number | string; tyl?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const wz = (kit.wzorSvg ?? kit.wzor) as WzorStroju;
  const b = kit.baza, d = kit.dodatek;
  const spodenki = kit.spodenki ?? (bramkarz ? kit.baza : d);
  const getry = kit.getry ?? b;
  const trimSp = spodenki.toLowerCase() === d.toLowerCase() ? b : d;
  const trimG = getry.toLowerCase() === d.toLowerCase() ? b : d;
  const rekawKolor = wz === "rekaw" ? d : b;
  const wys = tylkoKoszulka ? 80 : 150;
  const kontur = "rgba(0,0,0,0.38)";
  const clip = `k${uid}`, cien = `c${uid}`, cienS = `s${uid}`;
  const napis = jasny(b) ? "#151515" : "#ffffff";
  return (
    <Svg width={szer} height={(szer * wys) / 100} viewBox={`0 0 100 ${wys}`}>
      <Defs>
        <ClipPath id={clip}><Path d={KORPUS} /></ClipPath>
        <LinearGradient id={cien} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.28} />
        </LinearGradient>
        <LinearGradient id={cienS} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </LinearGradient>
      </Defs>
      {/* rękawy */}
      {bramkarz ? (
        <>
          <Path d={DLUGI_L} fill={rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={DLUGI_P} fill={wz === "polowki" ? d : rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d="M7.5 44 L16 46 L15 52 L6.5 50 Z" fill={d} opacity={0.9} />
          <Path d="M92.5 44 L84 46 L85 52 L93.5 50 Z" fill={d} opacity={0.9} />
          {/* rękawice */}
          <Path d="M1 62 Q0 72 4 75 Q9 77 12 72 L13 64 Z" fill={d} stroke={kontur} strokeWidth={0.8} />
          <Path d="M99 62 Q100 72 96 75 Q91 77 88 72 L87 64 Z" fill={d} stroke={kontur} strokeWidth={0.8} />
        </>
      ) : (
        <>
          <Path d={REKAW_L} fill={rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={REKAW_P} fill={wz === "polowki" ? d : rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={MANKIET_L} fill={wz === "rekaw" ? b : d} />
          <Path d={MANKIET_P} fill={wz === "rekaw" ? b : d} />
        </>
      )}
      {/* korpus + wzór */}
      <Path d={KORPUS} fill={b} />
      <G clipPath={`url(#${clip})`}>
        {wz === "pasy" && [22, 36, 50, 64, 78].map((x) => <Rect key={x} x={x - 3.6} y={0} width={7.2} height={80} fill={d} />)}
        {wz === "poziome" && [18, 34, 50, 66].map((y) => <Rect key={y} x={0} y={y} width={100} height={8} fill={d} />)}
        {wz === "szarfa" && <Path d="M14 2 L32 2 L88 76 L70 76 Z" fill={d} />}
        {wz === "polowki" && <Rect x={50} y={0} width={50} height={80} fill={d} />}
        {wz === "szachownica" && [0, 1, 2, 3, 4, 5, 6, 7].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => ((r + c) % 2 ? <Rect key={`${r}-${c}`} x={20 + c * 10} y={2 + r * 10} width={10} height={10} fill={d} /> : null)))}
        {wz === "jednolity" && <><Rect x={20} y={30} width={5} height={50} fill={d} opacity={0.85} /><Rect x={75} y={30} width={5} height={50} fill={d} opacity={0.85} /></>}
        {/* fałdy i cieniowanie */}
        <Path d="M30 40 Q36 52 32 70 M68 44 Q63 56 67 72" stroke="rgba(0,0,0,0.13)" strokeWidth={1.6} fill="none" />
        <Rect x={0} y={0} width={100} height={80} fill={`url(#${cien})`} />
      </G>
      <Path d={KORPUS} fill="none" stroke={kontur} strokeWidth={0.9} />
      {/* kołnierz */}
      {tyl ? <Path d="M36 5 Q50 12 64 5 L62.5 4 Q50 9.5 37.5 4 Z" fill={d} />
        : bramkarz || (rgb(b)[0] + rgb(b)[1]) % 2 === 0
          ? <Path d="M36 5 Q50 12 64 5 L60 4 Q50 17 40 4 Z" fill={d} stroke={kontur} strokeWidth={0.5} />
          : <Path d="M35 5 L44 4.5 L50 14 L56 4.5 L65 5 L50 19 Z" fill={d} stroke={kontur} strokeWidth={0.5} />}
      {numer != null && numer !== "" ? <SvgText x={50} y={tyl ? 56 : 40} fontSize={tyl ? 34 : 14} fontWeight="900" fill={napis} stroke={jasny(b) ? "none" : "rgba(0,0,0,0.35)"} strokeWidth={0.6} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif">{String(numer)}</SvgText> : null}
      {!tylkoKoszulka && (
        <>
          {/* spodenki */}
          <Path d={SPODENKI} fill={spodenki} stroke={kontur} strokeWidth={0.8} />
          <Path d="M24 81 L21.6 101 L23.5 101.4 L26 81 Z M76 81 L78.4 101 L76.5 101.4 L74 81 Z" fill={trimSp} />
          <Path d="M24 81 L76 81 L76.3 84 L23.7 84 Z" fill="rgba(0,0,0,0.22)" />
          <Path d={SPODENKI} fill={`url(#${cienS})`} />
          {/* getry */}
          {[30, 56].map((x) => (
            <G key={x}>
              <Path d={`M${x} 116 L${x + 14} 116 L${x + 13} 141 L${x + 1} 141 Z`} fill={getry} stroke={kontur} strokeWidth={0.8} />
              <Rect x={x} y={116} width={14} height={5} fill={trimG} />
              <Rect x={x + 0.4} y={123} width={13.4} height={2} fill={trimG} opacity={0.8} />
              <Path d={`M${x + 1} 141 L${x + 13} 141 Q${x + 17} 143 ${x + 16} 148 L${x - 1} 148 Q${x - 1} 143 ${x + 1} 141 Z`} fill="#16181d" />
              <Path d={`M${x} 116 L${x + 14} 116 L${x + 13} 141 L${x + 1} 141 Z`} fill={`url(#${cienS})`} />
            </G>
          ))}
        </>
      )}
    </Svg>
  );
}
