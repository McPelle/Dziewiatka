// P48 (2.1.22, sesja 2): ekran przerwy — analiza 1. połowy (statystyki, noty, ryzyka) i zalecenie asystenta (mowa,
// jaką wybrałby trener AI). Dane: engine/analizaPrzerwy. W karierze zawodnika — ta sama analiza, bez wyboru mowy (decyduje trener).
import { Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { MeczLive } from "../../engine/meczNaZywo";
import { analizaPrzerwy, NAZWA_MOWY } from "../../engine/analizaPrzerwy";
import { K, st } from "../styl";
import { M } from "../motyw";
import { StatystykiMeczu } from "./StatystykiMeczu";
import { StrefyMeczu } from "./StrefyMeczu";
import { dec } from "../format";
import { TERCJE } from "../../engine/statystykiMeczu";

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
      <StrefyMeczu a={a.strefy} nazwy={[s.kluby[m.dom.klubId]?.nazwa ?? "Gospodarze", s.kluby[m.gosc.klubId]?.nazwa ?? "Goście"]} />
      {a.osobista ? <AnalizaOsobistaWidok s={s} o={a.osobista} /> : null}
      <Text style={[st.maly, { marginTop: 8, fontWeight: "800", color: K.tekst }]}>Asystent zaleca</Text>
      {decyduje && !m.mowa ? <Text style={[st.maly, { color: M.akcent }]}>Mowa w szatni: {NAZWA_MOWY[a.mowa]}</Text> : null}
      {a.zalecenia.map((t, i) => <Text key={i} style={st.maly}>{t}</Text>)}
    </View>
  );
}

/** P48: osobista analiza śledzonego zawodnika (kariera zawodnika — zawsze; menedżer — „śledź zawodnika”). */
function AnalizaOsobistaWidok({ s, o }: { s: StanGry; o: NonNullable<ReturnType<typeof analizaPrzerwy>["osobista"]> }) {
  const x = o.staty;
  return (
    <View style={{ marginTop: 8 }} accessibilityLabel="Moja analiza pierwszej połowy">
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>👤 {nz(s, o.id)} — 1. połowa{o.nota != null ? ` · nota ${pl(o.nota)}` : ""}</Text>
      <Text style={st.maly}>Podania: {x.podaniaCelne}/{x.podania}{x.podania ? ` (${Math.round((x.podaniaCelne / x.podania) * 100)}%)` : ""} · kluczowe {x.kluczowe} · przechwyty {x.przechwyty} · pojedynki wygrane {x.pojedynkiW}</Text>
      <Text style={st.maly}>Strzały: {x.strzaly} (celne {x.celne}) · xG {dec(x.xg, 2)}</Text>
      <Text style={st.maly}>Straty: {o.straty}{o.straty ? ` — ${TERCJE.map((t, i) => (o.stratyTercje[i] ? `${t} ${o.stratyTercje[i]}` : "")).filter(Boolean).join(", ")}` : ""}</Text>
      {o.decyzje[1] ? <Text style={st.maly}>Decyzje w kluczowych momentach: udane {o.decyzje[0]} z {o.decyzje[1]}</Text> : null}
      {o.uwagi.length ? <Text style={[st.maly, { marginTop: 4, fontWeight: "800", color: K.tekst }]}>Uwagi trenera</Text> : null}
      {o.uwagi.map((u, i) => <Text key={i} style={st.maly}>{u.min} {u.kto}: „{u.tekst}”</Text>)}
    </View>
  );
}
