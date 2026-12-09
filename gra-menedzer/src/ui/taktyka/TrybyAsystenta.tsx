// Tryby asystenta AUTO na ekranie składu (generatorTaktyki/tryby.ts): Auto, Najmocniejszy, Rotacja, Młodzież, Pod rywala,
// Oszczędzanie. Każdy przycisk przygotowuje CAŁĄ drużynę (skład, ławka, formacja, role i zadania, instrukcje, SFG, plany
// na wynik i zmiany) wg przepisów meczu i włącza AUTO w tym trybie; pod spodem — co asystent zmienił (z odprawy).
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { TRYBY, TRYBY_LISTA, zastosujTryb, type TrybAsystenta } from "../../engine/generatorTaktyki";
import type { StanGry } from "../../engine/types";
import { CZCIONKA, K, st } from "../styl";
import { M } from "../motyw";

export function TrybyAsystenta({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const t = s.taktyka;
  const [info, setInfo] = useState<{ tytul: string; zdania: string[]; blad?: boolean } | null>(null);
  const akt: TrybAsystenta | null = t.auto ? t.asystent?.tryb ?? "auto" : null;
  const wybierz = (tr: TrybAsystenta) => {
    const p = zastosujTryb(s, tr, true);
    if (!p) setInfo({ tytul: "Asystent nie może teraz przygotować planu.", zdania: [], blad: true });
    else if (!p.poprawny) setInfo({ tytul: `Plan niezgodny z przepisami: ${p.bledy.join(", ")}.`, zdania: [], blad: true });
    else setInfo({ tytul: `${TRYBY[tr].nazwa}: ${p.formacja}`, zdania: (p.odprawa?.zmiany ?? []).slice(0, 4) });
    odswiez();
  };
  return (
    <View style={{ marginTop: 8 }}>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 6 }]}>
        {TRYBY_LISTA.map((tr) => (
          <Pressable key={tr} onPress={() => wybierz(tr)} accessibilityRole="button" accessibilityState={{ selected: akt === tr }}
            style={[st.przyciskMaly, { minHeight: 40, justifyContent: "center" }, akt === tr && { borderColor: M.akcent }]}>
            <Text style={[st.przyciskMalyTekst, akt === tr && { color: M.akcent }]}>{TRYBY[tr].krotko}{akt === tr ? " ✓" : ""}</Text>
          </Pressable>
        ))}
      </View>
      {info && (
        <View style={{ marginTop: 6 }}>
          <Text style={{ fontFamily: CZCIONKA, color: info.blad ? K.czerwony : M.akcent, fontSize: 12.5, fontWeight: "800" }}>{info.tytul}</Text>
          {info.zdania.map((z, i) => <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 2 }]}>• {z}</Text>)}
        </View>
      )}
    </View>
  );
}
