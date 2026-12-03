// Ceremonia wręczenia trofeum (finał STS PP, Superpuchar) — scena 3D ładowana przy pierwszym otwarciu (osobny kawałek JS).
import { ActivityIndicator, Text, View } from "react-native";
import type * as C from "../CeremoniaPucharu3D";
import { leniwy } from "./leniwy";

export const CeremoniaPucharu3D = leniwy<C.PropsCeremonii>(() => import("../CeremoniaPucharu3D").then((m) => m.CeremoniaPucharu3D), {
  zastepczy: () => (
    <View style={{ flex: 1, minHeight: 360, backgroundColor: "#05070d", alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#ffce47" />
      <Text style={{ color: "#c9d1d9", fontSize: 12, marginTop: 8 }}>Wczytywanie ceremonii…</Text>
    </View>
  ),
});
