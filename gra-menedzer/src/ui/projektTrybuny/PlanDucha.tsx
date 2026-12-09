// Plan 2D działki stadionu (z góry) z „duchem” projektowanej trybuny: przesuwanie jednym palcem / myszą, obrót dwoma palcami
// albo przyciskami, przyciąganie do najbliższego boku; boisko z pasem bezpieczeństwa, istniejące trybuny (czerwone przy kolizji),
// granica działki. Dane i walidacja: engine/ukladTrybun.ts (to samo, co duch 3D i przetarg).
import { TekstZIkona } from "../Ikona";
import { useMemo, useRef, useState } from "react";
import { PanResponder, Pressable, Text, View } from "react-native";
import Svg, { G, Line, Polygon, Rect, Circle, Text as SvgText } from "react-native-svg";
import { DL_BOISKA, DZIALKA, PAS_BOCZNY, PAS_ZA_BRAMKA, SZ_BOISKA, rogiProstokata, type PozycjaTrybuny, type Prostokat, type Walidacja, type WymiaryTrybuny } from "../../engine/ukladTrybun";
import { K, st } from "../styl";
import { M } from "../motyw";

const ZASIEG = 125; // pół boku widocznego planu (m)

export function PlanDucha({ poz, w, istniejace, wal, ustaw, kolor1, kolor2, przyciagnij }: {
  poz: PozycjaTrybuny; w: WymiaryTrybuny; istniejace: Prostokat[]; wal: Walidacja; ustaw: (p: PozycjaTrybuny) => void; kolor1: string; kolor2: string; przyciagnij: () => void;
}) {
  const [szer, setSzer] = useState(340);
  const skala = szer / (2 * ZASIEG); // px na metr
  const start = useRef<{ x: number; z: number; rot: number; kat: number | null }>({ x: 0, z: 0, rot: 0, kat: null });
  const pozRef = useRef(poz); pozRef.current = poz;
  const kat2 = (e: any) => { const t = e?.nativeEvent?.touches; if (!t || t.length < 2) return null; return (Math.atan2(t[1].pageY - t[0].pageY, t[1].pageX - t[0].pageX) * 180) / Math.PI; };
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => { const p = pozRef.current; start.current = { x: p.x, z: p.z, rot: p.rot, kat: kat2(e) }; },
    onPanResponderMove: (e, g) => {
      const k = kat2(e), s0 = start.current;
      if (k != null) { if (s0.kat == null) { s0.kat = k; s0.rot = pozRef.current.rot; } ustaw({ ...pozRef.current, rot: Math.round(s0.rot - (k - s0.kat)) }); return; } // dwa palce: obrót
      const lim = (v: number) => Math.max(-DZIALKA, Math.min(DZIALKA, v));
      ustaw({ ...pozRef.current, x: Math.round(lim(s0.x + g.dx / skala) * 2) / 2, z: Math.round(lim(s0.z + g.dy / skala) * 2) / 2 });
    },
  }), [skala]);
  const P = (x: number, z: number) => `${(x + ZASIEG) * skala},${(z + ZASIEG) * skala}`;
  const wiel = (r: Prostokat) => rogiProstokata(r).map(([x, z]) => P(x, z)).join(" ");
  const duch: Prostokat = { cx: poz.x, cz: poz.z, dl: w.dl, gl: w.gl, rot: poz.rot };
  const a = (poz.rot * Math.PI) / 180, fx = -Math.sin(a), fz = -Math.cos(a);
  const kolD = wal.ok ? "#3cff8a" : "#ff4d4d";
  const m = (v: number) => v * skala;
  return (
    <View>
      <View onLayout={(e) => setSzer(Math.min(420, e.nativeEvent.layout.width))} style={{ width: "100%", alignItems: "center" }}>
        <View {...pr.panHandlers} style={{ width: szer, height: szer, borderRadius: 10, overflow: "hidden", backgroundColor: "#1f3a24", touchAction: "none" } as any} accessibilityLabel="Plan działki — przesuń trybunę palcem, obróć dwoma palcami">
          <Svg width={szer} height={szer}>
            {/* działka i ogrodzenie */}
            <Rect x={m(ZASIEG - DZIALKA)} y={m(ZASIEG - DZIALKA)} width={m(2 * DZIALKA)} height={m(2 * DZIALKA)} fill="none" stroke="#8aa08a" strokeDasharray="6,4" strokeWidth={1} />
            {/* pas bezpieczeństwa i boisko */}
            <Rect x={m(ZASIEG - DL_BOISKA / 2 - PAS_ZA_BRAMKA)} y={m(ZASIEG - SZ_BOISKA / 2 - PAS_BOCZNY)} width={m(DL_BOISKA + 2 * PAS_ZA_BRAMKA)} height={m(SZ_BOISKA + 2 * PAS_BOCZNY)} fill="#2c5a33" stroke="#ffffff55" strokeDasharray="3,3" />
            <Rect x={m(ZASIEG - DL_BOISKA / 2)} y={m(ZASIEG - SZ_BOISKA / 2)} width={m(DL_BOISKA)} height={m(SZ_BOISKA)} fill="#3f8a47" stroke="#ffffff" strokeWidth={1} />
            <Line x1={m(ZASIEG)} y1={m(ZASIEG - SZ_BOISKA / 2)} x2={m(ZASIEG)} y2={m(ZASIEG + SZ_BOISKA / 2)} stroke="#ffffff" strokeWidth={0.8} />
            <Circle cx={m(ZASIEG)} cy={m(ZASIEG)} r={m(9.15)} fill="none" stroke="#ffffff" strokeWidth={0.8} />
            {[-1, 1].map((sx) => <Rect key={sx} x={m(ZASIEG + (sx < 0 ? -DL_BOISKA / 2 : DL_BOISKA / 2 - 16.5))} y={m(ZASIEG - 20.16)} width={m(16.5)} height={m(40.32)} fill="none" stroke="#ffffff" strokeWidth={0.8} />)}
            {/* istniejące trybuny */}
            {istniejace.map((r, i) => <Polygon key={i} points={wiel(r)} fill={wal.kolizje.includes(i) ? "#c0392b" : "#8a8f96"} fillOpacity={wal.kolizje.includes(i) ? 0.85 : 0.7} stroke="#2b2f33" strokeWidth={0.8} />)}
            {/* duch nowej trybuny: barwy krzesełek + obrys stanu */}
            <G>
              <Polygon points={wiel(duch)} fill={kolor1} fillOpacity={0.55} stroke={kolD} strokeWidth={2.5} />
              <Polygon points={wiel({ ...duch, gl: duch.gl * 0.35, cx: poz.x + fx * duch.gl * 0.3, cz: poz.z + fz * duch.gl * 0.3 })} fill={kolor2} fillOpacity={0.5} />
              <Line x1={m(ZASIEG + poz.x)} y1={m(ZASIEG + poz.z)} x2={m(ZASIEG + poz.x + fx * (w.gl / 2 + 8))} y2={m(ZASIEG + poz.z + fz * (w.gl / 2 + 8))} stroke={kolD} strokeWidth={2} />
              <Circle cx={m(ZASIEG + poz.x + fx * (w.gl / 2 + 8))} cy={m(ZASIEG + poz.z + fz * (w.gl / 2 + 8))} r={3} fill={kolD} />
            </G>
            <SvgText x={6} y={14} fill="#e8f5e9" fontSize={10}>{`${Math.round(w.dl)} × ${Math.round(w.gl)} m · ${w.rzedy} rzędów · obrót ${((poz.rot % 360) + 360) % 360}°`}</SvgText>
          </Svg>
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6, justifyContent: "center" }}>
        {([["⟲ 15°", 15], ["⟲ 5°", 5], ["5° ⟳", -5], ["15° ⟳", -15]] as [string, number][]).map(([t, d]) => (
          <Pressable key={t} onPress={() => ustaw({ ...poz, rot: poz.rot + d })} style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>
        ))}
        <Pressable onPress={przyciagnij} style={st.przyciskMaly}><TekstZIkona tekst={`🧲 Do boku`} styl={st.przyciskMalyTekst} /></Pressable>
      </View>
      <Text style={[st.maly, { marginTop: 4, color: K.szary, textAlign: "center" }]}>Przesuń trybunę palcem · obróć dwoma palcami · strzałka pokazuje, gdzie patrzą kibice</Text>
      {wal.bledy.map((b, i) => <Text key={i} style={[st.maly, { color: K.czerwony, marginTop: 2 }]}>⛔ {b}</Text>)}
      {wal.uwagi.map((u, i) => <Text key={"u" + i} style={[st.maly, { color: M.akcent, marginTop: 2 }]}>ℹ {u}</Text>)}
      {wal.ok && !wal.uwagi.length && <Text style={[st.maly, { color: "#3cff8a", marginTop: 2 }]}>✓ Miejsce wolne — trybuna zmieści się bez kolizji.</Text>}
    </View>
  );
}
