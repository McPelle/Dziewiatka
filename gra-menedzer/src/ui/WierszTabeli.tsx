// Jeden wspólny wiersz tabeli ligowej — ten sam wygląd na pulpicie („Tabela wokół Ciebie”) i w zakładce Tabela:
// numer miejsca z kropką, herb (bez tła), nazwa klubu, szary dopisek „N m · G:G”, punkty po prawej;
// własny klub podświetlony (tło akcentu, pogrubiona nazwa, punkty w kolorze akcentu).
// Strefy (awans/baraże/spadek) pokazujemy dyskretnie: cienki pasek przy lewej krawędzi i kolor numeru miejsca.
import type { ReactNode } from "react";
import { nazwaWyswietlana } from "../data/aliasyNazwKlubow";
import { Pressable, Text, View } from "react-native";
import type { WierszTabeli as Wiersz } from "../engine/swiat";
import type { Klub } from "../engine/types";
import { Herb } from "./Herb";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { trybDaltonizmu } from "./dostepnosc";

/** Kolory stref tabeli — wspólne dla wiersza i legendy. */
export { KOLOR_STREFY, STREFY_DALTONIZM, ZNAK_STREFY } from "./dostepnosc/strefy"; // P118: kolory stref zależne od trybu dla daltonistów
import { ZNAK_STREFY, type Strefa } from "./dostepnosc/strefy";
import { KOLOR_STREFY } from "./dostepnosc/strefy";
export type { Strefa };
/** Strefa miejsca (0-based i) wg stref ligi — wspólne dla zakładki Tabela i kafla „Tabela wokół Ciebie”. */
export function strefaMiejsca(i: number, n: number, z: { awans: number; spadek: number; barazA: [number, number] | null; barazU: [number, number] | null; pomin?: number[] }): Strefa | null {
  // `pomin` — miejsca drużyn bez prawa awansu (rezerwy): strefa awansu i baraży przesuwa się na kolejne drużyny tabeli
  const pom = z.pomin ?? [];
  const skok = pom.filter((m) => m <= i).length; // pominięte drużyny powyżej
  const bez = pom.includes(i + 1);
  const j = i - skok; // miejsce wśród drużyn uprawnionych do awansu (0-based)
  const w = (r: [number, number] | null, x: number) => !!r && x + 1 >= r[0] && x + 1 <= r[1];
  if (!bez && j < z.awans) return "awans";
  if (i >= n - z.spadek) return "spadek";
  if (!bez && w(z.barazA, j)) return "barazA";
  return w(z.barazU, i) ? "barazU" : null;
}

export function WierszTabeli({ klub, w, nr, ja, strefa, onPress, kolumny }: {
  klub: Klub; w: Wiersz; nr: number; ja: boolean;
  /** strefa miejsca — cienki pasek przy krawędzi + kolor numeru */
  strefa?: Strefa | null;
  onPress?: () => void;
  /** opcjonalne dodatkowe kolumny (widok „pełna”) — zastępują szary dopisek „N m · G:G” */
  kolumny?: ReactNode;
}) {
  const kolor = strefa ? KOLOR_STREFY[strefa] : null;
  const tresc = (
    <>
      {kolor ? <View style={{ position: "absolute", left: 0, top: 4, bottom: 4, width: 3, borderRadius: 2, backgroundColor: kolor }} /> : null}
      <Text style={{ color: kolor ?? K.szary, width: strefa && trybDaltonizmu() !== "brak" ? 40 : 28, fontWeight: "800" }} numberOfLines={1}>{strefa && trybDaltonizmu() !== "brak" ? `${ZNAK_STREFY[strefa]} ` : ""}{nr}.</Text>
      <Herb klub={klub} rozmiar={20} />
      <Text style={[st.tekst, { flex: 1, minWidth: 0, fontSize: klub?.nazwa && klub.nazwa.length > 22 ? 12 : 13, lineHeight: 16, fontWeight: ja ? "900" : "500" }]} numberOfLines={2}>
        {nazwaWyswietlana(klub?.nazwa)}{klub?.karaPunktowa ? ` (−${klub.karaPunktowa} pkt)` : ""}{klub?.wycofanaZRozgrywek != null ? " (wycofana)" : ""}
      </Text>
      {kolumny ?? <Text style={[st.maly, { fontSize: 12 }]}>{w.m} m · {w.bz}:{w.bs}</Text>}
      <Text style={{ color: ja ? M.akcent : K.tekst, fontWeight: "900", width: 30, textAlign: "right" }}>{w.pkt}</Text>
    </>
  );
  const styl = [st.wiersz, { gap: 8, paddingVertical: 4, paddingHorizontal: 6, borderRadius: 8, backgroundColor: ja ? akcentA(0.14) : "transparent", overflow: "hidden" as const }];
  return onPress
    ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${nr}. ${nazwaWyswietlana(klub?.nazwa) ?? ""}, ${w.pkt} pkt${strefa ? `, ${({ awans: "strefa awansu", lm: "Liga Mistrzów", le: "Liga Europy", lk: "Liga Konferencji", barazA: "baraż o awans", barazU: "baraż o utrzymanie", spadek: "strefa spadku" } as const)[strefa]}` : ""}`} style={[...styl, { minHeight: 32 }]}>{tresc}</Pressable>
    : <View style={styl}>{tresc}</View>;
}
