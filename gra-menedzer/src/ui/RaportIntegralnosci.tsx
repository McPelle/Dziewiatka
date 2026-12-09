// Raport integralności klubu (audyt r9, pkt 23): zgłoszone podejścia do zawodników, sprawy zakładów, szkolenia
// (engine/uczciwoscRozgrywek). Pokazywany w panelu Wydziału Dyscypliny.
import { Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";

const ZNAK: Record<string, string> = { zgloszona: "📨 zgłoszona", "w toku": "⏳ w toku", zamknieta: "✅ zamknięta", ukarana: "⚖️ ukarana", przemilczana: "🤐 niezgłoszona" };

export function RaportIntegralnosci({ s }: { s: StanGry }) {
  const u = s.uczciwosc;
  const wpisy = u?.wpisy ?? [];
  return (
    <View style={{ marginTop: 12, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", marginBottom: 4 }]}>🕵️ Uczciwość rozgrywek — raport klubu</Text>
      <Text style={st.maly}>Zawodnicy, trenerzy i działacze nie obstawiają żadnych meczów piłkarskich. Każdą propozycję ustawienia meczu albo zdarzenia (kartka, karny, rożny) trzeba zgłosić — przemilczenie też jest przewinieniem.</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>Szkolenie w tym sezonie: {u?.szkolenie === s.sezon ? "odbyte" : "jeszcze nie"} · zgłoszenia: {u?.zgloszenia ?? 0} · niezgłoszone: {u?.przemilczenia ?? 0}</Text>
      {wpisy.length === 0 ? <Text style={[st.maly, { marginTop: 4 }]}>Brak spraw.</Text> : wpisy.slice(0, 8).map((w) => (
        <View key={w.id} style={{ paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: K.linia }}>
          <Text style={[st.tekst, { fontSize: 13.5 }]}>{w.tytul}</Text>
          <Text style={[st.maly, { color: w.status === "ukarana" || w.status === "przemilczana" ? K.czerwony : w.status === "zgloszona" || w.status === "zamknieta" ? M.akcent : undefined }]}>{w.data} · {ZNAK[w.status] ?? w.status} · {w.opis}</Text>
        </View>))}
    </View>
  );
}
