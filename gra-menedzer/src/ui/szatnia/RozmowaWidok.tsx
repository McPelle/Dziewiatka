// Szatnia (łatka 2.0.1) — wspólny widok rozmowy z generatora rozmów (engine/generatorRozmow): te same linie w karierze
// zawodnika (rozmowa z trenerem AI) i u menedżera (prośba zawodnika w profilu). Narracja kursywą, wypowiedzi z mówcą.
import { Text, View } from "react-native";
import type { LiniaRozmowy } from "../../engine/generatorRozmow";
import { K, st } from "../styl";

const KOLOR: Record<LiniaRozmowy["kto"], string> = { zawodnik: "#7cc4ff", trener: "#ffd166", kolega: "#9be59b", kapitan: "#ffb3c7", rozmowca: "#c3a6ff", narracja: K.tekst };

export function RozmowaWidok({ linie, kto }: { linie: LiniaRozmowy[]; kto: Partial<Record<LiniaRozmowy["kto"], string>> }) {
  if (!linie.length) return null;
  return (
    <View style={{ marginTop: 6 }}>
      {linie.map((l, i) => l.kto === "narracja"
        ? <Text key={i} style={[st.maly, { fontStyle: "italic", marginTop: 4 }]}>{l.tekst}</Text>
        : <Text key={i} style={[st.tekst, { marginTop: 4, fontSize: 14 }]}><Text style={{ color: KOLOR[l.kto], fontWeight: "800" }}>{l.mowca ?? kto[l.kto] ?? l.kto}: </Text>{l.tekst}</Text>)}
    </View>
  );
}
