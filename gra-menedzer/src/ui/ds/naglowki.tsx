// Wspólny renderer nagłówków ekranów (#69) — jedna belka dla wszystkich ekranów poza paskiem kariery:
// Nowa kariera, Wczytaj grę, Szybki mecz, Wyzwania (i każdy nowy ekran „pełnej strony”). Ten sam język co kurtyna przejść
// (ds/przejscia): granat → czerń z ukośnym połyskiem, szalik barw u góry, złota linia u dołu, znak (tarcza gry / herb),
// nadtytuł wersalikami z rozstrzeleniem (marka), tytuł TYP.h2, podtytuł TYP.maly, ikona wektorowa zamiast emoji, przycisk
// „Wstecz” o celu dotyku 44 px, bezpieczny obszar u góry (wycięcie iPhone'a / pasek Androida).
// Wariant `barwy` — w barwach klubu (np. ekrany z herbem). Tokeny: ds/tokeny (ODST, TYP, DOTYK, KOL).
import { memo, type ReactNode } from "react";
import { Image, Platform, Pressable, Text, View } from "react-native";
import { IkonaLubEmoji, KafelIkony } from "../Ikona";
import { M } from "../motyw";
import { LOGO_TARCZA } from "../zasoby/logo";
import { DOTYK, KOL, ODST, PROM, TYP, WEB } from "./tokeny";
import { useWstecz } from "./wstecz";
import { useUklad } from "./responsywnosc";
import { PrzyciskZamknij } from "./zamknij";

const web = (o: Record<string, unknown>) => (WEB ? (o as object) : {});

export interface BarwyBelki { tlo: string; akcent: string; akcent2?: string }
const GRA: BarwyBelki = { tlo: "#0d1a2b", akcent: "#ffce47", akcent2: "#f4f7fb" };
import { stylTytuluBelki } from "./tekst";
export { stylTytuluBelki };

/** Belka ekranu „pełnej strony” (poza karierą). `znak` domyślnie tarcza gry; `ikona` — emoji z mapy Ikona → ikona wektorowa. */
export const BelkaEkranu = memo(function BelkaEkranu({ tytul, nadtytul = "Dziewiątka", podtytul, ikona, znak, prawy, onWstecz, barwy = GRA, wewnatrz, tlo }: {
  tytul: string; nadtytul?: string; podtytul?: string; ikona?: string; znak?: ReactNode | null; prawy?: ReactNode; onWstecz?: () => void; barwy?: BarwyBelki;
  /** belka pod paskiem kariery (ekrany „Więcej”) — bez odstępu na wycięcie ekranu */ wewnatrz?: boolean;
  /** P10: żywe tło 3D pod belką (scena nagłówka kariery — ScenaNaglowka); napisy na gradiencie czytelności jak w pasku menedżera */ tlo?: ReactNode;
}) {
  const u = useUklad();
  // szerokość kolumny tytułu: ekran (bez bocznego menu) − odstępy − „‹” − znak − przycisk po prawej
  const szerTytulu = Math.min(u.szer - (u.boczneMenu ? u.szerMenu : 0), u.maxTresc) - 2 * ODST.m - 52 - (znak === null ? 0 : 50) - (prawy ? 84 : 0) - (ikona ? 26 : 0);
  const ts = stylTytuluBelki(tytul, szerTytulu); // P10: długie tytuły (imię i nazwisko zawodnika) — mniejsza czcionka i 2. linia zamiast „…”
  const a2 = barwy.akcent2 ?? "#ffffff";
  useWstecz(onWstecz, !!onWstecz); // Esc / „wstecz” systemu = przycisk „‹” belki (ds/wstecz)
  return (
    <View style={{
      paddingTop: wewnatrz ? ODST.s : Platform.OS === "android" ? 30 : ODST.s, paddingBottom: ODST.m, paddingHorizontal: ODST.m, backgroundColor: barwy.tlo,
      borderBottomWidth: 2, borderBottomColor: barwy.akcent, overflow: "hidden",
      ...web({
        paddingTop: wewnatrz ? ODST.s : `max(${ODST.s}px, env(safe-area-inset-top))`,
        backgroundImage: `linear-gradient(112deg, transparent 0 58%, rgba(255,255,255,0.05) 58% 66%, transparent 66% 100%), linear-gradient(100deg, ${barwy.tlo} 0%, ${barwy.tlo}e6 42%, #070c14 100%)`,
        boxShadow: `0 8px 22px rgba(0,0,0,0.5), inset 0 -1px 0 ${barwy.akcent}55`,
      }),
    }}>
      {tlo ? <>
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>{tlo}</View>
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, ...web({ backgroundImage: `linear-gradient(100deg, ${barwy.tlo}f7 0%, ${barwy.tlo}f0 55%, ${barwy.tlo}cc 78%, ${barwy.tlo}80 100%)` }) }} />
      </> : null}
      {/* szalik barw u góry — ten sam motyw co krawędź kurtyny przejść */}
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, height: 3, flexDirection: "row" }}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? barwy.akcent : a2, opacity: 0.7 }} />)}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.s, minHeight: DOTYK + 4 }}>
        {onWstecz ? (
          <Pressable onPress={onWstecz} accessibilityRole="button" accessibilityLabel="Wstecz" hitSlop={4}
            style={({ pressed }) => ({ width: DOTYK, height: DOTYK, borderRadius: PROM.m, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.25)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" })}>
            <Text style={{ color: barwy.akcent, fontSize: 24, fontWeight: "900", marginTop: -3 }}>‹</Text>
          </Pressable>
        ) : null}
        {znak === null ? null : (
          <View style={{ width: 40, height: 44, alignItems: "center", justifyContent: "center", ...web({ filter: `drop-shadow(0 0 6px ${barwy.akcent}66)` }) }}>
            {znak ?? <Image source={{ uri: LOGO_TARCZA }} resizeMode="contain" style={{ width: 38, height: 43 }} />}
          </View>
        )}
        <View style={{ flex: 1, minWidth: 0 }}>
          {nadtytul ? <Text numberOfLines={1} style={[TYP.etykieta, { color: barwy.akcent, letterSpacing: 2.4, fontSize: 10.5 }]}>{nadtytul}</Text> : null}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {ikona ? <IkonaLubEmoji znak={ikona} rozmiar={19} kolor={barwy.akcent} /> : null}
            <Text numberOfLines={ts.linie} style={[TYP.h2, { color: "#fff", flexShrink: 1 }, ts.styl, web({ textShadow: "0 2px 8px rgba(0,0,0,0.6)" })]}>{tytul}</Text>
          </View>
          {podtytul ? <Text numberOfLines={2} style={[TYP.maly, { color: KOL.tekst2 ?? "rgba(255,255,255,0.78)", marginTop: 1 }]}>{podtytul}</Text> : null}
        </View>
        {prawy}
      </View>
    </View>
  );
});

