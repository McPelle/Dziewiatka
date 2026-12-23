// P65 (2.1.20): testy okresu przygotowawczego z porównaniem do poprzedniego — ten sam blok w profilu zawodnika (menedżer)
// i w profilu kariery zawodnika (engine/generatorOkresuPrzygotowawczego/historiaTestow).
import { Text, View } from "react-native";
import type { Zawodnik } from "../../engine/types";
import { porownanieTestow } from "../../engine/generatorOkresuPrzygotowawczego/historiaTestow";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";

const pl = (x: number, d: number) => x.toFixed(d).replace(".", ",");
export function TestyPrzygotowan({ z, styl }: { z: Zawodnik; styl?: object }) {
  const p = porownanieTestow(z);
  if (!p.ostatni) return null;
  return (
    <Sekcja tytul={`Testy przygotowań ${p.ostatni.s}/${String((p.ostatni.s + 1) % 100).padStart(2, "0")}`} ikona="⏱" styl={styl}>
      <Text style={st.maly}>Beep test: poziom {p.ostatni.beep}</Text>
      {p.wiersze.map((w) => (
        <View key={w.klucz} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }} accessible accessibilityLabel={`${w.nazwa}: ${w.teraz} ${w.jedn}${w.zmiana != null ? `, zmiana ${w.zmiana}` : ""}`}>
          <Text style={[st.maly, { color: K.tekst, flex: 1 }]}>{w.nazwa}</Text>
          <Text style={[st.maly, { color: K.tekst, fontWeight: "800" }]}>{pl(w.teraz, w.klucz === "sprint30" ? 2 : w.klucz === "tluszcz" ? 1 : 0)} {w.jedn}</Text>
          <Text style={[st.maly, { width: 86, textAlign: "right", color: w.lepiej == null ? K.szary : w.lepiej ? K.zielony : K.czerwony }]}>{w.zmiana == null ? "pierwszy test" : `${w.zmiana > 0 ? "+" : ""}${pl(w.zmiana, w.klucz === "sprint30" ? 2 : w.klucz === "tluszcz" ? 1 : 0)} ${w.lepiej == null ? "" : w.lepiej ? "▲" : "▼"}`}</Text>
        </View>
      ))}
    </Sekcja>
  );
}
