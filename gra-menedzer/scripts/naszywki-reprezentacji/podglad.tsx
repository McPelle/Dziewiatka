// Podgląd studia (bez stanu gry): stroje reprezentacji w różnych rozgrywkach z naszywkami TEGO meczu (generator naszywek →
// engine/naszywkiReprezentacji → naszywkiObraz → StrojSvg: miniatura 3D z teksturą rękawów) + arkusz naszywek. Bundlowany przez zrzuty.mjs.
import { AppRegistry, ScrollView, Text, View } from "react-native";
import { naszywkaMeczu } from "../../src/engine/generatorNaszywek";
import { KATALOG, gospodarzeR, obrazEdycji, rokEdycji } from "../../src/engine/naszywkiReprezentacji";
import { naszywkiProjektu } from "../../src/ui/naszywkiObraz";
import { StrojSvg } from "../../src/ui/StrojSvg";
import { herbKadryUri } from "../../src/engine/generatorReprezentacji";
import { K, st } from "../../src/ui/styl";

const S = { ligi: [], kluby: {}, sezon: 2026, mojKlub: "x" } as never;
type P = [string, string, string, { baza: string; dodatek: string; spodenki: string; getry: string }, string, string, string?, string?];
// [kod, nazwa, kategoria, komplet, repr, etykieta, skrót, konf]
const PL = { baza: "#ffffff", dodatek: "#dc143c", spodenki: "#ffffff", getry: "#ffffff" }, PLW = { baza: "#dc143c", dodatek: "#ffffff", spodenki: "#dc143c", getry: "#dc143c" };
const MECZE: P[] = [
  ["POL", "Polska", "A", PL, "towarzyski", "mecz towarzyski"], ["POL", "Polska", "A", PLW, "ligaNarodow", "Liga Narodów"], ["POL", "Polska", "A", PL, "eliminacjeME", "el. EURO 2028"],
  ["POL", "Polska", "A", PLW, "eliminacjeMS", "el. MŚ (UEFA)"], ["POL", "Polska", "A", PL, "turniejME", "EURO 2028"], ["POL", "Polska", "A", PLW, "turniejMS", "MŚ 2030"],
  ["POL", "Polska", "U21", PL, "eliminacjeU21", "el. ME U-21"], ["POL", "Polska", "U19", PLW, "turniejU19", "ME U-19"], ["POL", "Polska", "U17", PL, "msU17", "MŚ U-17"],
  ["ESP", "Hiszpania", "A", { baza: "#c8102e", dodatek: "#f2c500", spodenki: "#0b1d4f", getry: "#0b1d4f" }, "ligaNarodowFinaly", "LN — Final Four"],
  ["POR", "Portugalia", "A", { baza: "#a50e2d", dodatek: "#0f7a3a", spodenki: "#0f7a3a", getry: "#a50e2d" }, "ligaNarodow", "LN — obrońca"],
  ["BRA", "Brazylia", "A", { baza: "#f7d000", dodatek: "#0f7a3a", spodenki: "#1d3f8f", getry: "#ffffff" }, "eliminacjeMS", "el. MŚ (CONMEBOL)", undefined, "CONMEBOL"],
  ["ARG", "Argentyna", "A", { baza: "#75aadb", dodatek: "#ffffff", spodenki: "#111111", getry: "#111111" }, "kontynentalny", "Copa América 2028", "Copa América", "CONMEBOL"],
  ["SEN", "Senegal", "A", { baza: "#ffffff", dodatek: "#0f7a3a", spodenki: "#ffffff", getry: "#ffffff" }, "kontynentalny", "PNA 2027", "PNA", "CAF"],
  ["JPN", "Japonia", "A", { baza: "#1d2f7a", dodatek: "#ffffff", spodenki: "#1d2f7a", getry: "#1d2f7a" }, "kontynentalny", "Puchar Azji 2027", "Puchar Azji", "AFC"],
  ["USA", "USA", "A", { baza: "#ffffff", dodatek: "#0b3261", spodenki: "#0b3261", getry: "#ffffff" }, "kontynentalny", "Złoty Puchar 2027", "Złoty Puchar", "CONCACAF"],
  ["MEX", "Meksyk", "A", { baza: "#0f6b3a", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" }, "kontynentalny", "LN CONCACAF", "LN CONCACAF", "CONCACAF"],
  ["NZL", "Nowa Zelandia", "A", { baza: "#ffffff", dodatek: "#111111", spodenki: "#111111", getry: "#ffffff" }, "kontynentalny", "Puchar OFC 2028", "Puchar OFC", "OFC"],
  ["ARG", "Argentyna", "U20", { baza: "#75aadb", dodatek: "#ffffff", spodenki: "#111111", getry: "#111111" }, "kontynentalny", "Sudamericano U-20", "Sudamericano U-20", "CONMEBOL"],
  ["MAR", "Maroko", "U23", { baza: "#c1272d", dodatek: "#006233", spodenki: "#006233", getry: "#c1272d" }, "olimpijski", "Igrzyska 2028"],
  ["KSA", "Arabia Saudyjska", "A", { baza: "#ffffff", dodatek: "#005430", spodenki: "#005430", getry: "#ffffff" }, "kontynentalny", "Puchar Arabski", "Puchar Arabski", "AFC"],
];
const DATA = new Date(2027, 2, 25);
function Karta({ p }: { p: P }) {
  const [kod, n, kat, kit, repr, et, skrot, konf] = p;
  const nm = naszywkaMeczu(S, { rodzaj: "reprezentacja", repr: repr as never, kraj: kod, kat, skrot, konf: konf ?? "UEFA", nazwa: et }, "x", { data: DATA });
  const prawy = nm.naszywki.find((x) => x.miejsce === "rekawPrawy");
  return <View style={{ width: 120, margin: 3, alignItems: "center" }}>
    <StrojSvg kit={{ ...kit, wzor: "jednolity" } as never} szer={112} herb={kod === "POL" ? herbKadryUri() : undefined} naszywki={naszywkiProjektu(nm)} numer={9} />
    <Text style={{ color: K.tekst, fontSize: 10.5, fontWeight: "800", textAlign: "center" }}>{n} {kat === "A" ? "" : kat}</Text>
    <Text style={{ color: K.szary, fontSize: 9.5, textAlign: "center" }} numberOfLines={2}>{et}</Text>
    {prawy ? <img src={naszywkiProjektu(nm).prawy[0]?.uri} style={{ height: 34, marginTop: 2 }} /> : null}
  </View>;
}
function Arkusz() {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>{KATALOG.map((r) => {
    const rok = r.cykl ? rokEdycji(r.cykl, new Date(2026, 11, 8), r.typ === "eliminacje") : undefined; const o = obrazEdycji({ klucz: r.klucz, rok, gosp: gospodarzeR(r, rok), kat: r.kat[0] })!;
    return <View key={r.klucz} style={{ width: 62, margin: 2, alignItems: "center" }}><img src={o.uri} style={{ height: 46, maxWidth: 58 }} /><Text style={{ color: K.szary, fontSize: 7.5, textAlign: "center" }} numberOfLines={2}>{r.etykieta}</Text></View>;
  })}</View>;
}
function Podglad() {
  const sek = new URLSearchParams(location.search).get("s") ?? "stroje";
  return <ScrollView style={st.ekran} contentContainerStyle={{ padding: 6, paddingBottom: 40 }}>
    {sek === "arkusz" ? <><Text style={st.naglowek}>Naszywki reprezentacji — wszystkie rozgrywki ({KATALOG.length})</Text><Arkusz /></>
      : <><Text style={st.naglowek}>Reprezentacje w różnych rozgrywkach — naszywki meczu</Text><View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>{MECZE.map((p, i) => <Karta key={i} p={p} />)}</View></>}
  </ScrollView>;
}
AppRegistry.registerComponent("podglad", () => Podglad);
AppRegistry.runApplication("podglad", { rootTag: document.getElementById("root") });
