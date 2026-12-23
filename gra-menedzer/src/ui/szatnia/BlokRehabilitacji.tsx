// P56 (2.1.20): decyzje o leczeniu urazu — panel szatni (obie kariery): engine/rehabilitacja.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { konsultacjaSpecjalisty, opcjeRehabilitacji, wybierzRehabilitacje } from "../../engine/rehabilitacja";
import { Sekcja } from "../komponenty";
import { st } from "../styl";
import { komunikat } from "../okna";

const NAZWA: Record<string, string> = { pelna: "pełna rehabilitacja", szybka: "szybszy powrót", operacja: "operacja", zachowawcza: "leczenie zachowawcze" };
export function BlokRehabilitacji({ s, zid, styl }: { s: StanGry; zid: string; styl?: object }) {
  const [, setW] = useState(0);
  const z = s.zawodnicy[zid]; if (!z) return null;
  const o = opcjeRehabilitacji(s, z); if (!o) return null;
  const ja = s.karieraZawodnika?.zawodnikId === zid;
  const akcja = (f: () => string | null) => { const e = f(); if (e) komunikat(e); setW((x) => x + 1); };
  const pierwsza = z.uraz?.decyzja == null;
  return (
    <Sekcja tytul={ja ? "Leczenie — decyzja z lekarzem klubu" : "Leczenie urazu"} ikona="🩹" styl={styl}>
      <Text style={st.maly}>Zostało ok. {o.pozostalo} dni · wybrano: {NAZWA[o.decyzja]}{o.spec ? " · po konsultacji u specjalisty" : ""}</Text>
      {o.decyduje && pierwsza ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          {(o.ciezki ? ["operacja", "zachowawcza"] : ["pelna", "szybka"]).map((d) => (
            <Pressable key={d} accessibilityRole="button" onPress={() => akcja(() => wybierzRehabilitacje(s, zid, d as never))} style={[st.przyciskMaly, { marginBottom: 0, maxWidth: "100%" }]}>{/* SE2: długi opis zawija się w przycisku zamiast wyjść poza kartę */}
              <Text style={[st.przyciskMalyTekst, { flexShrink: 1 }]}>{NAZWA[d]}{(d === "szybka" || d === "zachowawcza") && o.skrotDni ? ` (−${o.skrotDni} dni, większe ryzyko nawrotu)` : ""}</Text>
            </Pressable>))}
        </View>) : null}
      {o.decyduje && !o.spec ? (
        <Pressable accessibilityRole="button" onPress={() => akcja(() => konsultacjaSpecjalisty(s, zid))} style={[st.przyciskMaly, { marginTop: 6 }]}>
          <Text style={st.przyciskMalyTekst}>Wyjazd do specjalisty ({o.kosztSpecjalisty.toLocaleString("pl")} zł)</Text>
        </Pressable>) : null}
    </Sekcja>
  );
}
