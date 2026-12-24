// Szatnia (łatka 2.0.1) — wspólny widok rozmowy z generatora rozmów (engine/generatorRozmow): te same linie w karierze
// zawodnika (rozmowa z trenerem AI) i u menedżera (prośba zawodnika w profilu). Narracja kursywą, wypowiedzi z mówcą.
import { Pressable, Text, View } from "react-native";
import { mow } from "../three/glos";
import { ROLA_GLOSU_LINII } from "../glosy/rolaRozmowcy"; // pkt 46: rozmowa tekstowa też ma głos (zero niemych miejsc)
import type { LiniaRozmowy } from "../../engine/generatorRozmow";
import { K, st } from "../styl";

const KOLOR: Record<LiniaRozmowy["kto"], string> = { zawodnik: "#7cc4ff", trener: "#ffd166", kolega: "#9be59b", kapitan: "#ffb3c7", rozmowca: "#c3a6ff", narracja: K.tekst };

/** Głos osoby (DNA, wiek) — ten sam co w scenie 3D, żeby barwa nie zmieniała się po wyłączeniu grafiki. */
export type GlosOsoby = { dna?: number; wiek?: number; plec?: "M" | "K" };

/** Odczyt rozmowy po kolei (kolejka mowy: pierwsza kwestia przerywa poprzednią rozmowę); narracji nie czytamy. */
export function odsluchajRozmowe(linie: LiniaRozmowy[], kto: Partial<Record<LiniaRozmowy["kto"], string>>, glosy: Partial<Record<LiniaRozmowy["kto"], GlosOsoby>> = {}) {
  let pierwsza = true;
  for (const l of linie) {
    if (l.kto === "narracja") continue;
    const g = glosy[l.kto] ?? {};
    mow(l.tekst, ROLA_GLOSU_LINII[l.kto], { przerwij: pierwsza, kto: l.mowca ?? kto[l.kto] ?? l.kto, dna: g.dna, wiek: g.wiek, plec: g.plec });
    pierwsza = false;
  }
}

export function RozmowaWidok({ linie, kto, glosy }: { linie: LiniaRozmowy[]; kto: Partial<Record<LiniaRozmowy["kto"], string>>; glosy?: Partial<Record<LiniaRozmowy["kto"], GlosOsoby>> }) {
  if (!linie.length) return null;
  const mowione = linie.some((l) => l.kto !== "narracja");
  return (
    <View style={{ marginTop: 6 }}>
      {mowione ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Odsłuchaj rozmowę" onPress={() => odsluchajRozmowe(linie, kto, glosy)}
          style={{ alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingRight: 12 }}>
          <Text style={[st.maly, { color: K.niebieski, fontWeight: "800" }]}>🔊 Odsłuchaj</Text>
        </Pressable>
      ) : null}
      {linie.map((l, i) => l.kto === "narracja"
        ? <Text key={i} style={[st.maly, { fontStyle: "italic", marginTop: 4 }]}>{l.tekst}</Text>
        : <Text key={i} style={[st.tekst, { marginTop: 4, fontSize: 14 }]}><Text style={{ color: KOLOR[l.kto], fontWeight: "800" }}>{l.mowca ?? kto[l.kto] ?? l.kto}: </Text>{l.tekst}</Text>)}
    </View>
  );
}
