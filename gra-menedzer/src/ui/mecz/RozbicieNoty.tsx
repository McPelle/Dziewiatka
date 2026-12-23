// P46 (2.1.18): rozbicie noty — plusy i minusy (engine/rozbicieNoty). Jeden komponent: raport meczu kariery zawodnika
// i relacja meczu menedżera (oceny zawodników).
import { Text, View } from "react-native";
import type { RozbicieNoty as R } from "../../engine/rozbicieNoty";
import { CZCIONKA, K, st } from "../styl";

const PL = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(2).replace(".", ",")}`;

export function RozbicieNoty({ r }: { r: R }) {
  const baza = r.skladniki.filter((x) => x.klucz === "baza" || x.klucz === "ovr" || x.klucz === "forma");
  const plusy = r.skladniki.filter((x) => !baza.includes(x) && x.wartosc > 0).sort((a, b) => b.wartosc - a.wartosc);
  const minusy = r.skladniki.filter((x) => !baza.includes(x) && x.wartosc < 0).sort((a, b) => a.wartosc - b.wartosc);
  const Wiersz = ({ e, w, kolor }: { e: string; w: number; kolor?: string }) => (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2, gap: 8 }} accessible accessibilityLabel={`${e}: ${PL(w)}`}>
      <Text style={[st.maly, { color: K.tekst, flex: 1 }]}>{e}</Text>
      <Text style={{ color: kolor ?? K.tekst, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{PL(w)}</Text>
    </View>
  );
  return (
    <View style={{ marginTop: 6 }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Skąd ta nota ({r.nota.toFixed(1).replace(".", ",")}) — {r.model === "naZywo" ? "mecz na żywo" : "mecz symulowany"}</Text>
      {baza.map((x) => <Wiersz key={x.klucz} e={x.etykieta} w={x.wartosc} />)}
      {plusy.length ? <Text style={[st.maly, { color: K.zielony, marginTop: 4, fontWeight: "800" }]}>Na plus</Text> : null}
      {plusy.map((x) => <Wiersz key={x.klucz} e={x.etykieta} w={x.wartosc} kolor={K.zielony} />)}
      {minusy.length ? <Text style={[st.maly, { color: K.czerwony, marginTop: 4, fontWeight: "800" }]}>Na minus</Text> : null}
      {minusy.map((x) => <Wiersz key={x.klucz} e={x.etykieta} w={x.wartosc} kolor={K.czerwony} />)}
      <Wiersz e={r.opisReszty} w={r.reszta} kolor={K.szary} />
      {r.braki.length ? <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>Bez osobnej pozycji: {r.braki.join("; ")}.</Text> : null}
    </View>
  );
}
