// P18: rozwijane „Dlaczego?” przy komunikacie przepisowym (blokada / ostrzeżenie). Teksty — jeden słownik
// engine/przepisyDlaczego.ts (nazwa przepisu, dlaczego, co zrobić); pole `zrodlo` zostaje w kodzie i tu się nie wyświetla.
// Gdy komunikat nie dotyczy przepisu — nic nie renderuje. Te same teksty w każdej karierze (okna gry, skład, asystent, rynek).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { dlaczegoPrzepis } from "../engine/przepisyDlaczego";
import { K, st } from "./styl";

export function DlaczegoPrzepisu({ tekst, styl }: { tekst: string | null | undefined; styl?: object }) {
  const [otwarte, setOtwarte] = useState(false);
  const w = dlaczegoPrzepis(tekst);
  if (!w.length) return null;
  return (
    <View style={[{ marginTop: 4 }, styl]}>
      <Pressable onPress={() => setOtwarte((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: otwarte }} accessibilityLabel="Dlaczego? Wyjaśnienie przepisu" hitSlop={8}>
        <Text style={[st.maly, { color: K.akcent, fontWeight: "800" }]}>{otwarte ? "▾" : "▸"} Dlaczego?</Text>
      </Pressable>
      {otwarte ? w.map((x) => (
        <View key={x.kod} style={{ marginTop: 4, paddingLeft: 8, borderLeftWidth: 2, borderLeftColor: K.zlotoLinia }}>
          <Text style={[st.maly, { color: K.tekst, fontWeight: "800" }]}>{x.przepis}</Text>
          <Text style={[st.maly, { color: K.tekst, marginTop: 2, lineHeight: 18 }]}>{x.dlaczego}</Text>
          <Text style={[st.maly, { marginTop: 2, lineHeight: 18 }]}><Text style={{ fontWeight: "800" }}>Co zrobić: </Text>{x.coZrobic}</Text>
        </View>
      )) : null}
    </View>
  );
}
