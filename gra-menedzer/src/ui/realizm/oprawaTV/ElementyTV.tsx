// Grafiki transmisji w stylu rozgrywek (spec. sekcja 3): zapowiedź meczu, rezerwowi i trenerzy, sędziowie, stinger przejścia,
// dolne belki (gol i strzelec, kartka, zmiana), VAR (sprawdzanie → decyzja), tablica sędziego technicznego (zmiana, doliczony
// czas), statystyki z paskami w barwach drużyn i zawodnikiem meczu, karne pod belką. Wszystkie animacje: transform/opacity.
import { podBelka } from "../../transmisja/ukladTV";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Text, View, type ViewStyle } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";
import type { GrafikaZdarzenia, PlanszaSedziowTV, PlanszaSkladuTV, ProfilOprawyTV, StatystykiTV } from "../../../engine/realizmMeczu/oprawaTV";
import { miesz, planszaOtwarcia, rgba, type OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { barwyKlubu } from "../../../data/barwy";
import { nazwaWyswietlana } from "../../../data/aliasyNazwKlubow";
import { HerbTV } from "../../transmisja/HerbTV"; // herb na grafice TV — zawsze bez tła
import { CZCIONKA } from "../../styl";
import { LogoOprawy } from "./LogoOprawy";
import { NATYWNIE, ZnakRealizatora, kaskada, napisNaTle, nazwiskoNaPlansze, tekstTV, useOs, NapisDopasowany, krotszeNazwiska, nazwiskoDoSzerokosci, szerokoscNapisu } from "./wspolne";

// ——— animacja „wejdź → trzymaj → wyjdź” ———
function useCykl(czas: number, onKoniec?: () => void, zamroz?: boolean) {
  const a = useRef(new Animated.Value(zamroz ? 1 : 0)).current;
  useEffect(() => {
    if (zamroz) return; // arkusz grafik (scripts/oprawa-tv): grafika stoi w fazie „trzymaj”
    const seq = Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.out(Easing.cubic), useNativeDriver: NATYWNIE }),
      Animated.delay(Math.max(600, czas - 720)),
      Animated.timing(a, { toValue: 2, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: NATYWNIE }),
    ]);
    seq.start(({ finished }) => { if (finished) onKoniec?.(); });
    return () => seq.stop();
  }, []);
  return { opacity: a.interpolate({ inputRange: [0, 1, 1.6, 2], outputRange: [0, 1, 1, 0] }), translateX: a.interpolate({ inputRange: [0, 1, 2], outputRange: [-36, 0, 0] }), a };
}

const Kartka = ({ kolor, w = 12 }: { kolor: "zolta" | "czerwona" | "druga_zolta"; w?: number }) => (
  <View style={{ width: w * 1.5, height: w * 1.35 }}>
    {kolor === "druga_zolta" && <View style={{ position: "absolute", left: 0, top: 0, width: w, height: w * 1.3, borderRadius: 2, backgroundColor: "#ffd400", transform: [{ rotate: "-10deg" }] }} />}
    <View style={{ position: "absolute", left: kolor === "druga_zolta" ? w * 0.45 : w * 0.2, top: w * 0.05, width: w, height: w * 1.3, borderRadius: 2, backgroundColor: kolor === "zolta" ? "#ffd400" : "#e3191e", transform: [{ rotate: kolor === "druga_zolta" ? "8deg" : "0deg" }] }} />
  </View>);

/** Dolna belka zdarzenia (gol, kartka, zmiana) w stylu rozgrywek — pełna albo prosta (stream). */
/** 2.1.23 (hala i plaża — drużyny spoza klubów świata gry): `druzyna` podaje herb (sam, bez tła), barwy i skrót drużyny; bez niej —
 *  klub z s.kluby[g.klubId] jak dotąd. */
