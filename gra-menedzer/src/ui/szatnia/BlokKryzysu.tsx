// P66 (2.1.20): kryzys mentalny i pomoc psychologa — panel szatni (obie kariery): engine/szatnia/kryzys.
import { useState } from "react";
import { Pressable, Text } from "react-native";
import type { StanGry } from "../../engine/types";
import { rozmowaZPsychologiem, stanKryzysu } from "../../engine/szatnia/kryzys";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { komunikat } from "../okna";

export function BlokKryzysu({ s, zid, styl }: { s: StanGry; zid: string; styl?: object }) {
  const [, setW] = useState(0);
  const z = s.zawodnicy[zid]; if (!z) return null;
  const k = stanKryzysu(s, z); if (!k.aktywny && !k.pomoc) return null;
  const decyduje = s.karieraZawodnika ? s.karieraZawodnika.zawodnikId === zid : z.klubId === s.mojKlub;
  return (
    <Sekcja tytul="Kryzys pewności siebie" ikona="🧠" styl={styl}>
      <Text style={[st.tekst, { color: k.aktywny ? K.czerwony : K.zielony, fontWeight: "800" }]}>{k.aktywny ? `${k.powod}${(k.mecze ?? 0) > 1 ? ` (${k.mecze} mecze)` : ""} — jeszcze ok. ${k.dni} dni` : "po rozmowie z psychologiem — wraca pewność siebie"}</Text>
      {k.aktywny && decyduje ? (
        <Pressable accessibilityRole="button" disabled={!k.psycholog} onPress={() => { const e = rozmowaZPsychologiem(s, zid); if (e) komunikat(e); setW((x) => x + 1); }} style={[st.przyciskMaly, { marginTop: 6, opacity: k.psycholog ? 1 : 0.5 }]}>
          <Text style={st.przyciskMalyTekst}>{k.psycholog ? "Rozmowa z psychologiem sportu" : "Brak psychologa w klubie"}</Text>
        </Pressable>) : null}
      <Text style={[st.maly, { marginTop: 4 }]}>Dobry mecz też pomaga — pewność wraca po udanym występie.</Text>
    </Sekcja>
  );
}
