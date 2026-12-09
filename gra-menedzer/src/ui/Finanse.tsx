import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { NaglowekArkusza } from "./ds/naglowki";
import { PasekLiczb } from "./ds/ekranyGry";
import { kwotaSkrot } from "./ds/ekrany";
import { zl } from "./format";
import { aktywniSponsorzy, bilansKolejki, ileKolejek, nazwaSponsora } from "../engine/sezon";
import { wplaconoUmowa, wplywySezonu } from "../engine/poprawkiGracza/sponsorzy";
import { finanseSklepu } from "../engine/sklepKibica";
import type { StanGry } from "../engine/types";
import { K, st, web } from "./styl";
import { BudzetZarzadu } from "./BudzetZarzadu";
import { StrukturaBudzetu } from "./StrukturaBudzetu";
import { RachunekSezonu } from "./RachunekSezonu";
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
            <NaglowekArkusza ikona="💰" nadtytul={s.kluby[s.mojKlub]?.nazwa} tytul="Finanse" onZamknij={onClose} />

            {/* tablica finansów (ds/ekranyGry PasekLiczb): stan konta, bilans kolejki i prognoza sezonu — pełne kwoty niżej w sekcjach */}
            <PasekLiczb wKarcie tytul="Stan konta" styl={{ marginTop: 0, marginBottom: 10 }} statystyki={[
              { e: "Kasa", v: kwotaSkrot(k.kasa), kolor: k.kasa < 0 ? K.czerwony : K.zielony },
              { e: "Bilans / kol.", v: `${b.bilans >= 0 ? "+" : ""}${kwotaSkrot(Math.round(b.bilans))}`, kolor: b.bilans >= 0 ? K.zielony : K.czerwony },
              { e: `Prognoza (${kolejek})`, v: `${prognozaSezon >= 0 ? "+" : ""}${kwotaSkrot(prognozaSezon)}`, kolor: prognozaSezon >= 0 ? K.zielony : K.czerwony },
            ]} />
            <Text style={[st.maly, { marginBottom: 8 }]}>Na koncie: <Text style={{ color: k.kasa < 0 ? K.czerwony : K.zielony, fontWeight: "900" }}>{zl(k.kasa)}</Text></Text>
            {k.karaPunktowa ? <Text style={[st.maly, { color: K.czerwony, marginBottom: 8 }]}>Kara PZPN: −{k.karaPunktowa} pkt w tym sezonie (za zadłużenie). Ureguluj finanse, by ją cofnąć.</Text> : null}

            <BudzetZarzadu s={s} />
            <StrukturaBudzetu s={s} />
            <RachunekSezonu s={s} />
            <Sekcja tytul="Bilans na kolejkę" ikona="📊" styl={{ marginHorizontal: 0 }}>
            {wiersz("Sponsorzy i stałe wpływy (plan)", `+${zl(Math.round(b.sponsor))}`, K.zielony, true)}
            {wiersz("Bilety (dzień meczowy)", `+${zl(Math.round(b.bilety))}`, K.zielony)}
            {wiersz("Pensje i dopłaty", `−${zl(Math.round(b.pensje))}`, K.czerwony)}
            {b.stale ? wiersz("Koszty klubu (biuro, obiekt, sztab, wyjazdy)", `−${zl(Math.round(b.stale))}`, K.czerwony) : null}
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
            <Text style={[st.maly, { marginTop: 6 }]}>Ceny biletów i karnety ustawiasz w: Więcej → Mój klub (albo dotknij herbu na pulpicie) → „Bilety i karnety”.</Text>
            </Sekcja>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
