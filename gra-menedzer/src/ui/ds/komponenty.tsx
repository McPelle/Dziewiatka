// Biblioteka komponentów systemu wizualnego (src/ui/ds): nagłówek ekranu, karta, przyciski, odznaki, kafle, tabela,
// wykresy, pasek postępu, szkielet ładowania, okno (arkusz), mikroanimacje (kartka kalendarza, gwizdek, siatka bramki).
// Zasady: cele dotyku ≥ 44 px, kontrast tekstu ≥ 4.5:1 na tle kart, animacje tylko transform/opacity i wyłączane
// w trybie lekkim / „ogranicz ruch”, stałe wymiary (brak skoków układu przy wczytywaniu — szkielety tej samej wysokości).
// Starsze klocki z ../komponenty (Sekcja, WierszKarta, Zakladki…) są tu re-eksportowane — ekrany importują z jednego miejsca.
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, Line, Path, Polyline, Rect } from "react-native-svg";
import { IkonaLubEmoji } from "../Ikona";
import { CIEN, DOTYK, GRAD, KOL, ODST, PROM, RUCH, TYP, WEB, akcentA } from "./tokeny";
import { anim, ozdobnyRuch } from "./ruch";
import { useWstecz } from "./wstecz";
import { useUklad } from "./responsywnosc";

export { Sekcja, SiatkaKafli, PustyStan, WierszKarta, Zakladki, WierszDanych, KropkiFormy, OcenaOVR, PlakietkaPoz, PasekAtrybutu, LiczbaOceny, kolorOceny, type Kafel } from "../komponenty";

const web = (o: Record<string, unknown>) => (WEB ? (o as object) : {});

// ——— Nagłówek ekranu (styl belki TV: pasek akcentu, nadtytuł wersalikami, tytuł, podtytuł, akcje po prawej) ———
export const NaglowekEkranu = memo(function NaglowekEkranu({ tytul, nadtytul, podtytul, ikona, prawy, onWstecz }: {
  tytul: string; nadtytul?: string; podtytul?: string; ikona?: string; prawy?: ReactNode; onWstecz?: () => void;
}) {
  useWstecz(onWstecz, !!onWstecz); // Esc / „wstecz” systemu (ds/wstecz)
  return (
    <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: ODST.m, paddingTop: ODST.m, paddingBottom: ODST.s, gap: ODST.s, ...anim("wejscie-bok", { czas: RUCH.sredni }) }}>
      {onWstecz ? (
        <Pressable onPress={onWstecz} accessibilityRole="button" accessibilityLabel="Wstecz" hitSlop={6}
          style={({ pressed }) => ({ width: DOTYK, height: DOTYK, borderRadius: PROM.m, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? KOL.pow3 : KOL.pow2, borderWidth: 1, borderColor: KOL.linia })}>
          <Text style={{ color: KOL.tekst, fontSize: 22, fontWeight: "900", marginTop: -2 }}>‹</Text>
        </Pressable>
      ) : null}
      <View style={{ width: 4, alignSelf: "stretch", borderRadius: 2, backgroundColor: KOL.akcent, marginVertical: 2 }} />
      {ikona ? <IkonaLubEmoji znak={ikona} rozmiar={24} kolor={KOL.akcent} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {nadtytul ? <Text style={[TYP.etykieta, { color: KOL.akcent }]} numberOfLines={1}>{nadtytul}</Text> : null}
        <Text style={[TYP.h1, { color: KOL.tekst }, web({ textShadow: "0 2px 8px rgba(0,0,0,0.55)" })]} numberOfLines={1}>{tytul}</Text>
        {podtytul ? <Text style={[TYP.maly, { color: KOL.tekst3 }]} numberOfLines={1}>{podtytul}</Text> : null}
      </View>
      {prawy}
    </View>
  );
});

