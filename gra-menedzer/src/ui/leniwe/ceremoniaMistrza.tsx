// Ceremonia dekoracji mistrza ligi (generatorAwansowSpadkow) — scena 3D ładowana przy pierwszym otwarciu (osobny kawałek JS).
import { ActivityIndicator, Text, View } from "react-native";
import type * as C from "../three/CeremoniaMistrzostwa3D";
import { leniwy } from "./leniwy";

export const CeremoniaMistrzostwa3D = leniwy<C.PropsCeremoniiMistrza>(() => import("../three/CeremoniaMistrzostwa3D").then((m) => m.CeremoniaMistrzostwa3D), {
  zastepczy: () => (
    <View style={{ width: "100%", aspectRatio: 16 / 10, backgroundColor: "#0b1020", borderRadius: 12, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#ffce47" />
      <Text style={{ color: "#c9d1d9", fontSize: 12, marginTop: 8 }}>Wczytywanie ceremonii…</Text>
    </View>
  ),
});
