// Klocki ekranów kariery (#69, etap 3) — jeden język dla zakładek Klub, Skład, Tabela, Mecze, Transfery i ekranów klubu:
//  • NaglowekZakladki — karta-belka ekranu w barwach klubu (motyw.M: zmienne CSS barw), kafel ikony wektorowej, nadtytuł
//    wersalikami, tytuł, podtytuł i pasek kluczowych liczb (jak „scoreboard” w grafice TV); na tablecie/komputerze większy;
//  • TytulSekcji — nagłówek grupy listy poza kartą (miesiąc w terminarzu, kategoria wiadomości) z licznikiem;
//  • ZnakWyniku — plakietka wyniku meczu W/R/P (gradient, cyfry tabelaryczne), „następny mecz” z pulsem;
//  • LegendaStref — legenda stref tabeli (awans, puchary, baraże, spadek) jako rząd chipów z kolorem;
//  • PasekStrefy — pionowy pasek strefy z lewej strony wiersza tabeli.
// Zasady jak w ds/komponenty: tokeny (ODST, PROM, TYP, KOL), cele dotyku ≥ 44 px, animacje tylko transform/opacity (ds/ruch:
// wyłączane w trybie lekkim i przy „ogranicz ruch”), rozmiary z useUklad (bez własnych progów).
import { memo, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { KafelIkony } from "../Ikona";
import { M, akcentA } from "../motyw";
import { CIEN, DOTYK, KOL, ODST, PROM, RUCH, TYP, WEB } from "./tokeny";
import { anim, kaskada } from "./ruch";
import { useUklad } from "./responsywnosc";

const web = (o: Record<string, unknown>) => (WEB ? (o as object) : {});

export interface StatNaglowka { e: string; v: ReactNode; kolor?: string }

/** Belka-karta ekranu zakładki w barwach klubu. `statystyki` (2–4) — pasek liczb pod tytułem; `znak` zastępuje kafel ikony
 *  (np. herb, logo ligi); `prawy` — akcja po prawej (przycisk ≥ 44 px). */
export const NaglowekZakladki = memo(function NaglowekZakladki({ nadtytul, tytul, podtytul, ikona, znak, statystyki, prawy, styl, onPress }: {
  nadtytul?: string; tytul: string; podtytul?: string; ikona?: string; znak?: ReactNode; statystyki?: StatNaglowka[]; prawy?: ReactNode; styl?: object; onPress?: () => void;
}) {
  const u = useUklad();
  const duzy = u.typ !== "telefon";
  const tresc = (
    <>
      {/* pasek barw z lewej + ukośny połysk (ten sam motyw co BelkaEkranu i kurtyna przejść) */}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 4, backgroundColor: M.akcent }} />
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, ...web({ backgroundImage: "linear-gradient(112deg, transparent 0 62%, rgba(255,255,255,0.045) 62% 70%, transparent 70% 100%)" }) }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.m, paddingLeft: ODST.l, paddingRight: ODST.m, paddingTop: duzy ? ODST.l : ODST.m, paddingBottom: statystyki?.length ? ODST.s : duzy ? ODST.l : ODST.m, minHeight: DOTYK + 16 }}>
        {znak ?? (ikona ? <KafelIkony znak={ikona} rozmiar={duzy ? 50 : 42} /> : null)}
        <View style={{ flex: 1, minWidth: 0 }}>
          {nadtytul ? <Text numberOfLines={1} style={[TYP.etykieta, { color: M.akcent, letterSpacing: 2, fontSize: duzy ? 11.5 : 10.5 }]}>{nadtytul}</Text> : null}
          <Text numberOfLines={1} style={[duzy ? TYP.h1 : TYP.h2, { color: "#fff" }, web({ textShadow: "0 2px 8px rgba(0,0,0,0.6)" })]}>{tytul}</Text>
          {podtytul ? <Text numberOfLines={1} style={[TYP.maly, { color: KOL.tekst2, marginTop: 1 }]}>{podtytul}</Text> : null}
        </View>
        {prawy}
      </View>
      {statystyki?.length ? (
        <View style={{ flexDirection: "row", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.07)", backgroundColor: "rgba(0,0,0,0.22)" }}>
          {statystyki.map((st, i) => (
            <View key={st.e} style={{ flex: 1, minWidth: 0, paddingVertical: duzy ? ODST.m : ODST.s, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", borderLeftWidth: i ? 1 : 0, borderLeftColor: "rgba(255,255,255,0.07)", ...kaskada(i + 1, 50) }}>
              {typeof st.v === "string" || typeof st.v === "number"
                ? <Text numberOfLines={1} style={[duzy ? TYP.h2 : TYP.h3, { color: st.kolor ?? KOL.tekst, fontWeight: "900" }]}>{st.v}</Text>
                : <View style={{ minHeight: duzy ? 24 : 21, justifyContent: "center" }}>{st.v}</View>}
              <Text numberOfLines={1} style={[TYP.etykieta, { color: KOL.tekst3, fontSize: duzy ? 10.5 : 9.5, letterSpacing: 1, marginTop: 2 }]}>{st.e}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </>
  );
  const baza = {
    marginHorizontal: ODST.m, marginTop: ODST.m, borderRadius: PROM.l, overflow: "hidden" as const, borderWidth: 1, borderColor: M.akcentBrzeg, backgroundColor: KOL.pow1,
    ...CIEN[2], ...anim("wejscie", { czas: RUCH.sredni }),
    ...web({ backgroundImage: `radial-gradient(120% 140% at 0% 0%, ${akcentA(0.2)} 0%, transparent 52%), linear-gradient(115deg, ${M.tloKlubu} 0%, rgba(14,24,38,0.97) 56%, rgba(6,10,17,0.98) 100%)` }),
  };
  if (!onPress) return <View style={[baza, styl]}>{tresc}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tytul} style={({ pressed }) => [baza, { transform: [{ scale: pressed ? 0.99 : 1 }] }, styl]}>{tresc}</Pressable>;
});

/** Nagłówek grupy listy (poza kartą albo w karcie): pasek akcentu, napis wersalikami, licznik, akcja po prawej. */
export const TytulSekcji = memo(function TytulSekcji({ tytul, licznik, prawy, kolor, wKarcie, styl }: {
  tytul: string; licznik?: string | number; prawy?: ReactNode; kolor?: string; wKarcie?: boolean; styl?: object;
}) {
  const k = kolor ?? M.akcent;
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: ODST.s, marginHorizontal: wKarcie ? 0 : ODST.l, marginTop: wKarcie ? ODST.m : ODST.l, marginBottom: wKarcie ? ODST.xs : 0, minHeight: 24 }, styl]}>
      <View style={{ width: 3, height: 14, borderRadius: 2, backgroundColor: k }} />
      <Text numberOfLines={1} style={[TYP.etykieta, { color: "#dce8f5", flexShrink: 1 }]}>{tytul}</Text>
      {licznik != null ? <View style={{ paddingHorizontal: 7, minHeight: 18, borderRadius: PROM.pelny, justifyContent: "center", backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: KOL.linia }}><Text style={[TYP.mikro, { color: KOL.tekst2 }]}>{licznik}</Text></View> : null}
      <View style={{ flex: 1, height: 1, backgroundColor: KOL.linia, marginLeft: 2 }} />
      {prawy}
    </View>
  );
});

