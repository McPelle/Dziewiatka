// Budowa ciała w interfejsie: wzrost, waga, BMI i typ sylwetki z ikonami Studia graficznego (Ikona: wzrost/waga/sylwetka).
// Dane: engine/budowa.ts (generator) i engine/budowaGra.ts (zawodnik/trener/sztab/sędzia w stanie gry).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ikona } from "./Ikona";
import { K } from "./styl";
import { M } from "./motyw";
import { typSylwetki, type BudowaCiala } from "../engine/budowa";

const pl = (x: number, m = 1) => x.toFixed(m).replace(".", ",");

/** Pasek „📏 187 cm · ⚖ 82 kg · sylwetka: atletyczny” (kompaktowy — karty trenera, sztabu, sędziego, listy). */
export function BudowaInfo({ b, grajacy = false, nadwaga, wiek, plec, maly }: { b: BudowaCiala; grajacy?: boolean; nadwaga?: number; wiek?: number; plec?: "m" | "k"; maly?: boolean }) {
  const r = maly ? 13 : 15, fs = maly ? 11 : 12;
  const t = typSylwetki(b, grajacy, { wiek, plec });
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Ikona nazwa="wzrost" rozmiar={r} kolor={M.akcent} /><Text style={{ color: K.tekst, fontSize: fs, fontWeight: "700" }}>{b.wzrost} cm</Text></View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Ikona nazwa="waga" rozmiar={r} kolor={M.akcent} /><Text style={{ color: K.tekst, fontSize: fs, fontWeight: "700" }}>{Math.round(b.waga)} kg</Text>
        {nadwaga != null && nadwaga >= 1 ? <Text style={{ color: nadwaga >= 2 ? K.czerwony : K.szary, fontSize: fs - 1 }}> (+{pl(nadwaga)} ponad wagę meczową)</Text> : null}</View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><Ikona nazwa="sylwetka" rozmiar={r} kolor={K.szary} /><Text style={{ color: K.szary, fontSize: fs }}>BMI {pl(b.bmi)} · {t}</Text></View>
    </View>
  );
}

/** Opis słowny sylwetki do profilu (np. „Wysoki i lekki — »szczypiorek«: zwinny, ale przegrywa przepychanki”). */
export function opisSylwetkiDlugi(b: BudowaCiala, grajacy = true, o: { wiek?: number; plec?: "m" | "k" } = {}): string {
  const t = typSylwetki(b, grajacy, o);
  const OPIS: Record<string, string> = {
    "wieża": "„Wieża” — dominuje w powietrzu, groźny przy stałych fragmentach.",
    "szczypiorek": "Wysoki i lekki — „szczypiorek”: dobry zasięg, ale w starciach bark w bark brakuje mu masy.",
    "krępy": "Niski i krępy — nisko osadzony środek ciężkości, trudno go zepchnąć z piłki.",
    "mały technik": "Mały technik — zwrotny, szybki na pierwszych metrach, w powietrzu bez szans.",
    "z brzuszkiem": "Widać „brzuszek” — w starciu ciężki do przesunięcia, ale szybko łapie zadyszkę.",
    "masywny": "Masywny — siła w pojedynkach kosztem zwrotności i wytrzymałości.",
    "chudy": "Szczupły — lekki i wytrzymały, ale łatwo go przepchnąć.",
    "wysoki": "Wysoki — atut w grze górą i przy dośrodkowaniach.",
    "atletyczny": "Atletyczny — sylwetka jak z siłowni, dobry balans siły i szybkości.",
    "proporcjonalny": "Proporcjonalna, typowo piłkarska sylwetka.",
  };
  return OPIS[t] ?? `Sylwetka: ${t}.`;
}

/** Suwak liczby (kreator: wzrost/waga) — dotknięcie toru ustawia wartość, przyciski −/+ dostrajają o krok. */
export function SuwakBudowy({ et, ikona, v, min, max, krok = 1, jedn, ustaw }: { et: string; ikona: "wzrost" | "waga"; v: number; min: number; max: number; krok?: number; jedn: string; ustaw: (x: number) => void }) {
  const [szer, setSzer] = useState(1);
  const ogr = (x: number) => Math.max(min, Math.min(max, Math.round(x / krok) * krok));
  const proc = Math.max(0, Math.min(1, (v - min) / (max - min)));
  return (
    <View style={{ marginTop: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Ikona nazwa={ikona} rozmiar={15} kolor={M.akcent} />
        <Text style={{ color: K.szary, fontSize: 12, fontWeight: "700", flex: 1 }}>{et}</Text>
        <Text style={{ color: K.tekst, fontSize: 14, fontWeight: "900" }}>{krok < 1 ? pl(v) : v} {jedn}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 }}>
        <Pressable onPress={() => ustaw(ogr(v - krok))} accessibilityLabel={`${et} mniej`} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: K.karta2, alignItems: "center", justifyContent: "center" }}><Text style={{ color: K.tekst, fontSize: 18, fontWeight: "800" }}>−</Text></Pressable>
        <Pressable onLayout={(e) => setSzer(Math.max(1, e.nativeEvent.layout.width))} onPress={(e) => ustaw(ogr(min + (e.nativeEvent.locationX / szer) * (max - min)))} accessibilityLabel={et}
          style={{ flex: 1, height: 24, justifyContent: "center" }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.15)" }}>
            <View style={{ width: `${proc * 100}%`, height: 6, borderRadius: 3, backgroundColor: M.akcent }} />
          </View>
          <View style={{ position: "absolute", left: `${proc * 100}%`, marginLeft: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: K.tekst, borderWidth: 2, borderColor: M.akcent }} />
        </Pressable>
        <Pressable onPress={() => ustaw(ogr(v + krok))} accessibilityLabel={`${et} więcej`} style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: K.karta2, alignItems: "center", justifyContent: "center" }}><Text style={{ color: K.tekst, fontSize: 18, fontWeight: "800" }}>+</Text></Pressable>
      </View>
    </View>
  );
}