// ——— Karta ———
export type WariantKarty = "zwykla" | "wyrozniona" | "plaska" | "szklo";
export function Karta({ children, wariant = "zwykla", onPress, styl, bezOdstepu, dostepnosc }: {
  children?: ReactNode; wariant?: WariantKarty; onPress?: () => void; styl?: object; bezOdstepu?: boolean; dostepnosc?: string;
}) {
  const baza = {
    marginHorizontal: ODST.m, marginTop: ODST.m, padding: bezOdstepu ? 0 : ODST.l, borderRadius: PROM.l, overflow: "hidden" as const,
    backgroundColor: wariant === "plaska" ? "rgba(255,255,255,0.035)" : KOL.pow1,
    borderWidth: 1, borderColor: wariant === "wyrozniona" ? akcentA(0.5) : KOL.linia,
    ...(wariant === "plaska" ? {} : CIEN[wariant === "wyrozniona" ? 2 : 1]),
    ...web({ backgroundColor: wariant === "plaska" ? "rgba(255,255,255,0.035)" : "rgba(14,24,38,0.97)", backgroundImage: wariant === "wyrozniona" ? GRAD.kartaWyrozniona : wariant === "szklo" ? GRAD.szklo : wariant === "plaska" ? undefined : GRAD.karta }),
  };
  if (!onPress) return <View style={[baza, styl]}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={dostepnosc}
      style={({ pressed }) => [baza, { transform: [{ scale: pressed ? 0.985 : 1 }] }, styl]}>{children}</Pressable>
  );
}