export interface DruzynaBelkiTV { herb?: (rozmiar: number) => ReactNode; barwy: [string, string]; skrot: string }
export function DolnaBelkaTV({ s, o, p, g, szer, czas = 5500, onKoniec, zamroz, druzyna }: { s: StanGry; o: OprawaRozgrywek; p: ProfilOprawyTV; g: GrafikaZdarzenia; szer: number; czas?: number; onKoniec?: () => void; zamroz?: boolean; druzyna?: DruzynaBelkiTV }) {
  const c = useCykl(czas, onKoniec, zamroz); const P = o.paleta;
  if (g.typ !== "gol" && g.typ !== "kartka" && g.typ !== "zmiana") return null;
  const k = druzyna ? undefined : s.kluby[g.klubId]; const [b1, b2] = druzyna?.barwy ?? barwyKlubu(k?.nazwa ?? "");
  const prosta = (g.typ === "gol" ? p.gol : g.typ === "kartka" ? p.kartka : p.zmiana) === "prosta";
  const W = Math.min(szer - 16, prosta ? 360 : 440); const fs = Math.max(11, Math.min(16, W / 26));
  const skr = druzyna?.skrot ?? (k?.skrot ?? k?.nazwa ?? "").slice(0, 3).toUpperCase();
  const box: ViewStyle = { position: "absolute", left: 8, bottom: 26, width: W };
  if (prosta) {
    const tekst = g.typ === "gol" ? `GOL · ${g.min}  ${g.nr ?? ""} ${g.nazwisko.toUpperCase()}${g.rodzaj === "karny" ? " (K)" : g.rodzaj === "samoboj" ? " (SAM.)" : ""} · ${skr}  ${g.wynik[0]}:${g.wynik[1]}`
      : g.typ === "kartka" ? `${g.min}  ${g.nr ?? ""} ${g.nazwisko.toUpperCase()} · ${skr}` : `ZMIANA ${skr}: ${g.schodzi.nr ?? ""} ⇄ ${g.wchodzi.nr ?? ""} ${g.wchodzi.nazwisko.toUpperCase()}`;
    return (
      <Animated.View pointerEvents="none" style={[box, { opacity: c.opacity, transform: [{ translateX: c.translateX }] }]}>
        <View style={{ flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: rgba("#000000", 0.72), borderLeftWidth: 4, borderLeftColor: b1, borderRadius: 2 }}>
          {g.typ === "kartka" && <Kartka kolor={g.kolor} w={9} />}
          <Text style={tekstTV(p, { color: "#fff", fontSize: fs * 0.9 })} numberOfLines={1}>{tekst}</Text>
        </View>
      </Animated.View>);
  }
  const naglowek = g.typ === "gol" ? (g.rodzaj === "samoboj" ? "GOL SAMOBÓJCZY" : g.rodzaj === "karny" ? "GOL · RZUT KARNY" : "GOL") : g.typ === "kartka" ? (g.kolor === "zolta" ? "ŻÓŁTA KARTKA" : g.kolor === "druga_zolta" ? "DRUGA ŻÓŁTA · CZERWONA" : "CZERWONA KARTKA") : g.kontuzja ? "ZMIANA · KONTUZJA" : "ZMIANA";
  const wiersz = (nr: number | undefined, imie: string, nazwisko: string, kol?: string, znak?: ReactNode) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {znak}
      <Text style={tekstTV(p, { color: kol ?? P.akcent, fontSize: fs * 1.15, minWidth: fs * 1.6, textAlign: "right" })}>{nr ?? ""}</Text>
      <NapisDopasowany min={0.85} warianty={krotszeNazwiska(imie, nazwisko.toUpperCase())} style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.15 })}>{nazwiskoNaPlansze(imie, nazwisko.toUpperCase(), 24)}</NapisDopasowany>
    </View>);
  const strzalka = (gora: boolean) => <Svg width={fs} height={fs}><Path d={gora ? `M${fs / 2} 1 L${fs - 1} ${fs - 2} L1 ${fs - 2} Z` : `M1 2 L${fs - 1} 2 L${fs / 2} ${fs - 1} Z`} fill={gora ? "#2fd36b" : "#ff4b55"} /></Svg>;
  const dopisek = g.typ === "gol" ? [g.wSezonie ? `${g.wSezonie}. gol w sezonie` : g.wMeczu > 1 ? `${g.wMeczu}. gol w meczu` : "", g.asysta ? `asysta: ${g.asysta}` : ""].filter(Boolean).join(" · ")
    : g.typ === "zmiana" ? (g.limit ? `zmiana ${g.ktora}/${g.limit}` : "") : g.typ === "kartka" ? (g.powod ?? "") : "";
  return (
    <Animated.View pointerEvents="none" style={[box, { opacity: c.opacity, transform: [{ translateX: c.translateX }] }]}>
      <View style={{ flexDirection: "row", borderRadius: Math.min(6, o.stylBelki.promien + 2), overflow: "hidden", backgroundColor: rgba(P.tlo, 0.95) }}>
        {/* herb sam, bez tła (HerbTV); barwy klubu — cienki pasek obok, nie podkład pod herbem */}
        <View style={{ width: fs * 3.2, alignItems: "center", justifyContent: "center", paddingVertical: 6 }}>
          {k ? <HerbTV klub={k} rozmiar={Math.round(fs * 2.3)} /> : druzyna?.herb?.(Math.round(fs * 2.3)) ?? null}
        </View>
        <View style={{ width: 3, marginVertical: 6, borderRadius: 2, backgroundColor: b1 === P.tlo ? b2 : b1 }} />
        <View style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 5, gap: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            {g.typ === "kartka" && <Kartka kolor={g.kolor} w={fs * 0.75} />}
            <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.82, flex: 1 })}>{naglowek}</Text>
            <Text style={tekstTV(p, { color: rgba("#ffffff", 0.85), fontSize: fs * 0.9 })}>{g.min}</Text>
          </View>
          {g.typ === "zmiana" ? <>{wiersz(g.schodzi.nr, g.schodzi.imie, g.schodzi.nazwisko, "#ff6470", strzalka(false))}{wiersz(g.wchodzi.nr, g.wchodzi.imie, g.wchodzi.nazwisko, "#3fd47f", strzalka(true))}</>
            : wiersz(g.nr, g.imie, g.nazwisko)}
          {dopisek ? <Text style={{ color: rgba("#ffffff", 0.7), fontSize: fs * 0.72, fontFamily: CZCIONKA }} numberOfLines={1}>{dopisek}</Text> : null}
        </View>
        {g.typ === "gol" && <View style={{ justifyContent: "center", paddingHorizontal: 9, backgroundColor: P.wynikTlo }}><Text style={tekstTV(p, { color: P.wynikTekst, fontSize: fs * 1.25 })}>{g.wynik[0]}:{g.wynik[1]}</Text></View>}
      </View>
    </Animated.View>);
}

