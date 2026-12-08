import React, { useEffect, useRef } from "react";
import { ScrollView, Text, View } from "react-native";
import { mojaLiga } from "../engine/sezon";
import type { StanGry, Wynik } from "../engine/types";
import { Herb } from "./Herb";
import { daneKs } from "../data/sedziowie";
import { kartaObserwatora } from "../engine/generatorSedziow/smaczki";
import { CZCIONKA, K, KOLOR_POZ, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { PlakietkaPoz } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { dec, zl } from "./format";
import { AnalizaPoMeczu } from "./realizm/AnalizaMeczu";
import { analizaDlaWyniku } from "../engine/realizmMeczu/analiza";
import { ostatniMecz, Relacja } from "./mecz/Relacja";

const KOLOR_OCENY = (o: number) => (o >= 8.5 ? K.zielony : o >= 7 ? K.akcent : o >= 5.5 ? K.szary : K.czerwony);

/** Relacja z ostatniego meczu + terminarz sezonu. */
import { oknoFifa } from "../engine/realia5";
import { dataKolejki, kalendarzSzczebla } from "../engine/kalendarz";
import { opisGolaTla } from "../engine/generatorAkcji/tla";
export function Terminarz({ s }: { s: StanGry }) {
  const liga = mojaLiga(s);
  const ostatni = ostatniMecz(s);
  const przew = useRef<any>(null); const yKarty = useRef(0); const yBiez = useRef<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { if (yBiez.current != null && s.kolejka > 3) przew.current?.scrollTo({ y: Math.max(0, yKarty.current + yBiez.current - 160), animated: false }); }, 250); return () => clearTimeout(t); }, [s.kolejka]);
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1; const kal = kalendarzSzczebla(liga.nazwa, poz);

  return (
    <ScrollView ref={przew} style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {s.relacjaPuchar && s.relacjaPuchar.sezon === s.sezon && (s.licznikDni ?? 0) - s.relacjaPuchar.licznik <= 4 && <Relacja s={s} w={s.relacjaPuchar.w} tytul={`🏆 ${s.relacjaPuchar.nazwa}`} />}
      {ostatni && <Relacja s={s} w={ostatni} />}
      <View style={st.karta} onLayout={(e) => { yKarty.current = e.nativeEvent.layout.y; }}>
        <Text style={st.naglowek}>Terminarz — {nazwaLigi(liga.nazwa)}</Text>
        {liga.terminarz.map((pary, r) => {
          const para = pary.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
          const wynik = liga.wyniki[r]?.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub);
          if (!para) {
            return <Text key={r} style={[st.maly, { paddingVertical: 6 }]}>{r + 1}. kolejka — pauza</Text>;
          }
          const dom = s.kluby[para[0]];
          const gosc = s.kluby[para[1]];
          let kolor = K.szary;
          if (wynik) {
            const moje = wynik.dom === s.mojKlub ? wynik.gd : wynik.gg;
            const ich = wynik.dom === s.mojKlub ? wynik.gg : wynik.gd;
            kolor = moje > ich ? K.zielony : moje < ich ? K.czerwony : K.akcent;
          }
          const okno = (s.kluby[s.mojKlub]?.poziom ?? 9) <= 2 ? oknoFifa(r, liga.terminarz.length) : null;
          return (
            <React.Fragment key={r}>
            {okno && <Text style={[st.maly, { paddingVertical: 4, color: M.akcent, textAlign: "center" }]}>🌍 Okno FIFA ({okno}) — przerwa reprezentacyjna</Text>}
            <View onLayout={r === s.kolejka ? (e) => { yBiez.current = e.nativeEvent.layout.y; } : undefined} style={[st.wiersz, { paddingVertical: 7, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia, opacity: r === s.kolejka ? 1 : wynik ? 0.95 : 0.7 }, r === s.kolejka && { backgroundColor: akcentA(0.08), borderRadius: 10, paddingHorizontal: 4 }]}>
              <View style={{ width: 52 }}>
                <Text style={{ color: r === s.kolejka ? M.akcent : K.szary, fontWeight: "800", fontSize: 12 }}>{r + 1}.</Text>
                <Text style={{ color: K.szary, fontSize: 10.5 }} numberOfLines={1}>{dataKolejki(s.sezon, liga.terminarz.length, r, kal).tekst.replace(/\s*\d{4}$/, "").replace(/^(\d+ \S{3})\S*/, "$1")}</Text>
              </View>
              {/* widok „mój klub” jak w FM: plakietka u siebie / na wyjeździe, herb i nazwa rywala, wynik po prawej */}
              <View style={{ width: 24, height: 24, borderRadius: 6, marginRight: 8, alignItems: "center", justifyContent: "center", backgroundColor: dom.id === s.mojKlub ? "rgba(63,212,127,0.16)" : "rgba(90,169,255,0.16)", borderWidth: 1, borderColor: dom.id === s.mojKlub ? "rgba(63,212,127,0.6)" : "rgba(90,169,255,0.6)" }}>
                <Text style={{ color: dom.id === s.mojKlub ? K.zielony : K.niebieski, fontSize: 11, fontWeight: "900" }}>{dom.id === s.mojKlub ? "D" : "W"}</Text>
              </View>
              <Herb klub={dom.id === s.mojKlub ? gosc : dom} rozmiar={26} />
              <View style={{ flex: 1, minWidth: 0, marginLeft: 8 }}>
                <Text numberOfLines={2} style={[st.tekst, { fontSize: 14, fontWeight: "700", lineHeight: 17 }]}>{(dom.id === s.mojKlub ? gosc : dom).nazwa}</Text>
                <Text numberOfLines={1} style={{ color: K.szary, fontSize: 11 }}>{dom.id === s.mojKlub ? "u siebie" : "na wyjeździe"}</Text>
              </View>
              <View style={{ minWidth: 52, marginLeft: 6, paddingVertical: 4, paddingHorizontal: 4, borderRadius: 7, backgroundColor: wynik ? kolor + "33" : r === s.kolejka ? akcentA(0.15) : "transparent", borderWidth: wynik || r === s.kolejka ? 1 : 0, borderColor: wynik ? kolor : M.akcent }}>
                <Text style={{ color: wynik ? kolor : r === s.kolejka ? M.akcent : K.szary, fontWeight: "900", textAlign: "center", fontSize: 14 }}>{wynik ? (wynik.anulowany ? "anul." : `${wynik.gd}:${wynik.gg}${wynik.walkower ? " vo" : ""}`) : r === s.kolejka ? "▶" : "–"}</Text>
              </View>
            </View>
            </React.Fragment>
          );
        })}
      </View>
    </ScrollView>
  );
}

export { ostatniMecz, Relacja } from "./mecz/Relacja";
