import { useEffect, useState } from "react";
import { oznaczEkran } from "./stabilnosc/czarnaSkrzynka";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Konferencja3D } from "./three/Konferencja3D";
import { producentKlubu } from "../engine/generatorReklamStroju/sponsorzyKlubu";
import { grafika3D } from "./three/Stadion3DWidok";
import { glosDostepny, glosWlaczony, mow, plecZImienia, ustawGlos, zamilknij } from "./three/glos";
import { odpowiedzKonferencja } from "../engine/sezon";
import { dziennikarzeKlubu, zapamietajOdpowiedzKonf } from "../engine/generatorRozmow/konferencja";
import type { StanGry } from "../engine/types";
import { CZCIONKA, K, st, web } from "./styl";
import { M, akcentA } from "./motyw";
import { NaglowekArkusza } from "./ds/naglowki";
import { Ikona } from "./Ikona";
import { DOTYK } from "./ds/tokeny";
import { dnaTreneraGracza, wiekTreneraGracza } from "./wiekOsoby";

const Efekt = ({ et, v }: { et: string; v?: number }) => (!v ? null : (
  <Text style={[st.maly, { color: v > 0 ? K.zielony : K.czerwony, marginRight: 10 }]}>{et} {v > 0 ? "▲" : "▼"}</Text>
));

