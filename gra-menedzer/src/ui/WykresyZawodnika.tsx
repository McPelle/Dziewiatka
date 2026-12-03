// Wykresy zawodnika (react-native-svg): pierścień OVR z pierścieniem potencjału oraz radar („pajęczyna”) grup umiejętności
// jak w FM/FIFA — z siatką co 20, etykietami osi i opcjonalną nakładką porównawczą (średnia pozycji w lidze / drugi zawodnik).
// Lekka animacja wejścia (requestAnimationFrame, ~450 ms), bez zewnętrznych bibliotek.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Defs, G, Line, LinearGradient, Polygon, RadialGradient, Stop, Text as SvgText } from "react-native-svg";
import { kolorOceny } from "./komponenty";
import { CZCIONKA, K } from "./styl";

/** Postęp animacji 0→1 (ease-out) — przelicza się przy zmianie `klucz`. */
function useWejscie(klucz: string, ms = 450): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0; const start = Date.now();
    const krok = () => { const x = Math.min(1, (Date.now() - start) / ms); setT(1 - (1 - x) ** 3); if (x < 1) raf = requestAnimationFrame(krok); };
    setT(0); raf = requestAnimationFrame(krok);
    return () => cancelAnimationFrame(raf);
  }, [klucz, ms]);
  return t;
}

/** Pierścień OVR: łuk wypełniony proporcjonalnie do 100 (kolor oceny, gradient, poświata) + mniejszy, przerywany
 *  pierścień potencjału obok. */
export function PierscienOVR({ ovr, potencjal, rozmiar = 86, klucz = "" }: { ovr: number; potencjal?: number; rozmiar?: number; klucz?: string }) {
  const t = useWejscie(`ovr${klucz}${Math.floor(ovr)}`);
  const kol = kolorOceny(ovr);
  const sw = rozmiar * 0.1, r = (rozmiar - sw) / 2 - 3, c = rozmiar / 2, obw = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, ovr / 100)) * t;
  const pr = rozmiar * 0.62, psw = pr * 0.085, prr = (pr - psw) / 2 - 2, pobw = 2 * Math.PI * prr;
  const kolP = kolorOceny(potencjal ?? ovr);
  const pfrac = Math.max(0, Math.min(1, (potencjal ?? 0) / 100)) * t;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: rozmiar, height: rozmiar }}>
        <Svg width={rozmiar} height={rozmiar}>
          <Defs>
            <LinearGradient id="gOvr" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
              <Stop offset="0.25" stopColor={kol} stopOpacity="1" />
              <Stop offset="1" stopColor={kol} stopOpacity="0.75" />
            </LinearGradient>
            <RadialGradient id="gOvrTlo" cx="50%" cy="45%" r="55%">
              <Stop offset="0" stopColor={kol} stopOpacity="0.22" />
              <Stop offset="1" stopColor="#000" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={c} cy={c} r={r} fill="url(#gOvrTlo)" stroke="rgba(255,255,255,0.08)" strokeWidth={sw} />
          {/* poświata */}
          <Circle cx={c} cy={c} r={r} fill="none" stroke={kol} strokeOpacity={0.18} strokeWidth={sw + 5} strokeLinecap="round"
            strokeDasharray={`${obw * frac} ${obw}`} transform={`rotate(-90 ${c} ${c})`} />
          <Circle cx={c} cy={c} r={r} fill="none" stroke="url(#gOvr)" strokeWidth={sw} strokeLinecap="round"
            strokeDasharray={`${obw * frac} ${obw}`} transform={`rotate(-90 ${c} ${c})`} />
        </Svg>
        <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: kol, fontSize: rozmiar * 0.34, fontWeight: "900", fontFamily: CZCIONKA, lineHeight: rozmiar * 0.38 }}>{Math.floor(ovr)}</Text>
          <Text style={{ color: K.szary, fontSize: Math.max(8, rozmiar * 0.11), fontWeight: "900", letterSpacing: 1.2, fontFamily: CZCIONKA }}>OVR</Text>
        </View>
      </View>
      {potencjal != null && (
        <View style={{ width: pr, height: pr }}>
          <Svg width={pr} height={pr}>
            <Circle cx={pr / 2} cy={pr / 2} r={prr} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={psw} />
            <Circle cx={pr / 2} cy={pr / 2} r={prr} fill="none" stroke={kolP} strokeOpacity={0.75} strokeWidth={psw} strokeDasharray="3 3" />
            <Circle cx={pr / 2} cy={pr / 2} r={prr} fill="none" stroke={kolP} strokeOpacity={0.35} strokeWidth={psw + 2} strokeLinecap="round"
              strokeDasharray={`${pobw * pfrac} ${pobw}`} transform={`rotate(-90 ${pr / 2} ${pr / 2})`} />
          </Svg>
          <View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: kolP, fontSize: pr * 0.32, fontWeight: "900", fontFamily: CZCIONKA, lineHeight: pr * 0.36 }}>{Math.floor(potencjal)}</Text>
            <Text style={{ color: K.szary, fontSize: Math.max(7, pr * 0.13), fontWeight: "900", letterSpacing: 0.8, fontFamily: CZCIONKA }}>POT</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const BOK_RADARU = 44;
