// P116 (2.1.18): globalne wyszukiwanie (engine/wyszukiwarka) — zawodnik, klub, sędzia, liga, z filtrami. Ten sam ekran
// w „Więcej” menedżera i w „Świecie” kariery zawodnika (tam na kopii stanu — tylko do odczytu). Zawodnik → profil.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { StanGry } from "../engine/types";
import { RODZAJE, ostatnieZapytanie, szukaj, ustawOstatnie, type FiltryWyszukiwania, type RodzajWyniku } from "../engine/wyszukiwarka";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { CZCIONKA, K, st } from "./styl";

const NAZWA: Record<RodzajWyniku, string> = { zawodnik: "Zawodnicy", klub: "Kluby", sedzia: "Sędziowie", liga: "Ligi" };
const IKONA: Record<RodzajWyniku, string> = { zawodnik: "👤", klub: "🏟", sedzia: "🟨", liga: "🏆" };
const POZ = ["BR", "OBR", "POM", "NAP"];

function Chip({ on, t, onPress }: { on: boolean; t: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress} style={{ paddingHorizontal: 10, minHeight: 34, justifyContent: "center", borderRadius: 17, borderWidth: 1, borderColor: on ? K.akcent : K.linia, backgroundColor: on ? "rgba(255,206,71,0.12)" : "transparent" }}><Text style={{ color: on ? K.akcent : K.tekst, fontSize: 12.5, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text></Pressable>;
}

export function Wyszukiwarka({ s, odswiez = () => {} }: { s: StanGry; odswiez?: () => void }) {
  const [q, setQ] = useState(ostatnieZapytanie());
  const [f, setF] = useState<FiltryWyszukiwania>({});
  const [profil, setProfil] = useState<string | null>(null);
  const wyniki = useMemo(() => szukaj(s, q, f), [s, q, f]);
  const przelacz = (r: RodzajWyniku) => setF((x) => { const l = x.rodzaje ?? []; return { ...x, rodzaje: l.includes(r) ? l.filter((y) => y !== r) : [...l, r] }; });
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <TextInput value={q} onChangeText={(t) => { setQ(t); ustawOstatnie(t); }} placeholder="Szukaj: zawodnik, klub, miasto, sędzia, liga…" placeholderTextColor={K.szary}
        accessibilityLabel="Szukaj w świecie gry" style={[st.input, { marginBottom: 8 }]} autoCorrect={false} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {RODZAJE.map((r) => <Chip key={r} on={!!f.rodzaje?.includes(r)} t={`${IKONA[r]} ${NAZWA[r]}`} onPress={() => przelacz(r)} />)}
      </View>
      <Text style={[st.maly, { marginTop: 8 }]}>Filtry zawodnika</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
        {POZ.map((p) => <Chip key={p} on={f.pozycja === p} t={p} onPress={() => setF((x) => ({ ...x, pozycja: x.pozycja === p ? undefined : p }))} />)}
        <Chip on={f.wiekDo === 21} t="do 21 lat" onPress={() => setF((x) => ({ ...x, wiekDo: x.wiekDo === 21 ? undefined : 21 }))} />
        <Chip on={f.status === "wolny"} t="bez klubu" onPress={() => setF((x) => ({ ...x, status: x.status === "wolny" ? undefined : "wolny" }))} />
        <Chip on={f.status === "koniecUmowy"} t="umowa do końca sezonu" onPress={() => setF((x) => ({ ...x, status: x.status === "koniecUmowy" ? undefined : "koniecUmowy" }))} />
        <Chip on={f.szczebelDo === 4} t="szczebel centralny (do III ligi)" onPress={() => setF((x) => ({ ...x, szczebelDo: x.szczebelDo === 4 ? undefined : 4 }))} />
      </View>
      <Text style={[st.maly, { marginTop: 10 }]}>{wyniki.length ? `Wyniki: ${wyniki.length}${wyniki.length >= 60 ? "+ (zawęź wyszukiwanie)" : ""}` : q.trim() || f.pozycja || f.status ? "Brak wyników." : "Wpisz nazwisko, klub, miasto albo ligę."}</Text>
      {wyniki.map((w) => (
        <Pressable key={`${w.rodzaj}|${w.id}`} disabled={w.rodzaj !== "zawodnik"} onPress={() => setProfil(w.id)} accessibilityRole={w.rodzaj === "zawodnik" ? "button" : "text"}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
          <Text style={{ fontSize: 18 }}>{IKONA[w.rodzaj]}</Text>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 14, fontFamily: CZCIONKA }} numberOfLines={1}>{w.tytul}</Text>
            <Text style={st.maly} numberOfLines={1}>{w.podtytul}</Text>
          </View>
          {w.rodzaj === "zawodnik" ? <Text style={{ color: K.akcent, fontWeight: "900" }}>›</Text> : null}
        </Pressable>
      ))}
      {profil ? <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odswiez} /> : null}
    </ScrollView>
  );
}
