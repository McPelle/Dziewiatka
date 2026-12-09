// Punkt 44: pasek „Nadchodzące terminy” na Pulpicie — do 3 pozycji z odliczaniem (mecze, okna transferowe, kontrakty,
// licencja, zgłoszenia, badania, okna FIFA, pauzy), kolor wg pilności; „Więcej” rozwija pełną listę. Uzupełnia
// „Co dziś ważne” (stan na dziś) o widok w przód. Dane: engine/statystykiLigowe → terminy.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { terminy, zaIle, type Termin } from "../../engine/statystykiLigowe";
import { DOTYK, KOL, ODST, PROM, TYP, Karta } from "../ds";
import { M } from "../motyw";

const KOLOR = (p: Termin["pilnosc"]) => (p === 2 ? KOL.blad : p === 1 ? KOL.ostrzezenie : KOL.info);

function Pozycja({ t, onPress }: { t: Termin; onPress?: () => void }) {
  const k = KOLOR(t.pilnosc);
  const tresc = (
    <>
      <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: k }} />
      <Text style={{ fontSize: 18, width: 26, textAlign: "center" }}>{t.ikona}</Text>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[TYP.maly, { color: KOL.tekst, fontWeight: "800" }]}>{t.tytul}</Text>
        <Text numberOfLines={1} style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "500" }]}>{t.opis}</Text>
      </View>
      <View style={{ alignItems: "flex-end", minWidth: 64 }}>
        <Text style={[TYP.mikro, { color: k, fontSize: 12 }]}>{zaIle(t.dni)}</Text>
        {t.data ? <Text style={[TYP.mikro, { color: KOL.tekst3, fontWeight: "500" }]}>{t.data}</Text> : null}
      </View>
    </>
  );
  const styl = { flexDirection: "row" as const, alignItems: "center" as const, gap: ODST.s, minHeight: DOTYK + 4, paddingVertical: ODST.xs };
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${t.tytul}, ${zaIle(t.dni)}`} style={({ pressed }) => [styl, { opacity: pressed ? 0.7 : 1 }]}>{tresc}</Pressable> : <View style={styl} accessibilityLabel={`${t.tytul}, ${zaIle(t.dni)}`}>{tresc}</View>;
}

export function PasekTerminow({ s, onTermin }: { s: StanGry; onTermin?: (t: Termin) => void }) {
  const lista = useMemo(() => { try { return terminy(s); } catch { return []; } }, [s, s.kolejka, s.dzien]);
  const [rozwin, setRozwin] = useState(false);
  if (!lista.length) return null;
  const widoczne = rozwin ? lista : lista.slice(0, 3);
  return (
    <Karta styl={{ paddingVertical: ODST.s }}>
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: ODST.xxs }}>
        <Text style={[TYP.etykieta, { color: KOL.tekst3, flex: 1 }]}>Nadchodzące terminy</Text>
        {lista.length > 3 ? (
          <Pressable onPress={() => setRozwin((x) => !x)} accessibilityRole="button" style={{ minHeight: DOTYK, minWidth: DOTYK, justifyContent: "center", paddingHorizontal: ODST.s, borderRadius: PROM.s }}>
            <Text style={[TYP.maly, { color: M.akcent, fontWeight: "800" }]}>{rozwin ? "Mniej" : `Więcej (${lista.length})`}</Text>
          </Pressable>
        ) : null}
      </View>
      {widoczne.map((t, i) => <View key={`${t.rodzaj}${i}`} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: KOL.linia }}><Pozycja t={t} onPress={onTermin ? () => onTermin(t) : undefined} /></View>)}
    </Karta>
  );
}