// ——— Przyciski ———
export type WariantPrzycisku = "glowny" | "drugi" | "tekst" | "niebezpieczny";
export function Przycisk({ tekst, onPress, wariant = "glowny", ikona, maly, wylaczony, pelny = true, styl, podpis }: {
  tekst: string; onPress?: () => void; wariant?: WariantPrzycisku; ikona?: string; maly?: boolean; wylaczony?: boolean; pelny?: boolean; styl?: object; podpis?: string;
}) {
  const kolTla = wariant === "glowny" ? KOL.akcent : wariant === "niebezpieczny" ? "#3a1218" : wariant === "tekst" ? "transparent" : KOL.pow2;
  const kolTekstu = wariant === "glowny" ? KOL.naAkcencie : wariant === "niebezpieczny" ? KOL.blad : wariant === "tekst" ? KOL.akcent : KOL.tekst;
  return (
    <Pressable onPress={wylaczony ? undefined : onPress} accessibilityRole="button" accessibilityState={{ disabled: !!wylaczony }} accessibilityLabel={podpis ? `${tekst}. ${podpis}` : tekst}
      style={({ pressed }) => [{
        minHeight: maly ? DOTYK : 52, paddingHorizontal: maly ? ODST.m : ODST.l, paddingVertical: maly ? ODST.xs : ODST.s, borderRadius: maly ? PROM.m : PROM.l,
        alignSelf: pelny ? "stretch" : "flex-start", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: ODST.s,
        backgroundColor: kolTla, borderWidth: wariant === "tekst" ? 0 : 1,
        borderColor: wariant === "glowny" ? "var(--dz-btn-brzeg, #b47a08)" : wariant === "niebezpieczny" ? "rgba(255,100,112,0.5)" : KOL.liniaMocna,
        opacity: wylaczony ? 0.45 : 1, transform: [{ scale: pressed && !wylaczony ? 0.97 : 1 }],
        ...(wariant === "glowny" ? web({ backgroundImage: "var(--dz-btn, linear-gradient(180deg, #fff0a6 0%, #ffd54a 28%, #f2b322 62%, #d6930f 100%))", boxShadow: "var(--dz-btn-cien, 0 4px 0 #9c6a07, 0 10px 18px rgba(0,0,0,0.4), inset 0 2px 0 rgba(255,255,255,0.7))" })
          : wariant === "drugi" ? web({ backgroundImage: GRAD.szklo, boxShadow: "0 3px 0 rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }) : {}),
        ...(WEB ? {} : { borderColor: wariant === "glowny" ? "#b47a08" : undefined }),
      }, styl]}>
      {ikona ? <IkonaLubEmoji znak={ikona} rozmiar={maly ? 16 : 19} kolor={kolTekstu} /> : null}
      <View style={{ flexShrink: 1, alignItems: "center" }}>
        <Text style={[maly ? TYP.trescMocna : TYP.h3, { color: kolTekstu, textAlign: "center" }]} numberOfLines={2}>{tekst}</Text>
        {podpis ? <Text style={[TYP.mikro, { color: kolTekstu, opacity: 0.78, textAlign: "center" }]} numberOfLines={1}>{podpis}</Text> : null}
      </View>
    </Pressable>
  );
}

// ——— Odznaka (status, liga, forma, „NA ŻYWO”) ———
export function Odznaka({ tekst, kolor = KOL.akcent as string, pelna, puls, ikona }: { tekst: string; kolor?: string; pelna?: boolean; puls?: boolean; ikona?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 8, minHeight: 22, borderRadius: PROM.pelny, backgroundColor: pelna ? kolor : "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: kolor }}>
      {puls ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: pelna ? "#fff" : kolor, ...anim("puls", { czas: 1200, powtorz: true, zawsze: true }) }} /> : null}
      {ikona ? <IkonaLubEmoji znak={ikona} rozmiar={12} kolor={pelna ? "#fff" : kolor} /> : null}
      <Text style={[TYP.mikro, { color: pelna ? "#fff" : kolor, letterSpacing: 0.6, textTransform: "uppercase" }]} numberOfLines={1}>{tekst}</Text>
    </View>
  );
}

// ——— Kafel statystyki (pojedynczy; siatkę daje SiatkaKafli) ———
export function KafelStat({ etykieta, wartosc, kolor, pod, trend, ikona, onPress, glowny }: {
  etykieta: string; wartosc: string | number; kolor?: string; pod?: string; trend?: number; ikona?: string; onPress?: () => void; glowny?: boolean;
}) {
  const tresc = (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        {ikona ? <IkonaLubEmoji znak={ikona} rozmiar={14} kolor={KOL.tekst3} /> : null}
        <Text style={[TYP.etykieta, { color: KOL.tekst3, flexShrink: 1 }]} numberOfLines={1}>{etykieta}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 4 }}>
        <Text style={[glowny ? TYP.wyswietlacz : TYP.h2, { color: kolor ?? KOL.tekst }]} numberOfLines={1}>{wartosc}</Text>
        {trend ? <Text style={[TYP.mikro, { color: trend > 0 ? KOL.sukces : KOL.blad }]}>{trend > 0 ? "▲" : "▼"} {Math.abs(trend)}</Text> : null}
      </View>
      {pod ? <Text style={[TYP.maly, { color: KOL.tekst3, marginTop: 2 }]} numberOfLines={1}>{pod}</Text> : null}
    </>
  );
  const styl = { flex: 1, minHeight: 76, padding: ODST.m, borderRadius: PROM.m, backgroundColor: "rgba(255,255,255,0.045)", borderWidth: 1, borderColor: KOL.linia, ...web({ backgroundImage: GRAD.karta, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.07)" }) };
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styl, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>{tresc}</Pressable> : <View style={styl}>{tresc}</View>;
}

// ——— Tabela (gęsta lista kolumn; wiersz wyróżniony = Twój klub; długie listy → użyj ListaLeniwa) ———
export type Kolumna<T> = { klucz: string; tytul: string; szer?: number; flex?: number; wyr?: "lewo" | "prawo" | "srodek"; render: (w: T, i: number) => ReactNode };
export function Tabela<T>({ kolumny, wiersze, klucz, wyrozniony, onWiersz, kolorPaska }: {
  kolumny: Kolumna<T>[]; wiersze: T[]; klucz: (w: T, i: number) => string; wyrozniony?: (w: T) => boolean; onWiersz?: (w: T) => void; kolorPaska?: (w: T, i: number) => string | undefined;
}) {
  const kom = (k: Kolumna<T>) => ({ width: k.szer, flex: k.szer ? undefined : k.flex ?? 1, alignItems: (k.wyr === "prawo" ? "flex-end" : k.wyr === "srodek" ? "center" : "flex-start") as "flex-end" | "center" | "flex-start" });
  return (
    <View accessibilityRole="list">
      <View style={{ flexDirection: "row", paddingHorizontal: ODST.s, paddingBottom: ODST.xs, borderBottomWidth: 1, borderBottomColor: KOL.liniaMocna }}>
        {kolumny.map((k) => <View key={k.klucz} style={kom(k)}><Text style={[TYP.etykieta, { color: KOL.tekst3, fontSize: 10 }]} numberOfLines={1}>{k.tytul}</Text></View>)}
      </View>
      {wiersze.map((w, i) => {
        const wyr = wyrozniony?.(w); const pasek = kolorPaska?.(w, i);
        const tresc = kolumny.map((k) => <View key={k.klucz} style={kom(k)}>{k.render(w, i)}</View>);
        const st = { flexDirection: "row" as const, alignItems: "center" as const, minHeight: 40, paddingHorizontal: ODST.s, borderBottomWidth: 1, borderBottomColor: KOL.linia, borderLeftWidth: 3, borderLeftColor: pasek ?? "transparent", backgroundColor: wyr ? akcentA(0.13) : i % 2 ? "rgba(255,255,255,0.018)" : "transparent" };
        return onWiersz ? <Pressable key={klucz(w, i)} onPress={() => onWiersz(w)} style={({ pressed }) => [st, pressed && { backgroundColor: "rgba(255,255,255,0.07)" }]}>{tresc}</Pressable> : <View key={klucz(w, i)} style={st}>{tresc}</View>;
      })}
    </View>
  );
}

/** Lista leniwa: renderuje od razu pierwsze `start` elementów, resztę dokłada partiami w kolejnych klatkach (bez blokowania
 *  wątku przy otwieraniu ekranu z setkami wierszy; web/natywne). Wysokość wiersza stała → brak skoków układu. */
export function ListaLeniwa<T>({ dane, render, klucz, start = 24, partia = 40 }: { dane: T[]; render: (w: T, i: number) => ReactNode; klucz: (w: T, i: number) => string; start?: number; partia?: number }) {
  const [ile, setIle] = useState(Math.min(start, dane.length));
  useEffect(() => {
    if (ile >= dane.length) return;
    const raf = typeof requestAnimationFrame !== "undefined" ? requestAnimationFrame : (f: () => void) => setTimeout(f, 16) as unknown as number;
    const anuluj = typeof cancelAnimationFrame !== "undefined" ? cancelAnimationFrame : (h: number) => clearTimeout(h);
    const h = raf(() => setIle((n) => Math.min(dane.length, n + partia)));
    return () => anuluj(h);
  }, [ile, dane.length, partia]);
  useEffect(() => { setIle((n) => Math.max(Math.min(start, dane.length), Math.min(n, dane.length))); }, [dane, start]);
  return <>{dane.slice(0, ile).map((w, i) => <View key={klucz(w, i)}>{render(w, i)}</View>)}</>;
}

// ——— Wykresy (lekkie: słupki z widoków, linia jednym SVG) ———
export function WykresSlupki({ dane, wys = 90, kolor = KOL.akcent as string, podpisy = true }: { dane: { e: string; v: number; kolor?: string }[]; wys?: number; kolor?: string; podpisy?: boolean }) {
  const maks = Math.max(1e-9, ...dane.map((d) => Math.abs(d.v)));
  return (
    <View accessibilityRole="image" accessibilityLabel={dane.map((d) => `${d.e}: ${d.v}`).join(", ")}>
      <View style={{ height: wys, flexDirection: "row", alignItems: "flex-end", gap: 4 }}>
        {dane.map((d, i) => (
          <View key={i} style={{ flex: 1, height: "100%", justifyContent: "flex-end" }}>
            <View style={{ height: `${Math.max(2, (Math.abs(d.v) / maks) * 100)}%`, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: d.kolor ?? kolor, transformOrigin: "bottom", ...anim("pasek", { czas: RUCH.wolny, opoznienie: i * 25 }), ...web({ transformOrigin: "bottom" }) } as object} />
          </View>
        ))}
      </View>
      {podpisy ? <View style={{ flexDirection: "row", gap: 4, marginTop: 4 }}>{dane.map((d, i) => <Text key={i} style={[TYP.mikro, { flex: 1, color: KOL.tekst3, textAlign: "center", fontSize: 9.5 }]} numberOfLines={1}>{d.e}</Text>)}</View> : null}
    </View>
  );
}
export function WykresLinia({ punkty, wys = 70, kolor = "#5aa9ff", min, maks, odwroc }: { punkty: number[]; wys?: number; kolor?: string; min?: number; maks?: number; odwroc?: boolean }) {
  const [szer, setSzer] = useState(0);
  const lo = min ?? Math.min(...punkty), hi = maks ?? Math.max(...punkty), roz = Math.max(1e-9, hi - lo);
  const pts = punkty.map((v, i) => { const x = punkty.length > 1 ? (i / (punkty.length - 1)) * (szer - 8) + 4 : szer / 2; const t = (v - lo) / roz; return `${x.toFixed(1)},${(4 + (odwroc ? t : 1 - t) * (wys - 8)).toFixed(1)}`; }).join(" ");
  return (
    <View style={{ height: wys }} onLayout={(e) => setSzer(e.nativeEvent.layout.width)} accessibilityRole="image">
      {szer > 0 && punkty.length > 0 ? (
        <Svg width={szer} height={wys}>
          {[0.25, 0.5, 0.75].map((f) => <Line key={f} x1={0} x2={szer} y1={wys * f} y2={wys * f} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />)}
          <Polyline points={pts} fill="none" stroke={kolor} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
          {(() => { const ost = pts.split(" ").pop()!.split(",").map(Number); return <Circle cx={ost[0]} cy={ost[1]} r={4} fill={kolor} stroke="#0b1320" strokeWidth={2} />; })()}
        </Svg>
      ) : null}
    </View>
  );
}

// ——— Pasek postępu ———
export function PasekPostepu({ v, maks = 100, kolor = KOL.akcent as string, wys = 8, etykieta }: { v: number; maks?: number; kolor?: string; wys?: number; etykieta?: string }) {
  const p = Math.max(0, Math.min(1, v / (maks || 1)));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={etykieta} accessibilityValue={{ min: 0, max: maks, now: v }}>
      <View style={{ height: wys, borderRadius: wys / 2, backgroundColor: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
        <View style={{ width: `${p * 100}%`, height: "100%", borderRadius: wys / 2, backgroundColor: kolor, ...web({ backgroundImage: `linear-gradient(90deg, rgba(255,255,255,0.0), rgba(255,255,255,0.25))` }) }} />
      </View>
    </View>
  );
}

// ——— Szkielet ładowania (ta sama wysokość co docelowa treść → zero przesunięć układu) ———
export function Szkielet({ wys = 16, szer = "100%" as number | string, promien = PROM.s, styl }: { wys?: number; szer?: number | string; promien?: number; styl?: object }) {
  return (
    <View style={[{ height: wys, width: szer as number, borderRadius: promien, backgroundColor: "rgba(255,255,255,0.06)", overflow: "hidden" }, styl]}>
      {ozdobnyRuch() ? <View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, ...web({ backgroundImage: "linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent)" }), ...anim("blysk", { czas: 1300, powtorz: true, krzywa: "linear" }) }} /> : null}
    </View>
  );
}

