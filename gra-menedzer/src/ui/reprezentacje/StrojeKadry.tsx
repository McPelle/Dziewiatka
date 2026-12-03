// Zakładki ekranu reprezentacji: „Stroje” (komplety 3D zawodnika i bramkarza z generatora strojów — ten sam co dla klubów,
// herb kadry, bez reklam, odznaki rozgrywek na rękawie; historia strojów), „Sztab” (biogramy, dane i rekordy kadry)
// i „Regulaminy” (zasady UEFA/FIFA ze źródłami). Dane: engine/generatorReprezentacji (stroje.ts, sztabOsoby.ts, regulaminy.ts).
import { useState } from "react";
import { Linking, Pressable, ScrollView, Text, View } from "react-native";
import { HISTORIA_STROJOW, KADRY, NASTEPNY_CYKL, REGULAMINY, STROJE_KADR, TRZECI_2026, herbKadryUri, kompletNaMecz, strojeKadry, sztabKadry, wiekOsoby, type Kat, type KompletR } from "../../engine/generatorReprezentacji";
import { naszywkiDlaRozgrywek } from "../../engine/generatorNaszywek";
import type { StanGry } from "../../engine/types";
import { naszywkiProjektu } from "../naszywkiObraz";
import { StrojSvg } from "../StrojSvg";
import { IkonaLubEmoji } from "../Ikona";
import { K, st } from "../styl";
import { M } from "../motyw";

const PEWNOSC: Record<string, string> = { V: "potwierdzone", V2: "potwierdzone pośrednio", NV: "niepotwierdzone", brak: "brak danych — komplet zastępczy" };
type Odznaka = "towarzyski" | "ligaNarodow" | "eliminacjeME" | "eliminacjeMS";
const ODZNAKI: [Odznaka, string][] = [["towarzyski", "towarzyski"], ["ligaNarodow", "Liga Narodów"], ["eliminacjeME", "el. EURO"], ["eliminacjeMS", "el. MŚ"]];

function Link({ u }: { u: string }) {
  return <Pressable onPress={() => { void Linking.openURL(u); }} style={{ minHeight: 28, justifyContent: "center" }}><Text numberOfLines={1} style={[st.maly, { fontSize: 11.5, color: M.akcent, textDecorationLine: "underline" }]}>{u.replace(/^https?:\/\/(www\.)?/, "")}</Text></Pressable>;
}
function Naglowek({ ikona, t }: { ikona: string; t: string }) {
  return <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}><IkonaLubEmoji znak={ikona} rozmiar={18} /><Text style={st.naglowek}>{t}</Text></View>;
}

