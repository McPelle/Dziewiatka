// Legenda ośrodka treningowego (bez three.js — działa też bez WebGL): co już jest, co przybędzie z rozbudową, boiska,
// parking, ogrodzenie, ciekawostki i dzisiejsze zajęcia. Plan: engine/osrodek (planOsrodka).
import { Text, View } from "react-native";
import type { Klub, StanGry } from "../../engine/types";
import { barwyKlubu } from "../../data/barwy";
import { planOsrodka, type PlanOsrodka } from "../../engine/osrodek/plan";
import { K, st } from "../styl";
import { odm } from "../../engine/losuj";

/** Legenda: co już jest w ośrodku, co przybędzie z rozbudową, ciekawostki i dzisiejsze zajęcia. */
export function LegendaOsrodka({ plan, s, klub }: { plan?: PlanOsrodka; s?: StanGry | null; klub?: Klub }) {
  if (!plan) { if (!klub) return null; plan = planOsrodka(s ?? null, klub, klub.barwyWlasne ?? barwyKlubu(klub.nazwa)); }
  const SZ: Record<PlanOsrodka["szczebel"], string> = { wies: "boisko wiejskie", amator: "obiekt amatorski", regionalny: "baza regionalna", centralny: "ośrodek szczebla centralnego", elita: "nowoczesne centrum treningowe" };
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.tekst, { fontWeight: "700" }]}>{plan.nazwa}</Text>
      <Text style={st.maly}>{SZ[plan.szczebel]} · boiska treningowe: poziom {plan.poziomBazy}/5 · akademia: {plan.akademia}/5{plan.budowa ? ` · 🚧 w budowie: ${plan.budowa.co}` : ""}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 }}>
        {plan.legenda.map((l) => (
          <Text key={l.nazwa} style={[st.maly, { fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, borderWidth: 1, borderColor: l.jest ? K.akcent : K.linia, color: l.jest ? K.tekst : K.szary }]}>{l.jest ? "✓" : "🔒"} {l.nazwa}{!l.jest && l.wymog ? ` (${l.wymog})` : ""}</Text>
        ))}
      </View>
      <View style={{ marginTop: 6 }}>
        {plan.boiska.map((b) => <Text key={b.id} style={[st.maly, { fontSize: 11.5 }]}>⚽ {b.nazwa}: {b.dl}×{b.sz} m, {b.rodzaj === "hybrydowa" ? "hybryda" : b.rodzaj === "sztuczna" ? `sztuczna${b.certyfikat ? ` (${b.certyfikat})` : ""}` : b.rodzaj === "wytarta" ? "trawa (wytarta)" : "trawa naturalna"}{b.swiatla ? ", oświetlenie" : ""}{b.podgrzewane ? ", podgrzewanie" : ""}{b.hala ? ", hala na zimę" : ""}{b.wBudowie ? " — w budowie" : ""}</Text>)}
        <Text style={[st.maly, { fontSize: 11.5 }]}>🅿️ Parking: {odm(plan.parking.miejsc, "miejsce", "miejsca", "miejsc")} ({plan.parking.nawierzchnia}){plan.parking.bus ? " + autokar klubowy" : ""} · ogrodzenie: {({ brak: "brak", siatkaNiska: "niska siatka", siatka: "siatka", panele: "panele", "panele+oslony": "panele z osłonami", mur: "mur" } as const)[plan.ogrodzenie]}</Text>
        {plan.ciekawostki.map((c, i) => <Text key={i} style={[st.maly, { fontSize: 11.5, color: K.szary }]}>• {c}</Text>)}
      </View>
    </View>
  );
}
