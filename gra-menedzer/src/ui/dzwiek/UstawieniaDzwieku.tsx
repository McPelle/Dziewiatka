// Ustawienia dźwięku meczu (Więcej → Muzyka): głośność ogólna, głośność trybun, wyciszenie i próbki efektów.
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { CZCIONKA, K, st } from "../styl";
import { Ikona, TekstZIkona } from "../Ikona";
import { WARSTWY_OPCJI, glosnoscWarstwy, przestrzenWlaczona, przyciszanie, subskrybujPrzestrzen, trybPrzestrzeni, ustawGlosnoscWarstwy, ustawPrzestrzen, ustawPrzyciszanie, ustawTrybPrzestrzeni, type TrybUstawien } from "./przestrzen/ustawienia";
import { NAZWY_TRYBOW, subskrybujKomentarz, tempoKomentarza, trybKomentarza, ustawTempoKomentarza, ustawTrybKomentarza, komentarzGlos } from "../komentarz3d/ustawienia";
import { glosMeczu, opisGlosu } from "../komentarz3d/glosKomentatora";
import { napisySpikera, subskrybujSpikera, tlumaczenieSpikera, ustawNapisySpikera, ustawTlumaczenieSpikera } from "../spiker/ustawienia";
import { subskrybujPrzyspiewki, ustawWulgarnePrzyspiewki, wulgarnePrzyspiewki } from "../../engine/generatorKibicow/ustawieniaPrzyspiewek";
import { glosnoscGlosow, ustawGlosnoscGlosow } from "../glosy/stan";
import { dzwiekiWlaczone as dzwiekiUI, glosnosc as glosnoscMuzyki, ustawDzwieki as ustawDzwiekiUI, ustawGlosnosc as ustawGlosnoscMuzyki } from "../muzyka";
import { glosnoscMeczu, glosnoscTrybun, subskrybujDzwiekMeczu, ustawGlosnoscMeczu, ustawGlosnoscTrybun, ustawWyciszenieMeczu, wyciszonyMecz, zagrajProbe } from "./dzwiekMeczu";

const POZ = [0, 0.2, 0.4, 0.6, 0.8, 1];
function Suwak({ et, v, ustaw }: { et: string; v: number; ustaw: (x: number) => void }) {
  return (
    <View style={[st.wiersz, { gap: 0, marginTop: 2, alignItems: "center" }]}>
      <Text style={[st.maly, { width: 66, flexShrink: 1, minWidth: 48 }]} numberOfLines={2}>{et}</Text>
      {/* słupek rysowany w celu dotyku 44 px (przy dolnej krawędzi) */}
      {POZ.slice(1).map((x) => (
        <Pressable key={x} onPress={() => ustaw(v >= x - 0.01 && v < x + 0.01 ? x - 0.2 : x)} accessibilityRole="button" accessibilityLabel={`${et} ${Math.round(x * 100)}%`} style={{ width: 44, flexShrink: 1, minWidth: 36 /* Z8: na 320 px wiersz mieści się w karcie (cel dotyku ≥ 36×44 px, WCAG 2.5.8: ≥ 24) */, height: 44, alignItems: "center", justifyContent: "flex-end", paddingBottom: 6 }}>
          <View style={{ width: 26, height: 10 + x * 14, borderRadius: 3, backgroundColor: v >= x - 0.01 ? K.akcent : "rgba(255,255,255,0.15)" }} />
        </Pressable>
      ))}
      <Text style={[st.maly, { marginLeft: 4 }]}>{Math.round(v * 100)}%</Text>
    </View>
  );
}

function Chip({ et, akt, f }: { et: string; akt: boolean; f: () => void }) {
  return (
    <Pressable onPress={f} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.chip, { paddingVertical: 5, paddingHorizontal: 10 }, akt && st.chipAktywny]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "500", fontFamily: CZCIONKA }}>{et}</Text>
    </Pressable>
  );
}

