import { podatekKlubu } from "../engine/podatekNieruchomosci"; // punkt 108
import { Text, View } from "react-native";
import { ArkuszEkranu } from "./ds/arkusz"; // P10: jeden arkusz ekranu (nagłówek, liczby, 2 kolumny na tablecie)
import { kwotaSkrot } from "./ds/ekrany";
import { zl } from "./format";
import { aktywniSponsorzy, bilansKolejki, ileKolejek, nazwaSponsora } from "../engine/sezon";
import { wplaconoUmowa, wplywySezonu } from "../engine/poprawkiGracza/sponsorzy";
import { finanseSklepu } from "../engine/sklepKibica";
import type { StanGry } from "../engine/types";
import { K, st } from "./styl";
import { BudzetZarzadu } from "./BudzetZarzadu";
import { StrukturaBudzetu } from "./StrukturaBudzetu";
import { FinanseRealia } from "./FinanseRealia";
import { RachunekSezonu } from "./RachunekSezonu";
import { PustyStan, Sekcja, WierszDanych } from "./komponenty";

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
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} ikona="💰" nadtytul={s.kluby[s.mojKlub]?.nazwa} tytul="Finanse" tytulLiczb="Stan konta"
      // tablica finansów (ds/ekranyGry PasekLiczb): stan konta, bilans kolejki i prognoza sezonu — pełne kwoty niżej w sekcjach
      liczby={[
        { e: "Kasa", v: kwotaSkrot(k.kasa), kolor: k.kasa < 0 ? K.czerwony : K.zielony },
        { e: "Bilans / kol.", v: `${b.bilans >= 0 ? "+" : ""}${kwotaSkrot(Math.round(b.bilans))}`, kolor: b.bilans >= 0 ? K.zielony : K.czerwony },
        { e: `Prognoza (${kolejek})`, v: `${prognozaSezon >= 0 ? "+" : ""}${kwotaSkrot(prognozaSezon)}`, kolor: prognozaSezon >= 0 ? K.zielony : K.czerwony },
      ]}
      podtytul={<>Na koncie: <Text style={{ color: k.kasa < 0 ? K.czerwony : K.zielony, fontWeight: "900" }}>{zl(k.kasa)}</Text>{k.karaPunktowa ? <Text style={{ color: K.czerwony }}>{`\nKara PZPN: −${k.karaPunktowa} pkt w tym sezonie (za zadłużenie). Ureguluj finanse, by ją cofnąć.`}</Text> : null}</>}>
            <BudzetZarzadu s={s} />
            <StrukturaBudzetu s={s} />
            <FinanseRealia s={s} />
            <RachunekSezonu s={s} />
            <PodatekNieruchomosci s={s} /* punkt 108 */ />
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
    </ArkuszEkranu>
  );
}


function PodatekNieruchomosci({ s }: { s: StanGry }) {
  const k = s.kluby[s.mojKlub]; if (!k || s.karieraZawodnika || k.zakladanie?.obiekt !== "budowa") return null; // tylko własny obiekt klubu
  const p = podatekKlubu(k);
  return (
    <Sekcja tytul="Podatek od nieruchomości — własny stadion" ikona="🏟" styl={{ marginHorizontal: 0 }}>
      {p.naliczany ? (<>
        <WierszDanych etyk="Wartość budowli (boisko z trybuną)" wart={zl(p.wartosc)} pierwszy />
        <WierszDanych etyk="Podatek roczny (2% wartości)" wart={zl(p.roczny)} />
        <WierszDanych etyk={`Rata miesięczna (od stycznia ${p.odRoku})`} wart={zl(p.rata)} />
        <Text style={[st.maly, { marginTop: 4 }]}>Ustawa o podatkach i opłatach lokalnych: od budowli 2% wartości rocznie, obowiązek od 1 stycznia roku po oddaniu obiektu, raty na rachunek gminy do 15. dnia miesiąca (za styczeń do 31 stycznia). Rada gminy może uchwalić niższą stawkę albo zwolnienie.</Text>
      </>) : <Text style={st.maly}>Bez podatku — {p.powod}.</Text>}
      <Text style={[st.maly, { fontSize: 10.5, color: K.szary }]}>Model gry: wartość budowli = koszt budowy z zakładania klubu; grunt i szatnie poza modelem.</Text>
    </Sekcja>
  );
}

