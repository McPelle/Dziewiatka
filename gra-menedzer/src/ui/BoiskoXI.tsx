// Jedenastka kolejki — ta sama grafika boiska (render z Blendera) i te same karty zawodników co ekran „Ustaw skład”.
import { useState } from "react";
import { View } from "react-native";
import type { GraczXI, Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "../engine/types";
import { BoiskoGrafika, BOISKO_PROPORCJA, naObraz, skalaPerspektywy } from "./Boisko";
import { KartaBoisko } from "./BoiskoEdytor";

// y (% pola) linii — jak rzędy siatki w edytorze składu
const LINIA_Y: Record<Pozycja, number> = { NAP: 11, POM: 43, OBR: 75, BR: 91 };
const SLOT_KAT: Record<Pozycja, PozycjaSzczegolowa> = { BR: "BR", OBR: "SO", POM: "SP", NAP: "NAP" };

export function BoiskoXI({ s, gracze, mojaNazwa }: { s: StanGry; gracze: GraczXI[]; mojaNazwa: string }) {
  const [szer, setSzer] = useState(0);
  const linia = (poz: Pozycja) => gracze.filter((g) => g.poz === poz);
  const kartaW = Math.round(Math.max(46, Math.min(60, szer * 0.835 * 0.195)));
  const klubPoNazwie = (n: string) => Object.values(s.kluby).find((k) => k.nazwa === n);
  return (
    <View style={{ width: "100%", aspectRatio: BOISKO_PROPORCJA }} onLayout={(e) => setSzer(e.nativeEvent.layout.width)}>
      {szer > 0 ? (
        <BoiskoGrafika szer={szer} zaokr={12}>
          {(["BR", "OBR", "POM", "NAP"] as Pozycja[]).map((poz) => {
            const g = linia(poz);
            return g.map((gr, i) => {
              const x = g.length === 1 ? 50 : 10 + (80 * i) / (g.length - 1);
              const y = LINIA_Y[poz] - (poz === "POM" && g.length >= 4 && (i === 0 || i === g.length - 1) ? 0 : 0);
              const p = naObraz(g.length === 2 ? (i ? 66 : 34) : g.length === 3 && poz !== "POM" ? [31, 50, 69][i] : x, y);
              const w = Math.round(kartaW * skalaPerspektywy(y));
              const z: Zawodnik = s.zawodnicy[gr.id] ?? ({ id: gr.id, imie: gr.imie, nazwisko: gr.nazwisko, poz: gr.poz, umiej: 0, kondycja: 100, kontuzja: 0, zawieszenie: 0, kartki: 0, numer: 0, wiek: 25 } as unknown as Zawodnik);
              const moj = gr.klub === mojaNazwa;
              return (
                <View key={gr.id} style={{ position: "absolute", left: p.x * szer - w / 2, top: p.y * (szer / BOISKO_PROPORCJA) - w * 0.62, width: w, zIndex: Math.round(y) }}>
                  <KartaBoisko s={s} z={z} slot={SLOT_KAT[poz]} etykieta={poz} w={w} ocena={gr.ocena} klub={klubPoNazwie(gr.klub)} wybrany={moj} />
                </View>
              );
            });
          })}
        </BoiskoGrafika>
      ) : null}
    </View>
  );
}
