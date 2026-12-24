// P57 (2.1.20): nauka pozycji i słabszej nogi — paski postępu, tempo, tygodnie do końca, historia tygodni (obie kariery).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import { planNauki } from "../../engine/generatorTreningu/planNauki";
import { ustawPlanIndywidualny } from "../../engine/generatorTreningu/indywidualne";
import { ustawAktywnosc } from "../../engine/karieraZawodnika/selektory";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { komunikat } from "../okna";

function Pasek({ v, kolor }: { v: number; kolor: string }) {
  return <View style={{ height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden", marginTop: 4 }}><View style={{ width: `${Math.max(0, Math.min(100, v))}%`, height: 8, backgroundColor: kolor }} /></View>;
}
export function PlanNauki({ s, z, odswiez, edycja, styl }: { s: StanGry; z: Zawodnik; odswiez?: () => void; edycja?: boolean; styl?: object }) {
  const [, setW] = useState(0);
  const p = planNauki(s, z);
  const ja = s.karieraZawodnika?.zawodnikId === z.id;
  const trenujNoge = () => {
    if (ja) ustawAktywnosc(s, { rodzaj: "trening1na1", fokus: { umiej: "slabN" }, intensywnosc: "normalna" });
    else { const e = ustawPlanIndywidualny(s, z.id, "slabN"); if (e) { komunikat(e); return; } }
    setW((x) => x + 1); odswiez?.();
  };
  return (
    <Sekcja tytul="Nauka pozycji i słabszej nogi" ikona="🧭" styl={styl}>
      {p.pozycja ? (<>
        <Text style={[st.tekst, { fontWeight: "800" }]}>Pozycja: {p.pozycja.nazwa} — {p.pozycja.postep}%</Text>
        <Pasek v={p.pozycja.postep} kolor={K.akcent} />
        <Text style={[st.maly, { marginTop: 3 }]}>Tempo ok. {p.pozycja.tempo.toFixed(1).replace(".", ",")}% tygodniowo przy pełnej obecności na treningach — zostało ok. {p.pozycja.tygodniDoKonca} tyg.{p.pozycja.hist.length > 1 ? ` Ostatnie tygodnie: ${p.pozycja.hist.slice(-6).map((x) => `${Math.round(x)}%`).join(" → ")}.` : ""}</Text>
      </>) : <Text style={st.maly}>Brak nauki nowej pozycji{ja ? " — możesz poprosić trenera w rozmowie." : " — ustaw ją w Centrum treningu."}</Text>}
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 10 }]}>Słabsza noga: {p.slabaNoga.poziom}/5{p.slabaNoga.poziom < 5 ? ` — do ${p.slabaNoga.poziom + 1}/5: ${p.slabaNoga.doNastepnego}%` : ""}</Text>
      <Pasek v={p.slabaNoga.doNastepnego} kolor={K.zielony} />
      {p.slabaNoga.hist.length > 1 ? <Text style={[st.maly, { marginTop: 3 }]}>Ostatnie tygodnie: {p.slabaNoga.hist.slice(-6).map((x) => x.toFixed(2).replace(".", ",")).join(" → ")}</Text> : null}
      {edycja && p.slabaNoga.poziom < 5 ? (
        <Pressable accessibilityRole="button" disabled={p.slabaNoga.wPlanie} onPress={trenujNoge} style={[st.przyciskMaly, { marginTop: 8, opacity: p.slabaNoga.wPlanie ? 0.5 : 1 }]}>
          <Text style={st.przyciskMalyTekst}>{p.slabaNoga.wPlanie ? "✓ słabsza noga w planie" : ja ? "Trening 1:1: słabsza noga" : "Plan indywidualny: słabsza noga"}</Text>
        </Pressable>) : null}
    </Sekcja>
  );
}
