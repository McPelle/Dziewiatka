import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { zl } from "./format";
import { aktywniSponsorzy, bilansKolejki, ileKolejek, nazwaSponsora } from "../engine/sezon";
import type { StanGry } from "../engine/types";
import { K, st, web } from "./styl";
import { BudzetZarzadu } from "./BudzetZarzadu";

/** Centrum finansów klubu (R1): kasa, przychody/koszty na kolejkę, sponsorzy, bilety/karnety, kara PZPN, prognoza sezonu. */
export function Finanse({ s, widoczny, onClose }: { s: StanGry; widoczny: boolean; onClose: () => void }) {
  const k = s.kluby[s.mojKlub];
  if (!k) return null;
  const b = bilansKolejki(s);
  const kolejek = ileKolejek(s);
  const sponsorzy = aktywniSponsorzy(s);
  const cena = s.cenaBiletu ?? 1;
  const karnety = s.karnety ?? 0;
  const prognozaSezon = Math.round(b.bilans * kolejek);
  const wiersz = (etyk: string, wart: string, kolor = K.tekst) => (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={st.tekst}>{etyk}</Text>
      <Text style={[st.tekst, { fontWeight: "800", color: kolor }]}>{wart}</Text>
    </View>
  );

  return (
    <Modal visible={widoczny} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <View style={[st.wiersz, { justifyContent: "space-between", marginBottom: 6 }]}>
              <Text style={st.tytul}>💰 Finanse</Text>
              <Pressable onPress={onClose} hitSlop={6} accessibilityLabel="Zamknij finanse" style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna }}><Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900" }}>✕</Text></Pressable>
            </View>

            <View style={[st.karta, { marginHorizontal: 0, marginBottom: 10 }]}>
              <Text style={[st.maly, { marginBottom: 2 }]}>Stan konta</Text>
              <Text style={{ fontSize: 28, fontWeight: "900", letterSpacing: -0.5, color: k.kasa < 0 ? K.czerwony : K.zielony, ...web({ textShadow: `0 2px 0 rgba(0,0,0,0.6), 0 0 18px ${k.kasa < 0 ? "rgba(255,100,112,0.45)" : "rgba(63,212,127,0.45)"}` }) }}>{zl(k.kasa)}</Text>
              {k.karaPunktowa ? <Text style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>⚖️ Kara PZPN: −{k.karaPunktowa} pkt w tym sezonie (za zadłużenie). Ureguluj finanse, by ją cofnąć.</Text> : null}
            </View>

            <BudzetZarzadu s={s} />
            <Text style={[st.naglowek, { marginTop: 4 }]}>Bilans na kolejkę</Text>
            {wiersz("Sponsorzy", `+${zl(Math.round(b.sponsor))}`, K.zielony)}
            {wiersz("Bilety (dzień meczowy)", `+${zl(Math.round(b.bilety))}`, K.zielony)}
            {wiersz("Pensje i dopłaty", `−${zl(Math.round(b.pensje))}`, K.czerwony)}
            {wiersz("Bilans", `${b.bilans >= 0 ? "+" : ""}${zl(Math.round(b.bilans))}/kolejkę`, b.bilans >= 0 ? K.zielony : K.czerwony)}
            {wiersz("Prognoza na sezon", `${prognozaSezon >= 0 ? "+" : ""}${zl(prognozaSezon)}`, prognozaSezon >= 0 ? K.zielony : K.czerwony)}

            <Text style={[st.naglowek, { marginTop: 14 }]}>Sponsorzy</Text>
            {sponsorzy.length === 0 ? <Text style={st.maly}>Brak aktywnych sponsorów.</Text> : sponsorzy.map((sp, i) => (
              <View key={i} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
                <Text style={st.tekst}>{sp.nazwa} <Text style={st.maly}>({nazwaSponsora(sp.typ)})</Text></Text>
                <Text style={[st.tekst, { fontWeight: "700" }]}>{zl(sp.wartosc)}/sezon</Text>
              </View>
            ))}

            <Text style={[st.naglowek, { marginTop: 14 }]}>Bilety i karnety</Text>
            {wiersz("Cena biletu", cena === 0.7 ? "Tani" : cena === 1.3 ? "Drożej" : cena === 1.6 ? "Premium" : "Normalny")}
            {wiersz("Karnety", karnety ? `${Math.round(karnety * 100)}% pojemności` : "Brak")}
            <Text style={[st.maly, { marginTop: 6 }]}>Ceny biletów i karnety ustawiasz w: Więcej → Mój klub (albo dotknij herbu na pulpicie) → „🎟 Bilety i karnety”.</Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
