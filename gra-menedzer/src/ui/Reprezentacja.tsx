import { useState } from "react";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { M } from "./motyw";
import { PustyStan } from "./komponenty";
import { Herb } from "./Herb";
import { TwarzZawodnika } from "./Twarz";

/** Reprezentacje: ostatnie mecze kadry Polski i U-21, Twoi reprezentanci i ich kariera w kadrze. */
export function Reprezentacja({ s }: { s: StanGry }) {
  const [profil, setProfil] = useState<string | null>(null); const [, setT] = useState(0);
  const mecze = s.kadraMecze ?? [];
  const moi = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z?.kadraStat && z.kadraStat.mecze > 0);
  const legendy = Object.values(s.zawodnicy).filter((z) => z.kadraStat && (z.kadraStat.kraj === "Polska") && z.kadraStat.mecze > 0)
    .sort((a, b) => b.kadraStat!.mecze - a.kadraStat!.mecze).slice(0, 8);
  return (<>
    <View style={[st.karta, { marginTop: 10 }]}>
      <Text style={st.naglowek}>🇵🇱 Reprezentacje</Text>
      <Text style={st.maly}>Przerwy na kadrę: wrzesień, październik, listopad, marzec. Powołania dostają najlepsi Polacy z całej gry (seniorzy i U-21) oraz wyróżniający się obcokrajowcy z Twojego klubu.</Text>
      {moi.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 10 }]}>Twoi reprezentanci</Text>
        {moi.map((z) => <Pressable key={z.id} onPress={() => setProfil(z.id)} style={{ minHeight: 44, justifyContent: "center" }}><Text style={[st.tekst, { fontSize: 13.5 }]}>🏅 {z.imie} {z.nazwisko} — {z.kadraStat!.kraj}: {z.kadraStat!.mecze} meczów, {z.kadraStat!.gole} goli{z.kadraStat!.debiut ? ` · debiut ${z.kadraStat!.debiut}` : ""}</Text></Pressable>)}
      </>)}
      <Text style={[st.naglowek, { marginTop: 10 }]}>Ostatnie mecze</Text>
      {mecze.length === 0 ? <PustyStan maly ikona="🇵🇱" tytul="Jeszcze bez meczów kadry" podpowiedz="Pierwsza przerwa na kadrę we wrześniu." /> : mecze.slice(0, 12).map((m, i) => (
        <View key={i} style={{ paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={[st.tekst, { fontSize: 13.5, color: m.gs > m.gr ? K.zielony : m.gs < m.gr ? K.czerwony : M.akcent }]}>{m.kadra} — {m.rywal} {m.gs}:{m.gr} <Text style={st.maly}>· {m.typ} · {m.data}</Text></Text>
          {m.strzelcy.length > 0 && <Text style={st.maly}>⚽ {m.strzelcy.join(", ")}</Text>}
          {m.moi.length > 0 && <Text style={[st.maly, { color: M.akcent }]}>Twoi zawodnicy: {m.moi.join(", ")}</Text>}
        </View>))}
      {legendy.length > 0 && (<>
        <Text style={[st.naglowek, { marginTop: 10 }]}>Najwięcej występów w kadrze Polski (w grze)</Text>
        {legendy.map((z, i) => (
          <Pressable key={z.id} onPress={() => setProfil(z.id)} style={[st.wiersz, { minHeight: 48, gap: 10, paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
            <Text style={{ width: 22, color: i < 3 ? M.akcent : K.szary, fontWeight: "900", fontSize: 13 }}>{i + 1}.</Text>
            <TwarzZawodnika s={s} z={z} rozmiar={32} kontekst={{ rodzaj: "kadra", kraj: "Polska", kat: "A" }} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
              <View style={[st.wiersz, { gap: 5, marginTop: 2 }]}>
                {z.klubId && s.kluby[z.klubId] ? <Herb klub={s.kluby[z.klubId]} rozmiar={14} /> : null}
                <Text style={[st.maly, { fontSize: 12, flex: 1 }]} numberOfLines={1}>{z.klubId ? s.kluby[z.klubId]?.nazwa : "bez klubu"}</Text>
              </View>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={{ color: K.tekst, fontWeight: "900", fontSize: 15 }}>{z.kadraStat!.mecze}<Text style={[st.maly, { fontSize: 11 }]}> m.</Text></Text>
              <Text style={[st.maly, { fontSize: 11.5 }]}>{z.kadraStat!.gole} g.</Text>
            </View>
          </Pressable>
        ))}
      </>)}
    </View>
    <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={() => setT((x) => x + 1)} />
  </>);
}
