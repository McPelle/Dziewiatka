// Studio graficzne — KATALOG komponentów systemu wizualnego (szybki podgląd bez stanu gry): ikony, kafelki, sekcje,
// puste stany, ekran ładowania, stroje (wszystkie wzory, przód i tył z numerem/nazwiskiem). Bundlowany przez katalog.mjs.
import { AppRegistry, ScrollView, Text, View } from "react-native";
import { IKONY, Ikona, KafelIkony, TekstZIkona } from "../../../src/ui/Ikona";
import { PustyStan, Sekcja, SiatkaKafli, WierszKarta, OcenaOVR, Zakladki } from "../../../src/ui/komponenty";
import { EkranLadowania } from "../../../src/ui/EkranLadowania";
import { StrojSvg, StrojSvgPlaski, naszywkaLigi } from "../../../src/ui/StrojSvg";
import { obrazEmblematu } from "../../../src/ui/naszywkiObraz";
import type { Emblemat } from "../../../src/engine/generatorNaszywek";
import type { NaszywkaProjektu, NaszywkiProjektu } from "../../../src/ui/three/wzorStroju";
import { K, st } from "../../../src/ui/styl";
import { useEffect, useState } from "react";
import { stroj3d, type OpcjeStroju3D } from "../../../src/ui/three/stroj3d";
import HERB from "../../../assets/herby/100.png";
import { Twarz, domyslneCechy } from "../../../src/ui/Twarz";
import { indeksSkoryOsoby } from "../../../src/ui/karnacjaPortretu";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";

const STROJE = [
  { baza: "#1a4fa0", dodatek: "#ffffff", wzor: "pasy" }, { baza: "#ffffff", dodatek: "#c8102e", wzor: "jednolity" }, { baza: "#c8102e", dodatek: "#ffffff", wzor: "rekaw" },
  { baza: "#0f7a3a", dodatek: "#ffffff", wzor: "jednolity", wzorSvg: "poziome" }, { baza: "#111111", dodatek: "#f2c500", wzor: "jednolity", wzorSvg: "szarfa" }, { baza: "#7a1530", dodatek: "#1d3f8f", wzor: "jednolity", wzorSvg: "polowki" },
];
// Komplet meczowy (s=komplet): naszywki Betclic z polem znaku, śliniak, odznaki rozgrywek (STS PP/Superpuchar, LM/LE/LK, kampania
// UEFA, reprezentacje) i stroje 3D w meczach różnych rozgrywek; getry 2D.
const BAZY_KOMPLETU = [
  { baza: "#ffffff", dodatek: "#1a4fa0", wzor: "jednolity" }, { baza: "#c8102e", dodatek: "#ffffff", wzor: "jednolity" }, { baza: "#111111", dodatek: "#f2c500", wzor: "jednolity" },
  { baza: "#1a4fa0", dodatek: "#ffffff", wzor: "pasy" }, { baza: "#f2d000", dodatek: "#0b3d91", wzor: "jednolity" }, { baza: "#0f7a3a", dodatek: "#ffffff", wzor: "jednolity", wzorSvg: "poziome" },
];
type E = Emblemat;
const np = (e: E | undefined, id: string): NaszywkaProjektu | undefined => { if (!e) return undefined; const o = obrazEmblematu(e); return o ? { id, uri: o.uri, prop: o.prop, obwodka: "transparent", promien: 0, pole: o.pole } : undefined; };
const proj = (o: { prawy?: E; pod?: E; lewy?: E; sliniak?: E }): NaszywkiProjektu => ({
  prawy: [np(o.prawy, "p"), np(o.pod, "pp")].filter(Boolean) as NaszywkaProjektu[], lewy: [np(o.lewy, "l")].filter(Boolean) as NaszywkaProjektu[], nadHerbem: [], sliniak: np(o.sliniak, "s") });
