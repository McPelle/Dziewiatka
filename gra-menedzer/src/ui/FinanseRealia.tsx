// Łatka 2.1.19 — realia finansów klubu w ekranie Finanse: podział praw medialnych, strefy cenowe biletów, pory meczów
// pod transmisję, kredyt / pożyczka właściciela / faktoring z oceną kapitału do licencji, dotacja gminy, ulga sponsoringowa.
// Silnik: engine/finanseRealia (te same funkcje dla klubów AI i klubu gracza). W karierze zawodnika — tylko podgląd.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  faktoringTV, kapitalWlasnyNetto, mnoznikGodzinyTV, ocenaKapitalu, ofertaFaktoringu, ofertaKredytu, ofertaPozyczki, opisDotacji,
  podstawaUlgi, podzialPuliTV, pozyczkaWlasciciela, prawaMedialneKlubu, slotyTV, splacPozyczkeWlasciciela, sprzedazBiletow, zaciagnijKredyt, type FinanseKlubuR,
} from "../engine/finanseRealia";
import { wlascicielKlubu } from "../engine/generatorFinansow";
import type { StanGry } from "../engine/types";
import { zl } from "./format";
import { K, st } from "./styl";
import { Sekcja, WierszDanych } from "./komponenty";

const pr = (x: number) => `${(x * 100).toFixed(2).replace(".", ",")}%`;
export function FinanseRealia({ s }: { s: StanGry }) {
  const [, setT] = useState(0);
  const k = s.kluby[s.mojKlub]; if (!k) return null;
  const tylkoPodglad = !!s.karieraZawodnika;
  const f = (k as typeof k & { finR?: FinanseKlubuR }).finR ?? {};
  const tv = prawaMedialneKlubu(s, k.id);
  const udz = podzialPuliTV(s, k.poziom).find((x) => x.klubId === k.id);
  const bil = sprzedazBiletow(1000, s.cenaBiletu ?? 1, {});
  const kr = ofertaKredytu(s, k), po = ofertaPozyczki(s, k), fa = ofertaFaktoringu(s, k, tv);
  const oc = ocenaKapitalu(k), ulga = podstawaUlgi(k, wlascicielKlubu(k));
  const akcja = (t: { tekst: string }) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t.tekst }); setT((x) => x + 1); };
  const Przycisk = ({ et, na }: { et: string; na: () => void }) => tylkoPodglad ? null : (
    <Pressable onPress={na} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 4, alignItems: "flex-start" }]}><Text style={st.przyciskMalyTekst}>{et}</Text></Pressable>
  );
  return (
    <Sekcja tytul="Finansowanie i przychody" ikona="🏦" styl={{ marginHorizontal: 0 }}>
      {tv > 0 && udz ? (<>
        <Text style={[st.tekst, { fontWeight: "800" }]}>Prawa medialne — {zl(Math.round(tv))} na sezon</Text>
        {udz.miejsce > 0 ? (<>
          <WierszDanych pierwszy etyk="Część równa" wart={zl(Math.round(udz.rowno))} kolor={K.zielony} />
          <WierszDanych etyk={`Za miejsce w tabeli (${udz.msc}.)`} wart={zl(Math.round(udz.miejsce))} kolor={K.zielony} />
          <WierszDanych etyk="Za renomę (ranking historyczny)" wart={zl(Math.round(udz.ranking))} kolor={K.zielony} />
        </>) : <Text style={st.maly}>Pula ligi dzielona po równo między kluby.</Text>}
      </>) : null}
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 8 }]}>Bilety — strefy cenowe (mnożnik ceny ×{(s.cenaBiletu ?? 1).toFixed(2).replace(".", ",")})</Text>
      {bil.strefy.map((z, i) => <WierszDanych key={z.kod} pierwszy={i === 0} etyk={z.nazwa} wart={`×${(z.cena * (s.cenaBiletu ?? 1)).toFixed(2).replace(".", ",")} ceny bazowej`} />)}
      <Text style={st.maly}>Drożej — mniej kibiców; na derbach i przy dobrej formie popyt mniej wrażliwy na cenę, przy złej pogodzie i niedogodnej porze bardziej. Karnetowicze zapłacili z góry.</Text>
      {k.poziom <= 3 ? (<>
        <Text style={[st.tekst, { fontWeight: "800", marginTop: 8 }]}>Godziny meczów pod transmisję</Text>
        <Text style={st.maly}>{[...new Set(slotyTV(k.poziom))].map((g) => { const m = mnoznikGodzinyTV(k.poziom, g, 9); return `${g}: ${m >= 1 ? "+" : "−"}${Math.abs(Math.round((m - 1) * 100))}%`; }).join(" · ")} frekwencji (jesień/wiosna; zimą wieczór chłodzi trybuny). Godzinę ustala organizator ligi z nadawcą.</Text>
      </>) : null}
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 8 }]}>Kredyt, pożyczka, faktoring</Text>
      {f.kredyt && f.kredyt.saldo > 0 ? <WierszDanych pierwszy etyk={`Kredyt (${pr(f.kredyt.stopa)}), zostało rat: ${f.kredyt.zostalo}`} wart={zl(Math.round(f.kredyt.saldo))} kolor={K.czerwony} /> : null}
      {f.pozyczka && f.pozyczka.saldo > 0 ? <WierszDanych etyk={f.pozyczka.podporzadkowana ? "Pożyczka właściciela (podporządkowana, bez odsetek)" : `Pożyczka właściciela (${pr(f.pozyczka.stopa)})`} wart={zl(Math.round(f.pozyczka.saldo))} kolor={K.czerwony} /> : null}
      {f.pozyczka && f.pozyczka.saldo > 0 ? <Przycisk et={`Spłać pożyczkę właściciela (${zl(Math.round(f.pozyczka.saldo))})`} na={() => akcja(splacPozyczkeWlasciciela(s, k))} /> : null}
      {f.faktoring && f.faktoring.doPotracenia > 0 ? <WierszDanych etyk="Faktoring: raty TV do faktora" wart={zl(Math.round(f.faktoring.doPotracenia))} kolor={K.czerwony} /> : null}
      {kr.odmowa ? <Text style={st.maly}>Bank: {kr.odmowa}.</Text> : (<>
        <Text style={st.maly}>Bank: do {zl(kr.maks)}, oprocentowanie {pr(kr.stopa)} rocznie (stopa referencyjna NBP + marża), rata co kolejkę.</Text>
        <View style={[st.wiersz, { gap: 6, flexWrap: "wrap" }]}>{[1, 2, 3].map((n) => <Przycisk key={n} et={`Kredyt ${zl(kr.maks)} na ${n} ${n === 1 ? "sezon" : "sezony"}`} na={() => akcja(zaciagnijKredyt(s, k, kr.maks, n))} />)}</View>
      </>)}
      {po.odmowa ? <Text style={st.maly}>Właściciel: {po.odmowa}.</Text> : (<>
        <Text style={st.maly}>Właściciel może pożyczyć do {zl(po.maks)}: podporządkowana bez odsetek (do licencji liczy się jak kapitał) albo na odsetkach ustawowych.</Text>
        <View style={[st.wiersz, { gap: 6, flexWrap: "wrap" }]}>
          <Przycisk et="Pożyczka podporządkowana" na={() => akcja(pozyczkaWlasciciela(s, k, po.maks, true))} />
          <Przycisk et="Pożyczka na odsetkach" na={() => akcja(pozyczkaWlasciciela(s, k, po.maks, false))} />
        </View>
      </>)}
      {fa.odmowa ? <Text style={st.maly}>Faktoring: {fa.odmowa}.</Text> : (<>
        <Text style={st.maly}>Faktoring praw TV: {zl(fa.zaliczka)} teraz za {zl(fa.wartosc)} pozostałych rat (dyskonto {zl(fa.dyskonto)}).</Text>
        <Przycisk et="Sceduj raty praw TV na faktora" na={() => akcja(faktoringTV(s, k, tv))} />
      </>)}
      <Text style={[st.maly, { marginTop: 4, color: oc.spelnia ? K.zielony : K.czerwony }]}>Kapitał własny netto (kasa minus zadłużenie): {zl(kapitalWlasnyNetto(k))} — {oc.powod}{oc.dotyczy ? "" : " (wymóg licencji Ekstraklasy)"}.{f.nadzor != null ? " Klub jest pod nadzorem finansowym Komisji ds. Licencji." : ""}</Text>
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 8 }]}>Dotacja gminy</Text>
      {opisDotacji(s, k).map((x, i) => <Text key={i} style={st.maly}>{x}</Text>)}
      <Text style={[st.tekst, { fontWeight: "800", marginTop: 8 }]}>Ulga sponsoringowa dla sponsorów</Text>
      <Text style={st.maly}>{ulga.pkt ? `Firmy wspierające klub odliczą od podstawy opodatkowania 50% wydatku (${ulga.opis}) — argument w negocjacjach z lokalnymi firmami.` : `Brak ulgi: ${ulga.opis}.`}</Text>
    </Sekcja>
  );
}
