// Hierarchia kapitanów klubu gracza (kapitan, wicekapitan, 3. kapitan) — wybór w ekranie składu (engine/kapitanowie).
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { hierarchiaKapitanow, NAZWA_ROLI, ocenaKapitanska, rankingKapitanski, ROLI_DOP, ustawKapitana, type RolaKapitana } from "../engine/kapitanowie";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { NaglowekArkusza } from "./ds/naglowki"; // 1.16: nagłówek okna z systemu wizualnego
import { M } from "./motyw";
import { imieINazwisko } from "../engine/odmiana";
import { oznaczRecznyWyborKapitana, wyboryKapitana } from "../engine/szatnia"; // 2.0.1: głosowanie w szatni (to samo co u trenera AI w karierze zawodnika)
import { komunikat } from "./okna";

export function KapitanowieWybor({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [rola, setRola] = useState<RolaKapitana | null>(null);
  const klub = s.mojKlub;
  const h = hierarchiaKapitanow(s, klub);
  const zapisane = s.kapitanowie?.[klub] ?? [];
  return (
    <View style={{ marginTop: 4 }}>
      {([0, 1, 2] as RolaKapitana[]).map((r) => {
        const id = h[r]; const z = id ? s.zawodnicy[id] : undefined;
        const powody = z ? ocenaKapitanska(s, z, klub).powody.slice(0, 2) : [];
        return (
          <Pressable key={r} onPress={() => setRola(r)} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, minHeight: 40 }]}>
            <Text style={st.maly}>{r === 0 ? "©️ " : ""}{NAZWA_ROLI[r]}</Text>
            <View style={{ alignItems: "flex-end", flexShrink: 1 }}>
              <Text style={[st.maly, { color: M.akcent, fontWeight: "700" }]} numberOfLines={1}>{z ? `${imieINazwisko(z)}` : "—"}{id && !zapisane.includes(id) && !(r === 0 && s.kapitan === id) ? " (auto)" : ""} ✎</Text>
              {powody.length ? <Text style={[st.maly, { fontSize: 11 }]} numberOfLines={1}>{powody.join(" · ")}</Text> : null}
            </View>
          </Pressable>
        );
      })}
      <Pressable style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }]} accessibilityRole="button" onPress={() => {
        const w = wyboryKapitana(s, klub, "gracz");
        komunikat(`Głosowanie w szatni: ${w.glosy.filter((g) => g.glosy > 0).slice(0, 4).map((g) => `${imieINazwisko(s.zawodnicy[g.id])} ${g.glosy}`).join(", ")}. Opaska: ${imieINazwisko(s.zawodnicy[w.hierarchia[0]])}.${w.przemowa?.length ? `\n\n${w.przemowa.join("\n")}` : ""}`);
        odswiez();
      }}>
        <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>🗳 Głosowanie w szatni</Text>
      </Pressable>
      <Text style={[st.maly, { marginTop: 2, fontSize: 11 }]}>Opaskę w meczu nosi najwyższy w hierarchii zawodnik na boisku — po zmianie lub czerwonej kartce przechodzi na następnego.</Text>
      <Modal visible={rola !== null} transparent animationType="slide" onRequestClose={() => setRola(null)}>
        <View style={st.zaslona}>
          <View style={[st.arkusz, { maxHeight: "80%" }]}>
            <ScrollView contentContainerStyle={{ padding: 18 }}>
              <NaglowekArkusza ikona="👕" nadtytul="Opaska kapitana" tytul={`Wybierz ${rola !== null ? ROLI_DOP[rola] : ""}`} onZamknij={() => setRola(null)} />
              <Pressable style={[st.przyciskMaly, { alignItems: "center", marginVertical: 8, borderColor: M.akcent }]} onPress={() => { if (rola !== null) ustawKapitana(s, klub, rola, null); setRola(null); odswiez(); }}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Auto (wybór sztabu)</Text>
              </Pressable>
              {rola !== null && rankingKapitanski(s, klub).map((id) => {
                const z = s.zawodnicy[id]; const oc = ocenaKapitanska(s, z, klub); const r = h.indexOf(id);
                return (
                  <Pressable key={id} onPress={() => { ustawKapitana(s, klub, rola, id); oznaczRecznyWyborKapitana(s, klub); setRola(null); odswiez(); }} style={{ paddingVertical: 8, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia }}>
                    <Text style={[st.tekst, { fontSize: 14, color: r === rola ? M.akcent : K.tekst }]} numberOfLines={1}>{z.poz} {z.imie} {z.nazwisko}{r >= 0 ? ` · ${NAZWA_ROLI[r].toLowerCase()}` : ""}{r === rola ? " ✓" : ""}</Text>
                    <Text style={[st.maly, { marginTop: 2 }]} numberOfLines={2}>{z.wiek} l. · przywództwo {Math.round(z.atrybuty?.prz ?? 0)} · OVR {Math.round(z.umiej)}{oc.powody.length ? ` · ${oc.powody.join(", ")}` : ""}</Text>
                  </Pressable>
                );
              })}
              <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12 }]} onPress={() => setRola(null)}>
                <Text style={st.przyciskTekst}>Zamknij</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