export function ZakladkaStroje({ s, kat }: { s: StanGry; kat: Kat }) {
  const [odz, setOdz] = useState<Odznaka>("eliminacjeME");
  const [tyl, setTyl] = useState(false);
  const [rywal, setRywal] = useState("Szwecja");
  const herb = herbKadryUri();
  const nm = naszywkiDlaRozgrywek(s, { rodzaj: "reprezentacja", repr: odz, nazwa: "Mecz reprezentacji", poziom: 0, organizator: odz === "eliminacjeMS" ? "FIFA" : "UEFA", sezon: s.sezon }, s.mojKlub);
  const naszywki = naszywkiProjektu(nm);
  const komplety = strojeKadry(kat); const info = STROJE_KADR[kat];
  const wybor = kompletNaMecz(kat, rywal, true), wyborW = kompletNaMecz(kat, rywal, false);
  const karta = (k: KompletR) => <View key={k.id} style={{ width: 168, marginRight: 10, marginBottom: 10 }}>
    <StrojSvg kit={{ baza: k.baza, dodatek: k.dodatek, wzor: k.wzor, spodenki: k.spodenki, getry: k.getry }} szer={150} bramkarz={k.bramkarz} herb={herb} naszywki={naszywki} numer={k.bramkarz ? 1 : 9} tyl={tyl} nazwisko={tyl ? "POLSKA" : undefined} />
    <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "800" }]}>{k.nazwa}</Text>
    <Text style={[st.maly, { fontSize: 11.5, color: k.pewnosc === "V" ? K.zielony : k.pewnosc === "brak" ? K.czerwony : K.szary }]}>{PEWNOSC[k.pewnosc]}</Text>
  </View>;
  return <>
    <View style={st.karta}>
      <Naglowek ikona="👕" t={`${KADRY[kat].nazwa} — stroje 2026`} />
      <Text style={st.maly}>{info.uwaga}</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 8 }]}>
        {ODZNAKI.map(([k, t]) => <Pressable key={k} onPress={() => setOdz(k)} style={[st.chip, { paddingHorizontal: 10 }, odz === k && st.chipAktywny]}><Text style={[{ color: K.tekst, fontSize: 12.5 }, odz === k && st.chipTekstAktywny]}>{t}</Text></Pressable>)}
        <Pressable onPress={() => setTyl((x) => !x)} style={[st.chip, { paddingHorizontal: 10 }]}><Text style={{ color: K.tekst, fontSize: 12.5 }}>{tyl ? "przód" : "tył"}</Text></Pressable>
      </View>
      <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>{nm.brak ?? "Na prawym rękawie odznaka rozgrywek; reklam sponsorów na strojach reprezentacji nie ma (UEFA Equipment Regulations)."}</Text>
      <Text style={[st.naglowek, { marginTop: 10 }]}>Zawodnicy z pola</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{komplety.filter((k) => !k.bramkarz).map(karta)}</ScrollView>
      <Text style={st.maly}>{TRZECI_2026.uwaga}</Text>
      <Text style={[st.naglowek, { marginTop: 10 }]}>Bramkarze</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{komplety.filter((k) => k.bramkarz).map(karta)}</ScrollView>
    </View>
    <View style={st.karta}>
      <Naglowek ikona="🔎" t="Szczegóły kompletów" />
      {komplety.map((k) => <View key={k.id} style={{ marginBottom: 10 }}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{k.nazwa} · {k.sezon}</Text>
        <Text style={[st.maly, { fontSize: 12.5 }]}>Koszulka: {k.koszulka}. Kołnierz: {k.kolnierz}. Mankiety: {k.mankiety}. Numery: {k.numery}. {k.detale}.</Text>
        {k.ograniczenia && <Text style={[st.maly, { fontSize: 12 }]}>W grze: {k.ograniczenia}.</Text>}
        <Text style={[st.maly, { fontSize: 12 }]}>Producent: {k.producent} · pewność: {PEWNOSC[k.pewnosc]}</Text>
        {k.zrodla.map((u) => <Link key={u} u={u} />)}
      </View>)}
      <Text style={[st.maly, { fontSize: 12.5 }]}>{NASTEPNY_CYKL.uwaga}</Text>
      {info.zrodla.map((u) => <Link key={u} u={u} />)}
    </View>
    <View style={st.karta}>
      <Naglowek ikona="⚖️" t="Dobór kompletu na mecz (kontrast z rywalem)" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>{["Szwecja", "Niemcy", "Anglia", "Szwajcaria", "Dania", "Austria", "Chorwacja", "Portugalia", "Hiszpania"].map((n) => <Pressable key={n} onPress={() => setRywal(n)} style={[st.chip, { marginRight: 6, paddingHorizontal: 10 }, rywal === n && st.chipAktywny]}><Text style={[{ color: K.tekst, fontSize: 12.5 }, rywal === n && st.chipTekstAktywny]}>{n}</Text></Pressable>)}</ScrollView>
      <Text style={[st.maly, { fontSize: 12.5, marginTop: 6 }]}>U siebie: {wybor.powod} Bramkarz: {wybor.bramkarz.nazwa}.</Text>
      <Text style={[st.maly, { fontSize: 12.5 }]}>Na wyjeździe: {wyborW.powod} Bramkarz: {wyborW.bramkarz.nazwa}.</Text>
    </View>
    <View style={st.karta}>
      <Naglowek ikona="📜" t="Historia strojów" />
      {HISTORIA_STROJOW.map((h) => <View key={h.rok} style={{ marginBottom: 10 }}>
        <View style={[st.wiersz, { gap: 8 }]}>
          <StrojSvg kit={h.dom} szer={64} plaski />{h.wyj && <StrojSvg kit={h.wyj} szer={64} plaski />}
          <View style={{ flex: 1 }}><Text style={[st.tekst, { fontWeight: "800" }]}>{h.rok} — {h.okazja}</Text><Text style={[st.maly, { fontSize: 12 }]}>{h.opis} Producent: {h.producent}.</Text></View>
        </View>
      </View>)}
      {HISTORIA_STROJOW[0].zrodla.map((u) => <Link key={u} u={u} />)}
    </View>
  </>;
}