/** VAR jako stan pod belką: „VAR · SPRAWDZANIE — <incydent>” → „DECYZJA: …” (spec. 3.1, punkt 7 różnic). */
export function VarTV({ o, p, g, czas = 5200, onKoniec, zamroz }: { o: OprawaRozgrywek; p: ProfilOprawyTV; g: Extract<GrafikaZdarzenia, { typ: "var" }>; czas?: number; onKoniec?: () => void; zamroz?: "sprawdzanie" | "decyzja" }) {
  const c = useCykl(czas, onKoniec, !!zamroz); const [dec, setDec] = useState(zamroz === "decyzja");
  const puls = useRef(new Animated.Value(0)).current;
  useEffect(() => { if (zamroz) return; const t = setTimeout(() => setDec(true), czas * 0.45); const l = Animated.loop(Animated.sequence([Animated.timing(puls, { toValue: 1, duration: 450, useNativeDriver: NATYWNIE }), Animated.timing(puls, { toValue: 0, duration: 450, useNativeDriver: NATYWNIE })])); l.start(); return () => { clearTimeout(t); l.stop(); }; }, []);
  const anul = /NIEUZNANY|BEZ/.test(g.decyzja ?? "");
  return (
    <Animated.View pointerEvents="none" style={{ ...podBelka(60), /* pod belką i chipem fazy (środek — mecz poziomy §9) */ opacity: c.opacity, transform: [{ translateX: c.translateX }], flexDirection: "row", alignItems: "stretch", borderRadius: 3, overflow: "hidden" }}>
      <Animated.View style={{ backgroundColor: "#ffffff", paddingHorizontal: 7, justifyContent: "center", opacity: dec ? 1 : puls.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }) }}>
        <Text style={tekstTV(p, { color: "#111", fontSize: 12, fontWeight: "900" })}>VAR</Text>
      </Animated.View>
      <View style={{ backgroundColor: dec ? (anul ? "#c8102e" : "#138a43") : rgba(o.paleta.tlo, 0.95), paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={tekstTV(p, { color: "#fff", fontSize: 10.5 })}>{dec ? (g.decyzja?.startsWith("DECYZJA") ? g.decyzja : `DECYZJA: ${g.decyzja}`) : g.incydent.startsWith("SPRAWDZANIE") ? g.incydent : `SPRAWDZANIE · ${g.incydent}`}</Text>
      </View>
    </Animated.View>);
}

