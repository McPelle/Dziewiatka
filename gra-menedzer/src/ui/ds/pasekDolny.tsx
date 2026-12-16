// Dolny pasek nawigacji kariery — JEDEN komponent dla kariery menedżera (App.tsx: Klub, Skład, Tabela, Mecze, Transfery,
// Więcej) i kariery zawodnika (ui/zawodnik/KarieraZawodnika.tsx). Ikona 3D (Blender, zasoby/ikonyMenu) albo emoji,
// pod nią PEŁNY podpis (bez skracania — szerokości sprawdza ds/pasekDolnyUklad.ts w testerze parytetu).
// Na komputerze i tablecie poziomo ten sam zestaw pozycji trafia do BocznyPasek (ds/uklad).
import { Image, Platform, Pressable, Text, View } from "react-native";
import { M } from "../motyw";
import { CZCIONKA, K, st, web } from "../styl";
import type { Uklad } from "./responsywnosc";
import { ukladPaska } from "./pasekDolnyUklad";

export interface PozycjaPaska<T extends string> { id: T; nazwa: string; emoji: string; ikona?: string }

export function PasekDolny<T extends string>({ pozycje, aktywna, na, akcent = K.akcent, u }: { pozycje: PozycjaPaska<T>[]; aktywna: T; na: (id: T) => void; akcent?: string; u: Uklad }) {
  const tab = u.typ !== "telefon"; // tablet pionowo: większe ikony i podpisy (dolny pasek zostaje — kciuki)
  // wąski telefon (360 px): mniejszy odstęp pola, w razie potrzeby mniejsza czcionka — podpisy zawsze w całości
  const uk = ukladPaska(pozycje.map((p) => p.nazwa), u.szer, tab);
  return (
    <View accessibilityRole="tablist" style={[st.wiersz, { borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.12)", backgroundColor: K.pas, paddingTop: 0, paddingBottom: Platform.OS === "ios" ? 2 : 8, paddingHorizontal: 4 }, web({ backgroundImage: "linear-gradient(180deg, rgba(20,32,50,0.97) 0%, rgba(6,10,17,0.99) 100%)", boxShadow: "0 -8px 20px rgba(0,0,0,0.5)" })]}>
      {pozycje.map(({ id, nazwa, emoji, ikona }) => {
        const akt = aktywna === id;
        return (
          <Pressable key={id} onPress={() => na(id)} accessibilityRole="tab" accessibilityState={{ selected: akt }} accessibilityLabel={nazwa} style={{ flex: 1, alignItems: "center" }}>
            <View style={{ height: 3, alignSelf: "stretch", marginHorizontal: uk.paddingPola + 2, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: akt ? akcent : "transparent" }} />
            <View style={[{ alignItems: "center", paddingTop: 6, paddingBottom: 4, paddingHorizontal: uk.paddingPola, borderRadius: 14, minWidth: Math.min(50, uk.miejsce + 2 * uk.paddingPola), marginTop: 3 }, akt ? web({ backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.03))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px rgba(0,0,0,0.3)", borderWidth: 1, borderColor: akcent === K.akcent ? "rgba(255,206,71,0.35)" : M.akcentBrzeg }) : {}]}>
              {ikona ? <Image source={{ uri: ikona }} style={{ width: tab ? 34 : 28, height: tab ? 34 : 28, marginBottom: 1, opacity: akt ? 1 : 0.55, transform: [{ scale: akt ? 1.1 : 1 }] }} /> : <Text style={{ fontSize: 19, opacity: akt ? 1 : 0.5, marginBottom: 2 }}>{emoji}</Text>}
              <Text style={{ color: akt ? akcent : K.szary, fontSize: uk.czcionka, fontWeight: akt ? "800" : "600", letterSpacing: 0.1, fontFamily: CZCIONKA }}>{nazwa}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
