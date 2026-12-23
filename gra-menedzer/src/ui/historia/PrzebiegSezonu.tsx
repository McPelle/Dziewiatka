// Punkt 194 (lista 2): przebieg sezonu — miejsce w tabeli po każdej kolejce (dane: engine/pozycjeSezonu). Linia: 1. miejsce na
// górze, ostatnie na dole; kropka na końcu = miejsce po ostatniej kolejce. Wspólny klocek kariery trenera i kariery zawodnika.
import { useState } from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { K, st } from "../styl";
import { M } from "../motyw";

/** Wykres miejsca po kolejkach. `maly` — wersja do wiersza historii (bez podpisów osi). */
export function PrzebiegSezonu({ pozycje, druzyn, maly, kolor }: { pozycje: number[]; druzyn: number; maly?: boolean; kolor?: string }) {
  const [szer, setSzer] = useState(0);
  const H = maly ? 26 : 96, n = pozycje.length, dr = Math.max(2, druzyn);
  if (!n) return null;
  const x = (i: number) => (n === 1 ? szer / 2 : 4 + (i / (n - 1)) * Math.max(0, szer - 8));
  const y = (m: number) => 4 + ((Math.min(dr, Math.max(1, m)) - 1) / (dr - 1)) * (H - 8);
  const kol = kolor ?? M.akcent;
  const ost = pozycje[n - 1], naj = Math.min(...pozycje), najg = Math.max(...pozycje);
  return (
    <View accessibilityLabel={`Przebieg sezonu: po ${n} ${n === 1 ? "kolejce" : "kolejkach"}, teraz ${ost}. miejsce, najwyżej ${naj}., najniżej ${najg}.`}>
      <View style={{ flexDirection: "row", marginTop: maly ? 2 : 6 }}>
      {!maly && (
        <View style={{ width: 26, height: H, justifyContent: "space-between" }}>
          <Text style={[st.maly, { fontSize: 11, lineHeight: 12 }]}>1.</Text>
          <Text style={[st.maly, { fontSize: 11, lineHeight: 12 }]}>{dr}.</Text>
        </View>
      )}
      <View onLayout={(e: LayoutChangeEvent) => setSzer(Math.round(e.nativeEvent.layout.width))} style={{ height: H, flex: 1 }}>
        {szer > 0 && (
          <Svg width={szer} height={H}>
            {!maly && <Line x1={0} x2={szer} y1={y(1)} y2={y(1)} stroke={K.linia} strokeWidth={1} />}
            {!maly && <Line x1={0} x2={szer} y1={y(dr)} y2={y(dr)} stroke={K.linia} strokeWidth={1} />}
            {n > 1 && <Polyline points={pozycje.map((m, i) => `${x(i)},${y(m)}`).join(" ")} fill="none" stroke={kol} strokeWidth={maly ? 1.6 : 2.2} strokeLinejoin="round" />}
            {!maly && n > 1 && pozycje.slice(0, -1).map((m, i) => <Circle key={i} cx={x(i)} cy={y(m)} r={2.2} fill={kol} />)}
            <Circle cx={x(n - 1)} cy={y(ost)} r={maly ? 2.6 : 4} fill={kol} />
          </Svg>
        )}
      </View>
      </View>
      {!maly && (
        <View style={[st.wiersz, { justifyContent: "space-between", flexWrap: "wrap", columnGap: 10, marginTop: 2 }]}>
          <Text style={st.maly}>Po {n} {n === 1 ? "kolejce" : "kolejkach"}: {ost}. miejsce</Text>
          <Text style={st.maly}>{"najwyżej\u00a0"}{naj}.{" · najniżej\u00a0"}{najg}.{"\u00a0(z\u00a0"}{dr})</Text>
        </View>
      )}
    </View>
  );
}
