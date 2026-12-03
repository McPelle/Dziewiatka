// Studio graficzne — KATALOG komponentów systemu wizualnego (szybki podgląd bez stanu gry): ikony, kafelki, sekcje,
// puste stany, ekran ładowania, stroje (wszystkie wzory, przód i tył z numerem/nazwiskiem). Bundlowany przez katalog.mjs.
import { AppRegistry, ScrollView, Text, View } from "react-native";
import { IKONY, Ikona, KafelIkony, TekstZIkona } from "../../../src/ui/Ikona";
import { PustyStan, Sekcja, SiatkaKafli, WierszKarta, OcenaOVR, Zakladki } from "../../../src/ui/komponenty";
import { EkranLadowania } from "../../../src/ui/EkranLadowania";
import { StrojSvg, naszywkaLigi } from "../../../src/ui/StrojSvg";
import { K, st } from "../../../src/ui/styl";

const STROJE = [
  { baza: "#1a4fa0", dodatek: "#ffffff", wzor: "pasy" }, { baza: "#ffffff", dodatek: "#c8102e", wzor: "jednolity" }, { baza: "#c8102e", dodatek: "#ffffff", wzor: "rekaw" },
  { baza: "#0f7a3a", dodatek: "#ffffff", wzor: "jednolity", wzorSvg: "poziome" }, { baza: "#111111", dodatek: "#f2c500", wzor: "jednolity", wzorSvg: "szarfa" }, { baza: "#7a1530", dodatek: "#1d3f8f", wzor: "jednolity", wzorSvg: "polowki" },
];
function Katalog() {
  const sekcja = new URLSearchParams(location.search).get("s") ?? "wszystko";
  if (sekcja === "ladowanie") return <EkranLadowania tekst="Wczytywanie kariery…" />;
  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 40 }}>
      <Sekcja tytul="Ikony" ikona="⭐">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {Object.keys(IKONY).map((n) => <View key={n} style={{ width: 52, alignItems: "center" }}><Ikona nazwa={n} rozmiar={26} /><Text style={{ color: K.szary, fontSize: 8 }}>{n}</Text></View>)}
        </View>
      </Sekcja>
      <Sekcja tytul="Kafelki i napisy" ikona="🏆">
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>{["💰", "🎓", "🏟", "📈", "🃏", "🏃"].map((e) => <KafelIkony key={e} znak={e} />)}</View>
        <View style={{ marginTop: 10 }}><TekstZIkona tekst="💰 Finanse klubu" styl={[st.tekst, { fontWeight: "700" }]} /></View>
        <Zakladki opcje={[["a", "Kadra"], ["b", "Taktyka"], ["c", "Ustawienia"]]} wartosc="a" na={() => undefined} styl={{ marginHorizontal: 0 }} />
        <SiatkaKafli kafle={[{ etykieta: "Mecze", wartosc: 12 }, { etykieta: "Gole", wartosc: 7, kolor: K.zielony }, { etykieta: "Ocena", wartosc: "7,4" }]} styl={{ marginTop: 10 }} />
        <WierszKarta tytul="Jan Kowalski" meta="ŚP · 24 lata · Polska" prawy={<OcenaOVR v={71} />} />
      </Sekcja>
      <Sekcja tytul="Pusty stan" ikona="📋"><PustyStan ikona="🔍" tytul="Brak zawodników" podpowiedz="Zmień filtry albo wyślij skauta." /></Sekcja>
      <Sekcja tytul="Stroje" ikona="👕">
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around" }}>
          {STROJE.map((k, i) => <View key={i} style={{ margin: 4 }}><StrojSvg kit={k} szer={100} sponsor={i % 2 ? "KRAKSTAL" : "ODRACHEM"} naszywka={naszywkaLigi(1 + (i % 3))} /></View>)}
          {STROJE.slice(0, 3).map((k, i) => <View key={"t" + i} style={{ margin: 4 }}><StrojSvg kit={k} szer={100} tyl numer={[9, 10, 23][i]} nazwisko={["Nowak", "Wiśniewski", "Grzybowski-Kozłowski"][i]} /></View>)}
          <StrojSvg kit={{ baza: "#c6f01a", dodatek: "#111111", wzor: "jednolity" }} szer={100} bramkarz numer={1} />
        </View>
      </Sekcja>
    </ScrollView>
  );
}
AppRegistry.registerComponent("katalog", () => Katalog);
AppRegistry.runApplication("katalog", { rootTag: document.getElementById("root") });
