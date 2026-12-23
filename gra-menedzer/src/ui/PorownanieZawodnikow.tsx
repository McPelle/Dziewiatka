// P115 (2.1.18): porównanie 2–3 zawodników (engine/porownanieZawodnikow) — jeden komponent w skautingu, transferach i kadrze
// (profil zawodnika: „⚖ Porównaj”), w obu karierach. Pasek „Do porównania” + arkusz z tabelą (najlepsza wartość wyróżniona).
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../engine/types";
import { MAKS_POROWNANIA, listaPorownania, porownajZawodnikow, przelaczPorownanie, sluchajPorownania, wyczyscPorownanie } from "../engine/porownanieZawodnikow";
import { ArkuszEkranu } from "./ds/arkusz";
import { CZCIONKA, K, st } from "./styl";
import { komunikat } from "./okna";

/** Odświeża komponent przy zmianie listy porównania. */
function useListaPorownania(): string[] {
  const [, setW] = useState(0);
  useEffect(() => sluchajPorownania(() => setW((x) => x + 1)), []);
  return listaPorownania();
}

/** Przycisk „⚖ Porównaj” przy zawodniku. */
export function PrzyciskPorownania({ id }: { id: string }) {
  const l = useListaPorownania(); const jest = l.includes(id);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={jest ? "Usuń z porównania" : "Dodaj do porównania"} onPress={() => { const e = przelaczPorownanie(id); if (e) komunikat(e); }}
      style={[st.przyciskMaly, { marginBottom: 0, borderColor: jest ? K.akcent : undefined }]}>
      <Text style={st.przyciskMalyTekst}>{jest ? "⚖ W porównaniu ✓" : "⚖ Porównaj"}</Text>
    </Pressable>
  );
}

/** Pasek listy porównania (gdy ktoś jest na liście) + arkusz tabeli. */
export function PasekPorownania({ s }: { s: StanGry }) {
  const l = useListaPorownania().filter((id) => s.zawodnicy[id]);
  const [otwarte, setOtwarte] = useState(false);
  if (!l.length) return null;
  return (
    <View style={[st.karta, { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8 }]}>
      <Text style={[st.maly, { flex: 1, color: K.tekst }]} numberOfLines={2}>⚖ Do porównania ({l.length}/{MAKS_POROWNANIA}): {l.map((id) => s.zawodnicy[id].nazwisko).join(", ")}</Text>
      <Pressable accessibilityRole="button" disabled={l.length < 2} onPress={() => setOtwarte(true)} style={[st.przyciskMaly, { marginBottom: 0, opacity: l.length < 2 ? 0.5 : 1 }]}><Text style={st.przyciskMalyTekst}>Porównaj</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Wyczyść listę porównania" onPress={wyczyscPorownanie} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={st.przyciskMalyTekst}>✕</Text></Pressable>
      {otwarte ? <ArkuszPorownania s={s} ids={l} onZamknij={() => setOtwarte(false)} /> : null}
    </View>
  );
}

export function ArkuszPorownania({ s, ids, onZamknij }: { s: StanGry; ids: string[]; onZamknij: () => void }) {
  const { kolumny, wiersze } = porownajZawodnikow(s, ids);
  const SZ = 118;
  return (
    <ArkuszEkranu widoczny onZamknij={onZamknij} tytul="Porównanie zawodników" ikona="⚖" kolumny={false}>
      <ScrollView horizontal contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }}>
        <View>
          <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: K.linia, paddingBottom: 6 }}>
            <View style={{ width: 150 }} />
            {kolumny.map((k) => (
              <View key={k.id} style={{ width: SZ, paddingHorizontal: 4 }}>
                <Text style={{ color: K.tekst, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }} numberOfLines={2}>{k.nazwa}</Text>
                <View style={{ flexDirection: "row", alignItems: "center" }}><HerbKlubuNazwa s={s} nazwa={k.klub} rozmiar={12} /><Text style={[st.maly, { marginLeft: 4, flexShrink: 1 }]} numberOfLines={1}>{k.poz} · {k.klub}</Text></View>
                <Text style={[st.maly, { fontSize: 10.5 }]}>{k.wiedza === "pelna" ? "dane klubu" : k.wiedza === "raport" ? "raport skauta" : "bez raportu skauta"}</Text>
              </View>
            ))}
          </View>
          {wiersze.map((w) => (
            <View key={w.klucz} style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: K.linia, minHeight: 32, alignItems: "center" }}>
              <Text style={[st.maly, { width: 150, color: K.szary }]}>{w.etykieta}</Text>
              {w.tekst.map((t, i) => (
                <Text key={i} accessibilityLabel={`${w.etykieta}, ${kolumny[i].nazwa}: ${t === "?" ? "nieznane" : t}${w.najlepsi.includes(i) ? ", najlepszy" : ""}`}
                  style={{ width: SZ, paddingHorizontal: 4, fontSize: 13, fontFamily: CZCIONKA, fontWeight: w.najlepsi.includes(i) ? "900" : "600", color: w.najlepsi.includes(i) ? K.zielony : t === "?" ? K.szary : K.tekst }}>{w.najlepsi.includes(i) ? "▲ " : ""}{t}</Text>
              ))}
            </View>
          ))}
          <Text style={[st.maly, { marginTop: 8, maxWidth: 150 + SZ * kolumny.length }]}>„?” — nieznane: zleć obserwację skautowi. Statystyki na 90 minut od {90} min w sezonie.</Text>
        </View>
      </ScrollView>
    </ArkuszEkranu>
  );
}
