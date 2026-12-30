// Ekran treningu stałych fragmentów: scena meczu bez widowni i bez wyniku, na górze pasek z rodzajem ćwiczenia i wynikami (reguły: silnik/trening.ts).
import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { rozpocznijMeczNaZywo } from "../../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../../src/engine/types";
import { MeczGrany3D } from "../../../../src/ui/mecz3d/MeczGrany3D";
import { dobierzStroje } from "../../../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../../../src/ui/three/strojSedziego3d";
import { ustawieniaGry } from "../../podlaczenie/most2";
import type { RodzajTreningu } from "../trening";

/** `klub` — ćwicząca drużyna, `rywal` — kto stoi w murze i w bramce; zapisu gry nie zmienia (nowy mecz tylko w pamięci). */
export function TreningSfg3D({ s, klub, rywal, co = "wolny", onKoniec, ...reszta }: { s: StanGry; klub: string; rywal: string; co?: RodzajTreningu; onKoniec?: () => void } & Partial<React.ComponentProps<typeof MeczGrany3D>>) {
  const [gra] = useState(() => { ustawieniaGry.trening = co; const m = rozpocznijMeczNaZywo(s, klub, rywal, { ziarno: 1 }); m.min = 1; return { m, stroje: zKompletemSedziow(dobierzStroje(s.kluby[klub], s.kluby[rywal], "dom"), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom) }; });
  useEffect(() => { ustawieniaGry.trening = co; return () => { ustawieniaGry.trening = null; }; }, [co]);
  return <View style={StyleSheet.absoluteFill}><MeczGrany3D s={s} m={gra.m} stroje={gra.stroje} widzowie={0} bezPowloki tempo={1} {...reszta} />
    {onKoniec ? <Pressable testID="trening-koniec" accessibilityRole="button" accessibilityLabel="Zakończ trening" onPress={onKoniec} style={{ position: "absolute", left: 14, top: 8, minWidth: 44, minHeight: 36, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(9,18,32,0.86)", zIndex: 60 }}><Text style={{ color: "#fff", fontWeight: "800", fontSize: 13 }}>✕ Koniec</Text></Pressable> : null}</View>;
}
