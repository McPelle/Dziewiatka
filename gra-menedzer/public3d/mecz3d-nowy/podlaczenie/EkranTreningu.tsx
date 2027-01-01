// Ekran „Trening” w menu głównym gry: rzuty wolne, karne i rożne na boisku, karne i rzuty z 10 m w hali, karne i wolne na plaży, na nowym silniku. Ćwiczysz swoją drużyną z kariery, ale na jej kopii w pamięci:
// kariera i zapis zostają bez zmian, a kopia znika po wyjściu. Bez kariery ćwiczy drużyna z nowego świata gry (też tylko w pamięci).
// Bez three.js i bez silnika meczu w tym pliku; scenę i pobieranie kodu dostaje z zewnątrz (src/ui/mecz2/przelacznik.tsx, tworzy go narzedzia/wloz-do-gry.mjs).
import { useEffect, useState, type ComponentType } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SCIEZKA_DOMYSLNA } from "../../../src/data/sciezkaDomyslna";
import { oddajWatek, zbudujSwiatAsync } from "../../../src/engine/etapyAsync";
import { autoSklad } from "../../../src/engine/mecz";
import type { StanGry } from "../../../src/engine/types";
import { Herb } from "../../../src/ui/Herb";
import { KartaWyboru } from "../../../src/ui/ds/ekranyGry";
import { BelkaEkranu } from "../../../src/ui/ds/naglowki";
import { ligaFP } from "../../../src/engine/futsalPlaza/liga";
import { PowlokaPozioma } from "../../../src/ui/mecz3d/PowlokaPozioma";
import { K, st } from "../../../src/ui/styl";
import type { RodzajTreningu } from "../silnik/trening";

export interface ScenaTreningu { s: StanGry; klub: string; rywal: string; co?: RodzajTreningu; dysc?: Dysc; onKoniec?: () => void }
type Dysc = "11" | "futsal" | "plaza";
interface Druzyny { s: StanGry; klub: string; rywal: string }
const DYSC: [Dysc, string][] = [["11", "Boisko"], ["futsal", "Hala"], ["plaza", "Plaża"]];
const CWICZENIA: Record<Dysc, [RodzajTreningu, string, string, string][]> = {
  "11": [["wolny", "Rzuty wolne", "Mur i bramkarz. Z każdą próbą dalej i bardziej z boku.", "pilka"], ["karny", "Rzuty karne", "Jedenaście metrów, Ty i bramkarz.", "bramka"], ["rozny", "Rzuty rożne", "Dośrodkowania na zmianę z obu stron.", "flaga"]],
  futsal: [["karny", "Rzuty karne", "Sześć metrów, Ty i bramkarz.", "bramka"], ["przedluzony", "Rzuty z 10 metrów", "Drugi punkt karny, bez muru. W meczu od szóstego faulu.", "pilka"]],
  plaza: [["karny", "Rzuty karne", "Dziewięć metrów, Ty i bramkarz.", "bramka"], ["wolny", "Rzuty wolne", "Bez muru, piłka na kopczyku piasku.", "pilka"]],
};

/** Kopia kariery w kawałkach po ok. 8 ms, żeby ekran nie stawał. Samej kariery nie zmienia. */
export async function kopiaKariery(s: StanGry): Promise<StanGry> {
  const kop = <T,>(v: T): T => (v && typeof v === "object" ? (typeof structuredClone === "function" ? structuredClone(v) : JSON.parse(JSON.stringify(v)) as T) : v), w: Record<string, unknown> = {};
  let t = performance.now(); const oddech = async () => { if (performance.now() - t > 8) { await oddajWatek(); t = performance.now(); } };
  for (const [k, v] of Object.entries(s)) {
    if (v && typeof v === "object" && Object.keys(v).length > 60) { // długie listy i słowniki (zawodnicy, kluby, terminarz): wpis po wpisie
      const c: Record<string, unknown> | unknown[] = Array.isArray(v) ? new Array(v.length) : {}; for (const i of Object.keys(v)) { (c as Record<string, unknown>)[i] = kop((v as unknown as Record<string, unknown>)[i]); await oddech(); } w[k] = c;
    } else w[k] = kop(v); await oddech();
  }
  return w as unknown as StanGry;
}

