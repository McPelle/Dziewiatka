// Ceremonia dekoracji po ostatniej kolejce (generatorAwansowSpadkow): karta w tabeli ligi, gdy sezon ligi jest rozegrany —
// medale dla drużyn z podium i puchar dla mistrza; scena 3D (CeremoniaMistrzostwa3D: Studio strojów 3D + Studio ruchu).
// Bez źródeł w tekście (źródła w komentarzach generatora).
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { tabelaLigi } from "../engine/swiat";
import { medaleLigi } from "../engine/generatorAwansowSpadkow/wydarzenia";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { CeremoniaMistrzostwa3D } from "./leniwe/ceremoniaMistrza"; // scena 3D leniwie — three.js poza paczką startową
import { Herb } from "./Herb";
import { K, st } from "./styl";

/** Czy liga rozegrała już wszystkie kolejki sezonu. */
export function sezonLigiRozegrany(s: StanGry, poziom: number): boolean {
  const l = s.ligi[poziom - 1];
  if (!l || !l.terminarz.length) return false;
  return l.wyniki.length >= l.terminarz.length && l.wyniki.every((w, i) => (w?.length ?? 0) >= (l.terminarz[i]?.length ?? 0));
}

export function CeremoniaMistrza({ s, poziom }: { s: StanGry; poziom: number }) {
  const [miejsce, setMiejsce] = useState<0 | 1 | 2 | 3>(0);
  const liga = s.ligi[poziom - 1];
  if (!liga || !sezonLigiRozegrany(s, poziom)) return null;
  const tab = tabelaLigi(s, liga);
  const med = medaleLigi(poziom);
  const podium = med.map((m) => ({ ...m, klub: s.kluby[tab[m.miejsce - 1]?.klubId ?? ""] })).filter((m) => !!m.klub);
  if (!podium.length) return null;
  const wybrany = podium.find((p) => p.miejsce === miejsce);
  const nazwa = nazwaLigi(liga.nazwa);
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>Dekoracja po sezonie</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>Po ostatnim meczu sezonu przedstawiciel związku wręcza medale drużynom z podium, a mistrz odbiera puchar.</Text>
      {podium.map((p) => (
        <Pressable key={p.miejsce} onPress={() => setMiejsce(p.miejsce)} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: p.miejsce > 1 ? 1 : 0, borderTopColor: K.linia }]}>
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: p.miejsce === 1 ? "#d4af37" : p.miejsce === 2 ? "#c0c0c8" : "#b07040", alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 10, fontWeight: "900", color: "#111" }}>{p.miejsce}</Text></View>
          <Herb klub={p.klub} rozmiar={22} />
          <View style={{ flex: 1 }}>
            <Text style={[st.tekst, { fontSize: 14, fontWeight: p.klub.id === s.mojKlub ? "900" : "600" }]} numberOfLines={1}>{p.klub.nazwa}</Text>
            <Text style={st.maly}>{p.medali} medali ({p.kolor}){p.trofeum ? ` + ${p.trofeum.toLowerCase()}` : ""}</Text>
          </View>
          <Text style={{ color: K.akcent, fontWeight: "800" }}>Zobacz ▸</Text>
        </Pressable>
      ))}
      <Modal visible={!!wybrany} transparent animationType="fade" onRequestClose={() => setMiejsce(0)}>
        <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", justifyContent: "center", padding: 12 }}>
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {wybrany && <>
              <Text style={[st.naglowek, { textAlign: "center" }]}>{wybrany.miejsce === 1 ? "Mistrz" : wybrany.miejsce === 2 ? "Wicemistrz" : "Trzecie miejsce"} · {nazwa}</Text>
              <CeremoniaMistrzostwa3D s={s} klub={wybrany.klub} liga={nazwa} kolor={wybrany.kolor} zPucharem={wybrany.miejsce === 1} />
              <Text style={[st.maly, { textAlign: "center" }]}>{wybrany.klub.nazwa}: {wybrany.medali} {wybrany.kolor} medali dla zawodników, trenerów i sztabu{wybrany.trofeum ? `, ${wybrany.trofeum.toLowerCase()} dla klubu` : ""}.</Text>
            </>}
            <Pressable onPress={() => setMiejsce(0)} style={{ alignSelf: "center", paddingVertical: 10, paddingHorizontal: 24, backgroundColor: K.akcent, borderRadius: 10 }}>
              <Text style={{ color: "#000", fontWeight: "900" }}>Zamknij</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
