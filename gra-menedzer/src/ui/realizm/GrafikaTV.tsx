// Grafika transmisji na obrazie meczu wg szczebla (engine/realizmMeczu/grafikaTV): belka wyniku, plansza składów,
// karta oprawy meczu. Własny wygląd gry — bez logotypów rozgrywek i bez nazw prawdziwych stacji.
import { Text, View } from "react-native";
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { planszaSkladu, zegarBelki, type ProfilGrafikiTV } from "../../engine/realizmMeczu/grafikaTV";
import type { OprawaSzczebla } from "../../engine/realizmMeczu/typy";
import { HerbTV } from "../transmisja/HerbTV"; // herb na grafice TV — zawsze bez tła
import { barwyKlubu } from "../../data/barwy";
import { K, st, CZCIONKA, web } from "../styl";
import { BelkaRozgrywek } from "./OprawaTV";
import type { OprawaRozgrywek } from "../../engine/realizmMeczu/oprawaRozgrywek";
import { etykietaFormacji } from "../../engine/generatorTaktyki/formacje";
import { useTrwaPrzedmecz } from "../mecz3d/przedmecz/flaga"; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)

const skr = (n?: string) => (n ?? "").replace(/^(KS|MKS|GKS|LKS|TS|ŁKS|RKS|UKS|GLKS|MLKS|KP|AKS|SKS|OKS|CKS|MZKS|ZKS)\s+/i, "").slice(0, 3).toUpperCase();

