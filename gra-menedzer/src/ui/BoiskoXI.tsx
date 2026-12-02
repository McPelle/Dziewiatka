import { useState } from "react";
import { Text, View } from "react-native";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz } from "./Boisko";
import type { GraczXI, Pozycja } from "../engine/types";
import { K } from "./styl";
import { dec } from "./format";

const KOLOR_OCENY = (o: number) => (o >= 8.5 ? K.zielony : o >= 7 ? "#ffce47" : o >= 5.5 ? "#9db0c6" : "#ff6470");
// y (% od góry) dla każdej linii — atak u góry, bramkarz na dole.
const LINIA_Y: Record<Pozycja, number> = { NAP: 13, POM: 38, OBR: 64, BR: 87 };
const KOLOR_POZ: Record<Pozycja, string> = { BR: "#ffce47", OBR: "#5aa9ff", POM: "#3fd47f", NAP: "#ff6470" };

function Zawodnik({ g, x, y, moj }: { g: GraczXI; x: number; y: number; moj: boolean }) {
  return (
    <View style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: 76, marginLeft: -38, marginTop: -26, alignItems: "center" }}>
      {/* koszulka / marker */}
      <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: KOLOR_POZ[g.poz], borderWidth: moj ? 2 : 1, borderColor: moj ? "#fff" : "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center" }}>
        {/* ocena w rogu */}
        <View style={{ position: "absolute", top: -8, right: -10, minWidth: 24, height: 18, paddingHorizontal: 3, borderRadius: 5, backgroundColor: KOLOR_OCENY(g.ocena), alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(0,0,0,0.3)" }}>
          <Text style={{ color: K.tlo, fontWeight: "900", fontSize: 10 }}>{dec(g.ocena, 1)}</Text>
        </View>
        <Text style={{ color: K.tlo, fontWeight: "900", fontSize: 11 }}>{g.poz}</Text>
      </View>
      {/* nazwisko */}
      <View style={{ marginTop: 3, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 5, paddingHorizontal: 4, paddingVertical: 1, maxWidth: 76 }}>
        <Text numberOfLines={1} style={{ color: "#fff", fontSize: 10, fontWeight: moj ? "800" : "600", textAlign: "center" }}>{g.nazwisko}</Text>
      </View>
    </View>
  );
}

export function BoiskoXI({ gracze, mojaNazwa }: { gracze: GraczXI[]; mojaNazwa: string }) {
  const [szer, setSzer] = useState(0);
  const linia = (poz: Pozycja) => gracze.filter((g) => g.poz === poz);
  // boisko z Blendera (lekka perspektywa) — pozycje przeliczane homografią na punkt obrazu
  return (
    <View style={{ width: "100%", aspectRatio: BOISKO_PROPORCJA }} onLayout={(e) => setSzer(e.nativeEvent.layout.width)}>
      {szer > 0 ? (
        <BoiskoGrafika szer={szer} zaokr={12}>
          {(["BR", "OBR", "POM", "NAP"] as Pozycja[]).map((poz) => {
            const g = linia(poz);
            return g.map((z, i) => {
              const p = naObraz(((i + 1) / (g.length + 1)) * 100, LINIA_Y[poz]);
              return <Zawodnik key={z.id} g={z} x={p.x * 100} y={p.y * 100} moj={z.klub === mojaNazwa} />;
            });
          })}
        </BoiskoGrafika>
      ) : null}
    </View>
  );
}