/** Tablica sędziego technicznego (obraz, nie grafika TV — spec. 3.4): czerwony numer schodzącego, zielony wchodzącego, „+N”. */
export function TablicaSedziegoTV({ o, wiersze, czas = 3200, onKoniec, zamroz }: { o: OprawaRozgrywek; wiersze: { tekst: string; kolor: string }[]; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  const c = useCykl(czas, onKoniec, zamroz);
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", right: 12, top: 44, opacity: c.opacity, transform: [{ scale: c.a.interpolate({ inputRange: [0, 1, 2], outputRange: [0.85, 1, 1] }) }] }}>
      <View style={{ backgroundColor: "#0a0a0a", borderRadius: 6, borderWidth: 3, borderColor: miesz(o.paleta.tlo2, "#888888", 0.4), paddingHorizontal: 10, paddingVertical: 5, minWidth: 74, alignItems: "center" }}>
        {(o.logo || o.logoObraz) && <View style={{ position: "absolute", top: -9, alignSelf: "center" }}><LogoOprawy o={o} rozmiar={12} maxSzer={36} plakietka cien={false} /></View>}
        {wiersze.map((w, i) => <Text key={i} style={{ color: w.kolor, fontSize: 30, fontWeight: "900", fontFamily: "monospace", letterSpacing: 2, lineHeight: 34, textShadowColor: w.kolor, textShadowRadius: 6 }}>{w.tekst}</Text>)}
      </View>
    </Animated.View>);
}

