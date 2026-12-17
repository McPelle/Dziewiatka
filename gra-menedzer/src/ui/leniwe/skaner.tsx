// Skaner twarzy (łatka 1.17.1) — okno ładowane przy pierwszym otwarciu (osobny kawałek JS: silnik dopasowania i ekran skanera).
import { ActivityIndicator, Modal, View } from "react-native";
import type * as S from "../skaner/SkanerTwarzy";
import { leniwy } from "./leniwy";

export const SkanerTwarzy = leniwy<S.PropsSkanera>(() => import("../skaner/SkanerTwarzy").then((m) => m.SkanerTwarzy), {
  zastepczy: () => (
    <Modal visible transparent animationType="fade">
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#ffce47" size="large" /></View>
    </Modal>
  ),
});
