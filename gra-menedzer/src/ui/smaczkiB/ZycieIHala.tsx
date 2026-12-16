// 2.0.6 B — profil zawodnika u menedżera: „Życie piłkarza” oraz „Hala i plaża” (te same panele co w karierze zawodnika).
import { useState } from "react";
import { View } from "react-native";
import type { StanGry } from "../../engine/types";
import { Zakladki } from "../komponenty";
import { PanelZycia } from "./PanelZycia";
import { PanelHaliPlazy } from "../futsalPlaza/PanelHaliPlazy";

export function ZycieIHala({ s, zid, odswiez, styl }: { s: StanGry; zid: string; odswiez?: () => void; styl?: object }) {
  const [zak, setZak] = useState<"zycie" | "hala">("zycie");
  return (
    <View style={{ marginTop: 14 }}>
      <Zakladki opcje={[["zycie", "Życie piłkarza"], ["hala", "Hala i plaża"]]} wartosc={zak} na={setZak} />
      {zak === "zycie" ? <PanelZycia s={s} zid={zid} odswiez={odswiez} styl={styl} /> : <PanelHaliPlazy s={s} zid={zid} odswiez={odswiez} styl={styl} />}
    </View>
  );
}
