// Zakładka „Gospodarze” w Świecie reprezentacji: kto organizuje turnieje (MŚ, EURO, turnieje kontynentalne, młodzieżowe,
// kobiece, igrzyska, finały pucharów europejskich) w najbliższych latach. Edycje przed ogłoszeniem — tylko termin decyzji.
// Dane: engine/gospodarzeTurniejow (prawdziwi gospodarze tam, gdzie znani; dalej wybór federacji w świecie gry).
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { dataGry } from "../../engine/extranet";
import { CYKL, edycjeGospodarzy, ogloszona, opisGospodarzy } from "../../engine/gospodarzeTurniejow/stan";
import type { Decyzja } from "../../engine/gospodarzeTurniejow/typy";
import { dataSlownie, nazwaKraju, nazwaRz } from "../../engine/generatorSwiataReprezentacji";
import { K, st } from "../styl";
import { M } from "../motyw";
import { FlagaKraju } from "./FlagaKraju";
import { LogoEdycji } from "./NaszywkiMeczuR";
import { logoCyklu } from "../../engine/naszywkiReprezentacji";
import { odm } from "../../engine/losuj";

type Filtr = "wszystkie" | "seniorzy" | "mlodziez" | "kobiety" | "kluby" | "polska";
const FILTRY: [Filtr, string][] = [["wszystkie", "Wszystkie"], ["seniorzy", "Seniorzy"], ["mlodziez", "Młodzież"], ["kobiety", "Kobiety"], ["kluby", "Kluby"], ["polska", "Z Polską"]];
const ORG = ["FIFA", "MKOl", "UEFA", "CONMEBOL", "CONCACAF", "CAF", "AFC", "OFC"];
const MLODZ = /U-\d\d|Sub-|Preol|igrzysk/i;
const KLUBY = new Set(["kms", "kmsk", "spuefa", "flm", "fle", "flk"]);
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function rodzaj(d: Decyzja): Filtr {
  const def = CYKL[d.k];
  if (KLUBY.has(d.k)) return "kluby";
  if (/kobiet/i.test(def?.nazwa ?? "") || d.k.endsWith("k")) return "kobiety";
  if (MLODZ.test(def?.nazwa ?? "") || d.k === "io") return "mlodziez";
  return "seniorzy";
}
const nazwaEdycji = (d: Decyzja) => (d.k === "lnf" ? "Liga Narodów UEFA — turniej finałowy" : CYKL[d.k]?.nazwa ?? d.k);

