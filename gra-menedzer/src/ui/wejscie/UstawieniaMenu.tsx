// EW1 (2.4.0): ustawienia z menu głównego — te same klocki co w karierze (Więcej › Grafika, Więcej › Muzyka), w jednym oknie. Ładowane dopiero po otwarciu.
import { useState } from "react";
import { View } from "react-native";
import { ArkuszEkranu } from "../ds/arkusz";
import { UstawieniaDzwieku } from "../dzwiek/UstawieniaDzwieku";
import { leniwy } from "../leniwe/leniwy";
import { Odtwarzacz } from "../Odtwarzacz";
import { PrzelacznikiDzwieku } from "./Przelaczniki";
import type { UstawieniaGrafiki as UstawieniaGrafikiT } from "../Wiecej";

const UstawieniaGrafiki = leniwy<Parameters<typeof UstawieniaGrafikiT>[0]>(() => import("../Wiecej").then((m) => m.UstawieniaGrafiki));
export function UstawieniaMenu({ widoczne, naZamknij, zakladka = "dzwiek" }: { widoczne: boolean; naZamknij: () => void; zakladka?: "dzwiek" | "grafika" }) {
  const [z, setZ] = useState<"dzwiek" | "grafika">(zakladka);
  return <ArkuszEkranu widoczny={widoczne} onZamknij={naZamknij} ikona="⚙" nadtytul="Menu główne" tytul="Ustawienia" kolumny={false} zakladki={{ opcje: [["dzwiek", "Muzyka i dźwięk"], ["grafika", "Grafika"]], wartosc: z, na: setZ }}>
    {z === "dzwiek" ? <View><PrzelacznikiDzwieku /><View style={{ marginTop: 10 }}><Odtwarzacz /></View><UstawieniaDzwieku /></View> : <UstawieniaGrafiki />}
  </ArkuszEkranu>;
}