/** Belka wyniku w lewym górnym rogu obrazu (nie ma jej w radiu / relacji tekstowej). */
export function BelkaTV({ s, m, prof, wynik, opr }: { s: StanGry; m: MeczLive; prof: ProfilGrafikiTV; /** wynik do pokazania (gol odsłaniany dopiero po wpadnięciu piłki w 3D) */ wynik?: [number, number]; /** oprawa rozgrywek meczu (engine/realizmMeczu/oprawaRozgrywek) — belka w stylu ligi/pucharu/UEFA */ opr?: OprawaRozgrywek }) {
  const cisza = useTrwaPrzedmecz(); if (cisza) return null; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
  if (opr) return <BelkaRozgrywek s={s} m={m} o={opr} wynik={wynik} />;
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  if (prof.poziom === "brak") return null;
  if (prof.poziom === "amatorska") return (
    <View pointerEvents="none" style={{ position: "absolute", top: 8, alignSelf: "center", flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: prof.akcent, marginRight: 5 }} />
      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "800", fontFamily: CZCIONKA }}>REC · nagranie z trybuny</Text>
    </View>);
  const [bd] = barwyKlubu(kd?.nazwa ?? ""), [bg] = barwyKlubu(kg?.nazwa ?? "");
  const pelna = prof.poziom === "pelna";
  return (
    <View pointerEvents="none" style={[{ position: "absolute", top: 8, alignSelf: "center", flexDirection: "row", alignItems: "stretch", borderRadius: pelna ? 3 : 2, overflow: "hidden", opacity: 0.95 }, web({ boxShadow: "0 2px 8px rgba(0,0,0,0.5)" })]}>
      {pelna && <View style={{ width: 4, backgroundColor: prof.akcent }} />}
      <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: prof.tlo, paddingHorizontal: 5, gap: 4 }}>
        <View style={{ width: 3, height: 14, backgroundColor: bd }} />
        {prof.herby && kd && <HerbTV klub={kd} rozmiar={14} />}
        <Text style={{ color: prof.tekst, fontSize: 11, fontWeight: "900", letterSpacing: 0.5, fontFamily: CZCIONKA }}>{skr(kd?.skrot ?? kd?.nazwa)}</Text>
      </View>
      <View style={{ backgroundColor: pelna ? "#ffffff" : prof.akcent, paddingHorizontal: 6, justifyContent: "center" }}>
        <Text style={{ color: pelna ? "#0d1624" : "#fff", fontSize: 12, fontWeight: "900", fontFamily: CZCIONKA }}>{wynik ? wynik[0] : m.gd} – {wynik ? wynik[1] : m.gg}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: prof.tlo, paddingHorizontal: 5, gap: 4 }}>
        <Text style={{ color: prof.tekst, fontSize: 11, fontWeight: "900", letterSpacing: 0.5, fontFamily: CZCIONKA }}>{skr(kg?.skrot ?? kg?.nazwa)}</Text>
        {prof.herby && kg && <HerbTV klub={kg} rozmiar={14} />}
        <View style={{ width: 3, height: 14, backgroundColor: bg }} />
      </View>
      {prof.zegar && <View style={{ backgroundColor: pelna ? prof.akcent : "#333", paddingHorizontal: 6, justifyContent: "center" }}>
        <Text style={{ color: pelna ? "#0d1624" : "#fff", fontSize: 10.5, fontWeight: "900", fontFamily: CZCIONKA }}>{zegarBelki(m)}</Text>
      </View>}
      {prof.poziom === "stream" && <View style={{ backgroundColor: "#e8483b", paddingHorizontal: 4, justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900" }}>LIVE</Text></View>}
    </View>
  );
}

/** Plansza składów przed pierwszym gwizdkiem (jak w telewizji) — przy streamie skromniej. */
export function PlanszaSkladow({ s, m, prof }: { s: StanGry; m: MeczLive; prof: ProfilGrafikiTV }) {
  if (!prof.planszaSkladow) return null;
  const pl = [planszaSkladu(s, m, "dom"), planszaSkladu(s, m, "gosc")];
  return (
    <View style={[{ backgroundColor: prof.tlo, borderRadius: 8, padding: 8, marginTop: 8, borderLeftWidth: 4, borderLeftColor: prof.akcent }]}>
      <Text style={{ color: prof.akcent, fontWeight: "900", fontSize: 11, letterSpacing: 1, marginBottom: 4, fontFamily: CZCIONKA }}>SKŁADY{prof.stacja ? ` · ${prof.stacja.toUpperCase()}` : ""}</Text>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {pl.map((p, j) => (
          <View key={j} style={{ flex: 1 }}>
            <Text style={{ color: prof.tekst, fontWeight: "900", fontSize: 12, fontFamily: CZCIONKA }} numberOfLines={1}>{p.klub}</Text>
            <Text style={{ color: prof.akcent, fontSize: 10.5, fontWeight: "800", marginBottom: 2 }}>{etykietaFormacji(p.formacja).krotka}</Text>
            {p.xi.map((z) => <Text key={z.id} style={{ color: prof.tekst, fontSize: 11.5, fontFamily: CZCIONKA }} numberOfLines={1}><Text style={{ color: prof.akcent, fontWeight: "900" }}>{String(z.nr).padStart(2, " ")} </Text>{z.nazwisko}{z.kapitan ? " (K)" : ""}</Text>)}
            {prof.poziom !== "stream" && p.lawka.length > 0 && <Text style={{ color: "#aab", fontSize: 10, marginTop: 3 }} numberOfLines={3}>Rezerwowi: {p.lawka.map((z) => `${z.nr} ${z.nazwisko}`).join(", ")}</Text>}
            {p.trener ? <Text style={{ color: "#aab", fontSize: 10, marginTop: 2 }} numberOfLines={1}>Trener: {p.trener}</Text> : null}
          </View>))}
      </View>
    </View>
  );
}

/** Karta „Oprawa meczu” — co widać na tym szczeblu (przed pierwszym gwizdkiem). */
export function KartaOprawy({ op, pogoda }: { op: OprawaSzczebla; pogoda?: string }) {
  const chip = (t: string, kol?: string) => <View key={t} style={[st.chip, { paddingHorizontal: 8, paddingVertical: 3, marginBottom: 4, borderColor: kol ?? K.linia }]}><Text style={{ color: kol ?? K.szary, fontSize: 11, fontWeight: "700" }}>{t}</Text></View>;
  const media = { pelna: "📺 pełna realizacja TV", regionalna: "📺 telewizja regionalna", stream: "💻 stream klubowy", amatorska: "📱 nagranie kibica", brak: op.medium === "radio" ? "📻 tylko radio" : "📝 relacja tekstowa" }[op.grafika];
  return (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
      <Text style={st.naglowek}>🏟 Oprawa meczu</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 4 }}>
        {chip(`📐 ${op.boisko.dl}×${op.boisko.szer} m`)}{chip(media)}{op.kamery > 1 ? chip(`🎥 ${op.kamery} kamer`) : null}
        {op.var ? chip("VAR + AVAR", "#5aa9ff") : null}{op.techniczny ? chip("sędzia techniczny", "#5aa9ff") : null}
        {chip(op.asystenci === "klubowi" ? "🚩 klubowi asystenci" : "🚩 asystenci z kolegium", op.asystenci === "klubowi" ? "#ffb020" : undefined)}
        {op.podajacy ? chip(`⚽ ${op.podajacy} podających`) : null}{op.spiker ? chip("📢 spiker") : null}
        {pogoda ? chip(pogoda) : null}
      </View>
      {op.linie.slice(1).map((t, i) => <Text key={i} style={[st.maly, { marginVertical: 1 }]}>{t}</Text>)}
      <Text style={[st.maly, { marginTop: 2 }]}>🪑 Ławki: {op.lawki}. 🚿 {op.szatnie[0].toUpperCase()}{op.szatnie.slice(1)}.</Text>
    </View>
  );
}
