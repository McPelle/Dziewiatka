// Karta „Do decyzji” na pulpicie: sprawy od reżysera wydarzeń (szatnia, zarząd, finanse, sponsorzy, kibice…)
// z opcjami odpowiedzi. Bez odpowiedzi do terminu przyjmowany jest wariant domyślny.
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { decyzjeRezysera, podejmijDecyzje } from "../engine/generatorWydarzen";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";

const info = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));

export function DecyzjeRezysera({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const lista = decyzjeRezysera(s);
  if (!lista.length) return null;
  return (
    <View style={[st.karta, { borderColor: M.akcent, borderWidth: 1 }]}>
      <Text style={st.naglowek}>📌 Do decyzji</Text>
      {lista.map(({ id, decyzja: d, dniDoTerminu }, i) => (
        <View key={id} style={{ paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{d.ikona} {d.tytul}</Text>
          <Text style={[st.maly, { marginTop: 4, lineHeight: 18 }]}>{d.tekst}</Text>
          <Text style={[st.maly, { marginTop: 4, color: K.szary, fontSize: 11.5 }]}>
            {dniDoTerminu <= 0 ? "⏳ Ostatni dzień na decyzję" : `⏳ Czas na decyzję: ${dniDoTerminu} ${dniDoTerminu === 1 ? "dzień" : "dni"}`} · bez odpowiedzi: „{d.opcje.find((o) => o.id === d.domyslna)?.etykieta}”
          </Text>
          <View style={{ gap: 6, marginTop: 8 }}>
            {d.opcje.map((o) => (
              <Pressable key={o.id} onPress={() => { info(podejmijDecyzje(s, id, o.id)); odswiez(); }}
                style={[st.przyciskMaly, { borderColor: M.akcent, alignItems: "flex-start", marginBottom: 0, minHeight: 40, justifyContent: "center" }]}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{o.etykieta}</Text>
                {o.opis ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>{o.opis}</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