/** Nagłówek arkusza (okna wysuwanego od dołu: Finanse, Sztab, Akademia, Trening, Dziennik…) — ten sam język co BelkaEkranu:
 *  uchwyt arkusza, ikona wektorowa w kafelku 3D w akcencie klubu (motyw.M — zmienne CSS barw klubu), nadtytuł wersalikami,
 *  tytuł TYP.h2, podtytuł, zamknięcie ✕ 44 px. Pasek akcentu pod nagłówkiem oddziela treść. */
export const NaglowekArkusza = memo(function NaglowekArkusza({ tytul, nadtytul, podtytul, ikona, onZamknij, prawy }: {
  tytul: string; nadtytul?: string; podtytul?: ReactNode; ikona?: string; onZamknij?: () => void; prawy?: ReactNode;
}) {
  return (
    <View style={{ marginBottom: ODST.m }}>
      <View style={{ alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.22)", marginTop: -ODST.s, marginBottom: ODST.m }} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: ODST.m }}>
        {ikona ? <KafelIkony znak={ikona} rozmiar={44} /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          {nadtytul ? <Text numberOfLines={2} style={[TYP.etykieta, { color: M.akcent, letterSpacing: nadtytul.length > 22 ? 1 : 2 }]}>{nadtytul}</Text> : null}
          <Text numberOfLines={2} style={[TYP.h2, { color: "#fff" }, web({ textShadow: "0 2px 8px rgba(0,0,0,0.5)" })]}>{tytul}</Text>
        </View>
        {prawy}
        {onZamknij ? (
          <PrzyciskZamknij onPress={onZamknij} etykieta={`Zamknij: ${tytul}`} />
        ) : null}
      </View>
      {podtytul ? <Text style={[TYP.maly, { color: KOL.tekst2, marginTop: ODST.s }]}>{podtytul}</Text> : null}
      <View style={{ height: 2, marginTop: ODST.m, borderRadius: 1, backgroundColor: M.akcent, opacity: 0.55, ...web({ backgroundColor: "transparent", backgroundImage: `linear-gradient(90deg, ${M.akcent} 0%, transparent 85%)`, opacity: 0.8 }) }} />
    </View>
  );
});