/** Radar umiejętności: wielokąt (wartości 0–100) na siatce co 20, etykiety osi z wartościami; opcjonalna nakładka. */
export function RadarUmiejetnosci({ osie, wartosci, porownanie, kolor, rozmiar = 230, podpisPorownania, maly, klucz = "" }: {
  osie: string[]; wartosci: number[]; porownanie?: number[] | null; kolor?: string; rozmiar?: number; podpisPorownania?: string; maly?: boolean; klucz?: string;
}) {
  const t = useWejscie(`radar${klucz}`);
  const n = osie.length;
  const pad = maly ? 6 : 34;
  const W = rozmiar, c = W / 2, R = c - pad;
  const sr = wartosci.reduce((a, b) => a + b, 0) / Math.max(1, n);
  const kol = kolor ?? kolorOceny(sr);
  const pkt = (i: number, v: number) => { const a = -Math.PI / 2 + (i / n) * Math.PI * 2; const rr = (Math.max(0, Math.min(100, v)) / 100) * R; return [c + Math.cos(a) * rr, c + Math.sin(a) * rr]; };
  const wiel = (vals: number[], k = 1) => vals.map((v, i) => pkt(i, v * k).join(",")).join(" ");
  return (
    <View style={{ alignItems: "center" }}>
      {/* boczne marginesy na etykiety osi (np. „Gra nogami”, „Szybkość”) — viewBox skaluje radar do szerokości karty */}
      <Svg width={maly ? W : "100%"} height={W} viewBox={maly ? undefined : `${-BOK_RADARU} 0 ${W + 2 * BOK_RADARU} ${W}`} style={maly ? undefined : { maxWidth: W + 2 * BOK_RADARU }}>
        <Defs>
          <RadialGradient id={`gRad${klucz}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={kol} stopOpacity="0.15" />
            <Stop offset="1" stopColor={kol} stopOpacity="0.45" />
          </RadialGradient>
        </Defs>
        {/* siatka koncentryczna co 20 */}
        {[20, 40, 60, 80, 100].map((v) => (
          <Polygon key={v} points={wiel(osie.map(() => v))} fill={v === 100 ? "rgba(255,255,255,0.025)" : "none"} stroke="rgba(255,255,255,0.1)" strokeWidth={v === 100 ? 1.2 : 0.8} />
        ))}
        {osie.map((_, i) => { const [x, y] = pkt(i, 100); return <Line key={i} x1={c} y1={c} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth={0.8} />; })}
        {porownanie && (
          <Polygon points={wiel(porownanie, t)} fill="rgba(157,176,198,0.10)" stroke="#9db0c6" strokeOpacity={0.8} strokeWidth={1.2} strokeDasharray="4 3" strokeLinejoin="round" />
        )}
        <Polygon points={wiel(wartosci, t)} fill={`url(#gRad${klucz})`} stroke={kol} strokeWidth={maly ? 1.5 : 2} strokeLinejoin="round" />
        {!maly && wartosci.map((v, i) => { const [x, y] = pkt(i, v * t); return <Circle key={i} cx={x} cy={y} r={2.6} fill={kolorOceny(v)} stroke="#0b1420" strokeWidth={1} />; })}
        {!maly && osie.map((o, i) => {
          const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
          const x = c + Math.cos(a) * (R + 18), y = c + Math.sin(a) * (R + 14);
          const anchor = Math.abs(Math.cos(a)) < 0.3 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
          const dx = anchor === "start" ? -6 : anchor === "end" ? 6 : 0;
          return (
            <G key={o}>
              <SvgText x={x + dx} y={y - 2} fill="#c9d6e4" fontSize={10} fontWeight="700" textAnchor={anchor} fontFamily={CZCIONKA}>{o}</SvgText>
              <SvgText x={x + dx} y={y + 10} fill={kolorOceny(wartosci[i])} fontSize={11} fontWeight="900" textAnchor={anchor} fontFamily={CZCIONKA}>{Math.round(wartosci[i])}</SvgText>
            </G>
          );
        })}
      </Svg>
      {!maly && porownanie && podpisPorownania ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: -2 }}>
          <View style={{ width: 14, height: 0, borderTopWidth: 1.5, borderTopColor: "#9db0c6", borderStyle: "dashed" }} />
          <Text style={{ color: K.szary, fontSize: 10.5, fontFamily: CZCIONKA }}>{podpisPorownania}</Text>
        </View>
      ) : null}
    </View>
  );
}
