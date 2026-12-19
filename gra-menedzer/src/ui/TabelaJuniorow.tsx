// Łatka 2.1.10: tabela ligi juniorów (kariera zawodnika — junior w U-17/U-19). Otwiera się na rozgrywkach zawodnika,
// jego drużyna wyróżniona (jak własny klub w tabeli seniorów) z dopiskiem „Ty”.
import { Text, View } from "react-native";
import type { LigaJun, StanGry } from "../engine/types";
import { organizatorLigiJun, tabelaJun } from "../engine/ligaJuniorow";
import { Herb } from "./Herb";
import { TarczaJuniorow } from "./TarczaJuniorow";
import { K, st, web } from "./styl";
import { M, akcentA } from "./motyw";

export function TabelaJuniorow({ s, liga, zawodnik }: { s: StanGry; liga: LigaJun; zawodnik?: string }) {
  const t = tabelaJun(liga, s.kluby), rozegrane = liga.wyniki.filter((k) => k && k.length).length;
  const moje = t.findIndex((w) => w.klubId === s.mojKlub);
  return (
    <View>
      <View style={[st.karta, { flexDirection: "row", alignItems: "center", gap: 12, overflow: "hidden", backgroundColor: K.karta }]}>
        <TarczaJuniorow nazwa={liga.nazwa} rozmiar={44} />
        <View style={{ flex: 1 }}>
          <Text style={st.maly}>Tabela · {t.length} drużyn · kolejka {rozegrane}/{liga.terminarz.length}</Text>
          <Text style={[st.naglowek, { marginBottom: 0 }]}>{liga.nazwa}</Text>
          {moje >= 0 ? <Text style={[st.maly, { color: M.akcent, fontWeight: "800" }]}>Twoja drużyna: {moje + 1}. miejsce · {t[moje].pkt} pkt</Text> : null}
        </View>
      </View>
      <View style={[st.karta, { paddingHorizontal: 8 }]}>
        <View style={[st.wiersz, { paddingBottom: 6 }]}>
          <Text style={[st.maly, { width: 30 }]}>#</Text>
          <Text style={[st.maly, { flex: 1, marginLeft: 28 }]}>Drużyna</Text>
          {["M", "W", "R", "P"].map((h) => <Text key={h} style={[st.maly, { width: 24, textAlign: "center" }]}>{h}</Text>)}
          <Text style={[st.maly, { width: 40, textAlign: "center" }]}>Br</Text>
          <Text style={[st.maly, { width: 30, textAlign: "center" }]}>Pkt</Text>
        </View>
        {t.map((w, i) => {
          const k = s.kluby[w.klubId], moj = w.klubId === s.mojKlub;
          return (
            <View key={w.klubId} accessibilityLabel={`${i + 1}. ${k?.nazwa ?? "?"}, ${w.pkt} pkt${moj ? ", Twoja drużyna" : ""}`} style={[st.wiersz, { minHeight: 40, marginVertical: 1.5, borderRadius: 10, paddingLeft: 2, backgroundColor: moj ? akcentA(0.14) : i % 2 ? "rgba(255,255,255,0.025)" : "transparent", borderLeftWidth: 3, borderLeftColor: moj ? M.akcent : "transparent" },
              web(moj ? { backgroundImage: "linear-gradient(90deg, " + akcentA(0.28) + ", " + akcentA(0.06) + ")", boxShadow: "0 0 14px " + akcentA(0.25) } : {})]}>
              <Text style={{ width: 24, marginRight: 6, textAlign: "center", color: K.tekst, fontWeight: "900", fontSize: 12 }}>{i + 1}</Text>
              {k ? <Herb klub={k} rozmiar={22} /> : <View style={{ width: 22 }} />}
              <Text numberOfLines={2} style={[st.tekst, { flex: 1, minWidth: 0, marginLeft: 6, fontWeight: moj ? "800" : "500", fontSize: 13.5 }]}>{k?.nazwa ?? "—"}{moj ? <Text style={{ color: M.akcent, fontWeight: "900" }}>{zawodnik ? "  · Ty" : ""}</Text> : null}</Text>
              {[w.m, w.w, w.r, w.p].map((x, j) => <Text key={j} style={[st.maly, { width: 24, textAlign: "center" }]}>{x}</Text>)}
              <Text style={[st.maly, { width: 40, textAlign: "center" }]}>{w.bz}:{w.bs}</Text>
              <Text style={[st.tekst, { width: 30, textAlign: "center", fontWeight: "900", color: moj ? M.akcent : K.tekst }]}>{w.pkt}</Text>
            </View>
          );
        })}
      </View>
      <Text style={[st.maly, { marginHorizontal: 12, marginTop: 6, fontSize: 12 }]}>{organizatorLigiJun(s, liga)}; obok w pasku — ligi seniorów Twojego klubu i całej piramidy.</Text>
    </View>
  );
}