// ——— stinger (przejście między ujęciami / wejście i wyjście powtórki) ———
/** Kształt pasa stingera wg rozgrywek: LM — gwiazdy w świetle, LE — kanciasta fala, LK — łagodna fala, krajowe — skos z logo. */
function PasStingera({ o, W, H }: { o: OprawaRozgrywek; W: number; H: number }) {
  const P = o.paleta; const r = o.klucz.split(":")[0];
  const w = W * 1.25;
  const ksztalt = r === "LE" ? `M${w * 0.12} 0 L${w} 0 L${w * 0.88} ${H * 0.35} L${w * 0.95} ${H * 0.55} L${w * 0.86} ${H} L0 ${H} L${w * 0.08} ${H * 0.62} L0 ${H * 0.4} Z`
    : r === "LK" ? `M${w * 0.1} 0 L${w} 0 C${w * 0.82} ${H * 0.3} ${w * 1.02} ${H * 0.7} ${w * 0.9} ${H} L0 ${H} C${w * 0.12} ${H * 0.7} ${-w * 0.04} ${H * 0.3} ${w * 0.1} 0 Z`
    : `M${w * 0.16} 0 L${w} 0 L${w * 0.84} ${H} L0 ${H} Z`;
  const gwiazdy = r === "LM" ? Array.from({ length: 26 }, (_, i) => ({ x: ((i * 97) % 100) / 100 * w, y: ((i * 53) % 100) / 100 * H, r: 1 + (i % 4) * 0.7 })) : [];
  return (
    <Svg width={w} height={H}>
      <Path d={ksztalt} fill={P.tlo} />
      <Path d={ksztalt} fill="none" stroke={P.akcent} strokeWidth={Math.max(3, W / 90)} />
      {o.stylBelki.faktura === "zloto" && <Rect x={0} y={H * 0.48} width={w} height={3} fill="#e0b84a" opacity={0.8} />}
      {gwiazdy.map((g, i) => <Circle key={i} cx={g.x} cy={g.y} r={g.r} fill="#ffffff" opacity={0.25 + (i % 3) * 0.2} />)}
    </Svg>);
}
/** Pełnoekranowy stinger 0,6–1,0 s: pas w barwach rozgrywek z logo przelatuje przez kadr (wipe). `napis` — tylko streamy. */
export function StingerTV({ o, p, W, H, napis, onKoniec, zamroz }: { o: OprawaRozgrywek; p: ProfilOprawyTV; W: number; H: number; napis?: string; onKoniec?: () => void; /** arkusz: klatka w połowie przejścia (0–1) */ zamroz?: number }) {
  const a = useRef(new Animated.Value(zamroz ?? 0)).current;
  const dl = p.przejscie === "logo" ? 900 : 650;
  useEffect(() => { if (zamroz != null) return; const t = Animated.timing(a, { toValue: 1, duration: dl, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATYWNIE }); t.start(({ finished }) => finished && onKoniec?.()); return () => t.stop(); }, []);
  if (p.przejscie === "ciecie") {
    return napis ? <View pointerEvents="none" style={{ position: "absolute", top: 8, right: 8, backgroundColor: rgba("#000000", 0.7), paddingHorizontal: 7, paddingVertical: 2, borderRadius: 2 }}><Text style={tekstTV(p, { color: "#fff", fontSize: 10 })}>{napis}</Text></View> : null;
  }
  const w = W * 1.25;
  const tx = a.interpolate({ inputRange: [0, 1], outputRange: [-w, W] });
  const logoOp = a.interpolate({ inputRange: [0, 0.35, 0.5, 0.65, 1], outputRange: [0, 0.6, 1, 0.6, 0] });
  const L = Math.min(H * 0.42, 120);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden" }}>
      <Animated.View style={{ position: "absolute", top: 0, left: 0, transform: [{ translateX: tx }] }}><PasStingera o={o} W={W} H={H} /></Animated.View>
      <Animated.View style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", opacity: logoOp, transform: [{ scale: a.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1, 1.12] }) }] }}>
        {(o.logo || o.logoObraz) ? <LogoOprawy o={o} rozmiar={L} maxSzer={W * 0.5} plakietka={false} cien={false} /> : <Text style={tekstTV(p, { color: "#fff", fontSize: 18 })}>{o.krotka}</Text>}
        {p.jubileusz && <Text style={tekstTV(p, { color: "#e7c66a", fontSize: Math.max(10, L * 0.16), marginTop: 4 })}>{p.jubileusz}</Text>}
      </Animated.View>
    </View>);
}

// ——— plansze przedmeczowe ———
/** Zapowiedź meczu (spec. 3.1): logo rozgrywek, faza, herby i pełne nazwy, stadion; jubileusz Ekstraklasy. Bez linijek „zasad”
 *  (to informacja dla gracza — karta oprawy, nie grafika TV). */