export function UstawieniaDzwieku({ kompakt }: { kompakt?: boolean }) {
  const [, setT] = useState(0);
  useEffect(() => subskrybujDzwiekMeczu(() => setT((x) => x + 1)), []);
  useEffect(() => subskrybujPrzestrzen(() => setT((x) => x + 1)), []);
  useEffect(() => subskrybujKomentarz(() => setT((x) => x + 1)), []);
  useEffect(() => subskrybujSpikera(() => setT((x) => x + 1)), []);
  useEffect(() => subskrybujPrzyspiewki(() => setT((x) => x + 1)), []);
  if (Platform.OS !== "web") return null;
  const wyc = wyciszonyMecz();
  return (
    <View style={[st.karta, { marginHorizontal: kompakt ? 0 : 12 }]}>
      <TekstZIkona tekst="🏟 DŹWIĘK MECZU" styl={{ color: K.akcent, fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }} kolorIkony={K.akcent} />
      <Text style={[st.maly, { marginTop: 4 }]}>Trybuny, gwizdek, piłka, okrzyki i pogoda generowane na żywo — każdy stadion brzmi inaczej (pusta B-klasa z echem, pełna Ekstraklasa pod dachem).</Text>
      <Pressable onPress={() => ustawWyciszenieMeczu(!wyc)} accessibilityRole="switch" accessibilityState={{ checked: !wyc }} style={[st.chip, { alignSelf: "flex-start", marginTop: 8, paddingVertical: 6, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6 }, !wyc && st.chipAktywny]}>
        <Ikona nazwa={wyc ? "zakaz" : "glosnik"} rozmiar={16} kolor={wyc ? K.tekst : K.naZlocie} />
        <Text style={{ color: wyc ? K.tekst : K.naZlocie, fontWeight: "800", fontSize: 12.5, fontFamily: CZCIONKA }}>{wyc ? "Wyciszony" : "Włączony"}</Text>
      </Pressable>
      <Suwak et="Ogólna" v={glosnoscMeczu()} ustaw={ustawGlosnoscMeczu} />
      <Suwak et="Trybuny" v={glosnoscTrybun()} ustaw={ustawGlosnoscTrybun} />
      {/* pkt 50: cały miks w jednym miejscu — głosy (komentarz, spiker, rozmowy) i muzyka obok trybun i efektów */}
      <Suwak et="Głosy" v={glosnoscGlosow()} ustaw={(x) => { ustawGlosnoscGlosow(x); setT((n) => n + 1); }} />
      <Suwak et="Muzyka" v={glosnoscMuzyki()} ustaw={(x) => { ustawGlosnoscMuzyki(x); setT((n) => n + 1); }} />
      {/* pkt 50: efekty interfejsu (klik, kartka, kasa, gwizdek w menu) — w tym samym oknie miksu */}
      <Pressable onPress={() => { ustawDzwiekiUI(!dzwiekiUI()); setT((n) => n + 1); }} accessibilityRole="switch" accessibilityState={{ checked: dzwiekiUI() }} style={[st.chip, { alignSelf: "flex-start", marginTop: 6, paddingVertical: 5, paddingHorizontal: 10 }, dzwiekiUI() && st.chipAktywny]}>
        <Text style={{ color: dzwiekiUI() ? K.naZlocie : K.tekst, fontWeight: "800", fontSize: 12, fontFamily: CZCIONKA }}>Efekty interfejsu: {dzwiekiUI() ? "włączone" : "wyłączone"}</Text>
      </Pressable>
      {WARSTWY_OPCJI.map(({ w, et }) => <Suwak key={w} et={et} v={glosnoscWarstwy(w)} ustaw={(x) => ustawGlosnoscWarstwy(w, x)} />)}
      <Text style={[st.maly, { marginTop: 10 }]}>Dźwięk przestrzenny: trybuny, młyn, klatka gości, ławki i sędzia słychać z ich miejsca względem kamery; pogłos zależy od stadionu i pogody.</Text>
      <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
        <Chip et={przestrzenWlaczona() ? "Przestrzeń: wł." : "Przestrzeń: wył."} akt={przestrzenWlaczona()} f={() => ustawPrzestrzen(!przestrzenWlaczona())} />
        {(([["auto", "Auto"], ["hrtf", "Słuchawki (HRTF)"], ["stereo", "Stereo"], ["mono", "Mono"]]) as [TrybUstawien, string][]).map(([t, et]) => <Chip key={t} et={et} akt={trybPrzestrzeni() === t} f={() => ustawTrybPrzestrzeni(t)} />)}
        <Chip et="Przyciszaj pod głos" akt={przyciszanie()} f={() => ustawPrzyciszanie(!przyciszanie())} />
      </View>
      <Text style={[st.maly, { marginTop: 10, fontWeight: "800" }]}>🎙 Komentarz meczu</Text>
      <Text style={st.maly}>Komentator reaguje na to, co dzieje się na boisku 3D. Domyślnie napisy — syntetyczny głos w wielu telefonach brzmi sztucznie; włącz go, jeśli Twój brzmi dobrze.</Text>
      <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
        {NAZWY_TRYBOW.map(([t, et]) => <Chip key={t} et={et} akt={trybKomentarza() === t} f={() => ustawTrybKomentarza(t)} />)}
      </View>
      {komentarzGlos() && (
        <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap", alignItems: "center" }]}>
          <Text style={st.maly}>Tempo:</Text>
          {([[0.9, "wolniej"], [1, "normalnie"], [1.15, "szybciej"]] as [number, string][]).map(([v, et]) => <Chip key={v} et={et} akt={Math.abs(tempoKomentarza() - v) < 0.01} f={() => ustawTempoKomentarza(v)} />)}
          <Chip et="▶ Posłuchaj" akt={false} f={() => glosMeczu.powiedz({ tekst: "Strzał… i jest gol! Piłka w siatce!", kat: "gol", prio: 10, emocja: 1, t: performance.now(), wazna: 5000 })} />
        </View>
      )}
      <Text style={[st.maly, { marginTop: 4, opacity: 0.8 }]}>Głos: {opisGlosu()}</Text>
      <Text style={[st.maly, { marginTop: 10, fontWeight: "800" }]}>📢 Spiker stadionowy</Text>
      <Text style={st.maly}>Każdy stadion ma swojego spikera (głos z nagłośnienia i pogłosem trybun). Napisy spikera — niezależnie od napisów komentarza, u góry ekranu.</Text>
      <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
        <Chip et={napisySpikera() ? "Napisy spikera: wł." : "Napisy spikera: wył."} akt={napisySpikera()} f={() => ustawNapisySpikera(!napisySpikera())} />
        <Chip et={tlumaczenieSpikera() ? "Za granicą: polskie napisy" : "Za granicą: napisy w oryginale"} akt={tlumaczenieSpikera()} f={() => ustawTlumaczenieSpikera(!tlumaczenieSpikera())} />
      </View>
      <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
        <Chip et={wulgarnePrzyspiewki() ? "Wulgarne przyśpiewki: wł." : "Wulgarne przyśpiewki: wył."} akt={wulgarnePrzyspiewki()} f={() => ustawWulgarnePrzyspiewki(!wulgarnePrzyspiewki())} />
      </View>
      {!kompakt && (
        <View style={[st.wiersz, { gap: 6, marginTop: 10, flexWrap: "wrap" }]}>
          {([["📣 Gwizdek", () => zagrajProbe("gwizdek", { rodzaj: "przewinienie" })], ["⚽ Strzał", () => zagrajProbe("kopniecie", { rodzaj: "strzal" })], ["🥅 Słupek", () => zagrajProbe("odbicie", { powierzchnia: "slupek" })], ["🗣 Trener", () => zagrajProbe("okrzykTrenera")]] as [string, () => void][]).map(([t, f]) => (
            <Pressable key={t} onPress={f} accessibilityRole="button" style={[st.chip, { paddingVertical: 5, paddingHorizontal: 10 }]}><TekstZIkona tekst={t} styl={{ color: K.tekst, fontSize: 12, fontFamily: CZCIONKA }} /></Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
