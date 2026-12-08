// Dwustopniowy wybór regionu (województwo → podokręg) zamiast ~110 chipów naraz — Szybki mecz i Wyzwania.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SCIEZKI } from "../data/sciezki";
import { sortujGrupy } from "../engine/kolejnoscGrup";
import { CZCIONKA, K, st } from "./styl";

const czesci = (nazwa: string) => { const i = nazwa.indexOf(" — "); return i < 0 ? [nazwa, ""] : [nazwa.slice(0, i), nazwa.slice(i + 3)]; };
const WOJ = [...new Set(SCIEZKI.map((x) => czesci(x.nazwa)[0]))];
/** Etykieta jak w Nowej karierze: „Małopolska” → „Małopolskie”, „Kujawsko-Pomorskie” → „Kujawsko-pomorskie”. */
const etykietaWoj = (w: string) => (w === "Małopolska" ? "Małopolskie" : w.replace(/-(\p{Lu})/u, (_, c: string) => "-" + c.toLowerCase()));

export function WyborRegionu({ region, onWybierz }: { region: number; onWybierz: (i: number) => void }) {
  const [woj, setWoj] = useState(() => czesci(SCIEZKI[region]?.nazwa ?? "")[0]);
  const podokregi = sortujGrupy(SCIEZKI.map((x, i) => ({ i, n: czesci(x.nazwa) })).filter((x) => x.n[0] === woj), (x) => x.n[1]);
  const Chip = ({ akt, t, on }: { akt: boolean; t: string; on: () => void }) => (
    <Pressable onPress={on} style={[st.chip, { marginRight: 0, marginBottom: 0, paddingHorizontal: 12 }, akt && st.chipAktywny]}>
      <Text style={[{ color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }, akt && st.chipTekstAktywny]}>{t}</Text>
    </Pressable>
  );
  return (
    <View>
      <Text style={[st.maly, { marginBottom: 6 }]}>Województwo</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {WOJ.map((w) => <Chip key={w} akt={w === woj} t={etykietaWoj(w)} on={() => { setWoj(w); const p = SCIEZKI.findIndex((x) => czesci(x.nazwa)[0] === w); if (p >= 0) onWybierz(p); }} />)}
      </View>
      {podokregi.length > 1 && (<>
        <Text style={[st.maly, { marginTop: 10, marginBottom: 6 }]}>Podokręg</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {podokregi.map((p) => <Chip key={p.i} akt={p.i === region} t={p.n[1] || etykietaWoj(p.n[0])} on={() => onWybierz(p.i)} />)}
        </View>
      </>)}
    </View>
  );
}
