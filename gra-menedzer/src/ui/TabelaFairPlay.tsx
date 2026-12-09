// Zakładka „Fair play” w tabeli ligi (audyt r9, pkt 20): punkty karne za kartki wszystkich drużyn ligi (engine/fairPlay).
import { Pressable, Text, View } from "react-native";
import type { Liga, StanGry } from "../engine/types";
import { fairPlayWTabeli, klasyfikacjaFairPlay, PKT_CZERWONA, PKT_ZOLTA, PKT_ZOLTO_CZERWONA } from "../engine/fairPlay";
import { Herb } from "./Herb";
import { PustyStan } from "./komponenty";
import { K, st } from "./styl";
import { M } from "./motyw";

export function TabelaFairPlay({ s, liga, onKlub }: { s: StanGry; liga: Liga; onKlub: (id: string) => void }) {
  const t = klasyfikacjaFairPlay(s, liga);
  const kryt = fairPlayWTabeli(liga);
  if (!t.some((r) => r.m > 0)) return <View style={st.karta}><Text style={st.naglowek}>🤝 Klasyfikacja fair play</Text><PustyStan ikona="🤝" tytul="Jeszcze bez meczów" podpowiedz="Klasyfikacja ruszy po pierwszej kolejce." /></View>;
  const kol = { nr: 26, l: 30, pkt: 36 };
  return (
    <View style={[st.karta, { paddingHorizontal: 8 }]}>
      <Text style={st.naglowek}>🤝 Klasyfikacja fair play</Text>
      <Text style={[st.maly, { marginBottom: 8 }]}>
        Punkty karne: żółta kartka {PKT_ZOLTA}, czerwona za dwie żółte {PKT_ZOLTO_CZERWONA}, czerwona bezpośrednia {PKT_CZERWONA}. Mniej punktów — wyżej.
        {kryt ? " W tej lidze przy równej liczbie punktów, gdy nie rozstrzygną mecze bezpośrednie, bramki i zwycięstwa, decyduje mniejsza liczba punktów karnych." : " W tej lidze to klasyfikacja dodatkowa (wyróżnienie na koniec sezonu) — o miejscu w tabeli nie decyduje."}
      </Text>
      <View style={[st.wiersz, { paddingBottom: 6 }]}>
        <Text style={[st.maly, { width: kol.nr }]}>#</Text>
        <Text style={[st.maly, { flex: 1 }]}>Drużyna</Text>
        <Text style={[st.maly, { width: kol.l, textAlign: "center" }]}>M</Text>
        <Text style={[st.maly, { width: kol.l, textAlign: "center", color: "#e8c547" }]}>ŻK</Text>
        <Text style={[st.maly, { width: kol.l, textAlign: "center", color: "#e88a47" }]}>ŻCK</Text>
        <Text style={[st.maly, { width: kol.l, textAlign: "center", color: K.czerwony }]}>CK</Text>
        <Text style={[st.maly, { width: kol.pkt, textAlign: "right" }]}>Pkt</Text>
      </View>
      {t.map((r, i) => {
        const moj = r.klubId === s.mojKlub; const k = s.kluby[r.klubId];
        return (
          <Pressable key={r.klubId} onPress={() => onKlub(r.klubId)} style={[st.wiersz, { minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia, backgroundColor: moj ? "rgba(255,255,255,0.06)" : "transparent" }]}>
            <Text style={[st.maly, { width: kol.nr }]}>{i + 1}.</Text>
            <View style={[st.wiersz, { flex: 1, gap: 6, minWidth: 0 }]}>
              {k ? <Herb klub={k} rozmiar={20} /> : null}
              <Text numberOfLines={1} style={[st.tekst, { flex: 1, fontSize: 13.5, fontWeight: moj ? "800" : "400" }]}>{k?.nazwa ?? "?"}</Text>
            </View>
            <Text style={[st.tekst, { width: kol.l, textAlign: "center", fontSize: 13 }]}>{r.m}</Text>
            <Text style={[st.tekst, { width: kol.l, textAlign: "center", fontSize: 13 }]}>{r.zolte}</Text>
            <Text style={[st.tekst, { width: kol.l, textAlign: "center", fontSize: 13 }]}>{r.zoltoCzerwone}</Text>
            <Text style={[st.tekst, { width: kol.l, textAlign: "center", fontSize: 13 }]}>{r.czerwone}</Text>
            <Text style={{ width: kol.pkt, textAlign: "right", color: i === 0 ? M.akcent : K.tekst, fontWeight: "900", fontSize: 15 }}>{r.pkt}</Text>
          </Pressable>
        );
      })}
      <Text style={[st.maly, { marginTop: 8 }]}>Średnio na mecz: najczyściej {s.kluby[t[0].klubId]?.nazwa} ({t[0].naMecz.toFixed(2).replace(".", ",")}), najwięcej kartek {s.kluby[t[t.length - 1].klubId]?.nazwa} ({t[t.length - 1].naMecz.toFixed(2).replace(".", ",")}).</Text>
    </View>
  );
}
