// P59 (2.1.20): mentoring w panelu szatni (obie kariery) — engine/generatorTreningu/mentoring.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { paryMentorskie, poprosOMentora, zostanMentorem } from "../../engine/generatorTreningu/mentoring";
import { DEF_UM } from "../../engine/umiejetnosci";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { komunikat } from "../okna";

export function BlokMentoringu({ s, zid, styl }: { s: StanGry; zid: string; styl?: object }) {
  const [, setW] = useState(0);
  const z = s.zawodnicy[zid]; if (!z || z.klubId !== s.mojKlub) return null;
  const ja = s.karieraZawodnika?.zawodnikId === zid;
  const pary = paryMentorskie(s).filter((p) => p.mlodyId === zid || p.mentorId === zid);
  if (!pary.length && !ja) return null;
  const akcja = (f: () => string | null) => { const e = f(); if (e) komunikat(e); setW((x) => x + 1); };
  return (
    <Sekcja tytul="Mentoring" ikona="🤝" styl={styl}>
      {pary.map((p) => (
        <View key={p.mlodyId} style={{ marginBottom: 6 }}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{p.mentor} → {p.mlody}</Text>
          {p.cechy.map((c) => <Text key={c.k} style={[st.maly, { color: c.mlody >= c.mentor ? K.zielony : K.tekst }]}>{DEF_UM[c.k].nazwa}: {c.mlody} / mentor {c.mentor}</Text>)}
          <Text style={[st.maly, { marginTop: 2 }]}>Charakter: {p.charakterMlodego} (mentor: {p.charakterMentora}){p.charakterMlodego === "porywczy" && p.charakterMentora !== "porywczy" ? " — gdy dorówna mentorowi w opanowaniu, uspokoi się" : ""}</Text>
        </View>
      ))}
      {ja && !pary.some((p) => p.mlodyId === zid) && z.wiek <= 23 ? <Pressable accessibilityRole="button" onPress={() => akcja(() => poprosOMentora(s, zid))} style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>Poproś starszego kolegę o opiekę</Text></Pressable> : null}
      {ja && z.wiek >= 27 ? <Pressable accessibilityRole="button" onPress={() => akcja(() => zostanMentorem(s, zid))} style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>Zaopiekuj się młodym zawodnikiem</Text></Pressable> : null}
    </Sekcja>
  );
}
