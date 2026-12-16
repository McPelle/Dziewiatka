// Napis na koszulce (łatka 1.12) — JEDNA karta dla kreatora zawodnika (oba tryby, zakładka „Sprzęt” edytora wyglądu)
// i zmiany napisu w trakcie kariery (profil zawodnika u menedżera, „Mój zawodnik” w karierze zawodnika).
// Zasady szczebla i walidacja treści: engine/napisKoszulki.
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import { ocenNapis, zmienNapisKoszulki, TYPY_NAPISU, MAKS_ZNAKOW_NAPISU, type NapisKoszulki } from "../../engine/napisKoszulki";
import { CZCIONKA, K, st } from "../styl";
import { ODST, PROM } from "../ds/tokeny";
import { stlSekcji } from "../kreator/Ramka";

/** Napis na koszulce (łatka 1.12): nazwisko / imię / pseudonim / własny — zasady szczebla rozgrywek i walidacja treści. */
export function KartaNapisu({ napis, setNapis, ocena }: { napis?: NapisKoszulki; setNapis: (n: NapisKoszulki) => void; ocena: ReturnType<typeof ocenNapis> }) {
  const typ = napis?.typ ?? "nazwisko";
  return (
    <View style={[st.karta, { marginTop: ODST.s }]}>
      <Text style={stlSekcji}>Napis na koszulce</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
        {TYPY_NAPISU.map(([t, et]) => {
          const dozw = ocena.zasady.dozwolone.includes(t);
          return (
            <Pressable key={t} onPress={() => setNapis({ typ: t, tekst: t === "nazwisko" || t === "imie" ? undefined : napis?.tekst })} accessibilityRole="button" accessibilityState={{ selected: typ === t, disabled: !dozw }} accessibilityLabel={`Napis: ${et}`}
              style={{ paddingVertical: 5, paddingHorizontal: 10, borderRadius: 14, borderWidth: 1, borderColor: typ === t ? K.akcent : K.linia, backgroundColor: typ === t ? "rgba(255,206,71,0.16)" : "transparent", opacity: dozw ? 1 : 0.55 }}>
              <Text style={{ color: typ === t ? K.akcent : K.tekst, fontSize: 12.5, fontWeight: "800", fontFamily: CZCIONKA }}>{et}</Text>
            </Pressable>
          );
        })}
      </View>
      {typ === "pseudonim" || typ === "wlasny" ? (
        <TextInput value={napis?.tekst ?? ""} onChangeText={(t) => setNapis({ typ, tekst: t.slice(0, MAKS_ZNAKOW_NAPISU + 4) })} placeholder={typ === "wlasny" ? "np. J. NOWAK" : "np. KUBA"} placeholderTextColor={K.szary}
          autoCapitalize="characters" maxLength={MAKS_ZNAKOW_NAPISU + 4} accessibilityLabel="Treść napisu"
          style={{ color: K.tekst, borderWidth: 1, borderColor: K.liniaMocna, borderRadius: PROM.m, paddingHorizontal: 10, paddingVertical: 8, fontFamily: CZCIONKA, fontSize: 15, marginBottom: 6 }} />
      ) : null}
      <Text style={{ color: ocena.dozwolony ? K.akcent : K.czerwony, fontSize: 18, fontWeight: "900", fontFamily: CZCIONKA, textAlign: "center", letterSpacing: 2 }}>{ocena.naKoszulce || "—"}</Text>
      {ocena.bledy.map((b, i) => <Text key={i} style={[st.maly, { color: K.czerwony }]}>• {b}</Text>)}
      {ocena.uwagi.map((b, i) => <Text key={i} style={st.maly}>• {b}</Text>)}
      <Text style={[st.maly, { marginTop: 4 }]}>{ocena.zasady.opis}</Text>
    </View>
  );
}

/** Zmiana napisu w trakcie kariery: zawodnik sam (kariera zawodnika) albo menedżer swojemu zawodnikowi — ta sama funkcja silnika. */
export function ZmianaNapisu({ s, z, kto, onZmiana }: { s: StanGry; z: Zawodnik; kto: "zawodnik" | "menedzer"; onZmiana?: () => void }) {
  const [n, setN] = useState<NapisKoszulki>(z.napisKoszulki ?? { typ: "nazwisko" });
  const poziom = (z.klubId ? s.kluby[z.klubId]?.poziom : undefined) ?? 9;
  const ocena = ocenNapis(z, n, poziom);
  const [blad, setBlad] = useState<string | null>(null);
  const zmienione = JSON.stringify(n) !== JSON.stringify(z.napisKoszulki ?? { typ: "nazwisko" });
  return (
    <View>
      <KartaNapisu napis={n} setNapis={(x) => { setN(x); setBlad(null); }} ocena={ocena} />
      {blad ? <Text style={[st.maly, { color: K.czerwony, marginHorizontal: ODST.m }]}>{blad}</Text> : null}
      <Pressable disabled={!zmienione || !ocena.dozwolony} onPress={() => { const e = zmienNapisKoszulki(s, z.id, n, kto); if (e) setBlad(e); else onZmiana?.(); }}
        accessibilityRole="button" accessibilityState={{ disabled: !zmienione || !ocena.dozwolony }}
        style={[st.przyciskMaly, { alignSelf: "center", marginTop: 6, opacity: zmienione && ocena.dozwolony ? 1 : 0.45 }]}>
        <Text style={st.przyciskMalyTekst}>{kto === "zawodnik" ? "Poproś kierownika o nowy nadruk" : "Zmień napis"}</Text>
      </Pressable>
    </View>
  );
}
