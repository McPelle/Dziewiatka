// Karta „Do decyzji” na pulpicie: sprawy od reżysera wydarzeń (szatnia, zarząd, finanse, sponsorzy, kibice…)
// z opcjami odpowiedzi. Bez odpowiedzi do terminu przyjmowany jest wariant domyślny (oznaczony na karcie).
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { decyzjeRezysera, podejmijDecyzje } from "../engine/generatorWydarzen";
import type { StanGry } from "../engine/types";
import { Sekcja } from "./komponenty";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { komunikat } from "./okna";

const info = (t: string) => komunikat(t, "Decyzja podjęta"); // okno w stylu gry (ui/okna)

export function DecyzjeRezysera({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const lista = decyzjeRezysera(s);
  if (!lista.length) return null;
  return (
    <Sekcja tytul="Do decyzji" ikona="📌" akcent={M.akcent} styl={{ borderColor: akcentA(0.55), borderWidth: 1 }}
      prawy={<View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: M.akcent, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }}><Text style={{ color: "#0b1622", fontWeight: "900", fontSize: 12 }}>{lista.length}</Text></View>}>
      {lista.map(({ id, decyzja: d, dniDoTerminu }, i) => {
        const pilne = dniDoTerminu <= 1;
        return (
          <View key={id} style={{ paddingTop: i ? 12 : 4, paddingBottom: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, marginTop: i ? 8 : 0 }}>
            <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: akcentA(0.14), borderWidth: 1, borderColor: akcentA(0.5) }}>
                <Text style={{ fontSize: 16 }}>{d.ikona}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontWeight: "800", fontSize: 15, lineHeight: 20 }]}>{d.tytul}</Text>
                <Text style={{ color: pilne ? K.czerwony : K.szary, fontSize: 11.5, marginTop: 2, fontWeight: pilne ? "700" : "400" }}>
                  ⏳ {dniDoTerminu <= 0 ? "ostatni dzień na decyzję" : `na decyzję: ${dniDoTerminu} ${dniDoTerminu === 1 ? "dzień" : "dni"}`}
                </Text>
              </View>
            </View>
            <Text style={[st.maly, { marginTop: 8, color: "#c3d0df", fontSize: 13, lineHeight: 19 }]}>{d.tekst}</Text>
            <View style={{ gap: 6, marginTop: 10 }}>
              {d.opcje.map((o) => {
                const dom = o.id === d.domyslna;
                return (
                  <Pressable key={o.id} testID={`opcja-${o.id}`} accessibilityRole="button" onPress={() => { info(podejmijDecyzje(s, id, o.id)); odswiez(); }}
                    style={({ pressed }) => [st.przyciskMaly, { borderColor: dom ? akcentA(0.35) : akcentA(0.7), marginBottom: 0, minHeight: 44, justifyContent: "center", alignItems: "flex-start", opacity: pressed ? 0.75 : 1 }]}>
                    <Text style={[st.przyciskMalyTekst, { color: M.akcent, fontSize: 13.5, textAlign: "left" }]}>› {o.etykieta}</Text>
                    {o.opis || dom ? <Text style={[st.maly, { fontSize: 11.5, marginTop: 2, color: K.szary }]}>{[o.opis, dom ? "wariant domyślny, gdy nie odpowiesz" : ""].filter(Boolean).join(" · ")}</Text> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </Sekcja>
  );
}
