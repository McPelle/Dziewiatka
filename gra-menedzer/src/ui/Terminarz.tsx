import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { mojaLiga } from "../engine/sezon";
import type { StanGry, Wynik } from "../engine/types";
import { Herb } from "./Herb";
import { CZCIONKA, K, KOLOR_POZ, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { ostatniMecz, Relacja } from "./mecz/Relacja";
import { KartaMeczu, type MeczKarty } from "./mecz/KartaMeczu";
import { TerminarzLigi } from "./mecz/TerminarzLigi";

/** Relacja z ostatniego meczu + terminarz sezonu. */
import { oknoFifa } from "../engine/realia5";
import { dataKolejki, dateKolejki, kalendarzSzczebla } from "../engine/kalendarz";
import { NaglowekZakladki, TytulSekcji, ZnakWyniku, rodzajWyniku } from "./ds/ekrany";
import { KolumnyUkladu } from "./ds/uklad";
import { sezonTxt } from "./format";

const MIESIAC = ["Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec", "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"];
import { pogodaKolejki, type PogodaKolejki } from "../engine/pogoda/index";

/** Kolor temperatury w terminarzu: mróz — niebieski, chłód — błękit, upał — pomarańcz. */
const kolorTemp = (t: number) => (t <= 0 ? "#7fb6ff" : t <= 8 ? "#a9c9e8" : t >= 28 ? "#ff9a4d" : t >= 22 ? "#f1c27a" : K.szary);
export function Terminarz({ s }: { s: StanGry }) {
  const liga = mojaLiga(s);
  const ostatni = ostatniMecz(s);
  const [karta, setKarta] = React.useState<MeczKarty | null>(null); // karta meczu: relacja / zapowiedź
  const przew = useRef<any>(null); const yKarty = useRef(0); const yBiez = useRef<number | null>(null);
  useEffect(() => { const t = setTimeout(() => { if (yBiez.current != null && s.kolejka > 3) przew.current?.scrollTo({ y: Math.max(0, yKarty.current + yBiez.current - 160), animated: false }); }, 250); return () => clearTimeout(t); }, [s.kolejka]);
  const poz = s.kluby[s.mojKlub]?.poziom ?? 1; const kal = kalendarzSzczebla(liga.nazwa, poz);
  // mechanizm pogody (engine/pogoda): temperatura meczu — rozegrany / prognoza (≤ 10 dni) / norma klimatyczna (dalej)
  const temp = React.useMemo(() => liga.terminarz.map((_, r) => { try { return pogodaKolejki({ ...s } as StanGry, r); } catch { return null; } }), [s.sezon, s.kolejka, s.licznikDni, s.mojKlub]); // eslint-disable-line react-hooks/exhaustive-deps

  // bilans sezonu z perspektywy klubu (belka ekranu)
  const bil = { w: 0, r: 0, p: 0, bz: 0, bs: 0, m: 0 };
  liga.wyniki.forEach((kol) => { const w = kol?.find((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub); if (!w || w.anulowany) return;
    const moje = w.dom === s.mojKlub ? w.gd : w.gg, ich = w.dom === s.mojKlub ? w.gg : w.gd; bil.m++; bil.bz += moje; bil.bs += ich;
    const r = rodzajWyniku(moje, ich); if (r === "W") bil.w++; else if (r === "R") bil.r++; else bil.p++; });
  let ostMiesiac = -1;

  return (
    <ScrollView ref={przew} style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {/* belka ekranu (ds/ekrany): bilans W–R–P, bramki, postęp sezonu */}
      <NaglowekZakladki ikona="📅" nadtytul={`Terminarz · ${nazwaLigi(liga.nazwa)}`} tytul={`Sezon ${sezonTxt(s.sezon)}`}
        podtytul={s.kolejka < liga.terminarz.length ? `Następna: ${s.kolejka + 1}. kolejka · ${dataKolejki(s.sezon, liga.terminarz.length, s.kolejka, kal).tekst}` : "Sezon ligowy zakończony"}
        statystyki={[
          { e: "Mecze", v: `${bil.m}/${liga.terminarz.length}` },
          { e: "W–R–P", v: `${bil.w}–${bil.r}–${bil.p}`, kolor: bil.w > bil.p ? K.zielony : bil.p > bil.w ? K.czerwony : K.tekst },
          { e: "Bramki", v: `${bil.bz}:${bil.bs}` },
          { e: "Zdobyte pkt", v: bil.w * 3 + bil.r, kolor: M.akcent },
        ]} />
      <KolumnyUkladu maks={2}>
      {s.relacjaPuchar && s.relacjaPuchar.sezon === s.sezon && (s.licznikDni ?? 0) - s.relacjaPuchar.licznik <= 4 && <Relacja s={s} w={s.relacjaPuchar.w} tytul={`🏆 ${s.relacjaPuchar.nazwa}`} />}
      {ostatni && <Relacja s={s} w={ostatni} />}
      <View style={st.karta} onLayout={(e) => { yKarty.current = e.nativeEvent.layout.y; }}>
        <Text style={st.naglowek}>Twoje mecze</Text>
        {liga.terminarz.map((pary, r) => {
          const para = pary.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
          const wynik = liga.wyniki[r]?.find((w) => w.dom === s.mojKlub || w.gosc === s.mojKlub);
          if (!para) {
            return <Text key={r} style={[st.maly, { paddingVertical: 6 }]}>{r + 1}. kolejka — pauza</Text>;
          }
          const dom = s.kluby[para[0]];
          const gosc = s.kluby[para[1]];
          const okno = (s.kluby[s.mojKlub]?.poziom ?? 9) <= 2 ? oknoFifa(r, liga.terminarz.length) : null;
          const mies = dateKolejki(s.sezon, liga.terminarz.length, r, kal).getMonth();
          const nowyMies = mies !== ostMiesiac; ostMiesiac = mies;
          const moje = wynik ? (wynik.dom === s.mojKlub ? wynik.gd : wynik.gg) : 0, ich = wynik ? (wynik.dom === s.mojKlub ? wynik.gg : wynik.gd) : 0;
          return (
            <React.Fragment key={r}>
            {nowyMies && <TytulSekcji wKarcie tytul={MIESIAC[mies]} />}
            {okno && <Text style={[st.maly, { paddingVertical: 4, color: M.akcent, textAlign: "center" }]}>🌍 Okno FIFA ({okno}) — przerwa reprezentacyjna</Text>}
            <Pressable onPress={() => setKarta({ dom: para[0], gosc: para[1], wynik: wynik ?? null, liga, kolejka: r, rozgrywki: nazwaLigi(liga.nazwa), data: dataKolejki(s.sezon, liga.terminarz.length, r, kal).tekst })} onLayout={r === s.kolejka ? (e) => { yBiez.current = e.nativeEvent.layout.y; } : undefined} style={({ pressed }) => [st.wiersz, { paddingVertical: 7, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia, opacity: r === s.kolejka ? 1 : wynik ? 0.95 : 0.7 }, r === s.kolejka && { backgroundColor: akcentA(0.08), borderRadius: 10, paddingHorizontal: 4 }, pressed && { opacity: 0.6 }]}>
              <View style={{ width: 52 }}>
                <Text style={{ color: r === s.kolejka ? M.akcent : K.szary, fontWeight: "800", fontSize: 12 }}>{r + 1}.</Text>
                <Text style={{ color: K.szary, fontSize: 10.5 }} numberOfLines={1}>{dataKolejki(s.sezon, liga.terminarz.length, r, kal).tekst.replace(/\s*\d{4}$/, "").replace(/^(\d+ \S{3})\S*/, "$1")}</Text>
                {(() => { const t: PogodaKolejki | null = temp[r]; if (!t) return null; return <Text style={{ color: kolorTemp(t.temp), fontSize: 10, fontWeight: "700" }} numberOfLines={1}>{t.typ === "norma" ? `śr. ${t.temp}°C` : `${t.temp}°C`}{t.zagrozony ? " !" : ""}</Text>; })()}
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
              <View style={{ marginLeft: 6 }}>
                <ZnakWyniku tekst={wynik ? (wynik.anulowany ? "anul." : `${wynik.gd}:${wynik.gg}${wynik.walkower ? " vo" : ""}`) : r === s.kolejka ? "TERAZ" : "–"}
                  rodzaj={wynik && !wynik.anulowany ? rodzajWyniku(moje, ich) : null} nastepny={!wynik && r === s.kolejka} />
              </View>
            </Pressable>
            </React.Fragment>
          );
        })}
        <Text style={[st.maly, { marginTop: 8, textAlign: "center" }]}>Dotknij meczu: rozegrany — relacja, przyszły — zapowiedź.</Text>
      </View>
      <TerminarzLigi s={s} otworz={setKarta} />
      </KolumnyUkladu>
      <KartaMeczu s={s} mecz={karta} onClose={() => setKarta(null)} />
    </ScrollView>
  );
}

export { ostatniMecz, Relacja } from "./mecz/Relacja";
