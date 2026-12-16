// Wspólna rama kreatorów (łatka 2.0.0) — JEDNA podstawa kreatora zawodnika (ui/zawodnik/KreatorZawodnika, EdytorWygladu)
// i kreatora klubu (ui/KreatorKlubu, EdytorKlubu). Ulepszenie klocka tutaj zmienia oba kreatory naraz:
//   Suwak, Wybor, SekcjePol — pola schematu (PoleKreatora z engine/tworzenieKlubu) w sekcjach zakładki
//   PanelPodgladu            — podgląd na żywo z przełącznikiem widoków i osią czasu (wiek 18–50 / lata klubu 0–50)
//   PasekGotowych            — gotowe ustawienia, losowanie, „Cofnij”, powrót do DNA
//   useHistoria              — historia zmian (cofnij)
//   SiatkaPropozycji         — propozycje z unikalnym DNA (twarze / herby)
//   KartaWplywu, ListaBledow — łagodny wpływ na grę i strażnik unikalności / walidacja
//   PasekKrokow              — dolny pasek „‹ Wstecz” / „Dalej ›” kreatora krokowego
import { useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import type { PoleKreatora } from "../../engine/tworzenieKlubu";
import { CZCIONKA, K, st, web } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";

export const wartoscPola = (p: PoleKreatora, v: number) => (p.fmt ? p.fmt(v) : p.lewa && p.prawa && p.max != null && p.min != null ? (v - p.min) / (p.max - p.min) < 0.34 ? p.lewa : (v - p.min) / (p.max - p.min) > 0.66 ? p.prawa : "przeciętnie" : String(Math.round(v * 100) / 100));

export function Suwak({ p, v, na, tekst }: { p: PoleKreatora; v: number; na: (x: number) => void; tekst?: (p: PoleKreatora, v: number) => string }) {
  const [szer, setSzer] = useState(1);
  const t = Math.max(0, Math.min(1, (v - p.min!) / (p.max! - p.min!)));
  const ustaw = (x: number) => { const k = p.krok ?? 0.01; const w = p.min! + Math.max(0, Math.min(1, x / szer)) * (p.max! - p.min!); na(Math.round(Math.round(w / k) * k * 1000) / 1000); };
  const zEv = (e: GestureResponderEvent) => ustaw(e.nativeEvent.locationX);
  const krok = (d: number) => na(Math.round(Math.max(p.min!, Math.min(p.max!, v + d * (p.krok ?? 0.01))) * 1000) / 1000);
  const duzy = Math.max(1, Math.round(0.05 * (p.max! - p.min!) / (p.krok ?? 0.01)));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Pressable onPress={() => krok(-duzy)} accessibilityLabel={`${p.et} mniej`} hitSlop={6} style={stl.krok}><Text style={stl.krokT}>−</Text></Pressable>
      <View onLayout={(e: LayoutChangeEvent) => setSzer(Math.max(1, e.nativeEvent.layout.width))} style={{ flex: 1, height: 28, justifyContent: "center" }}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={zEv} onResponderMove={zEv} onResponderTerminationRequest={() => false}
        accessible accessibilityRole="adjustable" accessibilityLabel={p.et} accessibilityValue={{ text: (tekst ?? wartoscPola)(p, v) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => krok(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)" }}>
          <View style={{ width: `${t * 100}%`, height: 6, borderRadius: 3, backgroundColor: K.akcent }} />
        </View>
        <View pointerEvents="none" style={{ position: "absolute", left: t * szer - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: K.akcent, borderWidth: 2, borderColor: "#0b1220" }} />
      </View>
      <Pressable onPress={() => krok(duzy)} accessibilityLabel={`${p.et} więcej`} hitSlop={6} style={stl.krok}><Text style={stl.krokT}>+</Text></Pressable>
    </View>
  );
}

export function Wybor({ p, v, na }: { p: PoleKreatora; v: number; na: (x: number) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {p.opcje!.map((o, i) => {
        const akt = Math.round(v) === i;
        return (
          <Pressable key={`${o}|${i}`} onPress={() => na(i)} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={`${p.et}: ${o}`}
            style={{ flexDirection: "row", alignItems: "center", paddingVertical: 5, paddingHorizontal: 9, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : "rgba(255,255,255,0.2)", backgroundColor: akt ? "rgba(255,206,71,0.18)" : "rgba(5,8,13,0.5)", marginRight: 5, marginBottom: 5 }}>
            {p.kolory?.[i] ? <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: p.kolory[i], marginRight: 5, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" }} /> : null}
            <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: 12, fontWeight: "700", fontFamily: CZCIONKA }}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const stl = {
  krok: { width: 28, height: 28, borderRadius: 14, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" },
  krokT: { color: K.tekst, fontSize: 16, fontWeight: "900" as const, fontFamily: CZCIONKA, lineHeight: 18 },
};
export const stlSekcji = { color: K.szary, fontSize: 11.5, fontWeight: "900" as const, letterSpacing: 1, textTransform: "uppercase" as const, marginBottom: 2, fontFamily: CZCIONKA };

/** Pola zakładki pogrupowane w sekcje (karty) — suwaki i wybory. */
export function SekcjePol({ pola, zak, v, baza, ustaw, tekst }: { pola: PoleKreatora[]; zak: string; v: Record<string, number>; baza: Record<string, number>; ustaw: (id: string, x: number) => void; tekst?: (p: PoleKreatora, v: number) => string }) {
  const m = new Map<string, PoleKreatora[]>();
  for (const pole of pola) if (pole.zak === zak) { if (!m.has(pole.sek)) m.set(pole.sek, []); m.get(pole.sek)!.push(pole); }
  return (
    <>
      {[...m.entries()].map(([sek, ps]) => (
        <View key={sek} style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlSekcji}>{sek}</Text>
          {ps.map((pole) => {
            const x = v[pole.id] ?? baza[pole.id] ?? (pole.opcje ? 0 : (pole.min! + pole.max!) / 2);
            return (
              <View key={pole.id} style={{ marginTop: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
                  <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }}>{pole.et}</Text>
                  {!pole.opcje ? <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{(tekst ?? wartoscPola)(pole, x)}</Text> : null}
                </View>
                {pole.opcje ? <Wybor p={pole} v={x} na={(n) => ustaw(pole.id, n)} /> : <Suwak p={pole} v={x} na={(n) => ustaw(pole.id, n)} tekst={tekst} />}
                {pole.opis ? <Text style={[st.maly, { marginTop: 2 }]}>{pole.opis}</Text> : null}
              </View>
            );
          })}
        </View>
      ))}
    </>
  );
}

const chip = (akt: boolean) => ({ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: akt ? K.akcent : KOL.linia, backgroundColor: akt ? "rgba(255,206,71,0.16)" : "transparent" });

/** Podgląd na żywo: przełącznik widoków (u góry), treść, oś czasu (chipy) i podpis. */
export function PanelPodgladu<W extends string>({ widoki, widok, setWidok, os, osEt, osA11y, punkt, setPunkt, opis, children }: {
  widoki: [W, string][]; widok: W; setWidok: (w: W) => void;
  os: number[]; osEt: (n: number) => string; osA11y: (n: number) => string; punkt: number; setPunkt: (n: number) => void;
  opis?: ReactNode; children: ReactNode;
}) {
  return (
    <View style={[st.karta, { alignItems: "center", paddingVertical: 10 }]}>
      {widoki.length ? <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginBottom: 8 }}>
        {widoki.map(([w, t]) => (
          <Pressable key={w} onPress={() => setWidok(w)} accessibilityRole="button" accessibilityState={{ selected: widok === w }} accessibilityLabel={`Podgląd: ${t}`} style={chip(widok === w)}>
            <Text style={{ color: widok === w ? K.akcent : K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{t}</Text>
          </Pressable>
        ))}
      </View> : null}
      {children}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 8 }}>
        {os.map((w) => (
          <Pressable key={w} onPress={() => setPunkt(w)} accessibilityRole="button" accessibilityState={{ selected: punkt === w }} accessibilityLabel={osA11y(w)}
            style={[chip(punkt === w), { marginHorizontal: 3, marginBottom: 4 }]}>
            <Text style={{ color: punkt === w ? K.akcent : K.tekst, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{osEt(w)}</Text>
          </Pressable>
        ))}
      </View>
      {opis ? <Text style={[st.maly, { textAlign: "center", marginTop: 2 }]}>{opis}</Text> : null}
    </View>
  );
}

/** Gotowe ustawienia + „Cofnij” + powrót do wartości z DNA. */
export function PasekGotowych<R extends string>({ przyciski, na, cofnij, mozeCofnac, reset, resetEt, resetA11y }: {
  przyciski: readonly (readonly [R, string])[]; na: (r: R) => void; cofnij: () => void; mozeCofnac: boolean; reset: () => void; resetEt: string; resetA11y: string;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginHorizontal: ODST.m, marginTop: 4 }}>
      {przyciski.map(([r, t]) => (
        <Pressable key={r} onPress={() => na(r)} accessibilityRole="button" accessibilityLabel={t.replace(/^\S+\s/, "")} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>{t}</Text></Pressable>
      ))}
      <Pressable onPress={cofnij} disabled={!mozeCofnac} accessibilityRole="button" accessibilityLabel="Cofnij" accessibilityState={{ disabled: !mozeCofnac }} style={[st.przyciskMaly, { marginBottom: 0, opacity: mozeCofnac ? 1 : 0.4 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>↶ Cofnij</Text></Pressable>
      <Pressable onPress={reset} accessibilityRole="button" accessibilityLabel={resetA11y} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>{resetEt}</Text></Pressable>
    </View>
  );
}

/** Historia zmian wartości kreatora (cofnij do 40 kroków). Zmiany wpisywane w krótkim odstępie (suwak) łączą się w jeden krok. */
export function useHistoria(v: Record<string, number>, setV: (v: Record<string, number>) => void) {
  const stos = useRef<Record<string, number>[]>([]);
  const ost = useRef(0);
  const [, odswiez] = useState(0);
  return {
    ustaw: (x: Record<string, number>) => {
      const t = Date.now();
      if (t - ost.current > 600) { stos.current.push(v); if (stos.current.length > 40) stos.current.shift(); odswiez((n) => n + 1); }
      ost.current = t; setV(x);
    },
    cofnij: () => { const p = stos.current.pop(); if (p) { ost.current = 0; setV(p); odswiez((n) => n + 1); } },
    moze: stos.current.length > 0,
  };
}

/** Siatka propozycji z unikalnym DNA (twarze zawodnika, herby klubu). */
export function SiatkaPropozycji({ elementy, wybrany, na, etykieta, render, podpis }: {
  elementy: number[]; wybrany: number | null; na: (d: number) => void; etykieta: (d: number, i: number) => string; render: (d: number) => ReactNode; podpis?: (d: number) => string | null;
}) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10, paddingHorizontal: ODST.m, paddingTop: ODST.m }}>
      {elementy.map((d, i) => {
        const akt = wybrany === d; const pod = podpis?.(d);
        return (
          <Pressable key={d} onPress={() => na(d)} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={etykieta(d, i)}
            style={({ pressed }) => ({ padding: 6, borderRadius: PROM.l, borderWidth: akt ? 2 : 1, borderColor: akt ? K.akcent : KOL.linia, backgroundColor: akt ? "rgba(255,206,71,0.10)" : "rgba(255,255,255,0.03)", transform: [{ scale: pressed ? 0.96 : 1 }], alignItems: "center" })}>
            {render(d)}
            {pod ? <Text style={[st.maly, { textAlign: "center", fontSize: 10.5 }]}>{pod}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Karta „Wpływ na grę (łagodny)”. */
export function KartaWplywu({ tytul, glowny, linie, stopka }: { tytul: string; glowny?: string; linie: string[]; stopka?: string }) {
  return (
    <View style={[st.karta, { marginTop: ODST.s, borderColor: "rgba(255,206,71,0.35)" }]}>
      <Text style={stlSekcji}>{tytul}</Text>
      {glowny ? <Text style={[st.maly, { color: K.tekst }]}>{glowny}</Text> : null}
      {linie.map((o) => <Text key={o} style={[st.maly, { marginTop: 3 }]}>• {o}</Text>)}
      {stopka ? <Text style={[st.maly, { marginTop: 4 }]}>{stopka}</Text> : null}
    </View>
  );
}

/** Lista problemów walidacji / strażnika unikalności. */
export function ListaBledow({ bledy, tytul = "Do poprawienia" }: { bledy: string[]; tytul?: string }) {
  if (!bledy.length) return null;
  return (
    <View style={[st.karta, { borderColor: "rgba(255,100,112,0.5)" }]}>
      <Text style={{ color: K.czerwony, fontWeight: "900", fontFamily: CZCIONKA, marginBottom: 4 }}>{tytul}</Text>
      {bledy.map((b) => <Text key={b} style={[st.maly, { color: K.tekst, marginTop: 2 }]}>• {b}</Text>)}
    </View>
  );
}

/** Dolny pasek kreatora krokowego. */
export function PasekKrokow({ wstecz, dalej, mozeDalej, pracuje, etDalej }: { wstecz: () => void; dalej: () => void; mozeDalej: boolean; pracuje?: boolean; etDalej: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: ODST.m, paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderTopColor: KOL.linia, backgroundColor: "rgba(6,10,17,0.96)", ...web({ paddingBottom: "max(10px, env(safe-area-inset-bottom))" }) }}>
      <Pressable onPress={wstecz} accessibilityRole="button" style={[st.przyciskDrugi, { flex: 1, marginHorizontal: 0, marginTop: 0 }]}><Text style={st.przyciskDrugiTekst}>‹ Wstecz</Text></Pressable>
      <Pressable onPress={dalej} disabled={!mozeDalej || pracuje} accessibilityRole="button" accessibilityState={{ disabled: !mozeDalej }}
        style={[st.przycisk, { flex: 2, marginHorizontal: 0, marginTop: 0, opacity: mozeDalej ? 1 : 0.45 }]}>
        {pracuje ? <ActivityIndicator color={K.naZlocie} /> : <Text style={st.przyciskTekst}>{etDalej}</Text>}
      </Pressable>
    </View>
  );
}
