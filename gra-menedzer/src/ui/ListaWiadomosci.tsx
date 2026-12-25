// Lista wiadomości skrzynki (jak w FM: ikona tematu, treść, najnowsza wyróżniona, ważne przypięte). Wspólna dla Pulpitu
// menedżera i Dziennika kariery zawodnika (tam lista z engine/skrzynka: wiadomosciZawodnika — bez spraw osoby decydującej).
import { useState } from "react";
import { tekstZAliasami } from "../data/aliasyNazwKlubow";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Wiadomosc } from "../engine/types";
import { przypieteWiadomosci } from "../engine/skrzynka";
import { ujednolicNazwyLig } from "../engine/nazwaLigiTekst";
import { IkonaLubEmoji } from "./Ikona";
import { PustyStan } from "./komponenty";
import { kaskada } from "./ds/ruch";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { DlaczegoPrzepisu } from "./DlaczegoPrzepisu";

export function ListaWiadomosci({ s, lista, przypiete = true }: { s: StanGry; lista: Wiadomosc[]; przypiete?: boolean }) {
  const [wszystkieWiad, setWszystkieWiad] = useState(false);
  return (
    <>
        {lista.length === 0 && <PustyStan maly ikona="📭" tytul="Skrzynka pusta" podpowiedz="Wiadomości od zarządu, mediów i sztabu pojawią się tutaj." />}
        {/* skrzynka jak w FM: ikona tematu w kółku, treść, nowa wiadomość wyróżniona */}
        {/* ważne wiadomości (nagroda, zarząd, trofea, awanse) przypięte, gdy zasłania je natłok nowych (engine/skrzynka.ts) */}
        {(przypiete ? przypieteWiadomosci(s, wszystkieWiad ? 12 : 5) : []).map((w, i) => (
          <View key={`p${i}`} style={[st.wiersz, { alignItems: "flex-start", gap: 8, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
            <Text style={{ color: M.akcent, fontSize: 10, fontWeight: "900", letterSpacing: 1.2, marginTop: 3 }}>WAŻNE</Text>
            <Text style={[st.maly, { flex: 1, minWidth: 0, color: K.tekst, fontSize: 13, lineHeight: 18 }]}>{tekstZAliasami(ujednolicNazwyLig(w.tekst, s.ligi)).replace(/ {2,}/g, " ")}</Text>
          </View>
        ))}
        {lista.slice(0, wszystkieWiad ? 12 : 5).map((w, i) => {
          const m = w.tekst.match(/^([^\w\sĄĆĘŁŃÓŚŹŻąćęłńóśźż„"'(«\-–—]{1,4})\s+/);
          const ik = m ? m[1] : "📰"; const tekst = tekstZAliasami(ujednolicNazwyLig(m ? w.tekst.slice(m[0].length) : w.tekst, s.ligi)).replace(/ {2,}/g, " ").replace(/ ([,.;:!?])(?=\s|$)/g, "$1"); // jednoimienni zawodnicy („ Adriano”) i puste wstawki nie zostawiają podwójnych spacji
          return (
            <View key={i} style={[st.wiersz, { alignItems: "flex-start", gap: 10, paddingVertical: 9, paddingHorizontal: i === 0 ? 8 : 0, marginHorizontal: i === 0 ? -8 : 0, borderRadius: i === 0 ? 10 : 0, borderTopWidth: i > 1 ? 1 : 0, borderTopColor: K.linia, backgroundColor: i === 0 ? akcentA(0.07) : "transparent" }, kaskada(i, 35)]}>
              <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: i === 0 ? akcentA(0.16) : "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: i === 0 ? akcentA(0.6) : K.linia }}>
                <IkonaLubEmoji znak={ik} rozmiar={16} kolor={i === 0 ? M.akcent : "#b9c8da"} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                {i === 0 ? <Text style={{ color: M.akcent, fontSize: 10, fontWeight: "900", letterSpacing: 1.2, marginBottom: 1 }}>NAJNOWSZA</Text> : null}
                <Text style={[st.maly, { color: i === 0 ? K.tekst : "#c3d0df", fontSize: 13, lineHeight: 18, fontWeight: i === 0 ? "600" : "400" }]}>{tekst}</Text>
                {w.tekst.startsWith("⚠") ? <DlaczegoPrzepisu key={w.tekst} tekst={w.tekst} /> : null}
              </View>
            </View>
          );
        })}
        {lista.length > 5 && (
          <Pressable onPress={() => setWszystkieWiad((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: wszystkieWiad }} style={{ minHeight: 44, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderTopColor: K.linia }}>
            <Text style={{ color: M.akcent, fontWeight: "800", fontSize: 13.5 }}>{wszystkieWiad ? "Zwiń ▲" : `Pokaż więcej (${Math.min(12, lista.length) - 5}) ▼`}</Text>
          </Pressable>
        )}
    </>
  );
}
