// Podgląd do zrzutów skanera (zrzuty.mjs, esbuild + react-native-web, bez expo export): PRAWDZIWY EdytorWygladu — ten sam
// we wszystkich 3 kreatorach — z przyciskiem skanera. #zawodnik (kariera zawodnika / zawodnik w karierze menedżera), #menedzer.
import { createRoot } from "react-dom/client";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { EdytorWygladu } from "../../../src/ui/zawodnik/EdytorWygladu";
import { wartosciBazowe } from "../../../src/ui/zawodnik/wygladSchemat";

declare global { interface Window { __v?: Record<string, number>; __gotowe?: boolean } }

function Edytor({ menedzer }: { menedzer: boolean }) {
  const dna = 0x51a7e5 >>> 0; const wiek = menedzer ? 42 : 18;
  const baza = useMemo(() => wartosciBazowe(dna, 182, 18), [dna]);
  const [v, setV] = useState<Record<string, number>>(baza); window.__v = v; window.__gotowe = true;
  const [wzrost, setWzrost] = useState(182);
  return (
    <View style={{ height: "100vh" as unknown as number, backgroundColor: "#070c14" }}>
      <EdytorWygladu dna={dna} imie="Jan" nazwisko="Testowy" pozS="SP" wiekStart={wiek} wzrost={wzrost} setWzrost={setWzrost} wzrostMin={160} wzrostMax={205}
        klub={null} jersey="#1d4fa8" dodatek="#ffffff" v={v} setV={setV} baza={baza} zakladka="twarz"
        {...(menedzer ? { rolaTwarzy: "trener" as const, wieki: [42, 47, 52, 62] } : {})} />
    </View>
  );
}
createRoot(document.getElementById("root")!).render(<Edytor menedzer={location.hash === "#menedzer"} />);