export type RodzajWyniku = "W" | "R" | "P";
const KOLOR_WYNIKU: Record<RodzajWyniku, [string, string, string]> = {
  W: ["#6ff0a4", "#1f9a52", "#062012"],
  R: ["#ffe08a", "#c99a1c", "#241a02"],
  P: ["#ff8a93", "#c22b38", "#2a0508"],
};
/** Plakietka wyniku: rozegrany (W/R/P w gradiencie), następny mecz (akcent + puls), przyszły (kreska). */
export const ZnakWyniku = memo(function ZnakWyniku({ tekst, rodzaj, nastepny, szer = 56 }: { tekst: string; rodzaj?: RodzajWyniku | null; nastepny?: boolean; szer?: number }) {
  if (rodzaj) {
    const [g, d, t] = KOLOR_WYNIKU[rodzaj];
    return (
      <View style={{ minWidth: szer, minHeight: 30, paddingHorizontal: 6, borderRadius: PROM.s, alignItems: "center", justifyContent: "center", backgroundColor: d,
        ...web({ backgroundImage: `linear-gradient(180deg, ${g}, ${d})`, boxShadow: "0 2px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.4)" }) }}>
        <Text style={[TYP.liczba, { color: t, fontSize: 14 }]} numberOfLines={1}>{tekst}</Text>
      </View>
    );
  }
  if (nastepny) {
    return (
      <View style={{ minWidth: szer, minHeight: 30, paddingHorizontal: 6, borderRadius: PROM.s, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 5, backgroundColor: akcentA(0.16), borderWidth: 1, borderColor: M.akcent }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: M.akcent, ...anim("puls", { czas: 1400, powtorz: true }) }} />
        <Text style={[TYP.mikro, { color: M.akcent, letterSpacing: 0.6 }]} numberOfLines={1}>{tekst}</Text>
      </View>
    );
  }
  return (
    <View style={{ minWidth: szer, minHeight: 30, borderRadius: PROM.s, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: KOL.linia, backgroundColor: "rgba(255,255,255,0.025)" }}>
      <Text style={[TYP.liczba, { color: KOL.tekst3, fontSize: 13 }]}>{tekst}</Text>
    </View>
  );
});

/** Rodzaj wyniku z perspektywy klubu: bramki własne i rywala → W/R/P. */
export const rodzajWyniku = (moje: number, ich: number): RodzajWyniku => (moje > ich ? "W" : moje < ich ? "P" : "R");

export interface StrefaLegendy { kolor: string; tekst: string }
/** Legenda stref tabeli: chipy z kolorowym paskiem (zawijane). */
export function LegendaStref({ strefy, styl }: { strefy: StrefaLegendy[]; styl?: object }) {
  if (!strefy.length) return null;
  return (
    <View style={[{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginHorizontal: ODST.m, marginTop: ODST.s }, styl]}>
      {strefy.map((z) => (
        <View key={z.tekst} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingLeft: 6, paddingRight: 9, minHeight: 26, borderRadius: PROM.pelny, backgroundColor: "rgba(7,12,20,0.7)", borderWidth: 1, borderColor: KOL.linia }}>
          <View style={{ width: 4, height: 14, borderRadius: 2, backgroundColor: z.kolor }} />
          <Text style={[TYP.mikro, { color: KOL.tekst2, fontWeight: "700" }]}>{z.tekst}</Text>
        </View>
      ))}
    </View>
  );
}

/** Kolory stref tabeli (jedno źródło dla wierszy i legendy). */
export const KOLOR_STREFY = {
  awans: "#3fd47f",
  lm: "#5aa9ff",
  le: "#ff9f43",
  lk: "#2ed3b7",
  barazA: "#7fd0ff",
  barazU: "#ffb347",
  spadek: "#ff6470",
} as const;
