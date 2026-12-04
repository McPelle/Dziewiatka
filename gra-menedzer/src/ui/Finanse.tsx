import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { zl } from "./format";
import { aktywniSponsorzy, bilansKolejki, ileKolejek, nazwaSponsora } from "../engine/sezon";
import { wplaconoUmowa, wplywySezonu } from "../engine/poprawkiGracza/sponsorzy";
import { finanseSklepu } from "../engine/sklepKibica";
import type { StanGry } from "../engine/types";
import { K, st, web } from "./styl";
import { BudzetZarzadu } from "./BudzetZarzadu";
import { StrukturaBudzetu } from "./StrukturaBudzetu";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych } from "./komponenty";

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
  const wiersz = (etyk: string, wart: string, kolor = K.tekst, pierwszy = false) => <WierszDanych etyk={etyk} wart={wart} kolor={kolor} pierwszy={pierwszy} />;
  const plus = (n: number) => `${n >= 0 ? "+" : ""}${zl(n)}`;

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
              <SiatkaKafli kolumny={2} styl={{ marginTop: 10 }} kafle={[
                { etykieta: "Bilans / kolejkę", wartosc: plus(Math.round(b.bilans)), kolor: b.bilans >= 0 ? K.zielony : K.czerwony },
                { etykieta: `Prognoza (${kolejek} kol.)`, wartosc: plus(prognozaSezon), kolor: prognozaSezon >= 0 ? K.zielony : K.czerwony },
              ]} />
              {k.karaPunktowa ? <Text style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>⚖️ Kara PZPN: −{k.karaPunktowa} pkt w tym sezonie (za zadłużenie). Ureguluj finanse, by ją cofnąć.</Text> : null}
            </View>

            <BudzetZarzadu s={s} />
            <StrukturaBudzetu s={s} />
            <Sekcja tytul="Bilans na kolejkę" ikona="📊" styl={{ marginHorizontal: 0 }}>
            {wiersz("Sponsorzy i stałe wpływy (plan)", `+${zl(Math.round(b.sponsor))}`, K.zielony, true)}
            {wiersz("Bilety (dzień meczowy)", `+${zl(Math.round(b.bilety))}`, K.zielony)}
            {wiersz("Pensje i dopłaty", `−${zl(Math.round(b.pensje))}`, K.czerwony)}
            {wiersz("Bilans", `${b.bilans >= 0 ? "+" : ""}${zl(Math.round(b.bilans))}/kolejkę`, b.bilans >= 0 ? K.zielony : K.czerwony)}
            {wiersz("Prognoza na sezon", `${prognozaSezon >= 0 ? "+" : ""}${zl(prognozaSezon)}`, prognozaSezon >= 0 ? K.zielony : K.czerwony)}
            </Sekcja>

            {(() => { const f = finanseSklepu(s); return f ? (
              <Sekcja tytul="Sklep kibica (sezon)" ikona="🛍" styl={{ marginHorizontal: 0 }}>
                {wiersz("Sprzedaż", `+${zl(Math.round(f.przychod))}`, K.zielony, true)}
                {wiersz("Towar, nadruki, prowizje", `−${zl(Math.round(f.koszt))}`, K.czerwony)}
                {wiersz("Personel, platforma, akcje", `−${zl(Math.round(f.stale))}`, K.czerwony)}
                {wiersz("Wynik sklepu", `${f.zysk >= 0 ? "+" : "−"}${zl(Math.abs(Math.round(f.zysk)))}`, f.zysk >= 0 ? K.zielony : K.czerwony)}
              </Sekcja>
            ) : null; })()}
            <Sekcja tytul="Sponsorzy" ikona="🤝" styl={{ marginHorizontal: 0 }} prawy={<Text style={[st.maly, { fontSize: 12 }]}>{sponsorzy.length}</Text>}>
            {sponsorzy.length > 0 && (() => { const w = wplywySezonu(s); return <Text style={[st.maly, { color: K.zielony, fontWeight: "700", marginBottom: 4 }]}>Wpłynęło w tym sezonie: {zl(w.razem)} (raty {zl(w.raty)}, zaliczki {zl(w.zaliczki)}, premie {zl(w.premie)})</Text>; })()}
            {sponsorzy.length === 0 ? <PustyStan maly ikona="🤝" tytul="Brak aktywnych sponsorów" podpowiedz="Podpisz umowy w Więcej → Sponsorzy." /> : sponsorzy.map((sp, i) => (
              <View key={i} style={[st.wiersz, { justifyContent: "space-between", gap: 10, paddingVertical: 7, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[st.tekst, { fontWeight: "700", fontSize: 14.5 }]} numberOfLines={1}>{sp.nazwa}</Text>
                  <Text style={[st.maly, { fontSize: 12 }]} numberOfLines={1}>{nazwaSponsora(sp.typ)}</Text>
                </View>
                <View style={{ alignItems: "flex-end", flexShrink: 0 }}>
                  <Text style={{ color: K.zielony, fontWeight: "900", fontSize: 15 }}>{zl(sp.wartosc)}</Text>
                  <Text style={[st.maly, { fontSize: 11 }]}>na sezon · wpłynęło {zl(wplaconoUmowa(s, sp))}</Text>
                </View>
              </View>
            ))}
            </Sekcja>

            <Sekcja tytul="Bilety i karnety" ikona="🎟" styl={{ marginHorizontal: 0 }}>
            {wiersz("Cena biletu", cena === 0.7 ? "Tani" : cena === 1.3 ? "Drożej" : cena === 1.6 ? "Premium" : "Normalny", K.tekst, true)}
            {wiersz("Karnety", karnety ? `${Math.round(karnety * 100)}% pojemności` : "Brak")}
            <Text style={[st.maly, { marginTop: 6 }]}>Ceny biletów i karnety ustawiasz w: Więcej → Mój klub (albo dotknij herbu na pulpicie) → „🎟 Bilety i karnety”.</Text>
            </Sekcja>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
