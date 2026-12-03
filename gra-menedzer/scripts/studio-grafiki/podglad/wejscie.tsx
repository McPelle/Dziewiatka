// Studio graficzne — wejście szybkiego buildu (esbuild, react-native → react-native-web) do pętli render → ocena → poprawka.
// To NIE jest build wydania (ten robi expo export + scripts/build-strona.mjs) — tylko podgląd interfejsu w kilka sekund.
import { AppRegistry } from "react-native";
import App from "../../../App";
AppRegistry.registerComponent("main", () => App);
AppRegistry.runApplication("main", { rootTag: document.getElementById("root") });
