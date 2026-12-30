// Zakładka „Hala i plaża”: mecze 3D ze wszystkich rozgrywek poza ligą — puchar, play-off, finały, Superpuchar, turnieje, kadry i młodzież.
// Lista bierze się z zapisu rozgrywek (rozgrywkiFP.meczeRozgrywekFP), scena jest ta sama co dla meczu ligi (Mecz3DFP.ScenaFP). Najpierw mecze drużyny
// oglądanej osoby, potem najnowsze. BelkaZywa: zegar na belce TV idzie co sekundę bez odświeżania całej sceny.
import { useEffect, useMemo, useState, type ComponentType, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../../src/engine/types";
import type { Dyscyplina } from "../../../src/engine/futsalPlaza/typy";
import { odczytFP } from "../../../src/engine/futsalPlaza/stan";
import { wczytajHerbyFederacji } from "../../../src/ui/reprezentacje/herbFederacji";
import { meczeRozgrywekFP, przygotujMeczFP, type MeczScenyFP, type OpisMeczuFP } from "./rozgrywkiFP";

const NAJWIECEJ = 12;
export function MeczeRozgrywekFP({ s, zid, d, Scena }: { s: StanGry; zid: string; d: Dyscyplina; Scena: ComponentType<{ s: StanGry; mecz: never; zamknij: () => void }> }) {
  const [otwarte, setOtwarte] = useState(false), [wybor, setWybor] = useState<string | null>(null), [mecz, setMecz] = useState<MeczScenyFP | null>(null), [czeka, setCzeka] = useState<string | null>(null), [blad, setBlad] = useState(false);
  const grupy = useMemo(() => {
    if (!otwarte) return []; const o = odczytFP(s)?.osoby[zid], moje = new Set([...(o?.udzial[d] ? [o.udzial[d]!] : []), ...(o?.historia ?? []).filter((h) => h.dysc === d)].map((h) => h.druzyna)), mapa = new Map<string, OpisMeczuFP[]>();
    for (const m of meczeRozgrywekFP(s, d)) (mapa.get(m.rozgrywki) ?? mapa.set(m.rozgrywki, []).get(m.rozgrywki)!).push(m); const moj = (m: OpisMeczuFP) => m.nazwy.some((n) => moje.has(n) || n.startsWith("Polska"));
    return [...mapa].map(([nazwa, l]) => ({ nazwa, l: [...l.filter(moj), ...l.filter((m) => !moj(m))].slice(0, NAJWIECEJ), razem: l.length }));
  }, [s, zid, d, otwarte]);
  if (mecz) return <Scena s={s} mecz={mecz as never} zamknij={() => setMecz(null)} />;
  const g = grupy.find((x) => x.nazwa === wybor) ?? grupy[0], graj = (m: OpisMeczuFP) => { setCzeka(m.klucz); setBlad(false); void Promise.all([przygotujMeczFP(s, m), wczytajHerbyFederacji()]).then(([x]) => setMecz(x)).catch(() => setBlad(true)).finally(() => setCzeka(null)); };
  return (
    <View testID="mecze-rozgrywek-fp" style={{ marginVertical: 6 }}>
      <Pressable accessibilityRole="button" onPress={() => setOtwarte((x) => !x)} style={{ backgroundColor: "#14304f", padding: 10, borderRadius: 8 }}><Text style={{ color: "#fff", fontWeight: "800", textAlign: "center" }}>🎬 Mecze 3D z innych rozgrywek: puchar, finały, turnieje, kadra {otwarte ? "▲" : "▼"}</Text></Pressable>
      {otwarte && !grupy.length ? <Text style={{ color: "#9fb0c4", padding: 8 }}>W tym sezonie nie rozegrano jeszcze meczów poza ligą.</Text> : null}
      {g ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>{grupy.map((x) => <Pressable key={x.nazwa} accessibilityRole="button" onPress={() => setWybor(x.nazwa)} style={{ paddingHorizontal: 10, minHeight: 34, justifyContent: "center", borderRadius: 17, backgroundColor: x === g ? "#f77f00" : "#22384f" }}><Text style={{ color: x === g ? "#101820" : "#e6edf5", fontSize: 12.5, fontWeight: "700" }}>{x.nazwa}</Text></Pressable>)}</View> : null}
      {g?.l.map((m) => (
        <Pressable key={m.klucz} accessibilityRole="button" disabled={!!czeka} onPress={() => graj(m)} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 10, marginTop: 4, borderRadius: 8, backgroundColor: "#182739", opacity: czeka && czeka !== m.klucz ? 0.5 : 1 }}>
          <View style={{ flex: 1 }}><Text style={{ color: "#fff", fontWeight: "700", fontSize: 13.5 }}>{m.nazwy[0]} {m.wynik} {m.nazwy[1]}</Text><Text style={{ color: "#9fb0c4", fontSize: 12 }}>{m.etap} · {m.data.split("-").reverse().join(".")}</Text></View>
          <Text style={{ color: "#7fd4ff", fontWeight: "800", fontSize: 13 }}>{czeka === m.klucz ? "Wczytuję…" : "▶ 3D"}</Text>
        </Pressable>))}
      {g && g.razem > g.l.length ? <Text style={{ color: "#8296ab", fontSize: 12, marginTop: 4 }}>Pokazano {g.l.length} z {g.razem} meczów.</Text> : null}
      {blad ? <Text style={{ color: "#ff9f43", marginTop: 4 }}>Nie udało się przygotować tego meczu.</Text> : null}
    </View>);
}
/** Belka TV z zegarem na żywo: co pół sekundy pyta mecz o tablicę i rysuje tylko belkę. */
export function BelkaZywa<T>({ daj, children }: { daj: () => T; children: (t: T) => ReactNode }) { const [, set] = useState(0); useEffect(() => { const i = setInterval(() => set((x) => x + 1), 500); return () => clearInterval(i); }, []); return <>{children(daj())}</>; }
