// Podgląd składu (2.1.13) — kariera zawodnika: XI najbliższego / ostatniego meczu na boisku, Twój zawodnik wyróżniony. TO SAMO boisko
// (BoiskoGrafika z Blendera) i TE SAME karty (KartaBoisko) co edytor składu menedżera, ale tylko do odczytu — skład ustala trener.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { KatJun, StanGry } from "../engine/types";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz, skalaPerspektywy } from "./Boisko";
import { KartaBoisko } from "./BoiskoEdytor";
import { podgladSkladu } from "./danePulpitu";
import { K, st } from "./styl";
import { SKROT_POZ } from "../data/pozycje";

export function PodgladSkladu({ s, zawodnik, juniorzy }: { s: StanGry; zawodnik: string; juniorzy?: KatJun }) {
  const [ktory, setKtory] = useState<"najblizszy" | "ostatni">("najblizszy");
  const [szer, setSzer] = useState(0);
  const p = podgladSkladu(s, ktory, zawodnik, juniorzy);
  const kartaW = Math.round(Math.max(46, Math.min(60, szer * 0.835 * 0.195)));
  return (
    <View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 6 }}>
        {([["najblizszy", "Najbliższy mecz"], ["ostatni", "Ostatni mecz"]] as const).map(([k, t]) => (
          <Pressable key={k} onPress={() => setKtory(k)} accessibilityRole="button" accessibilityState={{ selected: ktory === k }} style={[st.chip, ktory === k && st.chipAktywny]}>
            <Text style={[{ color: K.tekst, fontWeight: "700" }, ktory === k && st.chipTekstAktywny]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {!p ? <Text style={st.maly}>{ktory === "ostatni" ? "Twoja drużyna nie rozegrała jeszcze meczu w tym sezonie." : "Trener jeszcze nie ustalił składu."}</Text> : (<>
        <Text style={[st.maly, { marginBottom: 6 }]}>{p.opis} · ustawienie {p.formacja} · {p.wXI ? "grasz w pierwszej jedenastce (wyróżniony)" : "nie ma Cię w pierwszej jedenastce"} · tylko podgląd — skład ustala trener.</Text>
        <View style={{ width: "100%", aspectRatio: BOISKO_PROPORCJA }} onLayout={(e) => setSzer(e.nativeEvent.layout.width)} accessibilityLabel={`Skład: ${p.gracze.map((g) => s.zawodnicy[g.id]?.nazwisko).join(", ")}`}>
          {szer > 0 ? (
            <BoiskoGrafika szer={szer} zaokr={12}>
              {p.gracze.map((g) => {
                const o = naObraz(g.x, g.y), w = Math.round(kartaW * skalaPerspektywy(g.y)), z = s.zawodnicy[g.id];
                if (!z) return null;
                return (
                  <View key={g.id} style={{ position: "absolute", left: o.x * szer - w / 2, top: o.y * (szer / BOISKO_PROPORCJA) - w * 0.62, width: w, zIndex: Math.round(g.y) }}>
                    <KartaBoisko s={s} z={z} slot={g.slot as Parameters<typeof KartaBoisko>[0]["slot"]} etykieta={SKROT_POZ[g.slot as keyof typeof SKROT_POZ] ?? g.slot} w={w} wybrany={g.id === zawodnik} />
                  </View>
                );
              })}
            </BoiskoGrafika>
          ) : null}
        </View>
      </>)}
    </View>
  );
}
