// Numer wersji gry widoczny dla gracza („czy łatka się wczytała?”) i toast „Zaktualizowano do wersji X — co nowego”.
// JEDNO ŹRÓDŁO PRAWDY: src/data/wersja.json { numer: "1.0", data: "dd.mm.rrrr", wydana, coNowego: [2–3 punkty], historia: [...] }.
//   • numer — liczba 1.0, 1.1, 1.2…; duży krok (np. nowy sezon 2027/28) → 2.0. Podbija go $S/bin/wydaj_czysty.sh przy każdym
//     wydaniu (scripts/wersja/podbij.mjs, +0.1; WERSJA_GLOWNA=1 → następne X.0) i przenosi wydaną wersję do `historia`.
//   • coNowego — punkty najbliższej/bieżącej łatki (po polsku, bez źródeł); koordynator uzupełnia je przed wydaniem.
// Hash window.__WERSJA (build-strona.mjs) zostaje WEWNĘTRZNY (cache/PWA, pasek aktualizacji, test wydania) — gracz go nie widzi.
// Toast pokazuje się RAZ, przy pierwszym starcie nowej wersji (nie przy pierwszej instalacji), na ok. 9 s; zamknięcie ✕ albo
// dotknięcie. Pamięć: localStorage „dz_wersja_widziana” (numer; dawne wartości-hashe też liczą się jako „starsza wersja”).
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import WERSJA from "../data/wersja.json";
import { CZCIONKA, K, web } from "./styl";
import { klatkiKluczowe, ograniczRuch } from "./ds/ruch";

export interface WpisWersji { numer: string; data: string; coNowego: string[] }
/** Bieżąca wersja z wersja.json. */
export const wersjaGry = (): WpisWersji => ({ numer: String(WERSJA.numer), data: String(WERSJA.data), coNowego: (WERSJA.coNowego as string[]) ?? [] });
/** Historia wydań (najnowsze pierwsze), bez bieżącej. */
export const historiaWersji = (): WpisWersji[] => ((WERSJA.historia ?? []) as WpisWersji[]).filter((w) => w.numer !== WERSJA.numer);
/** Wewnętrzny skrót plików (cache/PWA) albo null w trybie dev — nie dla gracza. */
export function kodWydania(): string | null {
  return Platform.OS === "web" && typeof window !== "undefined" ? ((window as unknown as { __WERSJA?: string }).__WERSJA || null) : null;
}
/** „Wersja 1.0 · 09.12.2026” (to samo w stopce menu, w Ustawieniach i w teście wydania); w trybie dev dopisek „ (dev)”. */
export function tekstWersji(): string {
  const w = wersjaGry();
  return `Wersja ${w.numer} · ${w.data}${Platform.OS === "web" && !kodWydania() ? " (dev)" : ""}`;
}

const KLUCZ = "dz_wersja_widziana";
/** Toast po aktualizacji (App.tsx, nad wszystkim, pod wycięciem u góry). */
export function ToastAktualizacji() {
  const [wpis, setWpis] = useState<WpisWersji | null>(null);
  useEffect(() => {
    const w = wersjaGry();
    let poprz: string | null = null;
    try { poprz = window.localStorage.getItem(KLUCZ); window.localStorage.setItem(KLUCZ, w.numer); } catch { return; }
    if (!poprz || poprz === w.numer || !w.coNowego.length) return; // pierwsza instalacja albo ta sama wersja — bez toastu
    klatkiKluczowe();
    const t1 = setTimeout(() => setWpis(w), 1200); // po wejściu menu/kurtyny
    const t2 = setTimeout(() => setWpis(null), 1200 + 9000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (!wpis) return null;
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 9000, alignItems: "center", paddingHorizontal: 12, ...web({ position: "fixed", paddingTop: "calc(10px + env(safe-area-inset-top, 0px))" }) }}>
      <Pressable onPress={() => setWpis(null)} accessibilityRole="alert" accessibilityLabel={`Zaktualizowano do wersji ${wpis.numer}`}
        style={{ width: "100%", maxWidth: 520, flexDirection: "row", gap: 10, alignItems: "flex-start", padding: 12, paddingRight: 8, borderRadius: 16, backgroundColor: "#13233a", borderWidth: 1.5, borderColor: "rgba(255,206,71,0.6)",
          ...web({ boxShadow: "0 10px 30px rgba(0,0,0,0.55)", ...(ograniczRuch() ? {} : { animation: "dz-wejscie 320ms cubic-bezier(0.2,0.8,0.2,1) both" }) }) }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: K.akcent, fontSize: 10.5, fontWeight: "900", letterSpacing: 1.4, fontFamily: CZCIONKA }}>ZAKTUALIZOWANO DO WERSJI {wpis.numer} — CO NOWEGO</Text>
          {wpis.coNowego.slice(0, 3).map((p, i) => <Text key={i} style={{ color: "#e9f1fb", fontSize: 13, lineHeight: 18, marginTop: i ? 3 : 5, fontFamily: CZCIONKA }}>• {p}</Text>)}
        </View>
        <Text accessibilityLabel="Zamknij informację o aktualizacji" style={{ color: "#ffffff", fontSize: 18, fontWeight: "900", paddingHorizontal: 8, fontFamily: CZCIONKA }}>✕</Text>
      </Pressable>
    </View>
  );
}
