// Zwiedzanie stadionu: przyciski na podglądzie 3D — przybliż / oddal / reset, pełny ekran, pora dnia, spacer
// (strzałki przytrzymywane), gotowe ujęcia z płynnym przelotem kamery, stan murawy przy zbliżeniu.
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { ApiZwiedzania, InfoZwiedzania, Pora } from "./index";
import { NAZWY_POR } from "./pora";

const KOLEJNA: Record<Pora, Pora> = { dzien: "wieczor", wieczor: "noc", noc: "dzien" };
const tlo = "rgba(8,14,28,0.72)";

function Okragly({ napis, onPress, opis, aktywny }: { napis: string; onPress: () => void; opis: string; aktywny?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={opis} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: aktywny ? "#ffce47" : tlo, alignItems: "center", justifyContent: "center", marginBottom: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
      <Text style={{ color: aktywny ? "#10203a" : "#fff", fontSize: 19, fontWeight: "700", lineHeight: 22 }}>{napis}</Text>
    </Pressable>
  );
}

function Strzalka({ napis, p, b, api }: { napis: string; p: number; b: number; api: ApiZwiedzania }) {
  return (
    <Pressable onPressIn={() => api.ruchSpaceru(p, b)} onPressOut={() => api.ruchSpaceru(0, 0)} accessibilityLabel={"Idź: " + napis}
      style={{ width: 40, height: 40, borderRadius: 8, backgroundColor: tlo, alignItems: "center", justifyContent: "center", margin: 2, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
      <Text style={{ color: "#fff", fontSize: 17 }}>{napis}</Text>
    </Pressable>
  );
}

/** Nakładka na płótno (pointerEvents box-none — gesty trafiają do 3D). */
export function NakladkaZwiedzania({ api, pelny, ustawPelny }: { api: ApiZwiedzania; pelny: boolean; ustawPelny: (v: boolean) => void }) {
  const [info, setInfo] = useState<InfoZwiedzania | null>(null);
  const [pora, setPora] = useState<Pora>(api.aktualnaPora());
  useEffect(() => { const iv = setInterval(() => setInfo(api.info()), 400); return () => clearInterval(iv); }, [api]);
  const spacer = info?.tryb === "spacer";
  const blisko = !!info && (info.trawa || info.ujecie === "murawa");
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 } as any}>
      {/* pora dnia i spacer — u góry */}
      <View pointerEvents="box-none" style={{ position: "absolute", top: 8, left: 8, flexDirection: "row" }}>
        <Pressable onPress={() => { const n = KOLEJNA[pora]; api.pora(n); setPora(n); }} accessibilityLabel="Zmień porę dnia"
          style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: tlo, marginRight: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
          <Text style={{ color: "#fff", fontSize: 12, fontWeight: "600" }}>{pora === "dzien" ? "☀" : pora === "wieczor" ? "◐" : "☾"} {NAZWY_POR[pora]}</Text>
        </Pressable>
        <Pressable onPress={() => api.spacer(!spacer)} accessibilityLabel={spacer ? "Zakończ spacer" : "Spacer po stadionie"}
          style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: spacer ? "#ffce47" : tlo, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
          <Text style={{ color: spacer ? "#10203a" : "#fff", fontSize: 12, fontWeight: "600" }}>{spacer ? "✕ Koniec spaceru" : "Spacer"}</Text>
        </Pressable>
      </View>
      {/* przybliżanie — z prawej */}
      <View pointerEvents="box-none" style={{ position: "absolute", right: 8, top: 8, alignItems: "center" }}>
        <Okragly napis="+" opis="Przybliż" onPress={() => api.przybliz(0.62)} />
        <Okragly napis="−" opis="Oddal" onPress={() => api.przybliz(1.6)} />
        <Okragly napis="⟲" opis="Reset widoku" onPress={() => api.reset()} />
        <Okragly napis={pelny ? "✕" : "⛶"} opis={pelny ? "Zamknij pełny ekran" : "Pełny ekran"} onPress={() => ustawPelny(!pelny)} aktywny={pelny} />
      </View>
      {spacer && (
        <View pointerEvents="box-none" style={{ position: "absolute", left: 8, bottom: pelny ? 64 : 8, alignItems: "center" }}>
          <Strzalka napis="▲" p={1} b={0} api={api} />
          <View style={{ flexDirection: "row" }}><Strzalka napis="◀" p={0} b={-1} api={api} /><Strzalka napis="▼" p={-1} b={0} api={api} /><Strzalka napis="▶" p={0} b={1} api={api} /></View>
        </View>
      )}
      {blisko && !spacer && (
        <View pointerEvents="none" style={{ position: "absolute", left: 8, bottom: pelny ? 64 : 8, right: 56, }}>
          <Text style={{ color: "#fff", fontSize: 11, backgroundColor: tlo, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: "flex-start" }}>
            Murawa: {api.murawa.opis} ({api.murawa.stan}%) · {api.murawa.rodzaj} · koszenie: {api.murawa.wzor}
          </Text>
        </View>
      )}
      {spacer && <Text pointerEvents="none" style={{ position: "absolute", right: 56, bottom: pelny ? 70 : 12, color: "rgba(255,255,255,0.85)", fontSize: 10, textAlign: "right", maxWidth: 170 }}>Przeciągnij, by się rozejrzeć · strzałki lub W/A/S/D — idź · szczypanie — krok</Text>}
    </View>
  );
}

/** Pasek gotowych ujęć (pod podglądem albo na dole pełnego ekranu). */
export function UjeciaZwiedzania({ api, pelny }: { api: ApiZwiedzania; pelny: boolean }) {
  const [akt, setAkt] = useState<string | null>(null);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={pelny ? { position: "absolute", left: 0, right: 0, bottom: 10 } as any : { marginTop: 6 }} contentContainerStyle={{ paddingHorizontal: pelny ? 8 : 0 }}>
      {api.ujecia.map((u) => (
        <Pressable key={u.klucz} onPress={() => { api.przelec(u.klucz); setAkt(u.klucz); }} accessibilityLabel={u.nazwa + " — " + u.opis}
          style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 14, marginRight: 6, backgroundColor: akt === u.klucz ? "#ffce47" : pelny ? tlo : "#16243d", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)" }}>
          <Text style={{ color: akt === u.klucz ? "#10203a" : "#fff", fontSize: 12, fontWeight: "600" }}>{u.nazwa}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
