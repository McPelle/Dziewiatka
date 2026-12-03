// Zasady ligi 2026/27 pod tabelą: awans, spadek (także spadki zależne), ścieżka baraży, kolejność przy równej liczbie punktów,
// rezerwy, wycofanie, walkower, licencja, nagrody — z cytatem źródła (generatorAwansowSpadkow). Rozwijane, żeby nie zasłaniać tabeli.
import { useState } from "react";
import { Linking, Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { przepisyLigi, type EtapBarazu } from "../engine/generatorAwansowSpadkow";
import { Ikona } from "./Ikona";
import { K, st } from "./styl";
import { M } from "./motyw";

const FORMAT: Record<EtapBarazu["format"], string> = { mecz: "1 mecz", dwumecz: "dwumecz", turniej: "turniej" };

function Sciezka({ tytul, etapy, kolor }: { tytul: string; etapy: EtapBarazu[]; kolor: string }) {
  if (!etapy.length) return null;
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: kolor }]}>{tytul}</Text>
      {etapy.map((e, i) => (
        <View key={i} style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
          <View style={{ alignItems: "center", width: 16 }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: kolor }} />
            {i < etapy.length - 1 ? <View style={{ width: 2, flex: 1, backgroundColor: kolor, opacity: 0.5, marginTop: 2 }} /> : null}
          </View>
          <View style={{ flex: 1, minWidth: 0, paddingBottom: 4 }}>
            <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]}>{e.etap} · {FORMAT[e.format]}</Text>
            <Text style={[st.maly, { fontSize: 12 }]}>{e.uczestnicy}</Text>
            <Text style={[st.maly, { fontSize: 11.5 }]}>Gospodarz: {e.gospodarz} · remis: {e.remis}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function ZasadyLigi({ s, poziom }: { s: StanGry; poziom: number }) {
  const [otwarte, setOtwarte] = useState(false);
  let p: ReturnType<typeof przepisyLigi>;
  try { p = przepisyLigi(s, poziom); } catch { return null; }
  const Akapit = ({ t, w }: { t: string; w: string[] }) => !w.length ? null : (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{t}</Text>
      {w.map((x, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, marginTop: 2 }]}>• {x}</Text>)}
    </View>
  );
  return (
    <View style={st.karta}>
      <Pressable onPress={() => setOtwarte((x) => !x)} accessibilityRole="button" accessibilityLabel="Zasady ligi" style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 40 }}>
        <Ikona nazwa="dokument" rozmiar={20} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.naglowek}>Zasady ligi 2026/27</Text>
          <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={1}>{p.organizator} · {p.liczebnosc}</Text>
        </View>
        <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 16 }}>{otwarte ? "▲" : "▼"}</Text>
      </Pressable>
      <Akapit t="Awans" w={p.awans} />
      <Akapit t="Spadek" w={p.spadek} />
      {otwarte ? (
        <>
          <Sciezka tytul="Ścieżka baraży o awans" etapy={p.baraze.oAwans} kolor="#7fd0ff" />
          <Sciezka tytul="Baraż o utrzymanie" etapy={p.baraze.oUtrzymanie} kolor="#ffb347" />
          <Akapit t="Równa liczba punktów — decydują kolejno" w={p.kryteria.map((k, i) => `${i + 1}) ${k}`)} />
          <Akapit t="Licencja i uzupełnianie lig" w={[p.inne.licencja, p.inne.uzupelnianie]} />
          <Akapit t="Rezerwy, wycofanie, walkower, kary" w={[p.inne.rezerwy, p.inne.wycofanie, p.inne.walkower, p.inne.kary]} />
          <Akapit t="Nagrody" w={p.nagrody} />
          <View style={{ marginTop: 10, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 6 }}>
            <Text style={[st.maly, { fontWeight: "800" }]}>Źródła</Text>
            {p.zrodla.map((z, i) => (
              <Pressable key={i} disabled={!z.url} onPress={() => z.url && Linking.openURL(z.url)} style={{ paddingVertical: 3 }}>
                <Text style={[st.maly, { fontSize: 11.5, color: z.url ? M.akcent : K.szary }]}>„{z.dokument}”{z.paragraf ? `, ${z.paragraf}` : ""}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <Text style={[st.maly, { fontSize: 11.5, marginTop: 6 }]}>Dotknij nagłówka: ścieżka baraży, kryteria przy równej liczbie punktów, licencje, nagrody i źródła.</Text>
      )}
    </View>
  );
}
