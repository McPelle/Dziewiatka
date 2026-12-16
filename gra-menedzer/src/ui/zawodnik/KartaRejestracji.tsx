// Rejestracja zawodnika w Extranecie PZPN + smaczki (łatka 1.12) — JEDEN komponent dla kreatora kariery zawodnika
// (krok „Rejestracja”) i kreatora zawodnika menedżera (zakładka „Rejestracja”). Dane i zasady: engine/rejestracjaZawodnika.
import { useMemo } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { krokiRejestracji, propozycjeIdoli, PIERWSZE_KLUBY, walidujRejestracje, type DaneRejestracji } from "../../engine/rejestracjaZawodnika";
import { CZCIONKA, K, st } from "../styl";
import { ODST } from "../ds/tokeny";
import { stlSekcji } from "../kreator/Ramka";

const Chip = ({ t, akt, on }: { t: string; akt: boolean; on: () => void }) => (
  <Pressable onPress={on} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={t}
    style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : K.linia, backgroundColor: akt ? "rgba(255,206,71,0.16)" : "transparent", marginRight: 6, marginBottom: 6 }}>
    <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: 12.5, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
  </Pressable>
);
const Ptaszek = ({ on, t, a11y, set }: { on: boolean; t: string; a11y: string; set: (b: boolean) => void }) => (
  <Pressable onPress={() => set(!on)} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={a11y} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}>
    <Text style={{ fontSize: 18 }}>{on ? "☑️" : "⬜"}</Text><Text style={[st.tekst, { flex: 1 }]}>{t}</Text>
  </Pressable>
);

export function KartaRejestracji({ z, d, setD, ctx, ziarno }: {
  z: { wiek: number; dataUr?: string; imie: string; nazwisko: string }; d: DaneRejestracji; setD: (d: DaneRejestracji) => void;
  ctx: { sezon: number; poziom: number; klub: string }; ziarno: string;
}) {
  const kroki = krokiRejestracji({ ...z, dataUr: z.dataUr ?? "" }, d, ctx);
  const bledy = walidujRejestracje(z, d);
  const idole = useMemo(() => propozycjeIdoli(ziarno, 4), [ziarno]);
  const u = (x: Partial<DaneRejestracji>) => setD({ ...d, ...x });
  return (
    <View>
      <View style={st.karta}>
        <Text style={stlSekcji}>Zgłoszenie w Extranecie PZPN</Text>
        {kroki.map((k) => (
          <View key={k.id} style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
            <Text style={{ color: k.ok ? K.zielony : k.wymagany ? K.czerwony : K.szary, fontWeight: "900", width: 18, fontFamily: CZCIONKA }}>{k.ok ? "✓" : "○"}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{k.tytul}</Text>
              <Text style={st.maly}>{k.opis}</Text>
            </View>
          </View>
        ))}
        {z.wiek < 18 ? <Ptaszek on={!!d.zgodaRodzica} set={(b) => u({ zgodaRodzica: b })} t="Rodzic / opiekun prawny podpisał deklarację i zgodę na grę" a11y="Zgoda rodzica" /> : null}
        <Ptaszek on={d.badania !== false} set={(b) => u({ badania: b })} t="Badania lekarskie zrobione przed zgłoszeniem (orzeczenie lekarza medycyny sportowej)" a11y="Badania lekarskie" />
        {bledy.map((b, i) => <Text key={i} style={[st.maly, { color: K.czerwony, marginTop: 4 }]}>• {b}</Text>)}
      </View>
      <View style={[st.karta, { marginTop: ODST.s }]}>
        <Text style={stlSekcji}>Skąd się wziął (smaczki)</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>Miejscowość pochodzenia</Text>
        <TextInput value={d.pochodzenie ?? ""} onChangeText={(t) => u({ pochodzenie: t.slice(0, 40) })} placeholder="np. Wólka Dolna" placeholderTextColor={K.szary} maxLength={40} style={st.input} accessibilityLabel="Miejscowość pochodzenia" />
        <Text style={[st.maly, { marginTop: 8 }]}>Gdzie zaczynał</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{PIERWSZE_KLUBY.map((p) => <Chip key={p} t={p} akt={d.pierwszyKlub === p} on={() => u({ pierwszyKlub: d.pierwszyKlub === p ? undefined : p })} />)}</View>
        <Text style={[st.maly, { marginTop: 4 }]}>Ulubiony numer</Text>
        <TextInput value={d.ulubionyNumer ? String(d.ulubionyNumer) : ""} onChangeText={(t) => { const n = parseInt(t.replace(/\D/g, "").slice(0, 2), 10); u({ ulubionyNumer: Number.isFinite(n) && n > 0 ? n : undefined }); }}
          keyboardType="number-pad" inputMode="numeric" maxLength={2} placeholder="1–99" placeholderTextColor={K.szary} style={[st.input, { width: 96, textAlign: "center" }]} accessibilityLabel="Ulubiony numer" />
        <Text style={[st.maly, { marginTop: 8 }]}>Idol z dzieciństwa (legenda świata gry)</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>{idole.map((p) => <Chip key={p} t={p} akt={d.idol === p} on={() => u({ idol: d.idol === p ? undefined : p })} />)}</View>
      </View>
    </View>
  );
}
