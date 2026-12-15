// Edytor wyglądu zawodnika (2.0.0) — krok „Wygląd” kreatora: podgląd na żywo (portret 3D w wieku 18/25/32/38/44/50,
// zbliżenie twarzy, sylwetka 3D w stroju klubu z obrotem), gotowe ustawienia (losuj, losuj twarz, losuj ciało, podobny do rodzica),
// zakładki Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt i opis wpływu budowy na grę. Wartości: wygladSchemat.ts → engine/wygladOsoby.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import type { Klub, PozycjaSzczegolowa, Zawodnik } from "../../engine/types";
import { kluczWygladu, ustawWygladOsoby, wplywWygladu } from "../../engine/wygladOsoby";
import { czynnikiFizyczne } from "../../engine/budowa";
import { Twarz } from "../Twarz";
import { Stroj360 } from "../stroj360/Stroj360";
import { kity } from "../strojeDane";
import { Zakladki } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";
import { KOL, ODST, PROM } from "../ds/tokeny";
import { POLA_WYGLADU, ZAKLADKI_WYGLADU, gotoweUstawienie, tylkoZmiany, wartoscTekst, type GotoweUstawienie, type PoleWygladu, type ZakladkaWygladu } from "./wygladSchemat";

export const WIEKI_PODGLADU = [18, 25, 32, 38, 44, 50];

function Suwak({ p, v, na }: { p: PoleWygladu; v: number; na: (x: number) => void }) {
  const [szer, setSzer] = useState(1);
  const t = Math.max(0, Math.min(1, (v - p.min!) / (p.max! - p.min!)));
  const ustaw = (x: number) => { const k = p.krok ?? 0.01; const w = p.min! + Math.max(0, Math.min(1, x / szer)) * (p.max! - p.min!); na(Math.round(Math.round(w / k) * k * 1000) / 1000); };
  const zEv = (e: GestureResponderEvent) => ustaw(e.nativeEvent.locationX);
  const krok = (d: number) => na(Math.round(Math.max(p.min!, Math.min(p.max!, v + d * (p.krok ?? 0.01))) * 1000) / 1000);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Pressable onPress={() => krok(-Math.max(1, Math.round(0.05 * (p.max! - p.min!) / (p.krok ?? 0.01))))} accessibilityLabel={`${p.et} mniej`} hitSlop={6} style={stl.krok}><Text style={stl.krokT}>−</Text></Pressable>
      <View onLayout={(e: LayoutChangeEvent) => setSzer(Math.max(1, e.nativeEvent.layout.width))} style={{ flex: 1, height: 28, justifyContent: "center" }}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true} onResponderGrant={zEv} onResponderMove={zEv} onResponderTerminationRequest={() => false}
        accessible accessibilityRole="adjustable" accessibilityLabel={p.et} accessibilityValue={{ text: wartoscTekst(p, v) }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]} onAccessibilityAction={(e) => krok(e.nativeEvent.actionName === "increment" ? 1 : -1)}>
        <View pointerEvents="none" style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.12)" }}>
          <View style={{ width: `${t * 100}%`, height: 6, borderRadius: 3, backgroundColor: K.akcent }} />
        </View>
        <View pointerEvents="none" style={{ position: "absolute", left: t * szer - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: K.akcent, borderWidth: 2, borderColor: "#0b1220" }} />
      </View>
      <Pressable onPress={() => krok(Math.max(1, Math.round(0.05 * (p.max! - p.min!) / (p.krok ?? 0.01))))} accessibilityLabel={`${p.et} więcej`} hitSlop={6} style={stl.krok}><Text style={stl.krokT}>+</Text></Pressable>
    </View>
  );
}

