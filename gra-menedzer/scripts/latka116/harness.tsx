// Harness zrzutów telefonu łatki 1.16 (bez expo export): prawdziwe komponenty ekranów w react-native-web.
// #e=kz (kariera zawodnika, zakładka startowa z belką + dolny pasek) | pulpit (Pulpit menedżera + dolny pasek) | dzien (okno dnia)
//   | paski (dolny pasek obu karier na szerokości okna — 360 px)
//   | akademia (zakładka Akademia) | hotseat (panel tury gry wieloosobowej) | trening (trening na żywo — nagłówek) | ligi (przegląd lig)
//   | ligaKlub (podgląd klubu spoza piramidy) | trener (profil trenera — licencja i doszkalanie)
import React from "react";
import { createRoot } from "react-dom/client";
import { ScrollView, View, Text } from "react-native";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dzisiaj } from "../../src/engine/dzien";
import { dataOkresu } from "../../src/engine/okres";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { KarieraZawodnika } from "../../src/ui/zawodnik/KarieraZawodnika";
import { Pulpit } from "../../src/ui/Pulpit";
import { KartaDnia } from "../../src/ui/KartaDnia";
import { PasekDolny } from "../../src/ui/ds/pasekDolny";
import { useUklad } from "../../src/ui/ds/responsywnosc";
import { MENU_MENEDZERA, MENU_ZAWODNIKA } from "../../src/ui/ds/menuKariery";
import { K } from "../../src/ui/styl";
import { wczytajDaneGry } from "../../src/ui/zapis";
import { Akademia } from "../../src/ui/Akademia";
import { TuraHotseat } from "../../src/ui/TuraHotseat";
import { TreningNaZywo } from "../../src/ui/TreningNaZywo";
import { PrzegladLig } from "../../src/ui/PrzegladLig";
import { ProfilTrenera } from "../../src/ui/ProfilTrenera";
import { dodajMenedzera, klubyDoObjecia } from "../../src/engine/hotseat";

const e = new URLSearchParams(location.hash.slice(1)).get("e") ?? "kz";

const nic = () => {};
function Paski({ s }: { s?: unknown }) {
  const u = useUklad();
  const men = MENU_MENEDZERA.map(([id, emoji, nazwa]) => ({ id, emoji, nazwa }));
  const zaw = MENU_ZAWODNIKA.map(([id, emoji, nazwa]) => ({ id, emoji, nazwa }));
  return (
    <View style={{ flex: 1, backgroundColor: K.tlo, justifyContent: "flex-end", gap: 24 }}>
      <Text style={{ color: "#fff", padding: 12 }}>Dolny pasek, okno {u.szer} px — menedżer (Transfery) i zawodnik (Kalendarz)</Text>
      <PasekDolny pozycje={men} aktywna={men[men.length - 2].id} na={nic} u={u} />
      <PasekDolny pozycje={zaw} aktywna={"kalendarz"} na={nic} u={u} />
    </View>
  );
}
function App() {
  if (e === "kz" || e === "dzien") {
    let s = swiatDlaKreatora("krakow-i"); const kl = klubyStartowe(s, "amator")[0];
    s = stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Pasek", dataUr: "12.04.2008", pozS: "NAP", noga: "lewa", wzrost: 178, start: "amator", klubId: kl.klubId }); (s as any).samouczekZrobiony = true;
    if (e === "dzien") { const d: Date = (s as any).okres ? dataOkresu(s as any) : dzisiaj(s as any).data; return <View style={{ flex: 1, backgroundColor: K.tlo }}><KartaDnia s={s} data={d} wydarzenia={[]} dzis={d} onClose={nic} odswiez={nic} /></View>; }
    return <View style={{ flex: 1 }}><KarieraZawodnika s={s} odswiez={nic} onMenu={nic} /></View>;
  }
  if (e === "paski") return <Paski />;
  const s = nowaGra("Trener Testowy"); rozpocznijKariere(s, s.ligi[0].kluby[0]); (s as any).samouczekZrobiony = true;
  if (e === "akademia") return <View style={{ flex: 1, backgroundColor: K.tlo }}><Akademia s={s} widoczny onClose={nic} odswiez={nic} /></View>;
  if (e === "hotseat") { const k2 = klubyDoObjecia(s).find((k) => k.poziom === s.kluby[s.mojKlub].poziom) ?? klubyDoObjecia(s)[0]; dodajMenedzera(s, "Anna Druga", k2.id); return <View style={{ flex: 1, backgroundColor: K.tlo }}><ScrollView><TuraHotseat s={s} odswiez={nic} /></ScrollView></View>; }
  if (e === "trening") return <View style={{ flex: 1, backgroundColor: K.tlo }}><TreningNaZywo s={s} dzien={dzisiaj(s)} onKoniec={nic} onAnuluj={nic} /></View>;
  if (e === "ligi" || e === "ligaKlub") return <View style={{ flex: 1, backgroundColor: K.tlo }}><PrzegladLig s={s} widoczny onClose={nic} odswiez={nic} /></View>;
  if (e === "trener") { s.trenerDoszkalanie = [{ sezon: s.sezon, kolejka: 0, h: 5 }]; return <View style={{ flex: 1, backgroundColor: K.tlo }}><ProfilTrenera s={s} widoczny onClose={nic} odswiez={nic} /></View>; }
  return <PulpitZPaskiem s={s} />;
}
function PulpitZPaskiem({ s }: { s: any }) {
  const u = useUklad(); const men = MENU_MENEDZERA.map(([id, emoji, nazwa]) => ({ id, emoji, nazwa }));
  return <View style={{ flex: 1, backgroundColor: K.tlo }}><ScrollView style={{ flex: 1 }}><Pulpit s={s} odswiez={nic} pokazMecz={nic} /></ScrollView><PasekDolny pozycje={men} aktywna={"pulpit"} na={nic} u={u} /></View>;
}
const root = document.getElementById("root")!; root.style.height = "100vh"; root.style.display = "flex";
void wczytajDaneGry().then(() => { createRoot(root).render(<App />); setTimeout(() => { (window as any).__gotowe = true; }, 4000); });
