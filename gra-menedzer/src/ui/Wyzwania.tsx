// Ekran trybu „Wyzwania”: wybór regionu i scenariusza → kariera startuje od razu w wyznaczonym klubie z celem.
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SCIEZKI } from "../data/sciezki";
import { rozpocznijKariere } from "../engine/sezon";
import { nowaGra } from "../engine/swiat";
import type { StanGry } from "../engine/types";
import { WYZWANIA, ustawWyzwanie, type DefWyzwania } from "../engine/wyzwania";
import { Herb } from "./Herb";
import { CZCIONKA, K, st } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { BelkaEkranu } from "./ds/naglowki";
import { WyborRegionu } from "./WyborRegionu";
import { TytulSekcji } from "./ds/ekrany";
import { Ikona, KafelIkony, ikonaDla } from "./Ikona";
import { KOL, ODST, PROM, TYP, CIEN, GRAD, WEB } from "./ds/tokeny";
import { kaskada } from "./ds/ruch";
import { M, akcentA } from "./motyw";

// ikona wektorowa scenariusza (emoji z engine/wyzwania → zestaw ikon gry; brak odpowiednika → emoji)
const IKONA_WYZWANIA: Record<string, string> = { "🧗": "wykres", "🛟": "krzyz", "🏰": "tarcza", "⚔️": "flaga", "⚔": "flaga", "🚒": "ogien", "👠": "puchar" };
const ikonaWyzwania = (e: string) => IKONA_WYZWANIA[e] ?? ikonaDla(e);

