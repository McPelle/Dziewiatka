// P111 (2.1.18): droga trenerska UEFA C → Pro — ten sam widok po karierze zawodnika i w profilu trenera (kariera menedżera).
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { drabinaLicencji, type StanStopnia } from "../../engine/koniecKariery/drabina";
import { CZCIONKA, K, st } from "../styl";

const ZNAK: Record<StanStopnia, string> = { posiadana: "✅", wToku: "📚", dostepna: "🟢", pozniej: "⏳", dalej: "○" };
export function DrabinaLicencji({ s }: { s: StanGry }) {
  const d = drabinaLicencji(s);
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Droga trenerska PZPN: UEFA C → B → A → Pro</Text>
      {d.map((x) => (
        <View key={x.kod} style={{ flexDirection: "row", gap: 8, paddingVertical: 4 }} accessible accessibilityLabel={`${x.nazwa}: ${x.opis}. Wymagana w: ${x.wymaganaW}`}>
          <Text style={{ fontSize: 15, width: 24 }}>{ZNAK[x.stan]}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: x.stan === "posiadana" ? K.zielony : K.tekst, fontWeight: "800", fontSize: 13.5, fontFamily: CZCIONKA }}>{x.nazwa} <Text style={[st.maly, { fontWeight: "400" }]}>— {x.opis}</Text></Text>
            <Text style={[st.maly, { fontSize: 11 }]}>Wymagana m.in.: {x.wymaganaW}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
