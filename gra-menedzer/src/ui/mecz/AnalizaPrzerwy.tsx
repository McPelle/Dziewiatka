// P48 (2.1.22, sesja 2): ekran przerwy — analiza 1. połowy (statystyki, noty, ryzyka) i zalecenie asystenta (mowa,
// jaką wybrałby trener AI). Dane: engine/analizaPrzerwy. W karierze zawodnika — ta sama analiza, bez wyboru mowy (decyduje trener).
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { analizaPrzerwy, NAZWA_MOWY } from "../../engine/analizaPrzerwy";
import { K, st } from "../styl";
import { M } from "../motyw";
import { StatystykiMeczu } from "./StatystykiMeczu";

const nz = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? z.nazwisko || z.imie : "—"; };
const pl = (x: number) => x.toFixed(1).replace(".", ",");

export function AnalizaPrzerwy({ s, m, decyduje, bezStatystyk }: { s: StanGry; m: MeczLive; decyduje: boolean; /** plansza TV przerwy już pokazuje statystyki — bez powtórki */ bezStatystyk?: boolean }) {
  const a = analizaPrzerwy(s, m);
  return (
    <View style={[st.karta, { marginHorizontal: 0 }]} accessibilityLabel="Analiza pierwszej połowy">
      <Text style={st.naglowek}>📋 Analiza 1. połowy</Text>
      {bezStatystyk ? null : <StatystykiMeczu st={a.staty} klucze={["pos", "xg", "strz", "celne", "rozne", "faule"]} />}
      {a.najlepsi.length ? <Text style={[st.maly, { marginTop: 6 }]}>Najlepsi: <Text style={{ color: K.zielony }}>{a.najlepsi.map((x) => `${nz(s, x.id)} ${pl(x.nota)}`).join(" · ")}</Text></Text> : null}
      {a.najslabsi.length ? <Text style={st.maly}>Najsłabsi: <Text style={{ color: K.czerwony }}>{a.najslabsi.map((x) => `${nz(s, x.id)} ${pl(x.nota)}`).join(" · ")}</Text></Text> : null}
      <Text style={[st.maly, { marginTop: 8, fontWeight: "800", color: K.tekst }]}>Asystent zaleca</Text>
      {decyduje && !m.mowa ? <Text style={[st.maly, { color: M.akcent }]}>Mowa w szatni: {NAZWA_MOWY[a.mowa]}</Text> : null}
      {a.zalecenia.map((t, i) => <Text key={i} style={st.maly}>{t}</Text>)}
    </View>
  );
}
