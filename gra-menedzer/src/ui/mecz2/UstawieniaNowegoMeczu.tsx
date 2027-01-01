// Ustawienia → Grafika: „Nowy mecz 3D” i jego ustawienia (długość połowy, rywal, pomoc, kamery). Dotychczasowy mecz zostaje, wybór działa od następnego meczu. Bez three.js i bez silnika.
import { Platform } from "react-native";
import { PanelUstawienMeczu } from "./PanelUstawienMeczu";
import { nowyMeczWlaczony, pobierzNowyMecz, wlaczNowyMecz } from "./przelacznik";

export function UstawieniaNowegoMeczu() { return Platform.OS === "web" ? <PanelUstawienMeczu wlaczony={nowyMeczWlaczony} wlacz={wlaczNowyMecz} pobierz={pobierzNowyMecz} /> : null; }
