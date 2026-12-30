// Łatka 1.10 — widok trybun klubu (oba tryby: kariera menedżera i kariera zawodnika — ten sam komponent, ten sam stan):
// oprawy kibiców (skala, hasło, gniazdowy — osoba świata), atmosfera ostatniego meczu, wędrująca oprawa „Do boju Polsko”
// z historią trasy. Tylko odczyt stanu silnika (engine/trybunyKibicow).
import { Text, View } from "react-native";
import { historiaWedrujacej, liczbaProjektow, zapewnijTrybuny, HASLO_WEDRUJACEJ } from "../engine/trybunyKibicow";
import { NAZWA_KATEGORII } from "../engine/kibiceRelacje";
import type { Klub, StanGry } from "../engine/types";
import { K, st } from "./styl";
import { liczba } from "./format";
import { dopKlubu, zKlubem } from "../engine/odmiana";

const PRZEZ: Record<string, string> = { start: "start trasy", zgoda: "przez zgodę", uklad: "przez układ", sojusz: "przez sojusz", powrot: "powrót" };
const kolejkaTxt = (sezon: number, kolejka: number) => `${sezon}/${String((sezon + 1) % 100).padStart(2, "0")}, kol. ${kolejka + 1}`;

export function TrybunyKibicow({ s, klub }: { s: StanGry; klub: Klub }) {
  const T = zapewnijTrybuny(s);
  const oprawy = T.oprawy.filter((o) => o.klub === klub.nazwa).slice(0, 6);
  const om = T.ostatniMecz && (T.ostatniMecz.dom === klub.nazwa || T.ostatniMecz.gosc === klub.nazwa) ? T.ostatniMecz : undefined;
  const trasa = historiaWedrujacej(s);
  const w = s.wedrujacaOprawa;
  return (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 14 }]}>
      <Text style={st.naglowek}>🎆 Oprawy i atmosfera</Text>
      {om ? (
        <View style={{ marginTop: 4 }}>
          <Text style={st.maly}>Ostatni mecz: {om.dom} — {om.gosc} ({kolejkaTxt(om.sezon, om.kolejka)}) · {NAZWA_KATEGORII[om.kategoria]}</Text>
          <Text style={st.maly}>👥 {liczba(om.widzowie)} widzów{om.gosci ? `, w tym ${liczba(om.gosci)} gości` : ""} · atmosfera {Math.round(om.atmosfera)}/100</Text>
          {om.wsparcie.length ? <Text style={st.maly}>🤝 Wsparcie zgód w sektorze gości: {om.wsparcie.join(", ")}</Text> : null}
          {om.sojusz?.length ? <Text style={st.maly}>🤝 Mecz sojuszu — także kibice: {om.sojusz.join(", ")}</Text> : null}
          <Text style={[st.maly, { color: om.incydenty ? K.czerwony : K.zielony }]}>{om.incydenty ? `🚨 Zdarzenia na trybunach: ${om.incydenty}${om.kary ? ` · kary i rachunki: ${liczba(om.kary)} zł` : ""}` : "✅ Bez incydentów na trybunach."}</Text>
        </View>
      ) : null}
      {oprawy.length ? oprawy.map((o, i) => (
        <View key={i} style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 4 }}>
          <Text style={[st.tekst, { fontSize: 13 }]}>{o.wedrujaca ? "🇵🇱" : o.pirotechnika ? "🔥" : "🎨"} {o.haslo ? `„${o.haslo}”` : "sam obraz"} — {o.rodzaj} · skala: {o.skala}</Text>
          <Text style={[st.maly, { fontSize: 11 }]}>{kolejkaTxt(o.sezon, o.kolejka)} · {o.sektor === "gospodarzy" ? "u siebie" : "na wyjeździe"} {zKlubem(o.rywal)}{o.gniazdowy ? ` · gniazdowy: ${o.gniazdowy}` : ""}{o.pirotechnika ? " · pirotechnika = kara" : ""}</Text>
        </View>
      )) : <Text style={[st.maly, { marginTop: 4 }]}>Kibice tego klubu nie pokazali jeszcze oprawy w meczach, które śledzisz.</Text>}
      <Text style={[st.maly, { marginTop: 6 }]}>Każda oprawa w grze jest inna — dotąd {liczba(liczbaProjektow(s))} niepowtarzalnych projektów na wszystkich stadionach.</Text>

      <Text style={[st.naglowek, { marginTop: 12 }]}>🇵🇱 Wędrująca oprawa „{HASLO_WEDRUJACEJ}”</Text>
      {w && w.wersja === 2 ? (
        <>
          <Text style={st.maly}>Teraz: kibice {dopKlubu(w.klub)}{w.pokazana ? " (już pokazana — wkrótce przekażą ją dalej)" : " (czeka na mecz u siebie)"} · przystanków: {w.trasa.length}</Text>
          <Text style={[st.maly, { fontSize: 11 }]}>Biało-czerwona sektorówka w fale z sercem splecionym z szalików klubów, które ją sobie przekazały — każdy przystanek dokłada swój szalik. Przechodzi z rąk do rąk przez zgody i układy.</Text>
          {trasa.slice(0, 12).map((p, i) => (
            <Text key={i} style={[st.maly, { fontSize: 11, color: p.klub === klub.nazwa ? K.zielony : K.tekst }]}>
              {trasa.length - i}. {p.klub} — {kolejkaTxt(p.sezon, p.kolejka)}, {PRZEZ[p.przez] ?? p.przez}{p.od ? ` (od: ${p.od})` : ""}{p.pokaz ? ` · pokazana w meczu ${zKlubem(p.pokaz.rywal)}, ${liczba(p.pokaz.widzowie)} widzów` : ""}
            </Text>
          ))}
        </>
      ) : <Text style={st.maly}>Oprawa jeszcze nie wyruszyła w trasę.</Text>}
    </View>
  );
}
