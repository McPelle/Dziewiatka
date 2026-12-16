// Podgląd do zrzutów „Kalendarz 1:1” (zrzuty.mjs, esbuild + react-native-web, bez expo export):
//   #kz  — PRAWDZIWY ekran kariery zawodnika, zakładka „Kalendarz” (wspólny PanelDnia z perspektywą zawodnika),
//   #men — PRAWDZIWY PanelDnia menedżera w tym samym świecie i klubie.
import { createRoot } from "react-dom/client";
import { useReducer } from "react";
import { ScrollView, View } from "react-native";
import { KarieraZawodnika } from "../../src/ui/zawodnik/KarieraZawodnika";
import { PanelDnia } from "../../src/ui/PanelDnia";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { wczytajDaneGry } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

let ziarno = 4040; Math.random = () => { ziarno = (ziarno + 0x6d2b79f5) | 0; let x = Math.imul(ziarno ^ (ziarno >>> 15), 1 | ziarno); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
declare global { interface Window { __gotowe?: boolean } }

function swiat(): StanGry {
  const s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator");
  stworzKariereZawodnika(s, { imie: "Adam", nazwisko: "Kowal", dataUr: `01.03.${s.sezon - 21}`, pozS: "NAP", noga: "prawa", wzrost: 180, start: "amator", klubId: kl[0].klubId } as never);
  for (let d = 0; d < 400 && (s.okres || s.dzien !== 2); d++) dalejDzienZawodnika(s); // środek tygodnia rozgrywek
  s.samouczekZrobiony = true; // samouczek (modal) nie zasłania zrzutu
  return s;
}

function KZ() {
  const [s] = useReducer((x: StanGry) => x, null, swiat);
  const [, odswiez] = useReducer((x: number) => x + 1, 0);
  window.__gotowe = true;
  return <View style={{ height: "100vh" as unknown as number }}><KarieraZawodnika s={s} odswiez={odswiez} onMenu={() => {}} /></View>;
}
function Men() {
  const [s] = useReducer((x: StanGry) => x, null, () => { const s = swiat(); delete s.karieraZawodnika; s.taktyka.auto = true; return s; });
  const [, odswiez] = useReducer((x: number) => x + 1, 0);
  window.__gotowe = true;
  return <ScrollView style={{ height: "100vh" as unknown as number, backgroundColor: "#070c14" }} contentContainerStyle={{ paddingTop: 12 }}><PanelDnia s={s} odswiez={odswiez} pokazMecz={() => {}} /></ScrollView>;
}
void wczytajDaneGry().then(() => createRoot(document.getElementById("root")!).render(location.hash === "#men" ? <Men /> : <KZ />));