export function ZapowiedzMeczuTV({ s, m, o, p, szer, sedzia }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; p: ProfilOprawyTV; szer: number; sedzia?: string }) {
  const a = useOs(900); const P = o.paleta; const pl = planszaOtwarcia(s, m, o, sedzia);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const W = Math.min(szer, 620); const hb = Math.round(Math.min(96, W * 0.2));
  const k1 = kaskada(a, 0, 3), k2 = kaskada(a, 2, 3);
  const druzyna = (k: typeof kd, kk: typeof k1) => (
    <Animated.View style={{ flex: 1, alignItems: "center", gap: 6, opacity: kk.opacity, transform: [{ scale: kk.sk }] }}>
      {k && <HerbTV klub={k} rozmiar={hb} />}
      <Text style={tekstTV(p, { color: P.tekst, fontSize: Math.max(12, W / 32), textAlign: "center", textTransform: "uppercase" })} numberOfLines={2}>{nazwaWyswietlana(k?.nazwa)}</Text>
    </Animated.View>);
  return (
    <View style={{ width: W, borderRadius: 8, overflow: "hidden", backgroundColor: P.tlo, borderWidth: o.uroczystosc >= 2 ? 1.5 : 0, borderColor: "#e0b84a" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: P.tlo2 }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={Math.round(W / 14)} maxSzer={W * 0.3} plakietka />}
        <View style={{ flex: 1 }}>
          <Text style={tekstTV(p, { color: P.tekst, fontSize: Math.max(13, W / 30) })} numberOfLines={1}>{pl.rozgrywki.toUpperCase()}</Text>
          <Text style={tekstTV(p, { color: P.akcent, fontSize: Math.max(11, W / 40) })} numberOfLines={1}>{[pl.faza, o.rodzaj === "liga" ? o.znak : ""].filter(Boolean).join(" · ")}</Text>
        </View>
        {p.znakRealizatora === "nadawca" && <ZnakRealizatora nazwa={o.realizator} akcent={P.akcent} />}
      </View>
      {p.jubileusz && <View style={{ backgroundColor: "#c9a54a", paddingVertical: 2, alignItems: "center" }}><Text style={tekstTV(p, { color: "#1a1406", fontSize: 10 })}>{p.jubileusz} · 1927–2027</Text></View>}
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 14 }}>
        {druzyna(kd, k1)}
        <Text style={tekstTV(p, { color: P.akcent, fontSize: Math.max(16, W / 22), paddingHorizontal: 8 })}>–</Text>
        {druzyna(kg, k2)}
      </View>
      <View style={{ paddingHorizontal: 12, paddingVertical: 7, backgroundColor: rgba("#000000", 0.3) }}>
        <NapisDopasowany dwaWiersze min={0.8} style={tekstTV(p, { color: "#fff", fontSize: Math.max(11, W / 44), fontWeight: "700" })}>{pl.stadion.toUpperCase()}</NapisDopasowany>
        {pl.sedzia ? <NapisDopasowany style={tekstTV(p, { color: rgba("#ffffff", 0.75), fontSize: Math.max(10, W / 50), marginTop: 2 })}>{`SĘDZIA: ${pl.sedzia.toUpperCase()}`}</NapisDopasowany> : null}
      </View>
    </View>);
}

/** Rezerwowi obu drużyn i trenerzy (osobna plansza po składach). */
export function PlanszaRezerwowychTV({ s, o, p, pl, szer }: { s: StanGry; o: OprawaRozgrywek; p: ProfilOprawyTV; pl: [PlanszaSkladuTV, PlanszaSkladuTV]; szer: number }) {
  const a = useOs(1000); const P = o.paleta; const W = Math.min(szer, 640); const fs = Math.max(10.5, Math.min(14, W / 38));
  return (
    <View style={{ width: W, borderRadius: 8, overflow: "hidden", backgroundColor: P.tlo }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 9, backgroundColor: P.tlo2 }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={24} maxSzer={80} plakietka cien={false} />}
        <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.2 })}>REZERWOWI</Text>
      </View>
      <View style={{ flexDirection: "row", padding: 8, gap: 10 }}>
        {pl.map((x, j) => { const k = s.kluby[x.klubId]; return (
          <View key={j} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 4, marginBottom: 4, borderBottomWidth: 3, borderBottomColor: x.barwy[0] }}>
              {k && <HerbTV klub={k} rozmiar={22} />}<NapisDopasowany style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs, textTransform: "uppercase" })}>{x.nazwa}</NapisDopasowany>
            </View>
            {x.rezerwowi.map((z, i) => { const kk = kaskada(a, i + j * 2, x.rezerwowi.length + 2); return (
              <Animated.View key={z.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 1.5, opacity: kk.opacity, transform: [{ translateX: kk.tx }] }}>
                <Text style={tekstTV(p, { width: fs * 1.9, textAlign: "right", color: P.akcent, fontSize: fs, marginRight: 5 })}>{z.nr}</Text>
                {(() => { const stN = tekstTV(p, { color: P.tekst, fontSize: fs, fontWeight: "700", flexShrink: 1 }), stO = tekstTV(p, { fontSize: fs * 0.85 });
                  const dop = (z.br && p.oznaczenia.br ? szerokoscNapisu(`(${p.oznaczenia.br})`, stO) + 4 : 0) + (z.m && p.oznaczenia.m ? szerokoscNapisu(`(${p.oznaczenia.m})`, stO) + 4 : 0);
                  // 2.1.24: forma nazwiska do szerokości kolumny (pełne → inicjał → nazwisko), bez wielokropka przy dopisku (BR)/(M)
                  return <Text style={stN} numberOfLines={1}>{nazwiskoDoSzerokosci(z.imie, z.nazwisko, stN, (W - 26) / 2 - fs * 1.9 - 5 - dop)}</Text>; })()}
                {z.br && p.oznaczenia.br ? <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.85, marginLeft: 4 })}>({p.oznaczenia.br})</Text> : null}
                {z.m && p.oznaczenia.m ? <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.85, marginLeft: 4 })}>({p.oznaczenia.m})</Text> : null}
              </Animated.View>); })}
            <View style={{ marginTop: 6, paddingTop: 4, borderTopWidth: 1, borderTopColor: rgba("#ffffff", 0.15) }}>
              <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.78 })}>{p.trener}</Text>
              <Text style={tekstTV(p, { color: P.tekst, fontSize: fs, fontWeight: "700" })} numberOfLines={1}>{x.trener}</Text>
            </View>
          </View>); })}
      </View>
    </View>);
}

