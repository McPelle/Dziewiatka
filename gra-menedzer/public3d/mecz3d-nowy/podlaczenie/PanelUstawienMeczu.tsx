// Ustawienia → Grafika: „Nowy mecz 3D”. Włączony pokazuje swoje ustawienia: długość połowy, rywal, pomoc przy podaniach i kamera osobno dla boiska, hali i plaży.
// Bez three.js i bez silnika w tym pliku; przełącznik i pobieranie kodu dostaje z zewnątrz (src/ui/mecz2/UstawieniaNowegoMeczu.tsx, tworzy go narzedzia/wloz-do-gry.mjs).
import { useEffect, useReducer, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { K, st } from "../../../src/ui/styl";
import { DOMYSLNA, KAMERY, wczytajKamery, zapiszKamery, type Dysc } from "../silnik/obraz/kameryWybor";
import { ustawGre, ustawieniaGry } from "./ustawieniaGry";

const DYSC: [Dysc, string][] = [["11", "Boisko"], ["futsal", "Hala"], ["plaza", "Plaża"]];
const Wybor = ({ nazwa, opis, dane, v, zmien, id }: { nazwa: string; opis?: string; dane: [string | number, string][]; v: string | number; zmien: (v: string | number) => void; id: string }) => (
  <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
    <Text style={st.tekst}>{nazwa}</Text>{opis ? <Text style={st.maly}>{opis}</Text> : null}
    <View accessibilityRole="radiogroup" accessibilityLabel={nazwa} style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
      {dane.map(([w, t]) => <Pressable key={String(w)} testID={`${id}-${w}`} accessibilityRole="radio" accessibilityState={{ checked: v === w }} onPress={() => zmien(w)} style={[st.chip, { marginBottom: 0, marginRight: 0, minHeight: 40, justifyContent: "center" }, v === w && st.chipAktywny]}><Text style={{ color: v === w ? K.naZlocie : K.tekst, fontSize: 13, fontWeight: "800" }}>{t}</Text></Pressable>)}
    </View>
  </View>
);
const Przelacznik = ({ tak }: { tak: boolean }) => <View style={{ width: 44, height: 26, borderRadius: 13, backgroundColor: tak ? K.zielony : K.karta2, justifyContent: "center", padding: 3 }}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: tak ? "flex-end" : "flex-start" }} /></View>;

