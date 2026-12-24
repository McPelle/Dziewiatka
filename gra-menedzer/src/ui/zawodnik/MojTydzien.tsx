// P113 (2.1.18): „Mój tydzień” — raporty tygodniowe kariery zawodnika (engine/karieraZawodnika/tydzien.ts). Ten sam raport
// dla kariery symulowanej i granej (liczby z dziennika meczów i generatora treningów). Przewijanie: poprzednie tygodnie.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { raportyTygodnia } from "../../engine/karieraZawodnika/tydzien";
import { Sekcja, SiatkaKafli } from "../komponenty";
import { K, st } from "../styl";

const PL = (x: number, d = 1) => x.toFixed(d).replace(".", ",");

export function MojTydzien({ s }: { s: StanGry }) {
  const lista = raportyTygodnia(s);
  const [i, setI] = useState(0);
  const r = lista[Math.min(i, Math.max(0, lista.length - 1))];
  return (
    <Sekcja tytul="Mój tydzień" ikona="📋" prawy={lista.length > 1 ? (
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Poprzedni tydzień" disabled={i >= lista.length - 1} onPress={() => setI(i + 1)} style={[st.przyciskMaly, { marginBottom: 0, opacity: i >= lista.length - 1 ? 0.4 : 1 }]}><Text style={st.przyciskMalyTekst}>‹</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Następny tydzień" disabled={i <= 0} onPress={() => setI(i - 1)} style={[st.przyciskMaly, { marginBottom: 0, opacity: i <= 0 ? 0.4 : 1 }]}><Text style={st.przyciskMalyTekst}>›</Text></Pressable>
      </View>) : undefined}>
      {!r ? <Text style={st.maly}>Podsumowanie pojawi się w pierwszym dniu następnego tygodnia.</Text> : (
        <View>
          <Text style={[st.tekst, { fontWeight: "800", marginBottom: 6 }]}>{r.tytul}</Text>
          <SiatkaKafli kolumny={4} kafle={[
            { etykieta: "Treningi", wartosc: `${r.liczby.treningi}+${r.liczby.jedn1na1}`, pod: "drużyna + 1:1" },
            { etykieta: "Minuty", wartosc: r.liczby.minuty, pod: `${r.liczby.mecze} m.` },
            { etykieta: "Śr. nota", wartosc: r.liczby.srNota != null ? PL(r.liczby.srNota, 2) : "—" },
            { etykieta: "OVR", wartosc: `${r.liczby.dOvr >= 0 ? "+" : "−"}${PL(Math.abs(r.liczby.dOvr), 2)}`, kolor: r.liczby.dOvr > 0 ? "#3fd47f" : r.liczby.dOvr < 0 ? "#ff6470" : undefined },
          ]} />
          {r.wpisy.map((w, k) => <Text key={k} style={[st.maly, { color: K.tekst, marginTop: 4 }]}>{w}</Text>)}
        </View>
      )}
    </Sekcja>
  );
}
