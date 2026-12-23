// 2.1.20 (sesja 3) — mecz hali i plaży w nowej scenie meczu 3D (MeczGrany3D sesji 4: ten sam rdzeń, kamera, światło i fizyka co 11 × 11).
// Montaż w PRAWDZIWYM obiekcie drużyny gospodarzy (obiektDruzyny → stadionFP: hala z trybunami, oświetleniem, bandami LED i tablicą,
// arena plażowa z piaskiem i trybunami), z profilem dyscypliny (profilDyscypliny3d: wymiary z Przepisu 1, piłka z Przepisu 2, podłoże,
// kamery, stroje wg Przepisu 4 — modelPostaci) i minutami z silnika hali (minutaFP: gole w minutach relacji, faule akumulowane, czerwona
// kartka) — wynik sceny = wynik ligi (jeden organizm). Mostem jest mecz3d/mostFP (sesja 4): ZrodloFP + HalaSceny.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { LigaFP, MeczFP } from "../../engine/futsalPlaza/typy";
import { MeczGrany3D } from "../leniwe/trojwymiar";
import type { StanGry } from "../../engine/types";
import { scenaMeczuFP } from "./scenaMeczuFP";
export { scenaMeczuFP };
import type { Obiekt } from "./obiekt3dBudowa";

/** Przycisk „Obejrzyj mecz w 3D” i scena na pełnym ekranie (zamknięcie po meczu albo przyciskiem). */
export function Mecz3DFP({ s, mecz }: { s: StanGry; mecz: { L: LigaFP; kol: number; m: MeczFP; obiekt: Obiekt; nazwy: [string, string] } | null }) {
  const [gra, setGra] = useState(false);
  if (!mecz) return null;
  if (!gra) return (
    <Pressable onPress={() => setGra(true)} style={{ backgroundColor: "#1e3a8a", padding: 10, borderRadius: 8, marginVertical: 6 }}>
      <Text style={{ color: "#fff", fontWeight: "800", textAlign: "center" }}>🎬 Obejrzyj mecz w 3D — {mecz.nazwy[0]} {mecz.m.ga}:{mecz.m.gb} {mecz.nazwy[1]}</Text>
    </Pressable>);
  const sc = scenaMeczuFP(s, mecz.L, mecz.kol, mecz.m, mecz.obiekt, mecz.nazwy);
  return (
    <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 50, backgroundColor: "#000" }}>
      <MeczGrany3D s={s} hala={sc.hala} dyscyplina={sc.dyscyplina} onKoniec={() => setTimeout(() => setGra(false), 4000)} />
      <Pressable onPress={() => setGra(false)} style={{ position: "absolute", top: 12, right: 12, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 }}>
        <Text style={{ color: "#fff", fontWeight: "800" }}>✕ Zamknij</Text>
      </Pressable>
    </View>);
}
