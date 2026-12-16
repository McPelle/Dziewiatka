import { wiadomosc } from "../engine/sezon";
import { TekstZIkona } from "./Ikona";
import { useState } from "react";
import { dopKlubu, narzKlubu, zKlubem } from "../engine/odmiana";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Herb } from "./Herb";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { fmtData } from "../engine/dzien";
import { rywaleSparingowi, zaplanujSparing } from "../engine/okres";
import { FOKUSY, INTENSYWNOSCI, KATALOG, opisAkt, planNa, powielTygodniowo, propozycjaSparingu, zaplanuj, type Aktywnosc, type RodzajAkt } from "../engine/planDnia";
import type { Intensywnosc, StanGry, Trening } from "../engine/types";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { zl } from "./format";
import { ZaproszeniaSparingu } from "./ZaproszeniaSparingu";
import { odlegloscDrogowa } from "../data/miasta";
import type { PerspektywaZawodnika } from "./perspektywaKalendarza";
import { pogodaDniaKlubu } from "../engine/pogoda/index";

/** Karta dnia (jak w Football Managerze): co się dzieje danego dnia i planowanie zajęć drużyny. W karierze zawodnika
 *  (`zawodnik`) ta sama karta: plan drużyny tylko do wglądu (ustala trener), a pod nim zajęcia dodatkowe zawodnika. */
