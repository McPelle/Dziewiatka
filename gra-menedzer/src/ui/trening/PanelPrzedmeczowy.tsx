// P60 (2.1.20): trening przedmeczowy — jeden panel w obu karierach (engine/generatorTreningu/przedmeczowe).
// Menedżer: plan indywidualny dla wykonawców SFG i bramkarza (limit sztabu). Zawodnik: gdy jest wykonawcą / bramkarzem —
// trening 1:1 z fokusem na tę umiejętność (ta sama aktywność co w kalendarzu kariery zawodnika).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { analizaRywalaSfg, propozycjePrzedmeczowe, zastosujPrzedmeczowa } from "../../engine/generatorTreningu/przedmeczowe";
import { ustawAktywnosc } from "../../engine/karieraZawodnika/selektory";
import { Sekcja } from "../komponenty";
import { K, st } from "../styl";
import { komunikat } from "../okna";

export function PanelPrzedmeczowy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [, setW] = useState(0);
  const kz = s.karieraZawodnika;
  const lista = propozycjePrzedmeczowe(s).filter((p) => !kz || p.zid === kz.zawodnikId);
  const a = analizaRywalaSfg(s);
  if (!lista.length && kz) return null;
  const zastosuj = (p: (typeof lista)[number]) => {
    if (kz) { ustawAktywnosc(s, { rodzaj: "trening1na1", fokus: { umiej: p.cel }, intensywnosc: "normalna" }); komunikat(`Trening 1:1: ${p.nazwa.toLowerCase()} — do najbliższego meczu.`); }
    else { const e = zastosujPrzedmeczowa(s, p); if (e) komunikat(e); }
    setW((x) => x + 1); odswiez();
  };
  return (
    <Sekcja tytul="Przed meczem — zajęcia indywidualne" ikona="🎯">
      {typeof a === "string" ? <Text style={st.maly}>Rywal: {a}</Text> : (
        <Text style={[st.maly, { color: K.tekst }]}>Rywal: {a.klub} · bramkarz {a.bramkarz ?? "—"} · karne {a.karne ?? "—"} · wolne {a.wolne ?? "—"} · rożne {a.rozne ?? "—"}</Text>
      )}
      {lista.map((p) => (
        <View key={`${p.zid}|${p.cel}`} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
          <Text style={[st.maly, { flex: 1, color: K.tekst }]}>{kz ? "Ty" : p.kto} — {p.nazwa} ({p.powod})</Text>
          <Pressable accessibilityRole="button" disabled={p.wPlanie} onPress={() => zastosuj(p)} style={[st.przyciskMaly, { marginBottom: 0, opacity: p.wPlanie ? 0.5 : 1 }]}>
            <Text style={st.przyciskMalyTekst}>{p.wPlanie ? "✓ w planie" : "Ćwicz"}</Text>
          </Pressable>
        </View>
      ))}
    </Sekcja>
  );
}
