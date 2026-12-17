import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { jestDerby, jestPrzyjazn } from "../engine/derby";
import { scoutRywala } from "../engine/sezon";
import type { StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { KropkiFormy } from "./komponenty";
import { K, KOLOR_POZ, st } from "./styl";
import { M } from "./motyw";
import { NaglowekArkusza } from "./ds/naglowki";
import { PasekLiczb } from "./ds/ekranyGry";


function Info({ etyk, wart, kolor }: { etyk: string; wart: string; kolor?: string }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={st.maly}>{etyk}</Text>
      <Text style={[st.tekst, { fontSize: 14, fontWeight: "700", color: kolor ?? K.tekst, flexShrink: 1, textAlign: "right", marginLeft: 10 }]}>{wart}</Text>
    </View>
  );
}

export function Scouting({ s, rywalId, onClose }: { s: StanGry; rywalId: string | null; onClose: () => void }) {
  const d = rywalId ? scoutRywala(s, rywalId) : null;
  const derby = rywalId ? jestDerby(s, s.mojKlub, rywalId) : null;
  const przyjazn = rywalId ? jestPrzyjazn(s, s.mojKlub, rywalId) : null;
  const kolorOceny = d ? (d.ocena.includes("silniejszy") ? K.czerwony : d.ocena.includes("słabszy") ? K.zielony : K.akcent) : K.tekst;

  return (
    <Modal visible={!!rywalId} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "92%" }]}>
          {d && rywalId && (
            <ScrollView contentContainerStyle={{ padding: 18 }}>
              {/* nagłówek arkusza (ds/naglowki) + tablica liczb rywala (ds/ekranyGry) */}
              <NaglowekArkusza ikona="🔍" nadtytul="Scouting rywala" tytul={d.nazwa} onZamknij={onClose} prawy={<Herb klub={s.kluby[rywalId]} rozmiar={44} />} />
              <PasekLiczb wKarcie styl={{ marginTop: 0 }} statystyki={[
                { e: "Miejsce", v: `${d.pozycja}/${d.liczba}`, kolor: M.akcent }, { e: "Punkty", v: d.pkt }, { e: "Mecze", v: d.m },
              ]} />

              {(derby || przyjazn) && (
                <View style={{ marginTop: 10, alignSelf: "flex-start", backgroundColor: derby ? "rgba(255,100,112,0.16)" : "rgba(63,212,127,0.16)", borderWidth: 1, borderColor: derby ? K.czerwony : K.zielony, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
                  <Text style={{ color: derby ? K.czerwony : K.zielony, fontWeight: "800", fontSize: 12 }}>{derby ? `⚔ ${derby}` : `🤝 ${przyjazn}`}</Text>
                </View>
              )}

              <View style={{ marginTop: 14 }}>
                <Info etyk="Ocena rywala" wart={d.ocena} kolor={kolorOceny} />
                <Info etyk="Siła (rywal / Ty)" wart={`${d.sila.toFixed(0)} / ${d.mojaSila.toFixed(0)}`} />
                <Info etyk="Bramki" wart={`${d.bz} : ${d.bs}`} />
                <Info etyk="Typowa formacja" wart={d.formacja} />
              </View>

              {d.trener?.length ? (<>{/* punkt 43: trener rywala — tożsamość taktyczna, tymczasowy, zmiana na ławce */}
                <Text style={[st.naglowek, { marginTop: 16 }]}>Trener rywala</Text>
                {d.trener.map((x) => <Info key={x.etyk} etyk={x.etyk} wart={x.wart} kolor={x.alarm ? K.czerwony : undefined} />)}
              </>) : null}

              <Text style={[st.naglowek, { marginTop: 16 }]}>Forma (ostatnie mecze)</Text>
              <KropkiFormy forma={d.forma} ile={Math.max(5, d.forma.length)} rozmiar={26} />
              {d.forma.length === 0 && <Text style={[st.maly, { marginTop: 4 }]}>Brak rozegranych meczów.</Text>}

              <Text style={[st.naglowek, { marginTop: 16 }]}>Kogo pilnować</Text>
              {d.gwiazda && (
                <View style={[st.wiersz, { paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
                  <Text style={{ fontSize: 16, marginRight: 8 }}>⭐</Text>
                  <Text style={{ color: KOLOR_POZ[d.gwiazda.poz], width: 36, fontWeight: "700", fontSize: 12 }}>{d.gwiazda.poz}</Text>
                  <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{d.gwiazda.imie} {d.gwiazda.nazwisko} <Text style={st.maly}>(gwiazda)</Text></Text>
                  <Text style={{ color: K.tekst, fontWeight: "800" }}>{Math.floor(d.gwiazda.umiej)}</Text>
                </View>
              )}
              {d.strzelec && d.strzelec.id !== d.gwiazda?.id && (
                <View style={[st.wiersz, { paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
                  <Text style={{ fontSize: 16, marginRight: 8 }}>⚽</Text>
                  <Text style={{ color: KOLOR_POZ[d.strzelec.poz], width: 36, fontWeight: "700", fontSize: 12 }}>{d.strzelec.poz}</Text>
                  <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{d.strzelec.imie} {d.strzelec.nazwisko}</Text>
                  <Text style={{ color: M.akcent, fontWeight: "800" }}>{d.strzelec.gole} gol.</Text>
                </View>
              )}

              <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 18 }]} onPress={onClose}>
                <Text style={st.przyciskTekst}>Zamknij</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}
