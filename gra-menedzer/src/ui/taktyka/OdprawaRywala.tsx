// Odprawa przedmeczowa z danymi o rywalu (sesja 6, P39): mocne i słabe strony, wykonawcy stałych fragmentów, ostatnie
// 5 meczów, przewidywana formacja i jedenastka. Szczegóły zależą od raportu skauta na ten mecz. Dane: engine/taktykaZespolu/odprawa.
import { Text, View } from "react-native";
import { odprawaPrzedmeczowa } from "../../engine/taktykaZespolu";
import type { StanGry } from "../../engine/types";
import { CZCIONKA, K, st } from "../styl";
import { M } from "../motyw";

const KOLOR = { W: "#3fb950", R: "#d29922", P: "#f85149" } as const;

export function OdprawaRywala({ s }: { s: StanGry }) {
  let o: ReturnType<typeof odprawaPrzedmeczowa> = null;
  try { o = odprawaPrzedmeczowa(s); } catch { o = null; }
  if (!o) return <Text style={st.maly}>Brak najbliższego meczu w terminarzu.</Text>;
  const nag = (t: string) => <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA, marginTop: 10 }}>{t}</Text>;
  return (
    <View>
      <Text style={{ color: K.tekst, fontWeight: "900", fontSize: 15, fontFamily: CZCIONKA }}>{o.nazwa} <Text style={st.maly}>· {o.uSiebie ? "u siebie" : "na wyjeździe"}{o.puchar ? " · puchar" : ""} · formacja {o.formacja}</Text></Text>
      {!o.raport && <Text style={[st.maly, { marginTop: 4 }]}>Bez raportu skauta znasz tylko ustawienie, formę i wykonawcę karnych. Zleć obserwację rywala, by zobaczyć jedenastkę i wszystkich wykonawców.</Text>}
      {o.bezKadry && <Text style={[st.maly, { marginTop: 4 }]}>Kadra rywala nie jest jeszcze znana (ustali się przed meczem) — porównanie sił pojawi się, gdy będzie z czego liczyć.</Text>}
      {nag("Ostatnie mecze")}
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 4 }]}>
        {o.ostatnie.length ? o.ostatnie.map((m, i) => (
          <View key={i} style={{ borderWidth: 1, borderColor: KOLOR[m.wynik], borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, minWidth: 118 }}>
            <Text style={{ color: KOLOR[m.wynik], fontWeight: "900", fontSize: 12 }}>{m.wynik} {m.gole[0]}:{m.gole[1]} <Text style={{ color: K.szary, fontWeight: "600" }}>{m.uSiebie ? "dom" : "wyjazd"}</Text></Text>
            <Text style={{ color: K.tekst, fontSize: 11.5 }} numberOfLines={1}>{m.przeciwnik}</Text>
          </View>)) : <Text style={st.maly}>Jeszcze nie grał w tym sezonie.</Text>}
      </View>
      {nag("Mocne strony")}
      {o.mocne.length ? o.mocne.map((t, i) => <Text key={i} style={[st.maly, { color: K.tekst }]}>▲ {t}</Text>) : <Text style={st.maly}>Nic szczególnego.</Text>}
      {nag("Słabe strony")}
      {o.slabe.length ? o.slabe.map((t, i) => <Text key={i} style={[st.maly, { color: K.tekst }]}>▼ {t}</Text>) : <Text style={st.maly}>Nie widać wyraźnych słabości.</Text>}
      {o.gwiazda && <>{nag("Najgroźniejszy")}<Text style={[st.maly, { color: K.tekst }]}>★ {o.gwiazda.nazwisko} — {o.gwiazda.opis}.</Text></>}
      {nag("Stałe fragmenty rywala")}
      {o.wykonawcy.length ? o.wykonawcy.map((w, i) => <Text key={i} style={[st.maly, { color: K.tekst }]}>• {w.rola}: <Text style={{ fontWeight: "800" }}>{w.nazwisko}</Text></Text>) : <Text style={st.maly}>Brak danych o wykonawcach — zleć obserwację rywala.</Text>}
      {o.xi.length > 0 && <>
        {nag(`Przewidywana jedenastka (${o.formacja})`)}
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 4 }]}>
          {o.xi.map((z) => <View key={z.id} style={{ borderWidth: 1, borderColor: K.linia, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 }}>
            <Text style={{ fontSize: 10, color: K.szary, fontWeight: "700" }}>{z.poz} · {z.ovr}</Text>
            <Text style={{ fontSize: 11.5, color: K.tekst }} numberOfLines={1}>{z.nazwisko}</Text>
          </View>)}
        </View>
      </>}
    </View>
  );
}