/** Konferencja prasowa (przed- lub pomeczowa): kolejne pytania dziennikarzy, każda odpowiedź ma skutki. */
export function KonferencjaEkran({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const k = s.konferencja;
  const [nrOdp, setNrOdp] = useState(0);
  // reakcja sali w 3D na skutek odpowiedzi (morale + kibice + zarząd; unik — trener odwraca wzrok)
  const [ostOdp, setOstOdp] = useState<{ znak: number; unik: boolean }>({ znak: 0, unik: false });
  const [glos, setGlos] = useState(glosWlaczony());
  // dziennikarz zadaje pytanie na głos
  // dziennikarz zadaje pytanie swoim głosem (stały dla osoby; dopytanie — szybciej, z naciskiem)
  // intonacja z charakteru dziennikarza (prowokator szybciej i wyżej, weteran wolniej) i dopytania (z naciskiem)
  const INT: Record<string, { ton: number; tempo: number }> = { prowokator: { ton: 0.05, tempo: 0.07 }, dociekliwy: { ton: 0.02, tempo: 0.04 }, zyczliwy: { ton: 0.01, tempo: -0.03 }, weteran: { ton: -0.04, tempo: -0.05 }, analityk: { ton: -0.01, tempo: 0 }, mlody: { ton: 0.04, tempo: 0.06 } };
  useEffect(() => { if (k) { const b = INT[k.dziennikarz?.styl ?? ""] ?? { ton: 0, tempo: 0 }; mow(k.pytanie, "dziennikarz", { przerwij: true, kto: k.dziennikarz ? `${k.dziennikarz.imie} ${k.dziennikarz.nazwisko}` : `${k.media ?? "media"}-${k.nr ?? 0}`, dna: k.dziennikarz?.dna, plec: k.dziennikarz?.plec, intonacja: k.dopytanieNr ? { ton: b.ton + 0.04, tempo: b.tempo + 0.08 } : b }); } }, [k?.pytanie]);
  useEffect(() => () => zamilknij(), []);
  useEffect(() => (k ? oznaczEkran("konferencja") : undefined), [!!k]); // czarna skrzynka + pasek nowej wersji czeka
  const mojKlub = s.kluby[s.mojKlub];
  // pula dziennikarzy klubu (DNA) — zasiadają na sali 3D (stała lista: scena nie przebudowuje się co pytanie;
  // gość konferencji spoza puli dostaje miejsce na sali z hasza swojego klucza)
  const pulaDz = (() => { try { return dziennikarzeKlubu(s); } catch { return []; } })();
  const liga = s.ligi[mojKlub.poziom - 1];
  const om = liga?.wyniki.slice(0, s.kolejka).reverse().flat().find((w) => w && (w.dom === s.mojKlub || w.gosc === s.mojKlub));
  const nastroj = !om ? 0 : om.dom === s.mojKlub ? om.gd - om.gg : om.gg - om.gd;
  const odpowiedz = (i: number) => {
    if (i >= 0 && k) { // P6: głos trenera spójny z wyglądem (DNA, wiek) i intonacja z charakteru odpowiedzi (unik — ciszej i wolniej, ostra — szybciej)
      const o = k.opcje[i], ostra = (o.morale ?? 0) + (o.kibice ?? 0) + (o.zarzad ?? 0) < 0;
      mow(o.tekst, "trener", { przerwij: true, kto: s.trener, plec: plecZImienia(s.trener), dna: dnaTreneraGracza(s), wiek: wiekTreneraGracza(s), intonacja: o.unik ? { ton: -0.03, tempo: -0.05 } : ostra ? { ton: 0.03, tempo: 0.05 } : { ton: 0, tempo: 0 } }); }
    if (k) { const o = i >= 0 ? k.opcje[i] : undefined; setOstOdp(o ? { znak: (o.morale ?? 0) + (o.kibice ?? 0) + (o.zarzad ?? 0), unik: !!o.unik } : { znak: -3, unik: false }); }
    setNrOdp((n) => n + 1);
    if (i >= 0 && k) { try { zapamietajOdpowiedzKonf(s, k, i); } catch { /* pamięć dziennikarzy — opcjonalna */ } }
    odpowiedzKonferencja(s, i); odswiez();
  };
  return (
    <Modal visible={!!k} transparent animationType="slide" onRequestClose={() => { /* zamknięcie wstecz nie jest odmową odpowiedzi — wybierz odpowiedź albo „Odmów” */ }}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          {k && (
            <ScrollView contentContainerStyle={{ padding: 18 }}>
              {Platform.OS === "web" && grafika3D() && (
                <View style={{ marginBottom: 12 }}>
                  <Konferencja3D trenerDna={dnaTreneraGracza(s)} klub={mojKlub} marka={producentKlubu(s, mojKlub)} sponsorzy={(s.sponsorzy ?? []).map((x) => x.nazwa)} typ={k.typ ?? "przed"} nastroj={k.typ === "po" ? nastroj : 0} nrPytania={(k.nr ?? 0) * 100 + k.pytanie.length} nrOdpowiedzi={nrOdp}
                    poziom={mojKlub.poziom} dziennikarze={pulaDz} pytajacy={k.dziennikarz ? k.dziennikarz.klucz ?? `${k.dziennikarz.imie} ${k.dziennikarz.nazwisko}` : undefined} reakcja={ostOdp.znak} unik={ostOdp.unik} />
                  <View style={{ position: "absolute", left: 8, bottom: 8, backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}>
                    <Text style={{ color: "#fff", fontSize: 10.5, fontWeight: "800", fontFamily: CZCIONKA }}>🔴 NA ŻYWO · {k.media ?? "Media"}</Text>
                  </View>
                  {glosDostepny() && <Pressable onPress={() => { ustawGlos(!glos); setGlos(!glos); }} accessibilityRole="switch" accessibilityState={{ checked: glos }} accessibilityLabel="Głos dziennikarzy"
                    style={{ position: "absolute", right: 6, bottom: 6, minHeight: DOTYK, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(0,0,0,0.65)", paddingHorizontal: 12, borderRadius: DOTYK / 2 }}>
                    <Ikona nazwa={glos ? "megafon" : "zakaz"} rozmiar={16} kolor="#fff" />
                    <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>{glos ? "Głos wł." : "Głos wył."}</Text>
                  </Pressable>}
                </View>
              )}
              {/* nagłówek arkusza (ds/naglowki): mikrofon w kafelku, media w nadtytule, licznik pytań w pigułce */}
              <NaglowekArkusza ikona="🎙" nadtytul={k.media ?? "Media"} tytul={k.typ === "przed" ? "Konferencja przedmeczowa" : "Konferencja pomeczowa"}
                prawy={k.ile ? (
                  <View accessibilityLabel={`pytanie ${k.nr} z ${k.ile}`} style={{ alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: akcentA(0.5), backgroundColor: akcentA(0.12) }}>
                    <Text style={{ color: M.akcent, fontSize: 15, fontWeight: "900", fontFamily: CZCIONKA }}>{k.nr}/{k.ile}</Text>
                    <Text style={{ color: K.szary, fontSize: 9.5, fontWeight: "800", letterSpacing: 1 }}>PYTANIE</Text>
                  </View>
                ) : undefined} />
              {k.scena ? <Text style={[st.maly, { marginTop: 4, fontStyle: "italic", color: K.szary }]}>🎬 {k.scena}</Text> : null}
              <Text style={[st.maly, { marginTop: 4 }]}>{k.dziennikarz ? `${k.dziennikarz.imie} ${k.dziennikarz.nazwisko} (${k.dziennikarz.redakcja})` : k.media ?? ""} · {k.kontekst}{k.dopytanieNr ? " · 🔁 dopytuje" : ""}</Text>
              {k.dziennikarz?.opis ? <Text style={[st.maly, { color: K.szary }]}>🧬 {k.dziennikarz.opis}</Text> : null}
              {k.wspomnienie ? <Text style={[st.maly, { color: M.akcent }]}>📒 pamięta Twoje słowa: „{k.wspomnienie}”</Text> : null}
              {k.naglowki?.length ? <Text style={[st.maly, { marginTop: 2, fontStyle: "italic", color: K.szary }]}>📰 {k.naglowki[k.naglowki.length - 1]}</Text> : null}
              <View style={{ marginTop: 10, backgroundColor: K.karta2, borderRadius: 12, padding: 12, borderLeftWidth: 3, borderLeftColor: K.niebieski, ...web({ backgroundImage: "linear-gradient(90deg, rgba(90,169,255,0.18) 0%, rgba(255,255,255,0.02) 60%)", boxShadow: "0 3px 0 rgba(0,0,0,0.4), 0 8px 16px rgba(0,0,0,0.3)" }) }}>
                <Text style={[st.tekst, { fontSize: 16.5, fontWeight: "800", lineHeight: 22 }]}>„{k.pytanie}”</Text>
              </View>
              <Text style={[st.maly, { marginTop: 10 }]}>Twoja odpowiedź:</Text>
              {k.opcje.map((o, i) => (
                <Pressable key={i} style={({ pressed }) => [st.karta, { marginHorizontal: 0, marginTop: 8, opacity: pressed ? 0.85 : 1 }]} onPress={() => odpowiedz(i)}>
                  <Text style={[st.tekst, { fontSize: 15, fontWeight: "600" }]}>{o.tekst}</Text>
                  <View style={[st.wiersz, { marginTop: 6, flexWrap: "wrap" }]}>
                    <Efekt et="Szatnia" v={o.morale} />
                    <Efekt et="Zarząd" v={o.zarzad} />
                    <Efekt et="Kibice" v={o.kibice} />
                    <Efekt et="Motywacja na mecz" v={o.motywacja} />
                    {o.zawodnik ? <Efekt et={s.zawodnicy[o.zawodnik.id]?.nazwisko ?? "Zawodnik"} v={o.zawodnik.morale} /> : null}
                    {o.unik ? <View style={{ flexDirection: "row", alignItems: "center", marginRight: 10 }}><Ikona nazwa="zakaz" rozmiar={13} kolor={K.szary} /><Text style={[st.maly, { color: K.szary, marginLeft: 4 }]}>wymijająco</Text></View> : null}
                  </View>
                </Pressable>
              ))}
              <Pressable style={[st.przyciskMaly, { marginTop: 14, minHeight: 44, alignItems: "center", justifyContent: "center", borderColor: K.czerwony }]} onPress={() => { zamilknij(); odpowiedz(-1); }}>
                <Text style={[st.przyciskMalyTekst, { color: K.czerwony, fontSize: 13 }]}>Odmów dalszych odpowiedzi (media i zarząd będą niezadowoleni)</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}
