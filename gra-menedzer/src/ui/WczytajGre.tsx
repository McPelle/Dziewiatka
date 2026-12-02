import { komunikat, potwierdz } from "./okna";
import { PrzyciskWstecz } from "./PrzyciskWstecz";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { Klub, StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { importujZPliku, wklejZapisZeSchowka, listaZapisow, usunSlot, wczytaj as wczytajAuto, wczytajSlot, type MetaZapisu } from "./zapis";
import { CZCIONKA, ikona3D, K, st, szklo3D } from "./styl";

function kiedyTekst(ms: number): string {
  const d = new Date(ms);
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(d.getDate())}.${z(d.getMonth() + 1)}.${d.getFullYear()} ${z(d.getHours())}:${z(d.getMinutes())}`;
}

export function WczytajGre({ onWczytaj, onWstecz }: { onWczytaj: (s: StanGry) => void; onWstecz: () => void }) {
  const [lista, setLista] = useState<MetaZapisu[] | null>(null);
  const [auto, setAuto] = useState<StanGry | null>(null);
  const odswiez = () => listaZapisow().then(setLista);
  useEffect(() => { odswiez(); wczytajAuto().then(setAuto); }, []);
  const importuj = () => importujZPliku().then(onWczytaj).catch((e) => komunikat(e instanceof Error ? e.message : "Błąd importu."));
  const wklej = () => wklejZapisZeSchowka().then(onWczytaj).catch((e) => komunikat(e instanceof Error ? e.message : "Błąd wklejania."));

  const usun = (m: MetaZapisu) => potwierdz(`Usunąć zapis „${m.nazwa}”? Tego nie da się cofnąć.`, async () => { await usunSlot(m.id); odswiez(); }, "Usuń");
  const wczytaj = async (m: MetaZapisu) => {
    const s = await wczytajSlot(m.id).catch(() => null);
    if (s) onWczytaj(s);
    else komunikat(`Nie udało się wczytać zapisu „${m.nazwa}” — plik zapisu jest uszkodzony albo niekompletny.`);
  };

  return (
    <View style={st.ekran}>
      <View style={[st.wiersz, { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: K.pas, borderBottomWidth: 1, borderBottomColor: K.liniaMocna }]}>
        <PrzyciskWstecz onPress={onWstecz} />
        <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "800", marginLeft: 12, fontFamily: CZCIONKA }}>💾 Wczytaj grę</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 28 }}>
        {auto && auto.kluby?.[auto.mojKlub] ? (
          <Pressable onPress={() => onWczytaj(auto)} style={[st.karta, st.wiersz, { marginTop: 8, paddingVertical: 12, borderColor: K.akcent2, borderWidth: 1 }]}>
            <View style={{ marginRight: 12 }}><Herb klub={auto.kluby[auto.mojKlub]} rozmiar={42} /></View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: K.akcent2, fontSize: 11, fontWeight: "900", fontFamily: CZCIONKA }}>AUTOZAPIS · OSTATNIA GRA</Text>
              <Text numberOfLines={1} style={{ color: K.tekst, fontSize: 15.5, fontWeight: "800", fontFamily: CZCIONKA }}>{auto.kluby[auto.mojKlub].nazwa}</Text>
              <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>sezon {auto.sezon}</Text>
            </View>
            <Text style={{ color: K.akcent2, fontWeight: "900" }}>Kontynuuj ›</Text>
          </Pressable>
        ) : null}
        {Platform.OS === "web" && (
          <Pressable onPress={importuj} style={[st.karta, { marginTop: 8, paddingVertical: 12 }]}>
            <Text style={{ color: K.niebieski, fontWeight: "900", fontFamily: CZCIONKA }}>⬆ Importuj z pliku</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>Wczytaj zapis wyeksportowany wcześniej (np. z innego urządzenia). Na iPhonie wybierz plik w „Przeglądaj” (Pliki / iCloud Drive / Pobrane).</Text>
          </Pressable>
        )}
        {Platform.OS === "web" && (
          <Pressable onPress={wklej} style={[st.karta, { marginTop: 8, paddingVertical: 12 }]}>
            <Text style={{ color: K.niebieski, fontWeight: "900", fontFamily: CZCIONKA }}>📋 Wklej zapis ze schowka</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>Skopiuj cały tekst pliku zapisu (np. otwartego w Plikach lub Notatkach) i dotknij tutaj.</Text>
          </Pressable>
        )}
        <Text style={[st.naglowek, { marginTop: 14 }]}>Zapisane gry</Text>
        {lista === null ? null : lista.length === 0 ? (
          <View style={[st.karta, { alignItems: "center", paddingVertical: 30 }]}>
            <Text style={{ fontSize: 34, marginBottom: 8 }}>🗂</Text>
            <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800", fontFamily: CZCIONKA }}>Brak zapisów</Text>
            <Text style={{ color: K.szary, fontSize: 12.5, marginTop: 4, textAlign: "center", fontFamily: CZCIONKA }}>Zacznij nową karierę i użyj „Zapisz grę” w menu Więcej, aby utworzyć zapis.</Text>
          </View>
        ) : (
          lista.map((m) => (
            <View key={m.id} style={[st.karta, st.wiersz, { marginTop: 8, paddingVertical: 12 }]}>
              <View style={{ marginRight: 12 }}><Herb klub={{ nazwa: m.nazwa } as Klub} rozmiar={40} /></View>
              <Pressable onPress={() => wczytaj(m)} style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: K.tekst, fontSize: 15.5, fontWeight: "800", fontFamily: CZCIONKA }}>{m.nazwa}</Text>
                <Text numberOfLines={1} style={{ color: K.szary, fontSize: 12, marginTop: 1, fontFamily: CZCIONKA }}>{m.liga} · sezon {m.sezon}{m.trener ? ` · ${m.trener}` : ""}</Text>
                <Text style={{ color: K.szary, fontSize: 10.5, opacity: 0.8, marginTop: 1, fontFamily: CZCIONKA }}>zapisano {kiedyTekst(m.kiedy)}</Text>
              </Pressable>
              <Pressable onPress={() => wczytaj(m)} style={({ pressed }) => [{ backgroundColor: K.akcent, borderRadius: 11, paddingHorizontal: 13, minHeight: 44, justifyContent: "center", marginLeft: 8, opacity: pressed ? 0.9 : 1 }]}>
                <Text style={{ color: K.naZlocie, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>Wczytaj</Text>
              </Pressable>
              <Pressable onPress={() => usun(m)} accessibilityLabel={`Usuń zapis ${m.nazwa}`} style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", marginLeft: 8, borderWidth: 1, borderColor: "rgba(255,100,112,0.45)", opacity: pressed ? 0.6 : 1 }]}>
                <Text style={{ color: K.czerwony, fontSize: 16, fontWeight: "900" }}>✕</Text>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}
