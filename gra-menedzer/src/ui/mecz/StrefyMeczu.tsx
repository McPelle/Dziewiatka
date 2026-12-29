// P48 (audyt listy 150): strefy strat piłki i xG obu drużyn z podziałem na okresy — wspólny widok przerwy meczu na żywo
// (mecz/AnalizaPrzerwy) i analizy po meczu (realizm/AnalizaMeczu). Dane: engine/statystykiMeczu/strefy (analizaStref).
import { Text, View } from "react-native";
import { OKRESY_MECZU, STREFY_STRZALU, TERCJE, type AnalizaStref } from "../../engine/statystykiMeczu";
import { dec } from "../format";
import { K, st } from "../styl";
import { PasekStatystyki } from "./StatystykiMeczu";

export function StrefyMeczu({ a, nazwy }: { a: AnalizaStref; /** [gospodarz, gość] */ nazwy: [string, string] }) {
  const xgBezMiejsca = a.xg[0][3] + a.xg[1][3] > 0;
  return (
    <View accessibilityLabel="Strefy strat i xG">
      <Text style={[st.maly, { marginTop: 8, fontWeight: "800", color: K.tekst }]}>Straty piłki wg strefy · {nazwy[0]} {a.sumaStrat[0]} : {a.sumaStrat[1]} {nazwy[1]}</Text>
      {TERCJE.map((t, i) => <PasekStatystyki key={t} et={t} a={a.straty[0][i]} b={a.straty[1][i]} />)}
      <Text style={[st.maly, { marginTop: 8, fontWeight: "800", color: K.tekst }]}>xG wg strefy strzału · {dec(a.sumaXg[0], 2)} : {dec(a.sumaXg[1], 2)}</Text>
      {STREFY_STRZALU.map((t, i) => (i < 3 || xgBezMiejsca ? <PasekStatystyki key={t} et={t} a={dec(a.xg[0][i], 2)} b={dec(a.xg[1][i], 2)} /> : null))}
      <Text style={[st.maly, { marginTop: 8, fontWeight: "800", color: K.tekst }]}>Okresy gry: xG · straty</Text>
      {a.okresy.map((o) => (
        <View key={o} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 2 }]}>
          <Text style={[st.maly, { width: 70 }]}>{OKRESY_MECZU[o]}</Text>
          <Text style={[st.maly, { flex: 1, textAlign: "center" }]}>xG {dec(a.xgOkresy[0][o], 2)} : {dec(a.xgOkresy[1][o], 2)}</Text>
          <Text style={[st.maly, { width: 90, textAlign: "right" }]}>straty {a.stratyOkresy[0][o]} : {a.stratyOkresy[1][o]}</Text>
        </View>
      ))}
    </View>
  );
}