const BETCLIC: E = { typ: "sponsor", nazwa: "Betclic" }, STS: E = { typ: "sponsor", nazwa: "STS" };
const lig = (k: "l1" | "l2" | "l3"): E => ({ typ: "zasob", klucz: k });
const odz = (wzor: Extract<E, { typ: "odznaka" }>["wzor"], x: Partial<Extract<E, { typ: "odznaka" }>> = {}): E => ({ typ: "odznaka", wzor, ...x });
const MECZE_KAT: [string, NaszywkiProjektu][] = [
  ["Betclic 1. Liga", proj({ prawy: lig("l1"), sliniak: BETCLIC })], ["Betclic 2. Liga", proj({ prawy: lig("l2"), sliniak: BETCLIC })], ["Betclic 3. Liga", proj({ prawy: lig("l3"), sliniak: BETCLIC })],
  ["STS Puchar Polski", proj({ prawy: odz("pp"), sliniak: STS })], ["STS Superpuchar", proj({ prawy: odz("superpuchar"), sliniak: STS })], ["LM — faza ligowa", proj({ prawy: odz("lm"), pod: odz("uefaFundacja") })],
  ["LM — obrońca (15×)", proj({ prawy: odz("lm", { wariant: "obronca", liczba: 15 }), pod: odz("uefaFundacja") })], ["Liga Europy", proj({ prawy: odz("le"), pod: odz("uefaFundacja") })], ["Liga Konferencji", proj({ prawy: odz("lk"), pod: odz("uefaFundacja") })],
  ["Kadra — el. EURO", proj({ prawy: odz("elEuro", { rok: 2028 }), lewy: { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" } })], ["Kadra — Liga Narodów", proj({ prawy: odz("ln", { rok: 2027 }), lewy: { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" } })], ["Mistrz Europy — el. MŚ", proj({ prawy: odz("elMs", { rok: 2030 }), pod: odz("zwyciezcaEuro", { rok: 2024 }), lewy: { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" } })],
];
const ODZNAKI: [string, E][] = [
  ["1. Liga", lig("l1")], ["2. Liga", lig("l2")], ["3. Liga", lig("l3")], ["śliniak Betclic", BETCLIC], ["STS PP", odz("pp")], ["STS Superpuchar", odz("superpuchar")], ["śliniak STS", STS],
  ["LM", odz("lm")], ["LM obrońca 15×", odz("lm", { wariant: "obronca", liczba: 15 })], ["LE", odz("le")], ["LK", odz("lk")], ["UEFA Foundation", odz("uefaFundacja")],
  ["LN", odz("ln", { rok: 2027 })], ["LN obrońca", odz("ln", { wariant: "obronca", rok: 2025 })], ["LN finały", odz("lnFinaly", { rok: 2027 })], ["el. EURO", odz("elEuro", { rok: 2028 })], ["EURO", odz("euro", { rok: 2028 })],
  ["el. MŚ", odz("elMs", { rok: 2030 })], ["MŚ", odz("ms", { rok: 2030 })], ["zwycięzca EURO", odz("zwyciezcaEuro", { rok: 2024 })], ["RESPECT", { typ: "tekst", tekst: "RESPECT", tlo: "#ffffff", kolor: "#0b1d4f" }],
];
const SZACHY = { backgroundImage: "repeating-conic-gradient(#9aa3ad 0% 25%, #dfe4e8 0% 50%)", backgroundSize: "14px 14px" } as never;

// Zbliżenia oznaczeń (s=zblizenia): pierś, plecy, rękaw, spodenki — 2D (miniatura StrojSvg = render 3D w pikselach urządzenia;
// płaski wektor) i 3D (tekstury takie jak w meczu: Mecz3D maluje projekt z R=256 i rękawy z R=256). Każdy kadr ma data-zbl —
// katalog.mjs --zblizenia zapisuje je osobno, a scripts/studio-grafiki/generatory/zblizenia_strojow.py tnie na strefy.
const KIT_Z = { baza: "#ffffff", dodatek: "#c8102e", wzor: "jednolity" } as const;
const NASZ_Z = proj({ prawy: lig("l1"), sliniak: BETCLIC });
const SPON_Z = { piers: "ODRACHEM", rekaw: "Mlekpol", plecyDol: "Budimex", spodenki: "Orlen", producent: "Hummel" };
function Obraz3D({ o, szer, id }: { o: OpcjeStroju3D; szer: number; id: string }) {
  const [u, setU] = useState<string | null>(null);
  useEffect(() => { void stroj3d(o).then(setU); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const h = szer * (o.tylkoKoszulka ? 0.8 : 1.5);
  return <div data-zbl={id} style={{ width: szer, height: h, background: "#2a3340" }}>{u ? <img src={u} style={{ width: szer, height: h, objectFit: "contain" }} /> : null}</div>;
}
function Zblizenia() {
  const W = Math.min(400, window.innerWidth - 16), dpr = window.devicePixelRatio || 1;
  const baza: OpcjeStroju3D = { baza: KIT_Z.baza, dodatek: KIT_Z.dodatek, wzor: KIT_Z.wzor, herb: HERB as unknown as string, sponsorzy: SPON_Z, naszywki: NASZ_Z, numer: 10, nazwisko: "Lewandowski" };
  const mecz = { teksturaR: 256, rekawyR: 256 }; // Mecz3D: malujProjekt(…, 256) i malujRekawy(…, 256)
  const pole = (t: string, el: JSX.Element) => <View style={{ marginBottom: 10 }}><Text style={{ color: K.szary, fontSize: 11, marginBottom: 2 }}>{t}</Text>{el}</View>;
  return (<View style={{ padding: 8 }}>
    {pole("2D miniatura — przód", <div data-zbl="2d_przod" style={{ width: W }}><StrojSvg kit={KIT_Z} szer={W} naszywki={NASZ_Z} sponsorzy={SPON_Z} herb={HERB as unknown as string} numer={10} /></div>)}
    {pole("2D miniatura — tył", <div data-zbl="2d_tyl" style={{ width: W }}><StrojSvg kit={KIT_Z} szer={W} naszywki={NASZ_Z} sponsorzy={SPON_Z} herb={HERB as unknown as string} numer={10} nazwisko="Lewandowski" tyl /></div>)}
    {pole("2D miniatura — rękaw", <Obraz3D id="2d_rekaw" szer={W} o={{ ...baza, widok: "prawy", piksele: Math.round(W * dpr) }} />)}
    {pole("3D mecz — przód", <Obraz3D id="3d_przod" szer={W} o={{ ...baza, ...mecz, piksele: Math.round(W * dpr) }} />)}
    {pole("3D mecz — tył", <Obraz3D id="3d_tyl" szer={W} o={{ ...baza, ...mecz, tyl: true, piksele: Math.round(W * dpr) }} />)}
    {pole("3D mecz — rękaw", <Obraz3D id="3d_rekaw" szer={W} o={{ ...baza, ...mecz, widok: "prawy", piksele: Math.round(W * dpr) }} />)}
  </View>);
}
function KompletMeczowy() {
  return (<>
    <Sekcja tytul="Naszywki i odznaki (wektor, pole znaku)" ikona="🏆">
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around" }}>
        {ODZNAKI.map(([n, e]) => { const o = obrazEmblematu(e); const h = 70, w = Math.min(112, h * (o?.prop ?? 1)); return (
          <View key={n} style={{ alignItems: "center", margin: 3, width: 112 }}><View style={[{ width: w + 8, height: (w / (o?.prop ?? 1)) + 8, padding: 4 }, SZACHY]}>{o ? <img src={o.uri} style={{ width: "100%", height: "100%" }} /> : null}</View><Text style={{ color: K.szary, fontSize: 9 }}>{n}</Text></View>); })}
      </View>
    </Sekcja>
    <Sekcja tytul="Stroje 3D wg rozgrywek meczu" ikona="👕">
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-around" }}>
        {MECZE_KAT.map(([n, pr], i) => <View key={n} style={{ margin: 2, alignItems: "center" }}><StrojSvg kit={BAZY_KOMPLETU[i % BAZY_KOMPLETU.length]} szer={104} naszywki={pr} sponsor={i < 5 ? "ODRACHEM" : undefined} /><Text style={{ color: K.szary, fontSize: 9 }}>{n}</Text></View>)}
      </View>
    </Sekcja>
    <Sekcja tytul="Getry, taśma, buty (2D)" ikona="🏃">
      <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
        {([["zrolowane", null, "#d4ff1e"], ["doKolana", "podKolanem", "#111111"], ["nadKolano", "kostka", "#ff5a1f"]] as const).map(([w, t, b]) => (
          <View key={w} style={{ alignItems: "center" }}><StrojSvgPlaski kit={BAZY_KOMPLETU[1]} szer={100} skora="#e0b48e" naszywki={MECZE_KAT[1][1]} nogi={{ wariant: w, tasma: t, buty: b, nagolennik: "#111111", skora: "#e0b48e" }} /><Text style={{ color: K.szary, fontSize: 10 }}>{w}</Text></View>))}
      </View>
    </Sekcja>
  </>);
}
// #52 spójność twarzy (s=twarze): portret 3D | twarz wektorowa 2D (zapas bez WebGL) z tych samych parametrów | 2D dawniej (z hasza nazwiska).
// Osoby realne (cechy z danych tekstowych) i generowane (DNA). --czekaj 20000 (rendery 3D w kolejce).
const OSOBY_TWARZY: { seed: string; wiek: number; kraj: string; rola: RolaOsoby }[] = [
  { seed: "Erling Haaland", wiek: 26, kraj: "Norwegia", rola: "zawodnik" }, { seed: "Luka Vrbančić", wiek: 21, kraj: "Chorwacja", rola: "zawodnik" },
  { seed: "Luka Modrić", wiek: 41, kraj: "Chorwacja", rola: "zawodnik" }, { seed: "Marc Cucurella", wiek: 28, kraj: "Hiszpania", rola: "zawodnik" },
  { seed: "Hörður Björgvin Magnússon", wiek: 33, kraj: "Islandia", rola: "zawodnik" }, { seed: "Mikael Ishak", wiek: 33, kraj: "Szwecja", rola: "zawodnik" },
  { seed: "Jakub Nowak", wiek: 19, kraj: "Polska", rola: "junior" }, { seed: "Kacper Wiśniewski", wiek: 27, kraj: "Polska", rola: "zawodnik" },
  { seed: "Marcin Krawczyk", wiek: 35, kraj: "Polska", rola: "zawodnik" }, { seed: "Henryk Sikora", wiek: 58, kraj: "Polska", rola: "trener" },
  { seed: "Grzegorz Grabowski", wiek: 47, kraj: "Polska", rola: "sztab" }, { seed: "Zbigniew Pawlak", wiek: 66, kraj: "Polska", rola: "prezes" },
  { seed: "Emmanuel Okafor", wiek: 24, kraj: "Nigeria", rola: "zawodnik" }, { seed: "João Silva", wiek: 29, kraj: "Brazylia", rola: "zawodnik" },
];
export function TwarzeSpojnosc({ osoby = OSOBY_TWARZY }: { osoby?: typeof OSOBY_TWARZY }) {
  const os = (window as unknown as { __osobyTwarzy?: typeof OSOBY_TWARZY }).__osobyTwarzy ?? osoby;
  return (
    <Sekcja tytul="Twarze: 3D | 2D teraz | 2D dawniej" ikona="🙂">
      {os.map((o) => {
        const dna = dnaOsoby(o.rola, o.seed);
        const dawne = { ...domyslneCechy(o.seed, o.kraj), skora: indeksSkoryOsoby({ seed: o.seed, dna, wiek: o.wiek, kraj: o.kraj, rola: o.rola }), wektor: true };
        return (
          <View key={o.seed} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <Twarz seed={o.seed} dna={dna} wiek={o.wiek} kraj={o.kraj} rola={o.rola} rozmiar={84} />
            <Twarz seed={o.seed} dna={dna} wiek={o.wiek} kraj={o.kraj} rola={o.rola} rozmiar={84} wektor />
            <Twarz seed={o.seed} dna={dna} wiek={o.wiek} kraj={o.kraj} rola={o.rola} rozmiar={84} wektor cechy={dawne} />
            <Text style={{ color: K.szary, fontSize: 10, flex: 1 }}>{o.seed}{"\n"}{o.wiek} l. · {o.kraj} · {o.rola}</Text>
          </View>
        );
      })}
    </Sekcja>
  );
}
function Katalog() {
  const sekcja = new URLSearchParams(location.search).get("s") ?? "wszystko";
  if (sekcja === "ladowanie") return <EkranLadowania tekst="Wczytywanie kariery…" />;
  if (sekcja === "zblizenia") return <ScrollView style={st.ekran}><Zblizenia /></ScrollView>;
  if (sekcja === "twarze") return <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 40 }}><TwarzeSpojnosc /></ScrollView>;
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