function Wybor({ p, v, na }: { p: PoleWygladu; v: number; na: (x: number) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {p.opcje!.map((o, i) => {
        const akt = Math.round(v) === i;
        return (
          <Pressable key={o} onPress={() => na(i)} accessibilityRole="button" accessibilityState={{ selected: akt }} accessibilityLabel={`${p.et}: ${o}`}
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

export interface PropsEdytora {
  dna: number; imie: string; nazwisko: string; pozS: PozycjaSzczegolowa; wiekStart: number;
  wzrost: number; setWzrost: (w: number) => void; wzrostMin: number; wzrostMax: number;
  klub: Klub | null; jersey: string; dodatek?: string;
  v: Record<string, number>; setV: (v: Record<string, number>) => void; baza: Record<string, number>;
  /** zakładka startowa (testy/zrzuty) */ zakladka?: ZakladkaWygladu;
}

export function EdytorWygladu(p: PropsEdytora) {
  const [zak, setZak] = useState<ZakladkaWygladu>(p.zakladka ?? "glowa");
  const [wiekP, setWiekP] = useState(18);
  const [widok, setWidok] = useState<"twarz" | "zblizenie" | "sylwetka">("twarz");
  const [ziarno, setZiarno] = useState(1);
  const [wer, setWer] = useState(0);
  const czas = useRef<ReturnType<typeof setTimeout> | null>(null);
  const v = p.v;
  // podgląd na żywo: rejestr wyglądu (wspólny moduł) po krótkiej przerwie w przesuwaniu suwaka
  useEffect(() => {
    if (czas.current) clearTimeout(czas.current);
    czas.current = setTimeout(() => { ustawWygladOsoby(p.dna, tylkoZmiany(v, p.baza)); setWer((x) => x + 1); }, 220);
    return () => { if (czas.current) clearTimeout(czas.current); };
  }, [v, p.dna, p.baza]);
  const ustaw = (id: string, x: number) => p.setV({ ...v, [id]: x });
  const preset = (r: GotoweUstawienie) => { const n = ziarno + 1; setZiarno(n); p.setV(gotoweUstawienie(r, p.dna, v, n, p.wzrost)); };
  const bramkarz = p.pozS === "BR";
  const wplyw = useMemo(() => wplywWygladu(tylkoZmiany(v, p.baza), bramkarz), [v, p.baza, bramkarz]);
  const waga = v.waga ?? 75, bmi = waga / (p.wzrost / 100) ** 2;
  const cz = czynnikiFizyczne({ wzrost: p.wzrost, waga, bmi }, bramkarz);
  const kw = kluczWygladu(p.dna) + "|" + wer;
  const sekcje = useMemo(() => {
    const m = new Map<string, PoleWygladu[]>();
    for (const pole of POLA_WYGLADU) if (pole.zak === zak) { if (!m.has(pole.sek)) m.set(pole.sek, []); m.get(pole.sek)!.push(pole); }
    return [...m.entries()];
  }, [zak]);
  const rola = wiekP < 19 ? "junior" : "zawodnik";
  const zawodnik3d = useMemo(() => ({
    id: `kz-podglad-${p.dna}`, imie: p.imie || "Jan", nazwisko: p.nazwisko || "Nowak", dna: p.dna, wiek: wiekP, wzrost: p.wzrost, waga, wagaMeczowa: waga,
    poz: bramkarz ? "BR" : "POM", pozS: p.pozS, numer: 9, umiej: 30, potencjal: 50, atrybuty: {}, kariera: [], kontuzja: 0, forma: 0, kondycja: 100, morale: 70, klubId: p.klub?.id ?? null, wyglad: tylkoZmiany(v, p.baza),
  }) as unknown as Zawodnik, [p.dna, p.imie, p.nazwisko, wiekP, p.wzrost, waga, bramkarz, p.pozS, p.klub, kw]); // eslint-disable-line react-hooks/exhaustive-deps
  const komplety = useMemo(() => {
    if (!p.klub) return [{ etykieta: "Strój", kit: { baza: p.jersey, dodatek: p.dodatek ?? "#ffffff", wzor: "jednolity" } }];
    const k = kity(p.klub); const kit = (bramkarz ? k.bramkarz[0] : k.pole[0]) ?? { baza: p.jersey, dodatek: "#fff", wzor: "jednolity" };
    return [{ etykieta: bramkarz ? "Bramkarski" : "Domowy", kit, bramkarz }];
  }, [p.klub, bramkarz, p.jersey, p.dodatek]);

  return (
    <View>
      {/* ——— podgląd ——— */}
      <View style={[st.karta, { alignItems: "center", paddingVertical: 10 }]}>
        <View style={{ flexDirection: "row", gap: 6, marginBottom: 8 }}>
          {([["twarz", "Portret"], ["zblizenie", "Twarz z bliska"], ["sylwetka", "Sylwetka 3D"]] as const).map(([w, t]) => (
            <Pressable key={w} onPress={() => setWidok(w)} accessibilityRole="button" accessibilityState={{ selected: widok === w }} accessibilityLabel={`Podgląd: ${t}`}
              style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, borderColor: widok === w ? K.akcent : KOL.linia, backgroundColor: widok === w ? "rgba(255,206,71,0.16)" : "transparent" }}>
              <Text style={{ color: widok === w ? K.akcent : K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        {widok === "sylwetka" ? (
          <View style={{ width: "100%", alignItems: "center" }}>
            <Stroj360 key={`${kw}|${wiekP}`} komplety={komplety} zawodnik={zawodnik3d} numer={9} nazwisko={(p.nazwisko || "NOWAK").toUpperCase()} szer={300} wys={360} tryb="postac" />
            <Text style={[st.maly, { marginTop: 4, textAlign: "center" }]}>Przeciągnij, by obrócić · szczypanie / kółko — przybliżenie · strój: {p.klub?.nazwa ?? "klub"}</Text>
          </View>
        ) : (
          <Twarz key={`${kw}|${wiekP}|${widok}`} seed={`kz${p.dna}`} dna={p.dna} rola={rola} wiek={wiekP} rozmiar={widok === "zblizenie" ? 230 : 150} jersey={p.jersey} dodatek={p.dodatek} bezRamki={widok === "zblizenie"} />
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", marginTop: 8 }}>
          {WIEKI_PODGLADU.map((w) => (
            <Pressable key={w} onPress={() => setWiekP(w)} accessibilityRole="button" accessibilityState={{ selected: wiekP === w }} accessibilityLabel={`Wiek ${w} lat`}
              style={{ paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, marginHorizontal: 3, marginBottom: 4, borderWidth: 1, borderColor: wiekP === w ? K.akcent : KOL.linia, backgroundColor: wiekP === w ? "rgba(255,206,71,0.16)" : "transparent" }}>
              <Text style={{ color: wiekP === w ? K.akcent : K.tekst, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>{w} l.</Text>
            </Pressable>
          ))}
        </View>
        <Text style={[st.maly, { textAlign: "center", marginTop: 2 }]}>Starzenie liczy ten sam generator co u wszystkich postaci — siwienie, zakola i zmarszczki według genów z zakładki Włosy i Twarz.</Text>
      </View>
      {/* ——— gotowe ustawienia ——— */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginHorizontal: ODST.m, marginTop: 4 }}>
        {([["losuj", "🎲 Losuj"], ["twarz", "🙂 Losuj twarz"], ["cialo", "💪 Losuj ciało"], ["rodzic", "👨‍👦 Podobny do rodzica"]] as const).map(([r, t]) => (
          <Pressable key={r} onPress={() => preset(r)} accessibilityRole="button" accessibilityLabel={t.replace(/^\S+\s/, "")} style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>{t}</Text></Pressable>
        ))}
        <Pressable onPress={() => p.setV({ ...p.baza })} accessibilityRole="button" accessibilityLabel="Przywróć wygląd z DNA" style={[st.przyciskMaly, { marginBottom: 0 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>↺ Z DNA</Text></Pressable>
      </View>
      {/* ——— zakładki ——— */}
      <Zakladki opcje={ZAKLADKI_WYGLADU} wartosc={zak} na={setZak} />
      {zak === "cialo" ? (
        <View style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlS.sek}>Wzrost</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Suwak p={{ id: "wzrost", zak: "cialo", sek: "", et: "Wzrost", min: p.wzrostMin, max: p.wzrostMax, krok: 1 }} v={p.wzrost} na={(x) => p.setWzrost(Math.round(x))} />
          </View>
          <Text style={[st.maly, { textAlign: "right" }]}>{p.wzrost} cm · BMI {bmi.toFixed(1).replace(".", ",")}</Text>
        </View>
      ) : null}
      {sekcje.map(([sek, pola]) => (
        <View key={sek} style={[st.karta, { marginTop: ODST.s }]}>
          <Text style={stlS.sek}>{sek}</Text>
          {pola.map((pole) => {
            const x = v[pole.id] ?? p.baza[pole.id] ?? (pole.opcje ? 0 : (pole.min! + pole.max!) / 2);
            return (
              <View key={pole.id} style={{ marginTop: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
                  <Text style={{ color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }}>{pole.et}</Text>
                  {!pole.opcje ? <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{wartoscTekst(pole, x)}</Text> : null}
                </View>
                {pole.opcje ? <Wybor p={pole} v={x} na={(n) => ustaw(pole.id, n)} /> : <Suwak p={pole} v={x} na={(n) => ustaw(pole.id, n)} />}
                {pole.opis ? <Text style={[st.maly, { marginTop: 2 }]}>{pole.opis}</Text> : null}
              </View>
            );
          })}
        </View>
      ))}
      {zak === "cialo" ? (
        <View style={[st.karta, { marginTop: ODST.s, borderColor: "rgba(255,206,71,0.35)" }]}>
          <Text style={stlS.sek}>Wpływ budowy na grę (łagodny)</Text>
          <Text style={[st.maly, { color: K.tekst }]}>
            Gra głową {cz.powietrze >= 0.3 ? "lepsza" : cz.powietrze <= -0.3 ? "słabsza" : "przeciętna"} · starcia {cz.starcia >= 0.3 ? "mocniejsze" : cz.starcia <= -0.3 ? "słabsze" : "przeciętne"} · zwrotność {cz.zwrotnosc >= 0.3 ? "większa" : cz.zwrotnosc <= -0.3 ? "mniejsza" : "przeciętna"}{cz.wytrzymalosc <= -0.3 ? " · szybciej się męczysz" : ""}{bramkarz ? ` · zasięg ${cz.zasieg >= 0.3 ? "duży" : cz.zasieg <= -0.3 ? "mały" : "przeciętny"}` : ""}.
          </Text>
          {wplyw.opisy.map((o) => <Text key={o} style={[st.maly, { marginTop: 3 }]}>• {o}</Text>)}
          <Text style={[st.maly, { marginTop: 4 }]}>Wzrost i waga działają w meczu przez ten sam silnik co u każdego piłkarza; proporcje dają najwyżej ±2 punkty atrybutów na starcie.</Text>
        </View>
      ) : null}
    </View>
  );
}
const stlS = { sek: { color: K.szary, fontSize: 11.5, fontWeight: "900" as const, letterSpacing: 1, textTransform: "uppercase" as const, marginBottom: 2, fontFamily: CZCIONKA } };
export { PROM };
