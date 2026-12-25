import type { ReactNode } from "react";
// Belka wyniku TV dla futsalu i piłki plażowej (sesja 7 dla sesji 3) — ten sam styl co belka transmisji (pozycja §9: góra
// pośrodku, herb bez tła przez HerbTV), dane z tablicy sesji 3 (engine/futsalPlaza/grafikaTV.ts → TablicaTV).
// Przepisy: Futsal FIFA 2025/26 — 2 × 20 min czystej gry, faule akumulowane drużyny w połowie (od 6. rzut z 10 m), time-out
// 1 na połowę (7.1, 7.3, 13.4–13.5); piłka plażowa FIFA 2024/25 — 3 tercje po 12 min (7.1). Licznik fauli: 5 kropek,
// 6. i kolejne — czerwony pasek „10 m” (każdy kolejny faul to przedłużony rzut karny). Kolory: barwy klubów (bez logo rozgrywek).
import { Text, View } from "react-native";
import { POZ_BELKI_TV } from "../ukladTV";
import { HerbTV } from "../HerbTV";
import { CZCIONKA, web } from "../../styl";
import type { Klub } from "../../../engine/types";

/** Kształt zgodny z TablicaTV sesji 3 (futsalPlaza/grafikaTV.ts). */
export interface TablicaHalowa { dysc: "futsal" | "plaza"; a: string; b: string; ga: number; gb: number; okres: string; czas: string; faule?: [number, number]; timeout?: [boolean, boolean] }

const Faule = ({ n, prawa }: { n: number; prawa: boolean }) => (
  <View style={{ flexDirection: prawa ? "row-reverse" : "row", gap: 2, alignItems: "center", marginTop: 2 }}>
    {n >= 6 ? <View style={{ backgroundColor: "#d6262b", paddingHorizontal: 3, borderRadius: 1.5 }}><Text style={{ color: "#fff", fontSize: 7 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", fontFamily: CZCIONKA }}>10 M</Text></View>
      : Array.from({ length: 5 }, (_, i) => <View key={i} style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: i < n ? "#f2c230" : "rgba(255,255,255,0.22)" }} />)}
  </View>);

/** 2.1.24: przerwa na żądanie drużyny (Futsal Laws 2025/26, Przepis 7.3: jedna 1-minutowa w każdej połowie) — na wąskiej belce
 *  znak pauzy (dwie belki) zamiast angielskiego „T”; czytnik ekranu dostaje pełny polski opis. */
const ZnakPrzerwy = ({ rz }: { rz: number }) => (
  <View accessible accessibilityRole="image" accessibilityLabel="Przerwa na żądanie wykorzystana w tej połowie"
    style={{ borderWidth: 1, borderColor: "#fff", paddingHorizontal: 2.5, paddingVertical: 1.5, borderRadius: 2, flexDirection: "row", gap: 1.5 }}>
    <View style={{ width: 1.6, height: Math.max(5, rz * 0.55), backgroundColor: "#fff" }} /><View style={{ width: 1.6, height: Math.max(5, rz * 0.55), backgroundColor: "#fff" }} />
  </View>);

/** `prof` — pola profilu oprawy hali/plaży sesji 3 (profilOprawyFP: faule, timeout); brak = pokazuj, gdy tablica je ma. */
/** `herb` — herb drużyny hali/plaży z modułu sesji 3 (ui/futsalPlaza/HerbFP: prawdziwy herb klubu futsalowego wg nazwy z tabeli,
 *  zastępczy w barwach, gdy go brak — decyzja gracza 23.12); wołany z nazwą drużyny z tablicy (t.a / t.b) i rozmiarem w px.
 *  Bez `herb` — herb klubu piłkarskiego (HerbTV), gdy podany klubA/klubB. */
export function BelkaHalowaTV({ t, klubA, klubB, kolA = "#c8102e", kolB = "#1e3d8f", rz = 12, prof, herb }: { t: TablicaHalowa; klubA?: Klub; klubB?: Klub; kolA?: string; kolB?: string; rz?: number; prof?: { faule?: boolean; timeout?: boolean }; herb?: (nazwa: string, rozmiar: number) => ReactNode }) {
  const pokFaule = prof?.faule !== false, pokTO = prof?.timeout !== false;
  const druzyna = (skr: string, k: Klub | undefined, kol: string, faule: number | undefined, to: boolean | undefined, prawa: boolean) => (
    <View style={{ alignItems: prawa ? "flex-end" : "flex-start", paddingHorizontal: 6, justifyContent: "center" }}>
      <View style={{ flexDirection: prawa ? "row-reverse" : "row", alignItems: "center", gap: 4 }}>
        <View style={{ width: 3, height: rz * 1.4, backgroundColor: kol }} />
        {herb ? herb(skr, Math.round(rz * 1.3)) : k ? <HerbTV klub={k} rozmiar={Math.round(rz * 1.3)} /> : null}
        <Text style={{ color: "#fff", fontSize: rz, fontWeight: "900", fontFamily: CZCIONKA, letterSpacing: 0.5 }}>{skr}</Text>
        {to && pokTO ? <ZnakPrzerwy rz={rz} /> : null}
      </View>
      {faule != null && pokFaule ? <Faule n={faule} prawa={prawa} /> : null}
    </View>);
  return (
    <View pointerEvents="none" style={POZ_BELKI_TV}>
      <View style={[{ flexDirection: "row", alignItems: "stretch", borderRadius: 4, overflow: "hidden", backgroundColor: "#0d1520" }, web({ boxShadow: "0 3px 10px rgba(0,0,0,0.55)" })]}>
        {druzyna(t.a, klubA, kolA, t.faule?.[0], t.timeout?.[0], false)}
        <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 8, justifyContent: "center" }}>
          <Text style={{ color: "#0d1520", fontSize: rz + 3, fontWeight: "900", fontFamily: CZCIONKA, fontVariant: ["tabular-nums"] }}>{t.ga}:{t.gb}</Text>
        </View>
        {druzyna(t.b, klubB, kolB, t.faule?.[1], t.timeout?.[1], true)}
        <View style={{ backgroundColor: "#1c2a3a", paddingHorizontal: 6, justifyContent: "center", alignItems: "center" }}>
          <Text style={{ color: "#fff", fontSize: rz - 1, fontWeight: "800", fontFamily: CZCIONKA, fontVariant: ["tabular-nums"] }}>{t.czas}</Text>
          <Text style={{ color: "rgba(255,255,255,0.7)", fontSize: 7.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "800", fontFamily: CZCIONKA }}>{t.okres.toUpperCase()}</Text>
        </View>
      </View>
    </View>);
}
