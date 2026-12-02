import { Alert, Platform } from "react-native";

// Wspólne okna systemowe (działają na web/PWA: window.alert/confirm; na natywnych: Alert).
/** Komunikat informacyjny. */
export const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
/** Potwierdzenie nieodwracalnej akcji — `ok` wywoływane tylko po zgodzie gracza. */
export const potwierdz = (t: string, ok: () => void, przycisk = "Tak") => {
  if (Platform.OS === "web") { if (window.confirm(t)) ok(); }
  else Alert.alert("Potwierdź", t, [{ text: "Anuluj", style: "cancel" }, { text: przycisk, style: "destructive", onPress: ok }]);
};
