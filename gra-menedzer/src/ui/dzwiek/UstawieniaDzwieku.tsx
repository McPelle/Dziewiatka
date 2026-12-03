// Ustawienia dźwięku meczu (Więcej → Muzyka): głośność ogólna, głośność trybun, wyciszenie i próbki efektów.
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { CZCIONKA, K, st } from "../styl";
import { WARSTWY_OPCJI, glosnoscWarstwy, przestrzenWlaczona, przyciszanie, subskrybujPrzestrzen, trybPrzestrzeni, ustawGlosnoscWarstwy, ustawPrzestrzen, ustawPrzyciszanie, ustawTrybPrzestrzeni, type TrybUstawien } from "./przestrzen/ustawienia";
import { glosnoscMeczu, glosnoscTrybun, subskrybujDzwiekMeczu, ustawGlosnoscMeczu, ustawGlosnoscTrybun, ustawWyciszenieMeczu, wyciszonyMecz, zagrajProbe } from "./dzwiekMeczu";

const POZ = [0, 0.2, 0.4, 0.6, 0.8, 1];
function Suwak({ et, v, ustaw }: { et: string; v: number; ustaw: (x: number) => void }) {
  return (
    <View style={[st.wiersz, { gap: 6, marginTop: 8, alignItems: "flex-end" }]}>
      <Text style={[st.maly, { width: 72 }]}>{et}</Text>
      {POZ.slice(1).map((x) => (
        <Pressable key={x} onPress={() => ustaw(v >= x - 0.01 && v < x + 0.01 ? x - 0.2 : x)} accessibilityLabel={`${et} ${Math.round(x * 100)}%`} style={{ width: 26, height: 10 + x * 14, borderRadius: 3, backgroundColor: v >= x - 0.01 ? K.akcent : "rgba(255,255,255,0.15)" }} />
      ))}
      <Text style={[st.maly, { marginLeft: 4 }]}>{Math.round(v * 100)}%</Text>
    </View>
  );
}

function Chip({ et, akt, f }: { et: string; akt: boolean; f: () => void }) {
  return (
    <Pressable onPress={f} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.chip, { paddingVertical: 5, paddingHorizontal: 10 }, akt && st.chipAktywny]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "500", fontFamily: CZCIONKA }}>{et}</Text>
    </Pressable>
  );
}

export function UstawieniaDzwieku({ kompakt }: { kompakt?: boolean }) {
  const [, setT] = useState(0);
  useEffect(() => subskrybujDzwiekMeczu(() => setT((x) => x + 1)), []);
  useEffect(() => subskrybujPrzestrzen(() => setT((x) => x + 1)), []);
  if (Platform.OS !== "web") return null;
  const wyc = wyciszonyMecz();
  return (
    <View style={[st.karta, { marginHorizontal: kompakt ? 0 : 12 }]}>
      <Text style={{ color: K.akcent, fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>🏟 DŹWIĘK MECZU</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>Trybuny, gwizdek, piłka, okrzyki i pogoda generowane na żywo — każdy stadion brzmi inaczej (pusta B-klasa z echem, pełna Ekstraklasa pod dachem).</Text>
      <Pressable onPress={() => ustawWyciszenieMeczu(!wyc)} style={[st.chip, { alignSelf: "flex-start", marginTop: 8, paddingVertical: 6, paddingHorizontal: 12 }, !wyc && st.chipAktywny]}>
        <Text style={{ color: wyc ? K.tekst : K.naZlocie, fontWeight: "800", fontSize: 12.5, fontFamily: CZCIONKA }}>{wyc ? "🔇 Wyciszony" : "🔊 Włączony"}</Text>
      </Pressable>
      <Suwak et="Ogólna" v={glosnoscMeczu()} ustaw={ustawGlosnoscMeczu} />
      <Suwak et="Trybuny" v={glosnoscTrybun()} ustaw={ustawGlosnoscTrybun} />
      {WARSTWY_OPCJI.map(({ w, et }) => <Suwak key={w} et={et} v={glosnoscWarstwy(w)} ustaw={(x) => ustawGlosnoscWarstwy(w, x)} />)}
      <Text style={[st.maly, { marginTop: 10 }]}>Dźwięk przestrzenny: trybuny, młyn, klatka gości, ławki i sędzia słychać z ich miejsca względem kamery; pogłos zależy od stadionu i pogody.</Text>
      <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
        <Chip et={przestrzenWlaczona() ? "Przestrzeń: wł." : "Przestrzeń: wył."} akt={przestrzenWlaczona()} f={() => ustawPrzestrzen(!przestrzenWlaczona())} />
        {(([["auto", "Auto"], ["hrtf", "Słuchawki (HRTF)"], ["stereo", "Stereo"], ["mono", "Mono"]]) as [TrybUstawien, string][]).map(([t, et]) => <Chip key={t} et={et} akt={trybPrzestrzeni() === t} f={() => ustawTrybPrzestrzeni(t)} />)}
        <Chip et="Przyciszaj pod głos" akt={przyciszanie()} f={() => ustawPrzyciszanie(!przyciszanie())} />
      </View>
      {!kompakt && (
        <View style={[st.wiersz, { gap: 6, marginTop: 10, flexWrap: "wrap" }]}>
          {([["📣 Gwizdek", () => zagrajProbe("gwizdek", { rodzaj: "przewinienie" })], ["⚽ Strzał", () => zagrajProbe("kopniecie", { rodzaj: "strzal" })], ["🥅 Słupek", () => zagrajProbe("odbicie", { powierzchnia: "slupek" })], ["🗣 Trener", () => zagrajProbe("okrzykTrenera")]] as [string, () => void][]).map(([t, f]) => (
            <Pressable key={t} onPress={f} style={[st.chip, { paddingVertical: 5, paddingHorizontal: 10 }]}><Text style={{ color: K.tekst, fontSize: 12, fontFamily: CZCIONKA }}>{t}</Text></Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
