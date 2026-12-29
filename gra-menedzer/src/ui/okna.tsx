// Okna gry (łatka 2.1.9): komunikaty i potwierdzenia w stylu gry — JEDNO miejsce dla całej gry (kariera menedżera, kariera
// zawodnika, menu). Zamiast systemowych okienek przeglądarki (alert / confirm) i Alert z react-native: karta w barwach motywu
// nad wszystkimi ekranami (`OknaGry` montowane raz w App.tsx). Kolejka: kolejne komunikaty czekają, aż gracz zamknie poprzedni.
import { useEffect, useState } from "react";
import { Modal, Platform, Pressable, Text, TextInput, View } from "react-native";
import { CZCIONKA, K, st, web } from "./styl";
import { DlaczegoPrzepisu } from "./DlaczegoPrzepisu";

type Przycisk = { tekst: string; rodzaj: "glowny" | "drugi" | "zniszcz"; on?: () => void; onTekst?: (t: string) => void };
type Okno = { id: number; tytul?: string; tekst: string; przyciski: Przycisk[]; pole?: { wartosc: string } };

let kolejka: Okno[] = [];
let licznik = 0;
const sluchacze = new Set<() => void>();
const zmiana = () => sluchacze.forEach((f) => f());
const dodaj = (o: Omit<Okno, "id">) => { kolejka = [...kolejka, { ...o, id: ++licznik }]; zmiana(); };

/** Komunikat informacyjny (jeden przycisk „OK”). */
export const komunikat = (t: string, tytul?: string) => dodaj({ tytul: tytul || undefined, tekst: String(t), przyciski: [{ tekst: "OK", rodzaj: "glowny" }] });
/** Potwierdzenie akcji — `ok` wywoływane tylko po zgodzie gracza; `nie` po „Anuluj”. */
export const potwierdz = (t: string, ok: () => void, przycisk = "Tak", opcje: { tytul?: string; nie?: () => void; zniszcz?: boolean } = {}) =>
  dodaj({ tytul: opcje.tytul ?? "Potwierdź", tekst: t, przyciski: [{ tekst: "Anuluj", rodzaj: "drugi", on: opcje.nie }, { tekst: przycisk, rodzaj: opcje.zniszcz === false ? "glowny" : "zniszcz", on: ok }] });

/** Pytanie z polem tekstowym (zamiast window.prompt) — `ok` dostaje wpisany tekst po „OK”. */
export const zapytaj = (t: string, domyslne: string, ok: (tekst: string) => void, przycisk = "Zapisz", tytul?: string) =>
  dodaj({ tytul, tekst: t, pole: { wartosc: domyslne }, przyciski: [{ tekst: "Anuluj", rodzaj: "drugi" }, { tekst: przycisk, rodzaj: "glowny", onTekst: ok }] });

/** Liczba okien czekających na gracza (testy, zrzuty). */
export const ileOkien = () => kolejka.length;

/** Warstwa okien gry — montowana raz, nad całą grą. Na web przejmuje też `window.alert` (stare wywołania trafiają tu). */
export function OknaGry() {
  const [, setW] = useState(0);
  const [wpis, setWpis] = useState<{ id: number; t: string } | null>(null);
  useEffect(() => {
    const f = () => setW((x) => x + 1); sluchacze.add(f);
    if (Platform.OS === "web" && typeof window !== "undefined") window.alert = (t?: unknown) => komunikat(String(t ?? ""));
    return () => { sluchacze.delete(f); };
  }, []);
  const o = kolejka[0];
  if (!o) return null;
  const tekstPola = o.pole ? (wpis && wpis.id === o.id ? wpis.t : o.pole.wartosc) : "";
  const zamknij = (p?: Przycisk) => { kolejka = kolejka.slice(1); zmiana(); try { p?.on?.(); p?.onTekst?.(tekstPola); } catch (e) { komunikat(e instanceof Error ? e.message : String(e)); } };
  const anuluj = o.przyciski.find((p) => p.rodzaj === "drugi");
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => zamknij(anuluj)}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.62)", alignItems: "center", justifyContent: "center", padding: 20, ...web({ backdropFilter: "blur(4px)", WebkitBackdropFilter: "blur(4px)" }) }}>
        <View accessibilityRole="alert" aria-modal role="dialog" style={[st.karta, { width: "100%", maxWidth: 420, marginHorizontal: 0, marginTop: 0, borderColor: K.zlotoLinia, borderWidth: 1 }]}>
          {o.tytul ? <Text style={{ color: K.akcent, fontSize: 12, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase", fontFamily: CZCIONKA, marginBottom: 6 }}>{o.tytul}</Text> : null}
          <Text style={[st.tekst, { fontSize: 15, lineHeight: 21 }]}>{o.tekst}</Text>
          <DlaczegoPrzepisu key={o.id} tekst={o.tekst} styl={{ marginTop: 8 }} />{/* P18: „Dlaczego?” przy blokadzie przepisowej */}
          {o.pole ? (
            <TextInput testID="okno-pole" value={tekstPola} onChangeText={(t) => setWpis({ id: o.id, t })} autoFocus selectTextOnFocus maxLength={40}
              onSubmitEditing={() => zamknij(o.przyciski.find((p) => p.onTekst))}
              style={{ marginTop: 12, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: K.zlotoLinia, paddingHorizontal: 12, color: K.tekst, fontSize: 16, fontFamily: CZCIONKA, backgroundColor: "rgba(255,255,255,0.05)" }} />
          ) : null}
          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            {o.przyciski.map((p, i) => (
              <Pressable key={i} testID={`okno-${p.rodzaj}`} onPress={() => zamknij(p)} accessibilityRole="button" accessibilityLabel={p.tekst}
                style={({ pressed }) => [p.rodzaj === "drugi" ? st.przyciskDrugi : st.przycisk, { flex: 1, marginHorizontal: 0, marginTop: 0, marginBottom: 0, minHeight: 48, justifyContent: "center", opacity: pressed ? 0.85 : 1 },
                  p.rodzaj === "zniszcz" ? { backgroundColor: K.czerwony, ...web({ backgroundImage: "none", boxShadow: "none" }) } : null]}>{/* 2.1.24: napis jak na przyciskach głównych (K.naZlocie): na czerwieni 6,3:1 zamiast białego 2,87:1 (WCAG AA) */}
                <Text style={[p.rodzaj === "drugi" ? st.przyciskDrugiTekst : st.przyciskTekst, p.rodzaj === "zniszcz" ? { color: K.naZlocie } : null]} numberOfLines={1}>{p.tekst}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}