/** Sędziowie meczu (główny, asystenci, techniczny, VAR/AVAR) — lower-third rozszerzony do planszy. */
export function PlanszaSedziowTVKarta({ o, p, sd, szer }: { o: OprawaRozgrywek; p: ProfilOprawyTV; sd: PlanszaSedziowTV; szer: number }) {
  const a = useOs(800); const P = o.paleta; const W = Math.min(szer, 460); const fs = Math.max(11, Math.min(14, W / 32));
  return (
    <View style={{ width: W, borderRadius: 6, overflow: "hidden", backgroundColor: rgba(P.tlo, 0.96) }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 8, backgroundColor: P.tlo2 }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={20} maxSzer={70} plakietka cien={false} />}
        <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.1 })}>{sd.naglowek}</Text>
      </View>
      <View style={{ padding: 8, gap: 2 }}>
        {sd.osoby.map((x, i) => { const kk = kaskada(a, i, sd.osoby.length); return (
          <Animated.View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, opacity: kk.opacity, transform: [{ translateX: kk.tx }] }}>
            <Text style={tekstTV(p, { width: W * 0.36, color: P.akcent, fontSize: fs * 0.8 })} numberOfLines={1}>{x.rola}</Text>
            <NapisDopasowany style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs, fontWeight: "700" })}>{`${[x.imie, x.nazwisko].filter(Boolean).join(" ")}${x.skad ? ` (${x.skad})` : ""}`}</NapisDopasowany>
          </Animated.View>); })}
        {sd.uwaga && <Text style={{ color: rgba("#ffffff", 0.6), fontSize: fs * 0.75, marginTop: 3, fontFamily: CZCIONKA }}>{sd.uwaga}</Text>}
      </View>
    </View>);
}