/** Dane kadry A (rekordy i historia — pl.wikipedia, stan po meczu ze Szwecją 17.11.2026). */
const DANE_A: [string, string][] = [
  ["Przydomki", "Biało-czerwoni, Orły"], ["Pierwszy mecz", "Węgry – Polska 1:0 (Budapeszt, 18.12.1921)"], ["Najwyższe zwycięstwo", "Polska – San Marino 10:0 (Kielce, 1.04.2009)"],
  ["Najwyższa porażka", "Dania – Polska 8:0 (Kopenhaga, 26.06.1948)"], ["Najwięcej występów", "Robert Lewandowski — 172; Piotr Zieliński 112, Jakub Błaszczykowski 109, Kamil Glik 103, Michał Żewłakow 102"],
  ["Najwięcej bramek", "Robert Lewandowski — 92; Włodzimierz Lubański 48, Grzegorz Lato 45, Kazimierz Deyna 41, Ernest Pol 39"], ["Kapitan", "Robert Lewandowski (wyznaczony przez Jana Urbana w sierpniu 2025)"],
  ["Największe sukcesy", "MŚ: 3. miejsce 1974 i 1982; igrzyska olimpijskie: złoto 1972, srebro 1976 i 1992; EURO: ćwierćfinał 2016"],
  ["MŚ 2026", "Bez awansu — porażka 2:3 ze Szwecją w finale baraży (Solna, 31.03.2026)"], ["Dostawcy strojów", "Polsport (do 1974), Adidas (1974–1992), … Puma (2001–2008), Nike (2009–2026), od 2027 nowy dostawca"],
];
const ZR_A = "https://pl.wikipedia.org/wiki/Reprezentacja_Polski_w_pi%C5%82ce_no%C5%BCnej_m%C4%99%C5%BCczyzn";

export function ZakladkaSztab({ kat, dzis }: { kat: Kat; dzis: string }) {
  const sz = sztabKadry(kat);
  return <>
    <View style={st.karta}>
      <Naglowek ikona="🧑‍💼" t={`Sztab — ${KADRY[kat].pelna}`} />
      {sz.map((c, i) => <View key={i} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
        <Text style={[st.tekst, { fontSize: 14 }]}><Text style={{ fontWeight: "800" }}>{c.nazwa}</Text> — {c.funkcja}</Text>
        {c.bio ? <>
          <Text style={[st.maly, { fontSize: 12 }]}>ur. {c.bio.ur.split("-").reverse().join(".")} w miejscowości {c.bio.miejsce} ({wiekOsoby(c.bio.ur, dzis)} l.)</Text>
          {c.bio.zawodnik.length > 0 && <Text style={[st.maly, { fontSize: 12 }]}>Kariera zawodnicza: {c.bio.zawodnik.map(([l, k]) => `${k} (${l})`).join(", ")}{c.bio.reprezentacja?.length ? ` · reprezentacja: ${c.bio.reprezentacja.map(([l, k]) => `${k} ${l}`).join(", ")}` : ""}</Text>}
          {c.bio.trener.length > 0 && <Text style={[st.maly, { fontSize: 12 }]}>Kariera trenerska: {c.bio.trener.map(([l, k]) => `${k} (${l})`).join(", ")}</Text>}
          <Link u={c.bio.wiki} />
        </> : <Text style={[st.maly, { fontSize: 12 }]}>Brak publicznego biogramu — funkcja wg strony PZPN.</Text>}
      </View>)}
      {sz[0] && <Link u={sz[0].zrodlo} />}
    </View>
    {kat === "A" && <View style={st.karta}>
      <Naglowek ikona="🏅" t="Kadra A — historia i rekordy" />
      {DANE_A.map(([a, b]) => <Text key={a} style={[st.maly, { fontSize: 12.5, paddingVertical: 2 }]}><Text style={{ fontWeight: "800", color: K.tekst }}>{a}:</Text> {b}</Text>)}
      <Link u={ZR_A} />
    </View>}
  </>;
}

export function ZakladkaRegulaminy() {
  return <>{REGULAMINY.map((r) => <View key={r.id} style={st.karta}>
    <Naglowek ikona="📘" t={`${r.nazwa} (${r.organizator})`} />
    {r.zasady.map((z, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, paddingVertical: 1 }]}>• {z}</Text>)}
    {r.uproszczenie && <Text style={[st.maly, { fontSize: 12, marginTop: 4 }]}>W grze: {r.uproszczenie}</Text>}
    <Text style={[st.maly, { fontSize: 11.5, marginTop: 4 }]}>Pewność: {PEWNOSC[r.pewnosc]}</Text>
    {r.zrodla.map((u) => <Link key={u} u={u} />)}
  </View>)}</>;
}
