// Studio graficzne — KATALOG komponentów systemu wizualnego (szybki podgląd bez stanu gry): ikony, kafelki, sekcje,
// puste stany, ekran ładowania, stroje (wszystkie wzory, przód i tył z numerem/nazwiskiem). Bundlowany przez katalog.mjs.
import { AppRegistry, ScrollView, Text, View } from "react-native";
import { IKONY, Ikona, KafelIkony, TekstZIkona } from "../../../src/ui/Ikona";
import { PustyStan, Sekcja, SiatkaKafli, WierszKarta, OcenaOVR, Zakladki } from "../../../src/ui/komponenty";
import { EkranLadowania } from "../../../src/ui/EkranLadowania";
import { StrojSvg, StrojSvgPlaski, naszywkaLigi } from "../../../src/ui/StrojSvg";
import { uriNaszywkiLigi, wariantyZnakuBetclic, uriZnakuBetclic, BETCLIC_CZERWONY } from "../../../src/ui/naszywkiWektorowe";
import type { NaszywkiProjektu } from "../../../src/ui/three/wzorStroju";
import { K, st } from "../../../src/ui/styl";

const STROJE = [
  { baza: "#1a4fa0", dodatek: "#ffffff", wzor: "pasy" }, { baza: "#ffffff", dodatek: "#c8102e", wzor: "jednolity" }, { baza: "#c8102e", dodatek: "#ffffff", wzor: "rekaw" },
  { baza: "#0f7a3a", dodatek: "#ffffff", wzor: "jednolity", wzorSvg: "poziome" }, { baza: "#111111", dodatek: "#f2c500", wzor: "jednolity", wzorSvg: "szarfa" }, { baza: "#7a1530", dodatek: "#1d3f8f", wzor: "jednolity", wzorSvg: "polowki" },
];
// Komplet meczowy (s=komplet): śliniak Betclic bez tła (wariant koloru wg koszulki) + wektorowe naszywki lig na rękawie, getry.
const BAZY_KOMPLETU = [
  { baza: "#ffffff", dodatek: "#1a4fa0", wzor: "jednolity" }, { baza: "#c8102e", dodatek: "#ffffff", wzor: "jednolity" }, { baza: "#111111", dodatek: "#f2c500", wzor: "jednolity" },
  { baza: "#1a4fa0", dodatek: "#ffffff", wzor: "pasy" }, { baza: "#f2d000", dodatek: "#0b3d91", wzor: "jednolity" }, { baza: "#0f7a3a", dodatek: "#ffffff", wzor: "jednolity", wzorSvg: "poziome" },
];
const naszywkiKompletu = (k: "l1" | "l2" | "l3", sliniak = true): NaszywkiProjektu => {
  const l = uriNaszywkiLigi(k);
  return { prawy: [{ id: "liga-" + k, uri: l.uri, prop: l.prop, obwodka: "transparent", promien: 0, kolor: BETCLIC_CZERWONY }], lewy: [], nadHerbem: [],
    sliniak: sliniak ? { id: "betclic", uri: uriZnakuBetclic().uri, prop: uriZnakuBetclic().prop, obwodka: "transparent", promien: 0, kolor: BETCLIC_CZERWONY, warianty: wariantyZnakuBetclic() } : undefined };
};
const SZACHY = { backgroundImage: "repeating-conic-gradient(#9aa3ad 0% 25%, #dfe4e8 0% 50%)", backgroundSize: "16px 16px" } as never;
function KompletMeczowy() {
  const lig = ["l1", "l2", "l3"] as const;
  return (<>
    <Sekcja tytul="Naszywki lig bez tła (wektor)" ikona="🏆">
      <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
        {lig.map((k) => <View key={k} style={[{ width: 104, height: 113, padding: 4 }, SZACHY]}><img src={uriNaszywkiLigi(k).uri} style={{ width: "100%", height: "100%" }} /></View>)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-around", marginTop: 8 }}>
        {wariantyZnakuBetclic().map((w) => <View key={w.kolor} style={[{ width: 110, height: 34, padding: 4 }, SZACHY]}><img src={w.uri} style={{ width: "100%", height: "100%" }} /></View>)}
      </View>
    </Sekcja>
    <Sekcja tytul="Śliniak Betclic — mecz ligowy (3D)" ikona="👕">
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around" }}>
        {BAZY_KOMPLETU.map((k, i) => <View key={i} style={{ margin: 3 }}><StrojSvg kit={k} szer={108} naszywki={naszywkiKompletu(lig[i % 3])} sponsor="ODRACHEM" /></View>)}
      </View>
    </Sekcja>
    <Sekcja tytul="Ten sam komplet w pucharze (bez śliniaka)" ikona="🏆">
      <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
        {BAZY_KOMPLETU.slice(0, 3).map((k, i) => <View key={i} style={{ margin: 3 }}><StrojSvg kit={k} szer={108} naszywki={naszywkiKompletu(lig[i % 3], false)} sponsor="ODRACHEM" /></View>)}
      </View>
    </Sekcja>
    <Sekcja tytul="Getry, taśma, buty (2D)" ikona="🏃">
      <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
        {([["zrolowane", null, "#d4ff1e"], ["doKolana", "podKolanem", "#111111"], ["nadKolano", "kostka", "#ff5a1f"]] as const).map(([w, t, b]) => (
          <View key={w} style={{ alignItems: "center" }}><StrojSvgPlaski kit={BAZY_KOMPLETU[1]} szer={100} skora="#e0b48e" naszywki={naszywkiKompletu("l2")} nogi={{ wariant: w, tasma: t, buty: b, nagolennik: "#111111", skora: "#e0b48e" }} /><Text style={{ color: K.szary, fontSize: 10 }}>{w}</Text></View>))}
      </View>
    </Sekcja>
  </>);
}
function Katalog() {
  const sekcja = new URLSearchParams(location.search).get("s") ?? "wszystko";
  if (sekcja === "ladowanie") return <EkranLadowania tekst="Wczytywanie kariery…" />;
  if (sekcja === "komplet") return <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 40 }}><KompletMeczowy /></ScrollView>;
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
