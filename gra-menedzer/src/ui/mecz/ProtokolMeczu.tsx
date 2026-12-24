// P47 (2.1.22, sesja 2): protokół meczu w układzie protokołu PZPN Extranet — składy obu drużyn z numerami, minuty gry,
// bramki, kartki i zmiany; stadion i widzowie. Dane: engine/protokolMeczu (z zapisu meczu). Zwijany, żeby relacja się nie wydłużała.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Wynik } from "../../engine/types";
import { protokolMeczu, type DruzynaProtokolu, type WierszProtokolu } from "../../engine/protokolMeczu";
import { K, st } from "../styl";
import { TytulSekcji } from "../ds/ekrany";

const mins = (l: number[]) => l.map((m) => `${m}'`).join(", ");
function Wiersz({ w }: { w: WierszProtokolu }) {
  const zdarz = [w.gole.length ? `⚽ ${mins(w.gole)}${w.karne.length ? ` (k. ${mins(w.karne)})` : ""}` : "", w.samoboje.length ? `⚽ sam. ${mins(w.samoboje)}` : "",
    w.zolte.length ? `🟨 ${mins(w.zolte)}` : "", w.czerwone.length ? `🟥 ${mins(w.czerwone)}` : ""].filter(Boolean).join("  ");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 3, gap: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
      <Text style={[st.maly, { width: 24, textAlign: "right", color: K.tekst, fontWeight: "800" }]}>{w.nr ?? "–"}</Text>
      <Text style={[st.maly, { flex: 1, color: w.od == null ? K.szary : K.tekst }]} numberOfLines={1}>{w.nazwa}</Text>
      <Text style={[st.maly, { width: 58, textAlign: "right" }]}>{w.od == null ? "—" : `${w.od}'–${w.do}'`}</Text>
      {zdarz ? <Text style={[st.maly, { maxWidth: 150 }]} numberOfLines={1}>{zdarz}</Text> : null}
    </View>
  );
}
function Druzyna({ d }: { d: DruzynaProtokolu }) {
  return (
    <View style={{ marginTop: 8 }} accessibilityLabel={`Protokół: ${d.nazwa}`}>
      <Text style={[st.tekst, { fontWeight: "900" }]} numberOfLines={1}>{d.nazwa}</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>Skład podstawowy</Text>
      {d.xi.length ? d.xi.map((w) => <Wiersz key={w.id} w={w} />) : <Text style={st.maly}>brak zapisu składu</Text>}
      {d.rezerwowi.length ? <><Text style={[st.maly, { marginTop: 4 }]}>Rezerwowi</Text>{d.rezerwowi.map((w) => <Wiersz key={w.id} w={w} />)}</> : null}
    </View>
  );
}

export function ProtokolMeczu({ s, w }: { s: StanGry; w: Wynik }) {
  const [otwarty, setOtwarty] = useState(false);
  const p = protokolMeczu(s, w); if (!p) return null;
  return (
    <View style={{ marginTop: 6 }}>
      <Pressable onPress={() => setOtwarty((x) => !x)} accessibilityRole="button" accessibilityState={{ expanded: otwarty }} style={{ minHeight: 44, justifyContent: "center" }}>
        <TytulSekcji wKarcie tytul={`Protokół meczu ${otwarty ? "▴" : "▾"}`} />
      </Pressable>
      {otwarty ? (
        <View>
          <Text style={st.maly}>Wynik {p.wynik}{p.stadion ? ` · ${p.stadion}` : ""}{p.widzowie != null ? ` · widzów: ${p.widzowie.toLocaleString("pl-PL")}` : ""}</Text>
          {p.druzyny.map((d) => <Druzyna key={d.klubId} d={d} />)}
          {!p.pelny ? <Text style={[st.maly, { marginTop: 6 }]}>Starszy zapis meczu — bez składu rywala.</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