/** Statystyki (przerwa / koniec) — paski porównawcze w barwach drużyn, zawodnik meczu (spec. różnica 12). */
/** 2.1.23 (hala i plaża): `druzyny` — herby i barwy drużyn spoza klubów świata gry (DruzynaBelkiTV); bez — kluby z s.kluby jak dotąd. */
export function StatystykiTVKarta({ s, m, o, p, st, szer, animuj = true, druzyny }: { s: StanGry; m: Pick<MeczLive, "dom" | "gosc" | "gd" | "gg">; o: OprawaRozgrywek; p: ProfilOprawyTV; st: StatystykiTV; szer: number; animuj?: boolean; druzyny?: [DruzynaBelkiTV, DruzynaBelkiTV] }) {
  const a = useOs(1000, animuj); const P = o.paleta; const W = Math.min(szer, 560); const fs = Math.max(10.5, Math.min(14, W / 36));
  const kd = druzyny ? undefined : s.kluby[m.dom.klubId], kg = druzyny ? undefined : s.kluby[m.gosc.klubId];
  const [cd] = druzyny?.[0].barwy ?? barwyKlubu(kd?.nazwa ?? ""), [cg0, cg1] = druzyny?.[1].barwy ?? barwyKlubu(kg?.nazwa ?? "");
  const cg = Math.abs(parseInt(cd.slice(1), 16) - parseInt(cg0.slice(1), 16)) < 0x101010 ? cg1 : cg0;
  const zm = st.zawodnikMeczu;
  return (
    <View style={{ width: W, borderRadius: 8, overflow: "hidden", backgroundColor: P.tlo, alignSelf: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 8, backgroundColor: P.tlo2 }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={20} maxSzer={70} plakietka cien={false} />}
        <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.05 })}>{st.naglowek}</Text>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6 }}>
        {kd ? <HerbTV klub={kd} rozmiar={26} /> : druzyny?.[0].herb?.(26) ?? null}
        <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.2, textAlign: "center" })}>{m.gd} : {m.gg}</Text>
        {kg ? <HerbTV klub={kg} rozmiar={26} /> : druzyny?.[1].herb?.(26) ?? null}
      </View>
      <View style={{ paddingHorizontal: 10, paddingBottom: 8, gap: 5 }}>
        {st.wiersze.map((w, i) => { const kk = kaskada(a, i, st.wiersze.length); return (
          <Animated.View key={w.etykieta} style={{ opacity: kk.opacity }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={tekstTV(p, { width: 46, color: P.tekst, fontSize: fs })}>{w.dom}</Text>
              <Text style={tekstTV(p, { flex: 1, textAlign: "center", color: rgba("#ffffff", 0.78), fontSize: fs * 0.78 })} numberOfLines={1}>{w.etykieta}</Text>
              <Text style={tekstTV(p, { width: 46, textAlign: "right", color: P.tekst, fontSize: fs })}>{w.gosc}</Text>
            </View>
            <View style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: rgba("#ffffff", 0.08), marginTop: 2 }}>
              <Animated.View style={{ flex: Math.max(0.001, w.udzial), backgroundColor: cd, transform: [{ scaleX: kk.sk }] }} />
              <View style={{ width: 2 }} />
              <Animated.View style={{ flex: Math.max(0.001, 1 - w.udzial), backgroundColor: cg, transform: [{ scaleX: kk.sk }] }} />
            </View>
          </Animated.View>); })}
      </View>
      {zm && <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 7, backgroundColor: P.akcent }}>
        <Text style={tekstTV(p, { color: napisNaTle(P.akcent), fontSize: fs * 0.8 })}>ZAWODNIK MECZU</Text>
        <Text style={tekstTV(p, { flex: 1, color: napisNaTle(P.akcent), fontSize: fs * 1.05 })} numberOfLines={1}>{zm.imie} {zm.nazwisko.toUpperCase()}</Text>
        {s.kluby[zm.klubId] && <HerbTV klub={s.kluby[zm.klubId]} rozmiar={20} />}
        <Text style={tekstTV(p, { color: napisNaTle(P.akcent), fontSize: fs })}>{zm.ocena}</Text>
      </View>}
    </View>);
}

/** Seria rzutów karnych pod belką: kółka trafiony / pudło / do wykonania (5 + seria dodatkowa). */
export function KarneTV({ m, o, wBelce }: { m: Pick<MeczLive, "karne">; o: OprawaRozgrywek; wBelce?: boolean }) {
  const k = m.karne; if (!k) return null;
  const n = Math.max(5, k.d.length, k.g.length);
  const rzad = (l: boolean[]) => <View style={{ flexDirection: "row", gap: 3 }}>{Array.from({ length: n }, (_, i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1.5, borderColor: "#ffffff", backgroundColor: i < l.length ? (l[i] ? "#2fd36b" : "#ff4b55") : "transparent" }} />)}</View>;
  return (
    <View pointerEvents="none" style={[{ gap: 3, padding: 5, borderRadius: 3, backgroundColor: rgba(o.paleta.tlo, 0.92) }, wBelce ? { alignSelf: "center" } : { ...podBelka(40), alignSelf: "center" }]}>
      {rzad(k.d)}{rzad(k.g)}
    </View>);
}
