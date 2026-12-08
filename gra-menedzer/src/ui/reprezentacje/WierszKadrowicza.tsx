// Wiersz kadrowicza na każdej liście powołań / kadry reprezentacji (Polska i rywale): TYLKO imię i nazwisko (klikalne →
// profil zawodnika) oraz klub z herbem. Wzrost, waga, wiek, występy itp. są w profilu, nie na liście.
// Zawodnik z ligi gry → ProfilZawodnika (rodzic); kadrowicz spoza ligi (zagranica, akademia, rywal) → ProfilKadrowicza poniżej.
import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { HerbKlubuNazwa } from "../HerbKlubuNazwa";
import { Twarz } from "../Twarz";
import { WierszDanych } from "../komponenty";
import { K, st } from "../styl";
import { M } from "../motyw";

/** Nazwa klubu bez dopisków technicznych („Lech Poznań (akademia)” → „Lech Poznań”). */
export const klubBezDopiskow = (k?: string | null) => (k ?? "").replace(/\s*\((akademia|CLJ|juniorzy|rezerwy kadry)\)\s*$/i, "").trim();

export function WierszKadrowicza({ s, imie, nazwisko, klub, klubKraj, onPress, wyrozniony, skreslony, lewy, prawy }: {
  s?: Pick<StanGry, "kluby">; imie: string; nazwisko: string; klub?: string | null; klubKraj?: string;
  onPress?: () => void; wyrozniony?: boolean; skreslony?: boolean; lewy?: ReactNode; prawy?: ReactNode;
}) {
  const kl = klubBezDopiskow(klub);
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [st.wiersz, { minHeight: 40, gap: 8, paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia, opacity: pressed ? 0.6 : 1 }]}>
      {lewy}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[st.tekst, { fontSize: 14, fontWeight: "700", color: wyrozniony ? M.akcent : K.tekst, textDecorationLine: skreslony ? "line-through" : "none" }]}>{imie} {nazwisko}</Text>
        {kl ? <View style={[st.wiersz, { gap: 5, marginTop: 2 }]}>
          <HerbKlubuNazwa s={s} nazwa={kl} kraj={klubKraj} rozmiar={14} />
          <Text style={[st.maly, { fontSize: 12, flex: 1 }]} numberOfLines={1}>{kl}</Text>
        </View> : null}
      </View>
      {prawy}
    </Pressable>
  );
}

/** Dane profilu kadrowicza spoza ligi gry (wspólny kształt dla KadrowiczPoza i ZawodnikZ). */
export interface DaneKadrowicza {
  id: string; dna?: number; imie: string; nazwisko: string; poz?: string; klub?: string; klubKraj?: string; kraj?: string;
  dataUr?: string; wiek?: number; wzrost?: number; waga?: number; mecze?: number; gole?: number; kadra?: string; kapitan?: boolean;
}
const POZ: Record<string, string> = { BR: "bramkarz", OBR: "obrońca", POM: "pomocnik", NAP: "napastnik" };

/** Profil kadrowicza spoza ligi gry (prawdziwy zawodnik z zagranicy, junior z akademii, zawodnik rywala). */
export function ProfilKadrowicza({ s, z, onClose }: { s?: Pick<StanGry, "kluby">; z: DaneKadrowicza | null; onClose: () => void }) {
  return (
    <Modal visible={!!z} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" }}>
        <View style={{ backgroundColor: K.tlo, borderTopLeftRadius: 18, borderTopRightRadius: 18, maxHeight: "88%", paddingBottom: 24 }}>
          {z && <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View style={[st.wiersz, { gap: 14 }]}>
              <Twarz seed={z.id} dna={z.dna} rola={z.poz === "BR" ? "bramkarz" : (z.wiek ?? 20) < 19 ? "junior" : "zawodnik"} rozmiar={76} wiek={z.wiek} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.tytul, { fontSize: 21 }]} numberOfLines={2}>{z.imie} {z.nazwisko}</Text>
                {klubBezDopiskow(z.klub) ? <View style={[st.wiersz, { gap: 6, marginTop: 4 }]}>
                  <HerbKlubuNazwa s={s} nazwa={klubBezDopiskow(z.klub)} kraj={z.klubKraj} rozmiar={18} />
                  <Text style={[st.tekst, { flex: 1 }]} numberOfLines={1}>{klubBezDopiskow(z.klub)}</Text>
                </View> : null}
              </View>
            </View>
            <View style={[st.karta, { marginHorizontal: 0, marginTop: 14 }]}>
              {z.kadra ? <WierszDanych pierwszy etyk="Reprezentacja" wart={`${z.kadra}${z.kapitan ? " · kapitan" : ""}`} /> : null}
              {z.poz && POZ[z.poz] ? <WierszDanych pierwszy={!z.kadra} etyk="Pozycja" wart={POZ[z.poz]} /> : null}
              {z.wiek != null ? <WierszDanych etyk="Wiek" wart={`${z.wiek} l.${z.dataUr ? ` (ur. ${z.dataUr})` : ""}`} /> : null}
              {z.wzrost ? <WierszDanych etyk="Wzrost" wart={`${z.wzrost} cm`} /> : null}
              {z.waga ? <WierszDanych etyk="Waga" wart={`${Math.round(z.waga)} kg`} /> : null}
              {z.mecze != null ? <WierszDanych etyk="Występy w kadrze" wart={`${z.mecze}${z.gole != null ? ` (gole: ${z.gole})` : ""}`} /> : null}
            </View>
            <Pressable onPress={onClose} style={[st.przyciskMaly, { alignSelf: "center", marginTop: 8 }]}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
          </ScrollView>}
        </View>
      </View>
    </Modal>
  );
}
