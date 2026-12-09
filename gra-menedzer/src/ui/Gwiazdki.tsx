// Gwiazdki raportu skauta (#1158): 0,5–5 co pół gwiazdki, ikony z Ikona (bez emoji). Opcjonalne widełki niepewności
// (przyciemnione gwiazdki między środkiem a górną granicą). Używane w raportach, krótkiej liście i wynikach zleceń.
import { Text, View } from "react-native";
import { Ikona } from "./Ikona";
import { K } from "./styl";
import { M } from "./motyw";
import type { OcenaGwiazdek, Rekomendacja } from "../engine/skautingZlecenia";

export function Gwiazdki({ wartosc, max, rozmiar = 13, kolor = M.akcent }: { wartosc: number; max?: number; rozmiar?: number; kolor?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }} accessibilityLabel={`${wartosc.toLocaleString("pl")} na 5 gwiazdek`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const pel = Math.max(0, Math.min(1, wartosc - i)); const wid = Math.max(0, Math.min(1, (max ?? wartosc) - i));
        return (
          <View key={i} style={{ width: rozmiar, height: rozmiar, marginRight: 1 }}>
            <View style={{ position: "absolute" }}><Ikona nazwa="gwiazda" rozmiar={rozmiar} kolor={K.linia} wypelnienie={0} /></View>
            {wid > pel && <View style={{ position: "absolute", width: rozmiar * wid, overflow: "hidden", opacity: 0.35 }}><Ikona nazwa="gwiazda" rozmiar={rozmiar} kolor={kolor} wypelnienie={1} /></View>}
            {pel > 0 && <View style={{ position: "absolute", width: rozmiar * pel, overflow: "hidden" }}><Ikona nazwa="gwiazda" rozmiar={rozmiar} kolor={kolor} wypelnienie={1} /></View>}
          </View>
        );
      })}
    </View>
  );
}

export const KOLOR_REKOMENDACJI: Record<Rekomendacja, string> = {
  "wyraźne wzmocnienie": "#2ecc71", wzmocnienie: "#7bd88f", "poziom składu": "#3498db", rezerwa: "#f1c40f", "nie dla nas": "#95a5a6",
};

/** Wiersz: teraz ★ · potencjał ★ · rekomendacja · pewność. */
export function OcenaRaportu({ o, kompakt }: { o: OcenaGwiazdek; kompakt?: boolean }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 2 }}>
      <Text style={{ color: K.szary, fontSize: 10.5 }}>teraz</Text><Gwiazdki wartosc={o.teraz} max={o.terazMax} />
      <Text style={{ color: K.szary, fontSize: 10.5 }}>potencjał</Text><Gwiazdki wartosc={o.potencjal} max={o.potMax} kolor={K.zielony} />
      <Text style={{ color: KOLOR_REKOMENDACJI[o.rekomendacja], fontSize: 11, fontWeight: "800" }}>{o.rekomendacja}</Text>
      {!kompakt && <Text style={{ color: K.szary, fontSize: 10.5 }}>pewność {o.pewnosc}%</Text>}
    </View>
  );
}
