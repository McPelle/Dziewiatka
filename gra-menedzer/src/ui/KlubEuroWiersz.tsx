// Klub w tabelach europejskich pucharów (faza ligowa, pary eliminacji i drabinki, losowania): ORYGINALNY herb (HerbEuro →
// data/herbyObce przez herbZNazwy; polskie kluby — herby gry) i nazwa; dotknięcie klubu zagranicznego rozwija pełny podgląd
// prawdziwego klubu (PodgladKlubuEuro: skład, sztab, stadion, stroje 3D, dane) — ładowany leniwie.
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { HerbEuro } from "./HerbEuro";
import { leniwy } from "./leniwe/leniwy";
import { K, st } from "./styl";

const PodgladKlubuEuro = leniwy(() => import("./PodgladKlubuEuro").then((m) => m.PodgladKlubuEuro));

/** Mały herb klubu z pucharów (bez tła; brak pewnego herbu → emblemat gry w barwach). */
export function HerbUczestnika({ nazwa, kraj, rozmiar = 16 }: { nazwa: string; kraj?: string; rozmiar?: number }) {
  return <HerbEuro rywal={{ nazwa, kolor: "#8a8f98", kolor2: "#ffffff", ...(kraj ? { kraj } : {}) }} rozmiar={rozmiar} />;
}

/** Wiersz z klubem: herb + treść (children); klub zagraniczny — dotknięcie rozwija podgląd pod wierszem. */
export function KlubEuroWiersz({ nazwa, kraj, polski, dzis, styl, children }: { nazwa: string; kraj?: string; polski?: boolean; dzis?: string; styl?: object; children: ReactNode }) {
  const [otwarty, setOtwarty] = useState(false);
  const tresc = <View style={[st.wiersz, { alignItems: "center", gap: 6 }, styl]}><HerbUczestnika nazwa={nazwa} kraj={kraj} />{children}</View>;
  if (polski) return tresc;
  return (
    <View>
      <Pressable onPress={() => setOtwarty(!otwarty)} accessibilityRole="button" accessibilityLabel={`${nazwa} — podgląd klubu`}>{tresc}</Pressable>
      {otwarty ? (
        <View style={{ marginVertical: 4, padding: 8, borderWidth: 1, borderColor: K.linia, borderRadius: 8 }}>
          <PodgladKlubuEuro nazwa={nazwa} dzis={dzis} />
          <Pressable onPress={() => setOtwarty(false)} style={{ alignSelf: "flex-end", marginTop: 4 }}><Text style={[st.maly, { color: K.akcent }]}>zwiń</Text></Pressable>
        </View>
      ) : null}
    </View>
  );
}