export function PanelUstawienMeczu({ wlaczony, wlacz, pobierz }: { wlaczony: () => boolean; wlacz: (tak: boolean) => void; pobierz: () => Promise<unknown> }) {
  const [tak, setTak] = useState(wlaczony), [stan, setStan] = useState<"" | "pobiera" | "gotowe" | "brak">(""), [d, setD] = useState<Dysc>("11"), [, odswiez] = useReducer((x: number) => x + 1, 0);
  const pobieraj = () => { setStan("pobiera"); pobierz().then(() => setStan("gotowe")).catch(() => setStan("brak")); };
  useEffect(() => { if (tak) pobieraj(); /* włączony wcześniej: kod jest gotowy, zanim zacznie się mecz */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const zmien = () => { const n = !tak; wlacz(n); setTak(n); if (n) pobieraj(); else setStan(""); }, gra = (q: Parameters<typeof ustawGre>[0]) => { ustawGre(q); odswiez(); }, kam = wczytajKamery(d), min = ustawieniaGry.minuty;
  return (
    <View>
      <Pressable testID="nowy-mecz-3d" accessibilityRole="switch" accessibilityState={{ checked: tak }} accessibilityLabel="Nowy mecz 3D" onPress={zmien} style={[st.wiersz, { paddingVertical: 8, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia }]}>
        <View style={{ flex: 1 }}>
          <Text style={st.tekst}>Nowy mecz 3D</Text>
          <Text style={st.maly}>Nowa gra na boisku, w hali i na plaży. Wyłącz, by wrócić do dotychczasowego meczu. Zmiana działa od następnego meczu, a zapis kariery zostaje bez zmian.</Text>
          {stan === "pobiera" ? <Text style={st.maly}>Pobieram nowy mecz…</Text> : stan === "gotowe" ? <Text style={st.maly}>Gotowy do gry.</Text> : stan === "brak" ? <Text style={[st.maly, { color: "#ff9d8a" }]}>Nie udało się pobrać. Sprawdź internet, wyłącz i włącz jeszcze raz.</Text> : null}
        </View>
        <Przelacznik tak={tak} />
      </Pressable>
      {tak ? <View style={{ paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: K.linia }}>
        <Wybor id="polowa" nazwa="Długość połowy" opis="Ile prawdziwych minut trwa połowa na boisku." dane={[[2, "2 min"], [3, "3 min"], [5, "5 min"], [8, "8 min"], [12, "12 min"]]} v={min} zmien={(v) => gra({ minuty: Number(v) })} />
        <Wybor id="rywal" nazwa="Rywal" dane={[[0, "Łatwy"], [1, "Średni"], [2, "Trudny"], [3, "Mistrz"]]} v={ustawieniaGry.poziom} zmien={(v) => gra({ poziom: Number(v) })} />
        <Wybor id="pomoc" nazwa="Pomoc przy podaniach" dane={[[0, "Pełna"], [1, "Częściowa"], [2, "Bez pomocy"]]} v={ustawieniaGry.pomoc} zmien={(v) => gra({ pomoc: Number(v) as 0 | 1 | 2 })} />
        <Pressable testID="napisy-przyciskow" accessibilityRole="switch" accessibilityState={{ checked: ustawieniaGry.napisy }} accessibilityLabel="Napisy pod przyciskami" onPress={() => gra({ napisy: !ustawieniaGry.napisy })} style={[st.wiersz, { paddingVertical: 8, minHeight: 48, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <View style={{ flex: 1 }}><Text style={st.tekst}>Napisy pod przyciskami</Text><Text style={st.maly}>Wyłącz, gdy znasz już znaki. Boisko będzie jeszcze bardziej odsłonięte.</Text></View><Przelacznik tak={ustawieniaGry.napisy} />
        </Pressable>
        <View style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
          <Text style={st.tekst}>Kamera</Text><Text style={st.maly}>Osobno dla boiska, hali i plaży. W czasie gry zmienisz ją przyciskiem z kamerą w prawym górnym rogu, tam są też suwaki.</Text>
          <View style={{ flexDirection: "row", gap: 6, marginTop: 8 }}>{DYSC.map(([k, t]) => <Pressable key={k} testID={`kamera-dysc-${k}`} accessibilityRole="tab" accessibilityState={{ selected: d === k }} onPress={() => setD(k)} style={{ flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: d === k ? K.zielony : K.karta2 }}><Text style={[st.tekst, { fontSize: 13, color: d === k ? "#0b1a10" : undefined }]}>{t}</Text></Pressable>)}</View>
          <View accessibilityRole="radiogroup" accessibilityLabel="Kamera" style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            {KAMERY.map((c) => { const ja = kam.g.id === c.id; return <Pressable key={c.id} testID={`wybor-${c.id}`} accessibilityRole="radio" accessibilityState={{ checked: ja }} onPress={() => { zapiszKamery(d, ja ? kam.g : { ...DOMYSLNA, id: c.id }, kam.z); odswiez(); }} style={[st.chip, { marginBottom: 0, marginRight: 0, minHeight: 40, justifyContent: "center" }, ja && st.chipAktywny]}><Text style={{ color: ja ? K.naZlocie : K.tekst, fontSize: 13, fontWeight: "800" }}>{c.nazwa}</Text></Pressable>; })}
          </View>
          <Text style={[st.maly, { marginTop: 6 }]}>{KAMERY.find((c) => c.id === kam.g.id)?.opis}</Text>
          <Pressable testID="kamera-zawodnika" accessibilityRole="switch" accessibilityState={{ checked: kam.z.wl }} accessibilityLabel="Kamera zawodnika" onPress={() => { zapiszKamery(d, kam.g, { ...kam.z, wl: !kam.z.wl }); odswiez(); }} style={[st.wiersz, { paddingVertical: 8, minHeight: 48 }]}>
            <View style={{ flex: 1 }}><Text style={st.tekst}>Kamera zawodnika</Text><Text style={st.maly}>Grasz jednym zawodnikiem, zza jego pleców.</Text></View><Przelacznik tak={kam.z.wl} />
          </Pressable>
        </View>
      </View> : null}
    </View>
  );
}
