// Ekran „Tworzę świat…” (paczka P17): płynny pasek postępu budowy świata / startu kariery w stylu gry (ds). Silnik pracuje
// kawałkami (engine/etapyAsync.ts) i ogłasza postęp; ten komponent tylko go słucha — przerysowuje się sam, bez rodzica.
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { sluchajPostepu, type PostepPracy } from "../engine/etapyAsync";
import { PasekPostepu } from "./ds/komponenty";
import { KOL, ODST, PROM, TYP } from "./ds/tokeny";

/** `nakladka` — na całym ekranie, nad treścią (start kariery: zasłania listę, żeby nie dało się kliknąć drugi raz). */
export function TworzeSwiat({ tytul, nakladka }: { tytul?: string; nakladka?: boolean }) {
  const [p, setP] = useState<PostepPracy | null>(null);
  useEffect(() => sluchajPostepu(setP), []);
  const proc = p ? Math.round((100 * p.krok) / Math.max(1, p.razem)) : 0;
  const karta = (
    <View style={{ width: "100%", maxWidth: 420, backgroundColor: KOL.pow2, borderRadius: PROM.l, borderWidth: 1, borderColor: KOL.liniaMocna, padding: ODST.l, gap: ODST.s }}>
      <Text style={[TYP.etykieta, { color: KOL.zloto }]}>{tytul ?? p?.etykieta ?? "Tworzę świat…"}</Text>
      <PasekPostepu v={proc} wys={10} plynny etykieta="Postęp tworzenia świata" />
      <View style={{ flexDirection: "row", justifyContent: "space-between", gap: ODST.s }}>
        <Text numberOfLines={1} style={[TYP.maly, { color: KOL.tekst2, flex: 1 }]}>{p?.opis || "Przygotowanie lig i klubów"}</Text>
        <Text style={[TYP.liczba, { color: KOL.tekst }]}>{proc}%</Text>
      </View>
    </View>
  );
  if (!nakladka) return <View style={{ paddingHorizontal: ODST.m, paddingTop: ODST.m }}>{karta}</View>;
  return (
    <View accessibilityViewIsModal style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, backgroundColor: "rgba(6,11,19,0.86)", alignItems: "center", justifyContent: "center", padding: ODST.xl }}>
      {karta}
    </View>
  );
}