// ——— Okno (arkusz od dołu) ———
export function Okno({ widoczny, onZamknij, tytul, nadtytul, children, stopka }: { widoczny: boolean; onZamknij: () => void; tytul: string; nadtytul?: string; children?: ReactNode; stopka?: ReactNode }) {
  // telefon: arkusz od dołu; tablet/komputer (ds/responsywnosc): wyśrodkowane okno o ograniczonej szerokości
  const srodek = useUklad().typ !== "telefon";
  return (
    <Modal visible={widoczny} transparent animationType={srodek ? "fade" : "slide"} onRequestClose={onZamknij}>
      <Pressable accessibilityLabel="Zamknij okno" onPress={onZamknij} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: srodek ? "center" : "flex-end", alignItems: srodek ? "center" : "stretch", padding: srodek ? ODST.xl : 0 }}>
        <Pressable onPress={() => {}} style={{ maxHeight: srodek ? "88%" : "90%", ...(srodek ? { width: "100%", maxWidth: 720, borderRadius: PROM.xl, borderWidth: 1 } : {}), backgroundColor: KOL.pow1, borderTopLeftRadius: PROM.xl, borderTopRightRadius: PROM.xl, borderTopWidth: 2, borderColor: akcentA(0.55), ...CIEN[3], ...web({ backgroundImage: GRAD.karta, paddingBottom: "env(safe-area-inset-bottom, 0px)" }) }}>
          <View style={{ alignItems: "center", paddingTop: ODST.s }}><View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: KOL.liniaMocna }} /></View>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: ODST.l, paddingTop: ODST.s, paddingBottom: ODST.m, gap: ODST.s }}>
            <View style={{ flex: 1 }}>
              {nadtytul ? <Text style={[TYP.etykieta, { color: KOL.akcent }]}>{nadtytul}</Text> : null}
              <Text style={[TYP.h2, { color: KOL.tekst }]} numberOfLines={2}>{tytul}</Text>
            </View>
            <Pressable onPress={onZamknij} accessibilityRole="button" accessibilityLabel="Zamknij" style={({ pressed }) => ({ width: DOTYK, height: DOTYK, borderRadius: DOTYK / 2, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? KOL.pow3 : KOL.pow2 })}>
              <Text style={{ color: KOL.tekst, fontSize: 18, fontWeight: "900" }}>✕</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: ODST.l, paddingBottom: ODST.xl }}>{children}</ScrollView>
          {stopka ? <View style={{ padding: ODST.l, borderTopWidth: 1, borderTopColor: KOL.linia }}>{stopka}</View> : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ——— Mikroanimacje (smaczki) ———
const MIES = ["STY", "LUT", "MAR", "KWI", "MAJ", "CZE", "LIP", "SIE", "WRZ", "PAŹ", "LIS", "GRU"];
const DNI = ["NIEDZ", "PON", "WT", "ŚR", "CZW", "PT", "SOB"];
/** Kartka kalendarza z wiszącego kalendarza trenera: przy zmianie daty przewraca się (rotateX), w trybie lekkim bez animacji. */
export const KartkaKalendarza = memo(function KartkaKalendarza({ data, meczowy, rozmiar = 58 }: { data: Date; meczowy?: boolean; rozmiar?: number }) {
  const klucz = data.toDateString();
  const pierwszy = useRef(true); const [n, setN] = useState(0);
  useEffect(() => { if (pierwszy.current) { pierwszy.current = false; return; } setN((x) => x + 1); }, [klucz]);
  return (
    <View key={n} accessibilityLabel={`${data.getDate()} ${MIES[data.getMonth()]}`} style={{ width: rozmiar, borderRadius: 8, overflow: "hidden", backgroundColor: "#f4f1ea", ...CIEN[1], ...(n ? anim("kartka", { czas: 520 }) : {}) }}>
      <View style={{ backgroundColor: meczowy ? KOL.kartkaCzerwona : "#2a3b55", paddingVertical: 2, alignItems: "center" }}>
        <Text style={{ color: "#fff", fontSize: rozmiar * 0.17, fontWeight: "900", letterSpacing: 1 }}>{MIES[data.getMonth()]}</Text>
      </View>
      <Text style={{ color: "#1b2433", fontSize: rozmiar * 0.42, fontWeight: "900", textAlign: "center", lineHeight: rozmiar * 0.5 }}>{data.getDate()}</Text>
      <Text style={{ color: meczowy ? KOL.kartkaCzerwona : "#5a6577", fontSize: rozmiar * 0.14, fontWeight: "800", textAlign: "center", marginBottom: 3 }}>{DNI[data.getDay()]}</Text>
    </View>
  );
});

/** Gwizdek sędziego (ikona); `gwizd` zmiana wartości → krótkie drgnięcie (np. przy „Rozegraj mecz”, końcu meczu). */
export const Gwizdek = memo(function Gwizdek({ rozmiar = 22, kolor = KOL.tekst as string, gwizd = 0 }: { rozmiar?: number; kolor?: string; gwizd?: number }) {
  return (
    <View key={gwizd} style={{ width: rozmiar, height: rozmiar, ...(gwizd ? anim("gwizdek", { czas: 600 }) : {}) }}>
      <Svg width={rozmiar} height={rozmiar} viewBox="0 0 24 24">
        <Path d="M3 10.5a5.5 5.5 0 1 0 10.9 1h6.6a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1H8.5A5.5 5.5 0 0 0 3 10.5Z" fill={kolor} fillOpacity={0.2} stroke={kolor} strokeWidth={1.7} strokeLinejoin="round" />
        <Circle cx={8.5} cy={11} r={1.8} fill={kolor} />
        <Rect x={15} y={4} width={2} height={3.2} rx={0.6} fill={kolor} />
      </Svg>
    </View>
  );
});

/** Siatka bramki: przy zmianie `gole` (np. nowy gol w wyniku) siatka „faluje” jak po strzale. */
export const SiatkaBramki = memo(function SiatkaBramki({ szer = 96, wys = 40, gole = 0, kolor = "rgba(255,255,255,0.75)" }: { szer?: number; wys?: number; gole?: number; kolor?: string }) {
  const linie: ReactNode[] = [];
  for (let x = 6; x < szer; x += 7) linie.push(<Line key={"x" + x} x1={x} y1={3} x2={x} y2={wys} stroke={kolor} strokeOpacity={0.35} strokeWidth={0.8} />);
  for (let y = 9; y < wys; y += 7) linie.push(<Line key={"y" + y} x1={3} y1={y} x2={szer - 3} y2={y} stroke={kolor} strokeOpacity={0.35} strokeWidth={0.8} />);
  return (
    <View style={{ width: szer, height: wys }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View key={gole} style={{ position: "absolute", left: 0, top: 0, ...(gole ? anim("siatka", { czas: 700 }) : {}) }}>
        <Svg width={szer} height={wys}>{linie}</Svg>
      </View>
      <Svg width={szer} height={wys} style={{ position: "absolute", left: 0, top: 0 }}>
        <Path d={`M3 ${wys} V3 H${szer - 3} V${wys}`} stroke="#ffffff" strokeWidth={3} fill="none" strokeLinecap="square" />
      </Svg>
    </View>
  );
});
