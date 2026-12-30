// Łatka 1.11.2: okienko podglądu oficjalnej piłki meczu (ekran startu meczu) — ta sama tekstura co w scenie 3D
// (ui/three/pilkaTekstura, ładowana leniwie — bez three.js w pakiecie ekranu meczu), obok nazwa: nasza marka + model.
import { useEffect, useState } from "react";
import { Image, Text, View } from "react-native";
import type { PilkaMeczu } from "../engine/pilki";

export function PodgladPilki({ p, zima, rozmiar = 34, kolor = "#ddd" }: { p: PilkaMeczu; zima?: boolean; rozmiar?: number; kolor?: string }) {
  const [uri, setUri] = useState("");
  useEffect(() => {
    let zyje = true;
    void Promise.all([import("./three/pilkaTekstura"), import("./pilkaHerby")]).then(([m]) => m.podgladPilki(p, !!zima, rozmiar * 2)).then((u) => { if (zyje) setUri(u); }, () => {});
    return () => { zyje = false; };
  }, [p.id, p.nazwa, p.marka.id, zima, rozmiar]);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
      {uri ? <Image source={{ uri }} style={{ width: rozmiar, height: rozmiar }} /> : <Text style={{ fontSize: rozmiar * 0.6 }}>⚽</Text>}
      <Text style={{ color: kolor, fontSize: 11, flexShrink: 1 }}>{zima ? `${p.nazwa} (wersja zimowa)` : p.nazwa}</Text>
    </View>
  );
}
