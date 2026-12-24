// P44 (2.1.22, sesja 2): pełne statystyki meczu obu drużyn — wspólny widok (relacja menedżera, raport meczu zawodnika).
// Wiersze z engine/statystykiMeczu (jedno źródło dla symulacji i meczu na żywo).
import { Text, View } from "react-native";
import { K, st } from "../styl";
import { M } from "../motyw";
import { wierszeStatystyk, type StatyMeczu } from "../../engine/statystykiMeczu";

export function StatystykiMeczu({ st: sm, klucze }: { st: StatyMeczu; /** tylko te wiersze (np. skrót na przerwie) */ klucze?: string[] }) {
  return <View accessibilityLabel="Statystyki meczu">{wierszeStatystyk(sm).filter((w) => !klucze || klucze.includes(w.klucz)).map((w) => <PasekStatystyki key={w.klucz} et={w.et} a={w.a} b={w.b} />)}</View>;
}

export function PasekStatystyki({ et, a, b }: { et: string; a: string | number; b: string | number }) {
  const na = parseFloat(String(a).replace(",", ".")) || 0, nb = parseFloat(String(b).replace(",", ".")) || 0;
  const suma = na + nb; const pa = suma > 0 ? (na / suma) * 100 : 50;
  return (
    <View style={{ paddingVertical: 4 }}>
      <View style={[st.wiersz, { justifyContent: "space-between" }]}>
        <Text style={[st.tekst, { width: 44, fontWeight: "800", color: na > nb ? K.tekst : K.szary }]}>{a}</Text>
        <Text style={[st.maly, { flex: 1, textAlign: "center", fontSize: 12.5 }]} numberOfLines={1}>{et}</Text>
        <Text style={[st.tekst, { width: 44, textAlign: "right", fontWeight: "800", color: nb > na ? K.tekst : K.szary }]}>{b}</Text>
      </View>
      <View style={{ flexDirection: "row", height: 5, marginTop: 3, gap: 3 }}>
        <View style={{ flex: 1, alignItems: "flex-end", backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}><View style={{ width: `${pa}%`, height: 5, backgroundColor: na >= nb ? M.akcent : "#8a9bb0", borderRadius: 3 }} /></View>
        <View style={{ flex: 1, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}><View style={{ width: `${100 - pa}%`, height: 5, backgroundColor: nb >= na ? K.niebieski : "#8a9bb0", borderRadius: 3 }} /></View>
      </View>
    </View>
  );
}