/** Kto ćwiczy i kto stoi w bramce: klub gracza i następny klub z jego ligi. */
export async function druzynyTreningu(kariera?: StanGry | null): Promise<Druzyny> {
  const ja = kariera?.kluby[kariera.mojKlub] ? kariera.mojKlub : null, s = ja ? await kopiaKariery(kariera!) : await zbudujSwiatAsync("Trener", SCIEZKA_DOMYSLNA), klub = ja ?? s.ligi[0].kluby[0], L = s.ligi.find((l) => l.kluby.includes(klub)) ?? s.ligi[0];
  s.mojKlub = klub; if ((s.taktyka.sklad ?? []).filter((id) => s.zawodnicy[id]).length < 11) s.taktyka.sklad = autoSklad(s, klub, s.taktyka.formacja);
  return { s, klub, rywal: L.kluby[(L.kluby.indexOf(klub) + 1) % L.kluby.length] };
}

export function EkranTreningu({ Scena, pobierz, kariera, onWstecz }: { Scena: ComponentType<ScenaTreningu>; pobierz?: () => Promise<unknown>; kariera?: StanGry | null; onWstecz: () => void }) {
  const [d, setD] = useState<Druzyny | null>(null), [dysc, setDysc] = useState<Dysc>("11"), [co, setCo] = useState<RodzajTreningu | null>(null), [blad, setBlad] = useState("");
  useEffect(() => { let zyje = true; pobierz?.().catch(() => { if (zyje) setBlad("Nie udało się pobrać treningu. Sprawdź internet i wejdź jeszcze raz."); }); druzynyTreningu(kariera).then((x) => { if (zyje) setD(x); }, () => { if (zyje) setBlad("Nie udało się przygotować treningu. Wejdź jeszcze raz."); }); return () => { zyje = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** hala i plaża: czy klub gracza ma tam drużynę; bez niej ćwiczy pierwsza drużyna ligi */ const mala = dysc !== "11" && d ? ligaFP(d.s, dysc === "futsal" ? "fEkstra" : "pEkstra", d.s.sezon, undefined).druzyny : null, moja = mala?.find((q) => q.nazwa === d?.s.kluby[d.klub]?.nazwa) ?? mala?.[0];
  const druzyna = (id: string, rola: string) => { const k = d?.s.kluby[id]; return k ? <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}><Herb klub={k} rozmiar={34} /><View style={{ flex: 1, minWidth: 0 }}><Text style={st.maly}>{rola}</Text><Text numberOfLines={2} style={[st.tekst, { fontSize: 13.5, fontWeight: "800" }]}>{k.nazwa}</Text></View></View> : null; };
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo }} testID="ekran-treningu">
      <BelkaEkranu tytul="Trening" ikona="🥅" podtytul="Stałe fragmenty gry. Bez wpływu na karierę." onWstecz={onWstecz} />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }}>
        <View accessibilityRole="tablist" accessibilityLabel="Gdzie ćwiczysz" style={{ flexDirection: "row", gap: 8, marginHorizontal: 12, marginTop: 12 }}>{DYSC.map(([k, t]) => <Pressable key={k} testID={`trening-dysc-${k}`} accessibilityRole="tab" accessibilityState={{ selected: dysc === k }} onPress={() => setDysc(k)} style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: dysc === k ? K.akcent : K.karta2 }}><Text style={[st.tekst, { fontWeight: "800", fontSize: 14, color: dysc === k ? K.naZlocie : K.tekst }]}>{t}</Text></Pressable>)}</View>
        <View style={[st.karta, { flexDirection: "row", gap: 12, alignItems: "center", minHeight: 62 }]}>{moja ? <Text style={[st.tekst, { flex: 1 }]}><Text style={st.maly}>Ćwiczy </Text>{moja.nazwa}</Text> : d ? <>{druzyna(d.klub, "Ćwiczy")}{druzyna(d.rywal, "Broni")}</> : <><ActivityIndicator color={K.akcent} /><Text style={st.maly}>Przygotowuję drużyny…</Text></>}</View>
        {CWICZENIA[dysc].map(([id, tytul, podtytul, ikona], i) => <KartaWyboru key={`${dysc}${id}`} indeks={i} ikona={ikona} tytul={tytul} podtytul={podtytul} etykieta={tytul} akcja="Ćwicz" onPress={() => setCo(id)} />)}
        {blad ? <Text accessibilityRole="alert" style={[st.tekst, { color: "#ff9d8a", textAlign: "center", margin: 16 }]}>{blad}</Text> : <Text style={[st.maly, { textAlign: "center", margin: 16 }]}>Ćwiczenie zmienisz też na boisku, na pasku u góry.</Text>}
      </ScrollView>
      {co && d && !blad ? <Modal visible animationType="fade" onRequestClose={() => setCo(null)}><PowlokaPozioma><Scena s={d.s} klub={d.klub} rywal={d.rywal} co={co} dysc={dysc} onKoniec={() => setCo(null)} /></PowlokaPozioma></Modal> : null}
    </View>
  );
}
