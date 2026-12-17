// Prawdziwa tabela końcowa z archiwum sezonów (src/data/archiwum, źródło: 90minut.pl) — tylko odczyt.
// Wołana z historii klubu (KronikaKlubu); może ją użyć też Muzeum / Galeria (props: grupa + wyróżniona nazwa).
import { Pressable, Text, View } from "react-native";
import { nazwaGrupyArchiwum, type GrupaArchiwum } from "../data/archiwum";
import { K, st } from "./styl";
import { M } from "./motyw";
import { ArkuszEkranu } from "./ds/arkusz";

const ZNAK: Record<string, { z: string; k: string }> = { A: { z: "▲", k: K.zielony }, S: { z: "▼", k: K.czerwony } };

export function TabelaArchiwum({ grupa, wyrozniona, onClose }: { grupa: GrupaArchiwum | null; wyrozniona?: string; onClose: () => void }) {
  return (
    <ArkuszEkranu widoczny={!!grupa} onZamknij={onClose} wys="94%" kolumny={false} ikona="📊" nadtytul="Archiwum" tytul={grupa ? nazwaGrupyArchiwum(grupa) : ""}
      podtytul="Tabela końcowa sezonu. ▲/▼ — szczebel drużyny w następnym sezonie.">
      {grupa ? (<>
              <View style={[st.wiersz, { paddingVertical: 3 }]}>
                <Text style={[st.maly, { width: 24 }]}>#</Text>
                <Text style={[st.maly, { flex: 1 }]}>Drużyna</Text>
                <Text style={[st.maly, { width: 30, textAlign: "right" }]}>M</Text>
                <Text style={[st.maly, { width: 54, textAlign: "right" }]}>Bramki</Text>
                <Text style={[st.maly, { width: 34, textAlign: "right" }]}>Pkt</Text>
              </View>
              {grupa.wiersze.map((w) => {
                const moj = !!wyrozniona && (w.nazwa === wyrozniona || w.klubGry === wyrozniona);
                const tlo = w.strefa === "awans" ? "rgba(46,160,90,0.18)" : w.strefa === "baraż" ? "rgba(220,190,40,0.15)" : "transparent";
                return (
                  <View key={`${w.miejsce}-${w.nazwa}`} style={[st.wiersz, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia, backgroundColor: tlo }]}>
                    <Text style={{ width: 24, color: K.szary, fontWeight: "800" }}>{w.miejsce}.</Text>
                    <Text style={[st.tekst, { flex: 1, fontSize: 13.5, fontWeight: moj ? "900" : "500", color: moj ? M.akcent : K.tekst }]} numberOfLines={1}>
                      {w.nazwa}{w.klubGry && w.klubGry !== w.nazwa ? <Text style={{ color: K.szary, fontSize: 11 }}> ({w.klubGry})</Text> : null}{ZNAK[w.wynik] ? <Text style={{ color: ZNAK[w.wynik].k, fontSize: 11 }}> {ZNAK[w.wynik].z}</Text> : null}
                    </Text>
                    <Text style={[st.maly, { width: 30, textAlign: "right" }]}>{w.m ?? "—"}</Text>
                    <Text style={[st.maly, { width: 54, textAlign: "right" }]}>{w.bz != null ? `${w.bz}:${w.bs}` : "—"}</Text>
                    <Text style={[st.tekst, { width: 34, textAlign: "right", fontWeight: "800" }]}>{w.pkt ?? "—"}</Text>
                  </View>
                );
              })}
              <Pressable onPress={onClose} style={[st.przyciskMaly, { alignSelf: "center", marginTop: 12 }]}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
      </>) : null}
    </ArkuszEkranu>
  );
}
