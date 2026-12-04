// Ścieżka kształcenia trenerów PZPN (Konwencja Trenerska UEFA) jako oś kursów: UEFA C (Grassroots C) → UEFA B →
// UEFA A → UEFA Pro. Pokazuje posiadaną licencję, wymóg obecnego szczebla, kurs w toku (pasek postępu) i dorobek
// potrzebny do zapisu. Pod osią — ścieżki specjalistyczne (Elite Youth A, bramkarskie, futsal) jako opis realiów.
import { Text, View } from "react-native";
import { KURSY, punktyDorobku, type Licencja } from "../../engine/licencje";
import type { StanGry } from "../../engine/types";
import { M } from "../motyw";
import { CZCIONKA, K } from "../styl";

const KROKI: { l: Licencja; nazwa: string; gdzie: string }[] = [
  { l: "C", nazwa: "UEFA C", gdzie: "zwykle klasy A–C" },
  { l: "B", nazwa: "UEFA B", gdzie: "zwykle okręgówka–IV liga" },
  { l: "A", nazwa: "UEFA A", gdzie: "zwykle III i II liga" },
  { l: "PRO", nazwa: "UEFA Pro", gdzie: "I liga i Ekstraklasa" },
];
const RANGA: Record<Licencja, number> = { C: 0, B: 1, A: 2, PRO: 3 };

export function SciezkaLicencji({ s, wymagana }: { s: StanGry; wymagana: Licencja }) {
  const ma = (s.trenerLicencja ?? "C") as Licencja;
  const kurs = s.kursLicencji;
  const dorobek = punktyDorobku(s);
  return (
    <View style={{ marginTop: 10, marginBottom: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        {KROKI.map((k, i) => {
          const zdobyta = RANGA[k.l] <= RANGA[ma], wTrakcie = kurs?.cel === k.l, wym = k.l === wymagana;
          const kolor = zdobyta ? M.akcent : wTrakcie ? K.niebieski : "rgba(255,255,255,0.22)";
          const postep = wTrakcie && k.l !== "C" ? 1 - kurs!.pozostalo / KURSY[k.l as Exclude<Licencja, "C">].tygodnie : 0;
          return (
            <View key={k.l} style={{ flex: 1, alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", alignSelf: "stretch" }}>
                <View style={{ flex: 1, height: 3, backgroundColor: i === 0 ? "transparent" : RANGA[k.l] <= RANGA[ma] ? M.akcent : "rgba(255,255,255,0.15)" }} />
                <View style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: kolor, backgroundColor: zdobyta ? M.akcent : "rgba(8,15,28,0.9)", alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: zdobyta ? K.naZlocie : kolor, fontSize: k.l === "PRO" ? 9.5 : 12, fontWeight: "900", fontFamily: CZCIONKA }}>{k.l === "PRO" ? "PRO" : k.l}</Text>
                </View>
                <View style={{ flex: 1, height: 3, backgroundColor: i === KROKI.length - 1 ? "transparent" : RANGA[k.l] < RANGA[ma] ? M.akcent : "rgba(255,255,255,0.15)" }} />
              </View>
              <Text style={{ color: zdobyta ? K.tekst : K.szary, fontSize: 11, fontWeight: "800", marginTop: 4, fontFamily: CZCIONKA }}>{k.nazwa}</Text>
              <Text style={{ color: K.szary, fontSize: 9.5, textAlign: "center", marginTop: 1, fontFamily: CZCIONKA }}>{k.gdzie}</Text>
              {wym && <Text style={{ color: RANGA[ma] >= RANGA[wymagana] ? K.zielony : K.czerwony, fontSize: 9.5, fontWeight: "800", marginTop: 2, fontFamily: CZCIONKA }}>wymóg ligi</Text>}
              {wTrakcie && <View style={{ width: "80%", height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.12)", marginTop: 3, overflow: "hidden" }}><View style={{ width: `${Math.round(Math.max(0.05, postep) * 100)}%`, height: 4, backgroundColor: K.niebieski }} /></View>}
              {!zdobyta && !wTrakcie && k.l !== "C" && <Text style={{ color: dorobek >= KURSY[k.l as Exclude<Licencja, "C">].pkt ? K.zielony : K.szary, fontSize: 9.5, marginTop: 2, fontFamily: CZCIONKA }}>dorobek {Math.min(dorobek, KURSY[k.l as Exclude<Licencja, "C">].pkt)}/{KURSY[k.l as Exclude<Licencja, "C">].pkt}</Text>}
            </View>
          );
        })}
      </View>
      <Text style={{ color: K.szary, fontSize: 10.5, marginTop: 8, lineHeight: 15, fontFamily: CZCIONKA }}>
        Między kolejnymi stopniami potrzebna jest praktyka z drużyną — na kurs wyższego stopnia dostaje się dopiero z dorobkiem. Obok głównej ścieżki szkoły trenerów prowadzą kursy specjalistyczne: UEFA Elite Youth A (szkolenie w akademiach), UEFA Goalkeeper B i A (trenerzy bramkarzy) oraz UEFA Futsal B.
      </Text>
    </View>
  );
}
