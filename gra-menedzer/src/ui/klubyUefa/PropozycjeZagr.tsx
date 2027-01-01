// Propozycje z zagranicy dla klubu gracza (engine/klubyUefa/propozycje.ts): prawdziwy zawodnik klubu LM/LE/LK do podpisania.
// Wiersz: portret (studio portretów, DNA jak w podglądzie klubu), herb i nazwa klubu, dane zawodnika, warunki, Podpisz / Odrzuć.
import { zlMies } from "../../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { odrzucPropozycjeZagr, przyjmijPropozycjeZagr } from "../../engine/klubyUefa/propozycje";
import type { StanKlubowUefa } from "../../engine/klubyUefa/rynek";
import { imieINazwisko } from "../../engine/odmiana";
import { SKROT_POZ } from "../../data/pozycje";
import { HerbKlubuNazwa } from "../HerbKlubuNazwa";
import { TwarzZawodnika } from "../Twarz";
import { K, KOLOR_POZ, st } from "../styl";
import { zl } from "../format";
import { dzwiekUI } from "../muzyka";
import { komunikat as oknoGry } from "../okna";

const komunikat = (t: string) => oknoGry(t, "Transfer"); // okno w stylu gry (ui/okna)

export function PropozycjeZagr({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const prop = (s as StanGry & { klubyUefa?: StanKlubowUefa }).klubyUefa?.prop ?? [];
  const dzis = s.licznikDni ?? 0;
  const aktualne = prop.filter((p) => p.doDnia >= dzis);
  if (!aktualne.length) return null;
  return (
    <View style={st.karta}>
      <Text style={st.naglowek}>🌍 Propozycje z zagranicy</Text>
      {aktualne.map((p) => {
        const z = p.z; const dni = p.doDnia - dzis;
        return (
          <View key={p.id} style={[st.wiersz, { paddingVertical: 6, gap: 8, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 14 }} numberOfLines={1}>{imieINazwisko(z)}</Text>
              <Text style={[st.maly, { color: K.szary }]} numberOfLines={2}>
                <Text style={{ color: KOLOR_POZ[z.poz], fontWeight: "800" }}>{z.pozS ? SKROT_POZ[z.pozS as keyof typeof SKROT_POZ] : z.poz}</Text> · OVR {Math.floor(z.umiej)} · {z.wiek} l. · {z.kraj}{z.wzrost ? ` · ${z.wzrost} cm` : ""}
              </Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <HerbKlubuNazwa s={s} nazwa={`${p.klub} (${p.kraj})`} rozmiar={16} />
                <Text style={[st.maly, { color: K.tekst, flex: 1 }]} numberOfLines={2}>
                  {p.klub}{p.wypDo ? ` (teraz wypożyczony do: ${p.wypDo})` : ""} — {p.kw ? `odstępne ${zl(p.kw)}` : "rozwiązanie umowy za porozumieniem"} · pensja {zlMies(s, p.pensja)} · {dni <= 0 ? "ostatni dzień" : `jeszcze ${dni} ${dni === 1 ? "dzień" : "dni"}`}
                </Text>
              </View>
            </View>
            <View style={{ gap: 4 }}>
              <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => { const b = przyjmijPropozycjeZagr(s, p.id); if (!b) dzwiekUI("kasa"); odswiez(); if (b) komunikat(b); }}>
                <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Podpisz</Text>
              </Pressable>
              <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { komunikat(odrzucPropozycjeZagr(s, p.id)); odswiez(); }}>
                <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Odrzuć</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}
