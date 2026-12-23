// P95 (2.1.20): przełożenia meczów — ten sam panel w terminarzu menedżera i w meczach kariery zawodnika (engine/przelozeniaMeczow).
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { przelozeniaSezonu } from "../../engine/przelozeniaMeczow";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";

const IKONA = { aura: "❄️", kadra: "🌍", uefa: "⭐" } as const;
export function PanelPrzelozen({ s }: { s: StanGry }) {
  const p = przelozeniaSezonu(s);
  if (!p.wpisy.length && !p.zalegle) return null;
  const zaw = !!s.karieraZawodnika;
  return (
    <Sekcja tytul="Przełożenia meczów" ikona="🗓️">
      {p.wpisy.map((w, i) => (
        <View key={i} style={{ paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={[st.maly, { color: K.tekst }]}>{IKONA[w.powod]} {w.kolejka + 1}. kolejka — {w.opis}</Text>
          <Text style={[st.maly, { fontSize: 11, color: w.zgoda ? K.zielony : K.czerwony }]}>{w.powod === "kadra" ? (w.zgoda ? "wniosek klubu przyjęty" : "wniosek klubu odrzucony") : "przełożony"} · decyzja: {w.organ}</Text>
        </View>
      ))}
      {p.zalegle ? <Text style={[st.maly, { marginTop: 4 }]}>Zaległe mecze do rozegrania w terminie rezerwowym: {p.zalegle}.</Text> : null}
      <Text style={[st.maly, { marginTop: 4, fontSize: 11 }]}>{zaw ? "Wniosek o przełożenie składa klub — zawodnik nie może go złożyć sam." : "Wniosek składa klub, decyduje organ prowadzący rozgrywki."}</Text>
    </Sekcja>
  );
}