export function Wyzwania({ onStart, onWstecz, ukonczone }: { onStart: (s: StanGry) => void; onWstecz: () => void; ukonczone?: Record<string, boolean | undefined> }) {
  const [region, setRegion] = useState(() => Math.max(0, SCIEZKI.findIndex((x) => x.nazwa.startsWith("Pomorskie"))));
  const [trener, setTrener] = useState("");
  const swiaty = useRef(new Map<number, StanGry>());
  const swiat = (i: number) => { let w = swiaty.current.get(i); if (!w) { w = nowaGra("Trener", SCIEZKI[i]); swiaty.current.set(i, w); } return w; };
  const s = useMemo(() => swiat(region), [region]);
  const start = (d: DefWyzwania) => {
    const w = swiat(region); swiaty.current.delete(region); // ten sam świat, który widać na liście (ten sam klub)
    const id = d.wybierzKlub(w); if (!id) return;
    w.trener = trener.trim() || "Trener";
    rozpocznijKariere(w, id); ustawWyzwanie(w, d);
    onStart(w);
  };
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo }}>
    <BelkaEkranu tytul="Wyzwania" ikona="🎯" podtytul="Scenariusze z celem i terminem — klub dobiera gra" onWstecz={onWstecz} />
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={st.maly}>Gotowe scenariusze z celem i terminem. Klub dobiera gra — Ty masz dowieźć wynik. Po wyzwaniu kariera toczy się dalej normalnie.</Text>
      <TextInput value={trener} onChangeText={setTrener} placeholder="Imię i nazwisko trenera" placeholderTextColor={K.szary} accessibilityLabel="Imię i nazwisko trenera" style={[st.input, { marginTop: 12 }]} />
      <TytulSekcji tytul="Region" styl={{ marginHorizontal: 0, marginBottom: ODST.s }} />
      <WyborRegionu region={region} onWybierz={setRegion} />
      <TytulSekcji tytul="Scenariusze" licznik={WYZWANIA.length} styl={{ marginHorizontal: 0 }} />
      {WYZWANIA.map((d, i) => { const id = d.wybierzKlub(s); const k = id ? s.kluby[id] : null; const ok = ukonczone?.[`wyz_${d.id}`]; const ik = ikonaWyzwania(d.ikona); return (
        <View key={d.id} style={{ marginTop: ODST.m, padding: ODST.l - 2, borderRadius: PROM.l, overflow: "hidden", borderWidth: 1, borderColor: ok ? K.akcent2 : KOL.linia, backgroundColor: KOL.pow1, ...CIEN[1],
          ...(WEB ? { backgroundColor: "rgba(14,24,38,0.97)", backgroundImage: GRAD.karta } as object : {}), ...kaskada(i, 35) }}>
          <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: d.trudnosc === 3 ? KOL.blad : d.trudnosc === 2 ? KOL.ostrzezenie : KOL.sukces }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {ik ? <KafelIkony nazwa={ik} rozmiar={46} /> : <Text style={{ fontSize: 30 }}>{d.ikona}</Text>}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={[TYP.h3, { color: KOL.tekst }]}>{d.nazwa}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 2, marginTop: 2 }}>
                {[1, 2, 3].map((n) => <Ikona key={n} nazwa="gwiazda" rozmiar={14} kolor={n <= d.trudnosc ? M.akcent : "rgba(255,255,255,0.2)"} wypelnienie={n <= d.trudnosc ? 0.9 : 0} />)}
                <Text style={[TYP.mikro, { color: KOL.tekst3, marginLeft: 6 }]}>{d.sezony} {d.sezony === 1 ? "sezon" : "sezony"}</Text>
              </View>
            </View>
            {ok ? <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, minHeight: 26, borderRadius: PROM.pelny, backgroundColor: "rgba(63,212,127,0.14)", borderWidth: 1, borderColor: "rgba(63,212,127,0.5)" }}>
              <Ikona nazwa="zaznacz" rozmiar={13} kolor={KOL.sukces} grubosc={2.6} /><Text style={{ color: KOL.sukces, fontSize: 11, fontWeight: "900" }}>ZALICZONE</Text></View> : null}
          </View>
          <Text style={[st.maly, { marginTop: 8 }]}>{d.opis}</Text>
          {k ? <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: KOL.linia }}>
            <Herb klub={k} rozmiar={34} />
            <View style={{ flex: 1, minWidth: 0 }}><Text numberOfLines={1} style={[st.tekst, { fontSize: 13.5, fontWeight: "800" }]}>{k.nazwa}</Text><Text numberOfLines={1} style={[st.maly, { fontSize: 11.5 }]}>{nazwaLigi(s.ligi[k.poziom - 1]?.nazwa)}</Text></View>
            <Pressable onPress={() => start(d)} accessibilityRole="button" accessibilityLabel={`Podejmij wyzwanie ${d.nazwa}`}
              style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: PROM.pelny, justifyContent: "center", backgroundColor: akcentA(0.16), borderWidth: 1, borderColor: M.akcent, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
              <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 13 }}>Podejmij ›</Text>
            </Pressable>
          </View> : <Text style={[st.maly, { marginTop: 6 }]}>Niedostępne w tym regionie.</Text>}
        </View>); })}
    </ScrollView>
    </View>
  );
}

/** Karta aktywnego wyzwania na pulpicie. */
export function KartaWyzwania({ s }: { s: StanGry }) {
  const w = s.wyzwanie; if (!w) return null;
  const d = WYZWANIA.find((x) => x.id === w.id); if (!d) return null;
  if (w.wynik && w.koniecSezon != null && s.sezon > w.koniecSezon + 1) return null; // po sezonie od rozstrzygnięcia znika
  const sez = Math.min(d.sezony, s.sezon - w.odSezonu + 1);
  return (
    <View style={[st.karta, { borderColor: w.wynik === "sukces" ? K.akcent2 : w.wynik === "porazka" ? K.czerwony : K.akcent }]}>
      <Text style={st.naglowek}>🎯 Wyzwanie</Text>
      <Text style={[st.tekst, { fontWeight: "900" }]}>{d.ikona} {d.nazwa} {w.wynik === "sukces" ? "— ZALICZONE ✅" : w.wynik === "porazka" ? "— nieudane ❌" : `— sezon ${sez}/${d.sezony}`}</Text>
      <Text style={[st.maly, { marginTop: 3 }]}>{w.powod ?? d.opis}</Text>
    </View>
  );
}
