// Siatka działów (kafle w grupach) — JEDEN komponent huba „Więcej” kariery menedżera, huba „Więcej” kariery zawodnika
// i huba „Świat” zawodnika. Kafle: 2 w rzędzie na telefonie, 3–4 na szerszym ekranie (ds/responsywnosc).
import { Pressable, Text, View } from "react-native";
import { KafelIkony } from "../Ikona";
import { M } from "../motyw";
import { CZCIONKA, cien, K, web } from "../styl";
import { TytulSekcji } from "./ekrany";
import { kaskada } from "./ruch";
import { useUklad } from "./responsywnosc";

export interface Dzial<T extends string = string> { key: T; ikona: string; nazwa: string; opis: string; grupa: string }

export function SiatkaDzialow<D extends Dzial>({ dzialy, grupy, kolory, na }: { dzialy: D[]; grupy: string[]; kolory: Record<string, string>; na: (d: D) => void }) {
  const u = useUklad(); const szerKafla = `${100 / (u.typ === "telefon" ? 2 : u.szer - u.szerMenu >= 900 ? 4 : 3)}%`;
  return (
    <>
      {grupy.map((grupa) => (
        <View key={grupa} style={{ marginTop: 14 }}>
          <TytulSekcji tytul={grupa} kolor={kolory[grupa]} licznik={dzialy.filter((w) => w.grupa === grupa).length} styl={{ marginTop: 0, marginBottom: 8 }} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 8 }}>
            {dzialy.filter((w) => w.grupa === grupa).map((w, i) => (
              <View key={w.key} style={{ width: szerKafla as unknown as number, padding: 4, ...kaskada(i, 30) }}>
                <Pressable
                  onPress={() => na(w)} accessibilityRole="button" accessibilityLabel={`${w.nazwa}: ${w.opis}`}
                  style={({ pressed }) => [{
                    backgroundColor: K.karta, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: K.linia, borderTopWidth: 3, borderTopColor: kolory[grupa] ?? K.akcent2,
                    minHeight: 112, ...cien, transform: [{ translateY: pressed ? 3 : 0 }],
                    ...web({ backgroundColor: "rgba(16,27,42,0.84)", backgroundImage: `linear-gradient(160deg, ${(kolory[grupa] ?? "#1ee68f")}26 0%, rgba(255,255,255,0.03) 45%, rgba(10,16,26,0.4) 100%)`, boxShadow: pressed ? "0 1px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.08)" : "0 4px 0 rgba(0,0,0,0.45), 0 10px 20px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.10)" }),
                  }]}
                >
                  <View style={{ marginBottom: 10, alignSelf: "flex-start" }}><KafelIkony znak={w.ikona} kolor={kolory[grupa] ?? M.akcent} /></View>
                  <Text style={{ color: K.tekst, fontSize: 15.5, fontWeight: "800", fontFamily: CZCIONKA }}>{w.nazwa}</Text>
                  <Text style={{ color: K.szary, fontSize: 12, marginTop: 2, fontFamily: CZCIONKA }}>{w.opis}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}