export function KartaDnia({ s, data, wydarzenia, dzis, zablokowany, onClose, odswiez, zawodnik }: {
  s: StanGry; data: Date | null; wydarzenia: { ikona: string; tekst: string; kolor?: string }[]; dzis: Date; zablokowany?: string | null; onClose: () => void; odswiez: () => void; zawodnik?: PerspektywaZawodnika;
}) {
  const [rodzaj, setRodzaj] = useState<RodzajAkt | null>(null);
  const [fokus, setFokus] = useState<Trening>("ogolny");
  const [szukaj, setSzukaj] = useState("");
  const [filtr, setFiltr] = useState<"moja" | "wyzej" | "nizej" | "region" | "wszystkie">("region");
  const [uSiebie, setUSiebie] = useState(true);
  const [graja, setGraja] = useState<"rezerwowi" | "mieszany" | "pierwszy">("rezerwowi");
  const [intens, setIntens] = useState<Intensywnosc>("normalny");
  const [kom, setKom] = useState<string | null>(null);
  const [ileKlubow, setIleKlubow] = useState(40);
  if (!data) return null;
  const plan = planNa(s, data);
  const przeszly = data < new Date(dzis.getFullYear(), dzis.getMonth(), dzis.getDate());
  const idxOkresu = s.okres ? Math.round((new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime() - new Date(new Date(s.okres.start).setHours(0, 0, 0, 0)).getTime()) / 864e5) : -1;
  const wOkresie = !!s.okres && idxOkresu >= 0 && idxOkresu < s.okres.dniUrlopu + s.okres.dniPrzygotowan;
  const ustaw = (a: Aktywnosc | null) => {
    if (a?.rodzaj === "sparing" && wOkresie) {
      const r = rywaleSparingowi(s)[0]; const b = r ? zaplanujSparing(s, r.nazwa, r.typ, idxOkresu) : "Brak rywala na sparing.";
      setKom(b ?? `Zaplanowano sparing: ${r!.nazwa} (wynik w raporcie dnia).`); setRodzaj(null); odswiez(); return;
    } const b = zaplanuj(s, data, a, dzis); setKom(b ?? (a ? `Zaplanowano: ${opisAkt(a)}` : "Plan usunięty — dzień wg domyślnego rozkładu.")); setRodzaj(null); odswiez(); };
  const DZ = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
  return (
    <Modal visible={!!data} transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "90%" }]}>
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
            <Text style={{ color: M.akcent, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, fontFamily: CZCIONKA }}>{DZ[data.getDay()].toUpperCase()}</Text>
            <Text style={[st.tytul, { fontSize: 20 }]}>📅 {fmtData(data)}</Text>
            <View style={[st.karta, { marginHorizontal: 0, marginTop: 10 }]}>
              <Text style={st.naglowek}>W tym dniu</Text>
              {(() => { try { const p = pogodaDniaKlubu(s, s.mojKlub, data); return <Text style={[st.maly, { marginBottom: 2 }]}>{p.ikona} {p.tMin}…{p.tMax}°C, {p.nazwa}</Text>; } catch { return null; } })()}
              {wydarzenia.length ? wydarzenia.map((w, i) => <Text key={i} style={[st.tekst, { fontSize: 13.5, marginVertical: 2, color: w.kolor ?? K.tekst }]}>{w.ikona} {w.tekst}</Text>) : <Text style={st.maly}>Brak meczów i wydarzeń.</Text>}
              {plan && <Text style={[st.tekst, { fontSize: 13.5, marginTop: 4, color: M.akcent, fontWeight: "800" }]}>📝 {zawodnik ? "Plan drużyny (ustala trener)" : "Plan"}: {opisAkt(plan)}</Text>}
            </View>
            {przeszly ? <Text style={st.maly}>Ten dzień już minął.</Text> : zablokowany ? <Text style={[st.maly, { color: M.akcent }]}>🔒 {zablokowany}</Text> : zawodnik ? zawodnik.planDnia(data) : (
              <>
                <Text style={[st.naglowek, { marginTop: 6 }]}>Zaplanuj dzień</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  {(Object.keys(KATALOG) as RodzajAkt[]).map((r) => (
                    <Pressable key={r} onPress={() => setRodzaj(r)} style={[st.chip, { marginBottom: 0 }, rodzaj === r && st.chipAktywny]}>
                      <Text style={{ color: rodzaj === r ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: "700" }}>{KATALOG[r].ikona} {KATALOG[r].nazwa}</Text>
                    </Pressable>))}
                </View>
                {rodzaj && (
                  <View style={[st.karta, { marginHorizontal: 0, marginTop: 10 }]}>
                    <Text style={[st.tekst, { fontWeight: "800" }]}>{KATALOG[rodzaj].ikona} {KATALOG[rodzaj].nazwa}</Text>
                    <Text style={st.maly}>{KATALOG[rodzaj].opis}{KATALOG[rodzaj].koszt ? ` Koszt: ${zl(KATALOG[rodzaj].koszt!(s))}.` : ""}</Text>
                    {rodzaj === "trening" && (<>
                      <Text style={[st.naglowek, { marginTop: 8 }]}>Temat</Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5 }}>{FOKUSY.map(([f, n]) => <Pressable key={f} onPress={() => setFokus(f)} style={[st.chip, { marginBottom: 0, paddingVertical: 5 }, fokus === f && st.chipAktywny]}><Text style={{ color: fokus === f ? K.naZlocie : K.tekst, fontSize: 12 }}>{n}</Text></Pressable>)}</View>
                      <Text style={[st.naglowek, { marginTop: 8 }]}>Intensywność</Text>
                      <View style={{ flexDirection: "row", gap: 5 }}>{INTENSYWNOSCI.map(([i, n]) => <Pressable key={i} onPress={() => setIntens(i)} style={[st.chip, { marginBottom: 0 }, intens === i && st.chipAktywny]}><Text style={{ color: intens === i ? K.naZlocie : K.tekst, fontSize: 12 }}>{n}</Text></Pressable>)}</View>
                    </>)}
                    {rodzaj === "sparing" ? (() => {
                      const moj = s.kluby[s.mojKlub];
                      const q = szukaj.trim().toLowerCase();
                      const lista = Object.values(s.kluby).filter((k) => k.id !== moj.id && !k.pozaLiga && !k.wycofany
                        && (q ? k.nazwa.toLowerCase().includes(q) || k.miasto.toLowerCase().includes(q)
                          : filtr === "moja" ? k.poziom === moj.poziom : filtr === "wyzej" ? k.poziom < moj.poziom && k.poziom >= moj.poziom - 3 : filtr === "nizej" ? k.poziom > moj.poziom : filtr === "region" ? Math.abs(k.poziom - moj.poziom) <= 4 && !k.pozaPiramida && (k.woj === moj.woj || !k.woj || !moj.woj) && (odlegloscDrogowa(moj.miasto, k.miasto, moj.woj, k.woj) || 60) <= 120 : true))
                        .sort((a, b) => a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa, "pl"));
                      const wszystkich = lista.length; lista.splice(ileKlubow);
                      const zapros = (id: string) => {
                        const r = s.kluby[id];
                        if (wOkresie) { const b = zaplanujSparing(s, r.nazwa, "klub", idxOkresu); setKom(b ?? `Zaplanowano sparing ${zKlubem(r.nazwa)}.`); setRodzaj(null); odswiez(); return; }
                        const odp = propozycjaSparingu(s, id, data, uSiebie);
                        if (!odp.ok) { setKom(`❌ ${odp.powod}`); return; }
                        if (odp.oplata && moj.kasa < odp.oplata) { setKom(`${r.nazwa} chce ${zl(odp.oplata)} gaży — brakuje pieniędzy.`); return; }
                        const b = zaplanuj(s, data, { rodzaj: "sparing", rywal: r.nazwa, rywalId: id, uSiebie, graja, oplata: odp.oplata || undefined }, dzis);
                        if (!b && odp.oplata) { moj.kasa -= odp.oplata; wiadomosc(s, `🤝 Sparing ${zKlubem(r.nazwa)}: gaża dla rywala −${zl(odp.oplata)}.`); }
                        setKom(b ?? `✅ ${odp.powod}`); setRodzaj(null); odswiez();
                      };
                      return (<>
                        <Text style={[st.naglowek, { marginTop: 8 }]}>Zaproś rywala (dowolny klub z gry)</Text>
                        <TextInput value={szukaj} onChangeText={setSzukaj} placeholder="szukaj klubu lub miasta…" placeholderTextColor={K.szary}
                          style={{ color: K.tekst, fontSize: 16, backgroundColor: K.karta, borderRadius: 8, borderWidth: 1, borderColor: K.linia, paddingHorizontal: 10, paddingVertical: 9, marginTop: 4 }} />
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                          {([["region", "Okolica"], ["moja", "Moja liga"], ["wyzej", "Wyżej"], ["nizej", "Niżej"], ["wszystkie", "Wszystkie"]] as const).map(([f, n]) => <Pressable key={f} onPress={() => setFiltr(f)} style={[st.chip, { marginBottom: 0, paddingVertical: 4 }, filtr === f && st.chipAktywny]}><Text style={{ color: filtr === f ? K.naZlocie : K.tekst, fontSize: 12 }}>{n}</Text></Pressable>)}
                        </View>
                        {!wOkresie && (<>
                          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                            <Pressable onPress={() => setUSiebie(true)} style={[st.chip, { marginBottom: 0 }, uSiebie && st.chipAktywny]}><Text style={{ color: uSiebie ? K.naZlocie : K.tekst, fontSize: 12 }}>🏠 U siebie</Text></Pressable>
                            <Pressable onPress={() => setUSiebie(false)} style={[st.chip, { marginBottom: 0 }, !uSiebie && st.chipAktywny]}><Text style={{ color: !uSiebie ? K.naZlocie : K.tekst, fontSize: 12 }}>🚌 Na wyjeździe</Text></Pressable>
                          </View>
                          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                            {([["rezerwowi", "Grają rezerwowi"], ["mieszany", "Skład mieszany"], ["pierwszy", "Pierwszy skład"]] as const).map(([g, n]) => <Pressable key={g} onPress={() => setGraja(g)} style={[st.chip, { marginBottom: 0, paddingVertical: 4 }, graja === g && st.chipAktywny]}><Text style={{ color: graja === g ? K.naZlocie : K.tekst, fontSize: 12 }}>{n}</Text></Pressable>)}
                          </View>
                          <Text style={[st.maly, { marginTop: 4 }]}>Kluby grają ligę w weekend — najłatwiej umówić sparing od wtorku do czwartku. Wyżej notowani mogą żądać gaży, daleki wyjazd kosztuje.</Text>
                          <ZaproszeniaSparingu s={s} data={data} dzis={dzis} uSiebie={uSiebie} graja={graja} odswiez={odswiez} komunikat={setKom} />
                          <Text style={[st.naglowek, { marginTop: 10 }]}>…albo zaproś jeden klub od razu</Text>
                        </>)}
                        {lista.map((k) => (
                          <Pressable key={k.id} onPress={() => zapros(k.id)} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
                            <Herb klub={k} rozmiar={24} />
                            <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 13 }]} numberOfLines={1}>{k.nazwa}</Text><Text style={[st.maly, { fontSize: 11 }]} numberOfLines={1}>{nazwaLigi(s.ligi[k.poziom - 1]?.nazwa ?? "")} · {k.miasto}</Text></View>
                            <Text style={{ color: M.akcent, fontWeight: "800", fontSize: 12 }}>Zaproś ›</Text>
                          </Pressable>))}
                        {!lista.length && <Text style={st.maly}>Brak klubów dla tego filtra.</Text>}
                        {wszystkich > lista.length && <Pressable style={[st.przyciskMaly, { marginTop: 6, alignSelf: "flex-start" }]} onPress={() => setIleKlubow(ileKlubow + 60)}><Text style={st.przyciskMalyTekst}>Pokaż więcej ({wszystkich - lista.length})</Text></Pressable>}
                      </>);
                    })() : (
                    <Pressable style={[st.przycisk, { marginHorizontal: 0 }]} onPress={() => ustaw(rodzaj === "trening" ? { rodzaj, fokus, intens } : { rodzaj })}>
                      <TekstZIkona tekst={`✔ Zaplanuj`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} />
                    </Pressable>)}
                  </View>
                )}
                {plan && (
                  <View style={[st.wiersz, { gap: 8, marginTop: 10, flexWrap: "wrap" }]}>
                    <Pressable style={st.przyciskMaly} onPress={() => { const n = powielTygodniowo(s, data, 8); setKom(n === 1 ? "Powtórzono w kolejnym tygodniu (ten sam dzień tygodnia)." : n === 0 ? "Nie powtórzono — tych zajęć nie da się powtarzać albo dni są już zajęte." : `Powtórzono w ${n} kolejnych tygodniach (ten sam dzień tygodnia).`); odswiez(); }}><TekstZIkona tekst={`🔁 Powtarzaj co tydzień (8 tyg.)`} styl={st.przyciskMalyTekst} /></Pressable>
                    <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => ustaw(null)}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Usuń plan</Text></Pressable>
                  </View>
                )}
              </>
            )}
            {kom && <Text style={[st.maly, { color: M.akcent, marginTop: 8 }]}>{kom}</Text>}
            <Pressable style={st.przycisk} onPress={() => { setKom(null); setRodzaj(null); onClose(); }}><Text style={st.przyciskTekst}>Zamknij</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
