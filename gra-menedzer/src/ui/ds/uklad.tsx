// Klocki układu responsywnego (ds/responsywnosc → useUklad): kolumny treści, wyśrodkowany obszar o maks. szerokości,
// boczny pasek nawigacji (komputer / tablet poziomo) i większy dolny pasek zakładek (tablet pionowo).
// Ekrany NIE liczą własnych progów — biorą `useUklad()` albo te klocki.
import { Children, type ReactNode } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import { CZCIONKA, K } from "../styl";
import { useUklad } from "./responsywnosc";

const WEB = Platform.OS === "web";
const web = (o: Record<string, unknown>) => (WEB ? (o as object) : {});

/** Karty ułożone w kolumnach jak w gazecie (2 kolumny od ~880 px treści, 3 od ~1500 px); na telefonie zwykła kolumna.
 *  Karta nigdy nie jest cięta między kolumnami. `maks` ogranicza liczbę kolumn (np. 2 dla pulpitu). */
export function KolumnyUkladu({ children, maks = 3, styl, wymus, odstep }: { children: ReactNode; maks?: 1 | 2 | 3; styl?: object;
  /** P10: liczba kolumn ustalona przez pojemnik (arkusz ekranu liczy ją z własnej szerokości, nie z treści obok bocznego menu) */ wymus?: 1 | 2 | 3;
  /** P10: odstęp między kolumnami [px] dla kart bez własnych marginesów (karty w arkuszu) */ odstep?: number }) {
  const u = useUklad();
  const n = Math.min(maks, wymus ?? u.kolumny);
  if (!WEB || n <= 1) return <View style={styl}>{children}</View>;
  // każde dziecko w osobnym bloku (break-inside: avoid) — React Native Web renderuje fragmenty i null bez opakowania
  return (
    <View {...({ dataSet: { dzKolumny: String(n) } } as object)} style={[{ paddingHorizontal: 6 }, styl]}>
      {Children.toArray(children).map((c, i) => <View key={(c as { key?: string }).key ?? i} style={odstep ? { paddingHorizontal: odstep / 2 } : undefined}>{c}</View>)/* klucze z pozycji w kodzie: karta pojawiająca się warunkowo nie przemontowuje następnych */}
    </View>
  );
}

/** Obszar treści: na szerokim ekranie wyśrodkowany i ograniczony do `maxTresc` (linie tekstu i karty nie rozciągają się na 1920 px). */
export function ObszarTresci({ children, maks }: { children: ReactNode; /** węższy panel (formularze poza karierą) */ maks?: number }) {
  const u = useUklad();
  if (u.typ === "telefon") return <View style={{ flex: 1 }}>{children}</View>;
  return <View style={{ flex: 1, width: "100%", maxWidth: Math.min(u.maxTresc, maks ?? 9999), alignSelf: "center" }}>{children}</View>;
}

export interface PozycjaMenu<T extends string> { id: T; nazwa: string; ikona?: string; emoji?: string; skrot?: string }

/** Stały boczny pasek nawigacji (komputer, tablet poziomo): znak gry, nagłówek (np. herb i nazwa klubu), pozycje z ikonami
 *  i skrótem klawiszowym, stopka (Menu, Nowa kariera). Aktywna pozycja: pasek akcentu z lewej + podświetlenie. */
export function BocznyPasek<T extends string>({ pozycje, aktywna, na, akcent = K.akcent, gora, dol }: {
  pozycje: PozycjaMenu<T>[]; aktywna: T; na: (id: T) => void; akcent?: string; gora?: ReactNode; dol?: ReactNode;
}) {
  const u = useUklad();
  return (
    <View accessibilityRole="navigation" style={[{ width: u.szerMenu, borderRightWidth: 1, borderRightColor: "rgba(255,255,255,0.10)", backgroundColor: K.pas, paddingTop: 10, paddingBottom: 12 },
      web({ backgroundImage: "linear-gradient(180deg, rgba(16,27,42,0.98) 0%, rgba(6,10,17,0.99) 100%)", boxShadow: "8px 0 26px rgba(0,0,0,0.45)", paddingTop: "max(10px, env(safe-area-inset-top))", paddingBottom: "max(12px, env(safe-area-inset-bottom))", paddingLeft: "env(safe-area-inset-left)", overflowY: "auto" })]}>
      {gora}
      <View style={{ marginTop: 8, gap: 4, paddingHorizontal: 10 }}>
        {pozycje.map((p) => {
          const akt = p.id === aktywna;
          return (
            <Pressable key={p.id} onPress={() => na(p.id)} accessibilityRole="button" accessibilityLabel={p.nazwa} accessibilityState={{ selected: akt }}
              style={({ pressed }) => [{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: akt ? `${akcent}66` : "transparent", backgroundColor: akt ? "rgba(255,255,255,0.08)" : pressed ? "rgba(255,255,255,0.05)" : "transparent" },
                akt ? web({ backgroundImage: "linear-gradient(90deg, rgba(255,255,255,0.14), rgba(255,255,255,0.03))", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12)" }) : {}]}>
              <View style={{ position: "absolute", left: -10, top: 10, bottom: 10, width: 4, borderTopRightRadius: 3, borderBottomRightRadius: 3, backgroundColor: akt ? akcent : "transparent" }} />
              {p.ikona ? <Image source={{ uri: p.ikona }} style={{ width: 30, height: 30, opacity: akt ? 1 : 0.62 }} /> : <Text style={{ fontSize: 22, width: 30, textAlign: "center", opacity: akt ? 1 : 0.6 }}>{p.emoji}</Text>}
              <Text style={{ flex: 1, color: akt ? "#fff" : "#c9d6e6", fontSize: 16, fontWeight: akt ? "900" : "700", fontFamily: CZCIONKA, letterSpacing: 0.2 }} numberOfLines={1}>{p.nazwa}</Text>
              {p.skrot && u.mysz ? <Text style={{ color: "rgba(255,255,255,0.38)", fontSize: 11, fontWeight: "800", fontFamily: CZCIONKA, borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", borderRadius: 5, paddingHorizontal: 5, paddingVertical: 1 }}>{p.skrot}</Text> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={{ flex: 1 }} />
      {dol}
    </View>
  );
}
