// Wspólne klocki ekranów statystyk ligowych (punkty 34/35/39/43/44/45): sekcja-karta, wiersz rankingu, iskra formy
// (sparkline 5 ocen), pasek porównania „ja — średnia ligi”. Wszystko na tokenach systemu src/ui/ds, cele dotyku ≥ 44 px.
import { memo, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { Karta, KOL, ODST, PROM, TYP, TytulSekcji, DOTYK } from "../ds";
import { M } from "../motyw";
import { Herb } from "../Herb";
import type { Klub } from "../../engine/types";

export const liczbaPL = (v: number, miejsca = 0) => v.toLocaleString("pl-PL", { minimumFractionDigits: miejsca, maximumFractionDigits: miejsca });

export function Sekcja({ tytul, licznik, prawy, children, wariant, opis }: { tytul: string; licznik?: string | number; prawy?: ReactNode; children?: ReactNode; wariant?: "zwykla" | "wyrozniona" | "plaska"; opis?: string }) {
  return (
    <Karta wariant={wariant}>
      <TytulSekcji tytul={tytul} licznik={licznik} prawy={prawy} wKarcie styl={{ marginTop: 0 }} />
      {opis ? <Text style={[TYP.maly, { color: KOL.tekst3, marginBottom: ODST.s }]}>{opis}</Text> : null}
      {children}
    </Karta>
  );
}

/** Wiersz rankingu: miejsce, herb, nazwa + podpis, wartość. Cały wiersz ≥ 44 px, dotyk otwiera profil/klub. */
export const WierszRankingu = memo(function WierszRankingu({ nr, klub, tytul, podpis, wartosc, moj, onPress, kolorWartosci }: {
  nr: number; klub?: Klub; tytul: string; podpis?: string; wartosc: string; moj?: boolean; onPress?: () => void; kolorWartosci?: string;
}) {
  const tresc = (
    <>
      <Text style={[TYP.liczba, { width: 26, color: nr === 1 ? KOL.zloto : KOL.tekst3, fontSize: 13 }]}>{nr}.</Text>
      {klub ? <Herb klub={klub} rozmiar={20} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[TYP.tresc, { color: KOL.tekst, fontWeight: moj ? "800" : "500", fontSize: 14 }]}>{tytul}</Text>
        {podpis ? <Text numberOfLines={1} style={[TYP.maly, { color: KOL.tekst3, fontSize: 12 }]}>{podpis}</Text> : null}
      </View>
      <Text style={[TYP.liczba, { color: kolorWartosci ?? (nr === 1 ? M.akcent : KOL.tekst), minWidth: 38, textAlign: "right" }]}>{wartosc}</Text>
    </>
  );
  const styl = { flexDirection: "row" as const, alignItems: "center" as const, gap: ODST.s, minHeight: DOTYK, borderTopWidth: 1, borderTopColor: KOL.linia, paddingHorizontal: ODST.xs, backgroundColor: moj ? "rgba(255,255,255,0.06)" : "transparent", borderRadius: moj ? PROM.xs : 0 };
  if (!onPress) return <View style={styl}>{tresc}</View>;
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${nr}. ${tytul}, ${wartosc}`} style={({ pressed }) => [styl, { opacity: pressed ? 0.7 : 1 }]}>{tresc}</Pressable>;
});

/** Iskra formy: ostatnie oceny (1–10) jako mała linia z kropkami; kolor kropki wg oceny. */
export const kolorOceny = (o: number) => (o >= 7.5 ? KOL.sukces : o >= 6.5 ? "#9fd65a" : o >= 6 ? KOL.ostrzezenie : KOL.blad);
export const IskraFormy = memo(function IskraFormy({ oceny, szer = 64, wys = 22, kropki = true }: { oceny: number[]; szer?: number; wys?: number; kropki?: boolean }) {
  if (!oceny.length) return <View style={{ width: szer, height: wys, justifyContent: "center" }}><Text style={[TYP.mikro, { color: KOL.tekst3 }]}>—</Text></View>;
  const lo = 4.5, hi = 9.5;
  const x = (i: number) => (oceny.length > 1 ? 4 + (i / (oceny.length - 1)) * (szer - 8) : szer / 2);
  const y = (v: number) => 3 + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (wys - 6);
  const pts = oceny.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <Svg width={szer} height={wys} accessibilityLabel={`Ostatnie oceny: ${oceny.map((o) => liczbaPL(o, 1)).join(", ")}`}>
      <Line x1={0} x2={szer} y1={y(6.5)} y2={y(6.5)} stroke="rgba(255,255,255,0.12)" strokeWidth={1} strokeDasharray="2,3" />
      {oceny.length > 1 ? <Polyline points={pts} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth={1.6} strokeLinejoin="round" /> : null}
      {kropki ? oceny.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={i === oceny.length - 1 ? 3.2 : 2.4} fill={kolorOceny(v)} />) : null}
    </Svg>
  );
});

/** Pasek porównania: moja wartość na tle zakresu ligi (min–maks) ze znacznikiem średniej. */
export function PasekNaTleLigi({ moja, srednia, min, maks, dobrzeWiecej = true }: { moja: number; srednia: number; min: number; maks: number; dobrzeWiecej?: boolean }) {
  const roz = Math.max(1e-9, maks - min);
  const p = (v: number) => `${Math.max(0, Math.min(100, ((v - min) / roz) * 100))}%` as const;
  const lepiej = dobrzeWiecej ? moja >= srednia : moja <= srednia;
  return (
    <View style={{ height: 14, justifyContent: "center", marginTop: ODST.xs }}>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.08)" }} />
      <View style={{ position: "absolute", left: p(srednia), width: 2, height: 14, marginLeft: -1, backgroundColor: "rgba(255,255,255,0.45)" }} />
      <View style={{ position: "absolute", left: p(moja), width: 12, height: 12, marginLeft: -6, borderRadius: 6, backgroundColor: lepiej ? KOL.sukces : KOL.ostrzezenie, borderWidth: 2, borderColor: KOL.pow0 }} />
    </View>
  );
}

/** Kafelek liczby (siatka 2–4 w rzędzie). */
export function MalyKafel({ e, v, pod, kolor }: { e: string; v: string | number; pod?: string; kolor?: string }) {
  return (
    <View style={{ flexGrow: 1, flexBasis: "30%", minWidth: 92, padding: ODST.s, borderRadius: PROM.m, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: KOL.linia }}>
      <Text style={[TYP.etykieta, { color: KOL.tekst3, fontSize: 10 }]} numberOfLines={1}>{e}</Text>
      <Text style={[TYP.liczba, { color: kolor ?? KOL.tekst, fontSize: 18, marginTop: 2 }]} numberOfLines={1}>{v}</Text>
      {pod ? <Text style={[TYP.maly, { color: KOL.tekst3, fontSize: 11.5 }]} numberOfLines={2}>{pod}</Text> : null}
    </View>
  );
}
export const SiatkaKafli = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: ODST.s }}>{children}</View>;

/** Przełącznik segmentów (np. Sezon / Kariera, Liga / Puchary) — każdy przycisk ≥ 44 px. */
export function Segmenty<T extends string>({ opcje, wartosc, na }: { opcje: [T, string][]; wartosc: T; na: (v: T) => void }) {
  return (
    <View style={{ flexDirection: "row", gap: ODST.xs, padding: 3, borderRadius: PROM.m, backgroundColor: "rgba(255,255,255,0.05)", marginBottom: ODST.s }}>
      {opcje.map(([id, n]) => {
        const ak = id === wartosc;
        return (
          <Pressable key={id} onPress={() => na(id)} accessibilityRole="button" accessibilityState={{ selected: ak }}
            style={{ flex: 1, minHeight: DOTYK, alignItems: "center", justifyContent: "center", borderRadius: PROM.s, backgroundColor: ak ? M.akcent : "transparent", paddingHorizontal: ODST.xs }}>
            <Text numberOfLines={1} style={[TYP.maly, { fontWeight: "800", color: ak ? M.naAkcencie : KOL.tekst2 }]}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