function Chip({ t, aktywny, onPress }: { t: string; aktywny: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[st.chip, { marginRight: 6, marginBottom: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: K.linia, backgroundColor: K.karta2 }, aktywny && st.chipAktywny]}>
    <Text style={[{ color: K.tekst, fontSize: 13, fontWeight: "700" }, aktywny && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}

export function GospodarzeTurniejow({ s }: { s: StanGry }) {
  const [filtr, setFiltr] = useState<Filtr>("seniorzy");
  const [org, setOrg] = useState<string | null>(null);
  const [otw, setOtw] = useState<string | null>(null);
  const dzis = isoD(dataGry(s)); const rok = Number(dzis.slice(0, 4));
  const lista = useMemo(() => edycjeGospodarzy(s, rok, rok + 12), [s, rok]);
  const widoczne = lista.filter((d) => {
    const def = CYKL[d.k]; const o = d.k === "lnf" ? "UEFA" : def?.org;
    if (org && o !== org) return false;
    if (filtr === "wszystkie") return true;
    if (filtr === "polska") return ogloszona(d, dzis) && d.kraje.includes("POL");
    return rodzaj(d) === filtr;
  });
  const lata = [...new Set(widoczne.map((d) => d.rok))].sort((a, b) => a - b);

  return <View style={st.karta}>
    <View style={[st.wiersz, { gap: 8, marginBottom: 6 }]}><Text style={st.naglowek}>🏟 Gospodarze turniejów</Text></View>
    <Text style={[st.maly, { marginBottom: 6 }]}>Kto organizuje turnieje w najbliższych latach. Federacje wybierają gospodarzy z wyprzedzeniem: MŚ ok. 7 lat, EURO ok. 5 lat, turnieje młodzieżowe 1–3 lata przed startem.</Text>
    <View style={[st.wiersz, { flexWrap: "wrap" }]}>{FILTRY.map(([k, t]) => <Chip key={k} t={t} aktywny={filtr === k} onPress={() => setFiltr(k)} />)}</View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <Chip t="Każda federacja" aktywny={!org} onPress={() => setOrg(null)} />
      {ORG.map((o) => <Chip key={o} t={o} aktywny={org === o} onPress={() => setOrg(o)} />)}
    </ScrollView>
    {lata.length ? lata.map((r) => <View key={r} style={{ marginTop: 8 }}>
      <Text style={[st.tekst, { fontWeight: "900", fontSize: 15 }]}>{r}</Text>
      {widoczne.filter((d) => d.rok === r).map((d) => {
        const kl = `${d.k}|${d.rok}`; const zn = ogloszona(d, dzis) && d.kraje.length > 0; const pl = zn && d.kraje.includes("POL");
        return <Pressable key={kl} onPress={() => setOtw(otw === kl ? null : kl)} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia, minHeight: 44 }}>
          <Text style={[st.tekst, { fontSize: 13.5, fontWeight: pl ? "900" : "600", color: pl ? M.akcent : K.tekst }]}>{nazwaEdycji(d)} {d.rok}</Text>
          {zn ? <View style={[st.wiersz, { gap: 6, flexWrap: "wrap", marginTop: 2 }]}>
            {[...d.kraje, ...(d.otw ?? [])].map((k) => <View key={k} style={[st.wiersz, { gap: 4 }]}><FlagaKraju kraj={nazwaRz(k)} kod={k} wys={12} /><Text style={[st.maly, { fontSize: 12.5 }]}>{nazwaKraju(k)}</Text></View>)}
            {d.miasto ? <Text style={[st.maly, { fontSize: 12.5 }]}>· {d.miasto}</Text> : null}
          </View> : <Text style={[st.maly, { fontSize: 12, color: K.szary }]}>{d.kand?.length && d.data > dzis ? `Kandydaci: ${d.kand.join("; ")} · ` : ""}wybór gospodarza: {dataSlownie(d.data)}</Text>}
          {zn && otw === kl ? <View style={{ marginTop: 4 }}>
            {logoCyklu(d.k, d.rok, d.kraje) ? <View style={{ alignItems: "center", marginVertical: 4 }}><LogoEdycji o={logoCyklu(d.k, d.rok, d.kraje)} wys={96} /></View> : null}
            <Text style={[st.maly, { fontSize: 12 }]}>Decyzja: {dataSlownie(d.data)} · {opisGospodarzy(d)}</Text>
            {d.kand?.length ? <Text style={[st.maly, { fontSize: 12 }]}>Inne kandydatury: {d.kand.join("; ")}</Text> : null}
            {d.auto === "wszyscy" && !CYKL[d.k]?.jeden && d.k !== "lnf" ? <Text style={[st.maly, { fontSize: 12 }]}>Gospodarze mają awans z urzędu.</Text> : null}
            {d.auto === "max2" ? <Text style={[st.maly, { fontSize: 12 }]}>Awans z urzędu najwyżej dla dwóch gospodarzy.</Text> : null}
            {d.auto === "brak" && !CYKL[d.k]?.jeden && d.k !== "lnf" ? <Text style={[st.maly, { fontSize: 12 }]}>Gospodarze bez zagwarantowanego udziału.</Text> : null}
            {d.uw ? <Text style={[st.maly, { fontSize: 12 }]}>{d.uw}</Text> : null}
            {d.st.slice(0, 16).map((x, i) => <Text key={i} style={[st.maly, { fontSize: 11.5 }]}>🏟 {x[0]}{x[1] ? `, ${x[1]}` : ""} — {odm(x[2], "miejsce", "miejsca", "miejsc")}</Text>)}
          </View> : null}
        </Pressable>;
      })}
    </View>) : <Text style={[st.maly, { marginTop: 8 }]}>Brak turniejów w tym wyborze.</Text>}
  </View>;
}
