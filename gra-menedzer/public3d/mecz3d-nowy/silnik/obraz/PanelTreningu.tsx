// Pasek treningu stałych fragmentów: rodzaj ćwiczenia, liczba prób i goli, wynik i ocena ostatniego uderzenia (reguły: silnik/trening.ts).
import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { OdgrywaczGra } from "../odgrywaczGra";
import type { RodzajTreningu, StanTreningu } from "../trening";
import { AKCENT } from "./rysunekSterowania";

const NAZWY: Record<"11" | "futsal" | "plaza", [RodzajTreningu, string][]> = { "11": [["wolny", "RZUTY WOLNE"], ["rozny", "ROŻNE"], ["karny", "KARNE"]], futsal: [["karny", "KARNE"], ["przedluzony", "Z 10 METRÓW"]], plaza: [["karny", "KARNE"], ["wolny", "RZUTY WOLNE"]] };
export function PanelTreningu() {
  const [st, setSt] = useState<StanTreningu | null>(null), klucz = useRef(""), [wynik, setWynik] = useState<{ a: string; b: string; nr: number } | null>(null), nr = useRef(0);
  useEffect(() => { const t = setInterval(() => { const T = (globalThis as unknown as { __boisko?: OdgrywaczGra }).__boisko?.trening; if (!T) return; const s = T.stan, k = `${s.co}|${s.proby}|${s.gole}|${s.dg}`; if (k !== klucz.current) { klucz.current = k; setSt({ ...s }); } if (s.nr !== nr.current) { nr.current = s.nr; if (s.nr) { const n = s.nr; setWynik({ a: s.ostatni, b: s.ocena, nr: n }); setTimeout(() => setWynik((w) => (w?.nr === n ? null : w)), 2200); } } }, 120); return () => clearInterval(t); }, []);
  if (!st) return null; const dysc = (globalThis as unknown as { __boisko?: OdgrywaczGra }).__boisko?.o.mala?.dysc ?? "11", zm = (co: RodzajTreningu) => (globalThis as unknown as { __boisko?: OdgrywaczGra }).__boisko?.trening?.zmien(co), T = { color: "#fff", fontWeight: "800" as const };
  return <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 6, alignItems: "center", zIndex: 40 }} testID="panel-treningu">
    {typeof document === "undefined" ? null : <style>{`[data-testid="tabelka-wyniku"],[data-testid="podpowiedz-sfg"],[data-testid="minimapa"]{visibility:hidden!important}`}</style>}{/* tablica wyniku i mini-mapa są w treningu zbędne i wchodziły pod pasek */}
    <View style={{ flexDirection: "row", backgroundColor: "rgba(9,18,32,0.9)", borderRadius: 8, overflow: "hidden", borderBottomWidth: 2, borderBottomColor: AKCENT }}>{NAZWY[dysc].map(([co, n]) => <Pressable key={co} testID={`trening-${co}`} accessibilityRole="button" onPress={() => zm(co)} hitSlop={{ top: 6, bottom: 4 }} style={{ minHeight: 34, justifyContent: "center", paddingHorizontal: 13, backgroundColor: st.co === co ? AKCENT : "transparent" }}><Text style={{ ...T, fontSize: 12, color: st.co === co ? "#171003" : "#dfe7ef" }}>{n}</Text></Pressable>)}</View>
    <View style={{ flexDirection: "row", gap: 14, backgroundColor: "rgba(9,18,32,0.78)", borderBottomLeftRadius: 8, borderBottomRightRadius: 8, paddingHorizontal: 14, paddingVertical: 4 }}>{[["próby", st.proby], ["gole", st.gole], ["celne", st.celne], ["seria", st.seria], ["rekord", st.najSeria], ...(st.co === "rozny" ? [] : [["odległość", `${st.dg} m`]])].map(([n, v]) => <Text key={n} style={{ color: "#b9c6d6", fontSize: 11, fontWeight: "600" }}>{n} <Text style={{ ...T, fontSize: 13 }}>{v}</Text></Text>)}</View>
    {wynik ? <View style={{ marginTop: 26, alignItems: "center", paddingHorizontal: 22, paddingVertical: 7, borderRadius: 6, backgroundColor: wynik.a === "GOL!" ? "rgba(18,120,58,0.92)" : "rgba(9,18,32,0.88)" }} testID="trening-wynik"><Text style={{ ...T, fontSize: 24, letterSpacing: 1 }}>{wynik.a}</Text>{wynik.b ? <Text style={{ color: AKCENT, fontWeight: "800", fontSize: 12, letterSpacing: 0.8 }}>{wynik.b}</Text> : null}</View> : null}
  </View>;
}
