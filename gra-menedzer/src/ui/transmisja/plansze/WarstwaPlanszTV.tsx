// Warstwa plansz transmisji uzupełniająca WarstwaOprawyTV (sesja 7, #74): napisy sytuacji pod belką wyniku (SPALONY, RZUT WOLNY,
// AUT, RZUT OD BRAMKI, RZUT ROŻNY, PRZERWA, KONIEC MECZU …), plansza kontuzji, ostrzeżenie po pierwszej żółtej kartce, belka
// strzelca po celnym strzale, zawodnik meczu, stinger/wipe powtórki i statystyki na żądanie reżysera.
// Źródła treści: silnik meczu (m.urazy, m.kartki, m.oceny, m.gole) i API `pokazPlansze` (./kolejka.ts — woła scena 3D).
// Styl: oprawa rozgrywek meczu (paleta, krój z profilu) — w meczach kadr skórka turnieju (ui/transmisja/kadry). Wariant
// (pełna / prosta / brak) z engine/realizmMeczu/planszeTV.kompletPlansz — ta sama reguła we wszystkich 4 karierach.
// Animacje tylko transform/opacity (60 kl./s na telefonie). Tekst systemowymi krojami (ostry w każdej rozdzielczości).
import { hudGryNadOprawa } from "../most3d";
import { KoszulkaZawodnikaTV } from "../KoszulkaZawodnikaTV"; // plecy prawdziwej koszulki zawodnika (jeden mechanizm)
import { podBelka } from "../ukladTV";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Text, View, type LayoutChangeEvent } from "react-native";
import { przerwa as wPrzerwie, type MeczLive } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";
import { profilOprawyTV, statystykiTV, type ProfilOprawyTV } from "../../../engine/realizmMeczu/oprawaTV";
import { rgba, type OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import {
  NAPISY_SYTUACJI, NAPISY_ZDARZEN, czasyPlanszyZdarzenia, type ZdarzeniePlanszy, belkaStrzaluTV, czasNapisu, kompletPlanszProfilu, kontuzjeTV, ostrzezeniaKartekTV, osobaPlanszy, zawodnikMeczuTV,
  type KompletPlansz, type OsobaPlanszy,
} from "../../../engine/realizmMeczu/planszeTV";
import { barwyKlubu } from "../../../data/barwy";
import { nazwaWyswietlana } from "../../../data/aliasyNazwKlubow";
import { HerbTV } from "../HerbTV"; // herb na grafice TV — zawsze bez tła
import { TwarzZawodnika } from "../../Twarz"; // popiersie 3D strzelca (decyzja gracza 23.12)
import { NATYWNIE, NapisDopasowany, napisNaTle, nazwiskoNaPlansze, tekstTV } from "../../realizm/oprawaTV/wspolne";
import { StatystykiTVKarta, StingerTV } from "../../realizm/oprawaTV/ElementyTV";
import { LogoOprawy } from "../../realizm/oprawaTV/LogoOprawy";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { czyKadry, profilKadr, skorkaMeczu } from "../kadry/dane";
import { subskrybujPlansze, type WpisPlanszy } from "./kolejka";
import { useTrwaPrzedmecz } from "../../mecz3d/przedmecz/flaga"; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)

/** Barwy i krój warstwy: oprawa rozgrywek albo skórka turnieju kadr (jedna funkcja — tester parytetu 201). */
export interface StylPlansz { p: ProfilOprawyTV; tlo: string; tlo2: string; akcent: string; tekst: string; wynikTlo: string; wynikTekst: string }
export function stylPlansz(s: StanGry, m: Pick<MeczLive, "dom">, o: OprawaRozgrywek): StylPlansz {
  if (czyKadry(o)) {
    try { const sk = skorkaMeczu(s, m, o); const P = sk.paleta; return { p: profilKadr(o, sk), tlo: P.tlo, tlo2: P.tlo2, akcent: P.akcent, tekst: P.tekst, wynikTlo: P.wynikTlo, wynikTekst: P.wynikTekst }; } catch { /* oprawa ogólna */ }
  }
  const P = o.paleta; return { p: profilOprawyTV(o, s.sezon), tlo: P.tlo, tlo2: P.tlo2, akcent: P.akcent, tekst: P.tekst, wynikTlo: P.wynikTlo, wynikTekst: P.wynikTekst };
}

type Miejsce = "gora" | "dol" | "srodek" | "ekran";
type Wpis = { klucz: string; miejsce: Miejsce; czas: number; /** pokazywany także w czasie powtórki (plansza gola) */ mimoPowtorki?: boolean; tresc: (st: StylPlansz, szer: number, wys: number, koniec: () => void) => ReactNode };

/** Cykl „wejdź → trzymaj → wyjdź” (opacity + przesunięcie). */
function Cykl({ czas, od = "lewo", onKoniec, zamroz, children }: { czas: number; od?: "lewo" | "dol" | "skala"; onKoniec: () => void; zamroz?: boolean; children: ReactNode }) {
  const a = useRef(new Animated.Value(zamroz ? 1 : 0)).current;
  useEffect(() => {
    if (zamroz) return;
    const sq = Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: NATYWNIE }),
      Animated.delay(Math.max(500, czas - 660)),
      Animated.timing(a, { toValue: 2, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: NATYWNIE }),
    ]);
    sq.start(({ finished }) => { if (finished) onKoniec(); }); return () => sq.stop();
  }, []);
  const op = a.interpolate({ inputRange: [0, 1, 1.6, 2], outputRange: [0, 1, 1, 0] });
  const tr = od === "lewo" ? [{ translateX: a.interpolate({ inputRange: [0, 1, 2], outputRange: [-28, 0, 0] }) }]
    : od === "dol" ? [{ translateY: a.interpolate({ inputRange: [0, 1, 2], outputRange: [18, 0, 0] }) }]
    : [{ scale: a.interpolate({ inputRange: [0, 1, 2], outputRange: [0.92, 1, 1.03] }) }];
  return <Animated.View pointerEvents="none" style={{ opacity: op, transform: tr }}>{children}</Animated.View>;
}

// ——— klocki plansz (eksport — arkusz scripts/oprawa-tv i zrzuty sesji 7) ———
export function NapisSytuacjiTV({ st, tekst, czas = 2200, onKoniec = () => {}, zamroz }: { st: StylPlansz; tekst: string; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  const prosta = st.p.pakiet === "zwiazek";
  return (
    <Cykl czas={czas} onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "stretch", borderRadius: prosta ? 2 : 3, overflow: "hidden", backgroundColor: prosta ? rgba("#000000", 0.74) : rgba(st.tlo, 0.96) }}>
        <View style={{ width: 4, backgroundColor: st.akcent }} />
        <Text style={tekstTV(st.p, { color: prosta ? "#ffffff" : st.tekst, fontSize: 12.5, paddingHorizontal: 9, paddingVertical: 4 })}>{tekst}</Text>
      </View>
    </Cykl>);
}

function Wiersz({ st, o, fs, maxZn = 22 }: { st: StylPlansz; o: OsobaPlanszy; fs: number; maxZn?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {o.nr != null && <Text style={tekstTV(st.p, { color: st.akcent, fontSize: fs * 1.12, minWidth: fs * 1.5, textAlign: "right" })}>{o.nr}</Text>}
      <Text style={tekstTV(st.p, { color: st.tekst, fontSize: fs * 1.12, flexShrink: 1 })} numberOfLines={1}>{nazwiskoNaPlansze(o.imie, o.nazwisko.toUpperCase(), maxZn)}</Text>
    </View>);
}
function KartaKlubu({ s, o, st, fs, children }: { s: StanGry; o: OsobaPlanszy; st: StylPlansz; fs: number; children: ReactNode }) {
  const k = s.kluby[o.klubId]; const [b1, b2] = barwyKlubu(k?.nazwa ?? "");
  return (
    <View style={{ flexDirection: "row", borderRadius: 5, overflow: "hidden", backgroundColor: rgba(st.tlo, 0.96) }}>
      {/* herb sam, bez tła (HerbTV); barwy klubu — cienki pasek obok */}
      <View style={{ width: fs * 3.2, alignItems: "center", justifyContent: "center", paddingVertical: 6 }}>
        {k && <HerbTV klub={k} rozmiar={Math.round(fs * 2.2)} />}
      </View>
      <View style={{ width: 3, marginVertical: 6, borderRadius: 2, backgroundColor: b1 === st.tlo ? b2 : b1 }} />
      <View style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 5, gap: 2 }}>{children}</View>
    </View>);
}
/** Krzyż medyczny (wektorowo z prostokątów — ostry w każdej skali). */
const Krzyz = ({ r, kolor }: { r: number; kolor: string }) => (
  <View style={{ width: r, height: r }}>
    <View style={{ position: "absolute", left: r * 0.36, top: 0, width: r * 0.28, height: r, backgroundColor: kolor, borderRadius: 1 }} />
    <View style={{ position: "absolute", top: r * 0.36, left: 0, height: r * 0.28, width: r, backgroundColor: kolor, borderRadius: 1 }} />
  </View>);

export function PlanszaKontuzjiTV({ s, st, osoba, min, opis, szer, prosta, czas = 5000, onKoniec = () => {}, zamroz }: { s: StanGry; st: StylPlansz; osoba: OsobaPlanszy; min: string; opis?: string; szer: number; prosta?: boolean; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  const W = Math.min(szer - 16, prosta ? 340 : 380); const fs = Math.max(11, Math.min(15, W / 26));
  if (prosta) return (
    <Cykl czas={czas} onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: rgba("#000000", 0.74), borderLeftWidth: 4, borderLeftColor: "#e63946", borderRadius: 2, maxWidth: W }}>
        <Krzyz r={fs * 0.8} kolor="#ffffff" />
        <Text style={tekstTV(st.p, { color: "#fff", fontSize: fs * 0.9 })} numberOfLines={1}>{min}  {osoba.nr ?? ""} {osoba.nazwisko.toUpperCase()} · KONTUZJA</Text>
      </View>
    </Cykl>);
  return (
    <Cykl czas={czas} onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ width: W }}>
        <KartaKlubu s={s} o={osoba} st={st} fs={fs}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <View style={{ backgroundColor: "#e63946", borderRadius: 3, padding: 2 }}><Krzyz r={fs * 0.72} kolor="#ffffff" /></View>
            <Text style={tekstTV(st.p, { color: st.akcent, fontSize: fs * 0.82, flex: 1 })}>KONTUZJA</Text>
            <Text style={tekstTV(st.p, { color: rgba("#ffffff", 0.85), fontSize: fs * 0.9 })}>{min}</Text>
          </View>
          <Wiersz st={st} o={osoba} fs={fs} />
          {opis ? <Text style={tekstTV(st.p, { color: rgba("#ffffff", 0.72), fontSize: fs * 0.72, fontWeight: "600" })} numberOfLines={1}>{opis}</Text> : null}
        </KartaKlubu>
      </View>
    </Cykl>);
}

export function OstrzezenieKartkiTV({ st, osoba, tekst, szer = 390, czas = 3600, onKoniec = () => {}, zamroz }: { st: StylPlansz; osoba: OsobaPlanszy; tekst: string; szer?: number; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  return (
    <Cykl czas={czas} onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ alignSelf: "flex-start", maxWidth: szer - 16, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 3, backgroundColor: rgba(st.tlo, 0.95), borderWidth: 1, borderColor: rgba("#ffd400", 0.7) }}>
        <View style={{ width: 9, height: 12, borderRadius: 1.5, backgroundColor: "#ffd400" }} />
        <Text style={tekstTV(st.p, { color: st.tekst, fontSize: 11.5, flexShrink: 1 })} numberOfLines={1}>{osoba.nazwisko.toUpperCase()}</Text>
        <Text style={tekstTV(st.p, { color: "#ffd400", fontSize: 10.5, flexShrink: 0 })} numberOfLines={1}>{szer < 340 ? "2. ŻÓŁTA = CZERWONA" : tekst}</Text>
      </View>
    </Cykl>);
}

export function BelkaStrzaluTV({ s, st, osoba, strzaly, celne, gole, szer, czas = 4200, onKoniec = () => {}, zamroz }: { s: StanGry; st: StylPlansz; osoba: OsobaPlanszy; strzaly: number; celne: number; gole: number; szer: number; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  const W = Math.min(szer - 16, 380); const fs = Math.max(11, Math.min(15, W / 26));
  const pole = (etyk: string, war: number) => (
    <View style={{ alignItems: "center", minWidth: fs * 3.4 }}>
      <Text style={tekstTV(st.p, { color: st.tekst, fontSize: fs * 1.25 })}>{war}</Text>
      <Text style={tekstTV(st.p, { color: rgba("#ffffff", 0.7), fontSize: fs * 0.62 })}>{etyk}</Text>
    </View>);
  return (
    <Cykl czas={czas} onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ width: W }}>
        <KartaKlubu s={s} o={osoba} st={st} fs={fs}>
          <Wiersz st={st} o={osoba} fs={fs} maxZn={20} />
          <View style={{ flexDirection: "row", gap: 4, marginTop: 2 }}>{pole("STRZAŁY", strzaly)}{pole("CELNE", celne)}{pole("GOLE", gole)}</View>
        </KartaKlubu>
      </View>
    </Cykl>);
}

export function ZawodnikMeczuPlanszaTV({ s, st, osoba, ocena, gole, asysty, szer, czas = 6000, onKoniec = () => {}, zamroz }: { s: StanGry; st: StylPlansz; osoba: OsobaPlanszy; ocena: string; gole: number; asysty: number; szer: number; czas?: number; onKoniec?: () => void; zamroz?: boolean }) {
  const k = s.kluby[osoba.klubId];
  const W = Math.min(szer - 24, 440); const fs = Math.max(12, Math.min(17, W / 24));
  const dop = [gole ? `${gole} ${gole === 1 ? "gol" : gole < 5 ? "gole" : "goli"}` : "", asysty ? `${asysty} ${asysty === 1 ? "asysta" : asysty < 5 ? "asysty" : "asyst"}` : ""].filter(Boolean).join(" · ");
  return (
    <Cykl czas={czas} od="skala" onKoniec={onKoniec} zamroz={zamroz}>
      <View style={{ width: W, borderRadius: 8, overflow: "hidden", backgroundColor: rgba(st.tlo, 0.97), alignSelf: "center" }}>
        <View style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: st.akcent }}>
          <Text style={tekstTV(st.p, { color: napisNaTle(st.akcent), fontSize: fs * 0.82, textAlign: "center", letterSpacing: 1.4 })}>ZAWODNIK MECZU</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10 }}>
          <View style={{ width: fs * 4, height: fs * 4, alignItems: "center", justifyContent: "center" }}>
            {k ? <HerbTV klub={k} rozmiar={Math.round(fs * 3.6)} /> : null}
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <NapisDopasowany style={tekstTV(st.p, { color: rgba("#ffffff", 0.78), fontSize: fs * 0.78 })}>{nazwaWyswietlana(k?.nazwa) ?? ""}</NapisDopasowany>
            <NapisDopasowany style={tekstTV(st.p, { color: st.tekst, fontSize: fs * 1.25 })}>{`${osoba.nr != null ? `${osoba.nr}  ` : ""}${nazwiskoNaPlansze(osoba.imie, osoba.nazwisko.toUpperCase(), 20)}`}</NapisDopasowany>
            {dop ? <Text style={tekstTV(st.p, { color: st.akcent, fontSize: fs * 0.8 })}>{dop}</Text> : null}
          </View>
          <View style={{ alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, backgroundColor: st.wynikTlo }}>
            <Text style={tekstTV(st.p, { color: st.wynikTekst, fontSize: fs * 1.45 })}>{ocena}</Text>
            <Text style={tekstTV(st.p, { color: st.wynikTekst, fontSize: fs * 0.55, opacity: 0.8 })}>OCENA</Text>
          </View>
        </View>
      </View>
    </Cykl>);
}

/** Plansza zdarzenia (GOL!, RZUT KARNY, SPALONY, RZUT ROŻNY…) — układ jak Gra B N8 (własny projekt, barwy rozgrywek, bez cudzych logo):
 *  pas na PEŁNĄ szerokość przy DOLNEJ krawędzi (bezpieczne marginesy: wcięcie ekranu w poziomie, pasek domowy), w nim powtarzany,
 *  przewijany napis; przy golu — karta strzelca (~45% kadru) po lewej: popiersie 3D (koszulka tylko U18 / do renderu), nazwisko, nachodząca na pas,
 *  i plakietka klubu (herb bez tła, nazwa) tuż nad pasem. Wjazd od prawej 0,3 s, przytrzymanie, wyjazd w lewo 0,3 s (jedna oś
 *  czasu `t`). Wszystkie wymiary liczone z W×H z ograniczeniami — nic nie wychodzi poza ekran (SE2, XR, Pro Max, pion i poziom). */
export function PlanszaZdarzeniaTV({ s, m, o, st, zdarzenie, podpis, osoba, min, wynik, W, H, onKoniec = () => {}, zamroz }: { s?: StanGry; /** mecz — komplet i protokół dla koszulki zawodnika */ m?: Pick<MeczLive, "dom" | "gosc" | "moja">; o: OprawaRozgrywek; st: StylPlansz; zdarzenie: ZdarzeniePlanszy; podpis?: string; osoba?: OsobaPlanszy; min?: string; wynik?: [number, number]; W: number; H: number; onKoniec?: () => void; zamroz?: number }) {
  const [wj, stoi, wyj] = czasyPlanszyZdarzenia(zdarzenie); const T = wj + stoi + wyj;
  const t = useRef(new Animated.Value(zamroz ?? 0)).current;
  useEffect(() => {
    if (zamroz != null) return;
    const an = Animated.timing(t, { toValue: 1, duration: T, easing: Easing.linear, useNativeDriver: NATYWNIE });
    an.start(({ finished }) => { if (finished) onKoniec(); }); return () => an.stop();
  }, []);
  const gol = zdarzenie === "gol", napis = NAPISY_ZDARZEN[zdarzenie];
  const fr = (ms: number) => Math.min(1, Math.max(0, ms / T));
  // bezpieczne krawędzie: poziomo — wcięcie (Dynamic Island / notch ~44 pt), pionowo — pasek domowy; min. 3% ekranu
  const poziomo = W > H, mX = Math.round(Math.max(poziomo ? 44 : 12, W * 0.03)), mY = Math.round(Math.max(poziomo ? 10 : 24, H * 0.035));
  const hb = Math.round(Math.max(40, Math.min(H * (gol ? 0.14 : 0.12), 112))); // wysokość pasa
  const fs = Math.round(hb * 0.58), sk = hb * 0.35; // napis i skos krawędzi pasa
  const jestKarta = !!(gol && osoba && s && m);
  const yPas = Math.round(H - mY - hb - H * 0.05); // górna krawędź pasa: ok. 6% nad dolną krawędzią, pod pasem widać grę (N8)
  const ch = Math.round(Math.min(H * 0.46, yPas + hb * 0.6 - 64)), cw = Math.round(Math.max(64, Math.min(ch / 1.3, W * 0.26))); // karta ~46% kadru (N8)
  const yKarta = Math.max(64, yPas + hb * 0.6 - ch); // karta zachodzi na pas, pod belką wyniku, zawsze w ekranie
  const k = osoba && s ? s.kluby[osoba.klubId] : undefined;
  // oś czasu: pas wjeżdża od prawej i zjeżdża w lewo; karta i plakietka wchodzą chwilę po pasie
  const a1 = fr(wj), b0 = fr(T - wyj);
  const pasX = t.interpolate({ inputRange: [0, a1 * 0.7, a1, b0, b0 + (1 - b0) * 0.5, 1], outputRange: [W + sk, W * 0.04, 0, 0, -W * 0.06, -(W + sk * 2)] });
  const kartaOp = t.interpolate({ inputRange: [0, fr(wj * 0.6), fr(wj + 90), b0, 1], outputRange: [0, 0, 1, 1, 0] });
  const kartaY = t.interpolate({ inputRange: [0, fr(wj * 0.6), fr(wj + 120), 1], outputRange: [ch * 0.25, ch * 0.25, 0, 0] });
  const przewin = t.interpolate({ inputRange: [0, 1], outputRange: [0, -(fs * 3.2)] }); // napis płynie w lewo przez cały czas
  const skala = t.interpolate({ inputRange: [0, fr(wj), fr(wj + 160), 1], outputRange: [1.12, 1.12, 1, 1] }); // „uderzenie” napisu
  const ile = Math.ceil(W / (fs * 3.2)) + 3;
  const tekstPasa = napisNaTle(st.tlo);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden" }}>
      {/* pas na pełną szerokość przy dolnej krawędzi */}
      <Animated.View style={{ position: "absolute", left: -sk, top: yPas, width: W + sk * 2, height: hb, transform: [{ translateX: pasX }], overflow: "hidden" }}>
        <Svg width={W + sk * 2} height={hb} style={{ position: "absolute" }}>
          <Defs>
            <LinearGradient id="pzt" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={st.tlo2} /><Stop offset="0.6" stopColor={st.tlo} /><Stop offset="1" stopColor={st.tlo} /></LinearGradient>
          </Defs>
          <Path d={`M${sk} 0 L${W + sk * 2} 0 L${W + sk} ${hb} L0 ${hb} Z`} fill="url(#pzt)" />
          {/* skośne kliny w jaśniejszym odcieniu barwy rozgrywek (własny wzór; N8 — skośne pasy w tle pasa) */}
          {Array.from({ length: Math.ceil((W + sk * 2) / (hb * 2.2)) + 1 }, (_, i) => { const x0 = i * hb * 2.2; return <Path key={i} d={`M${x0 + hb * 0.5} 0 L${x0 + hb * 1.5} 0 L${x0 + hb * 0.9} ${hb} L${x0 - hb * 0.1} ${hb} Z`} fill={st.tlo2} opacity={0.55} />; })}
          {Array.from({ length: Math.ceil((W + sk * 2) / (hb * 2.2)) + 1 }, (_, i) => { const x0 = i * hb * 2.2 + hb * 1.5; return <Path key={`c${i}`} d={`M${x0 + hb * 0.2} 0 L${x0 + hb * 0.42} 0 L${x0 - hb * 0.18} ${hb} L${x0 - hb * 0.4} ${hb} Z`} fill="#ffffff" opacity={0.1} />; })}
          <Path d={`M${sk} 0 L${W + sk * 2} 0 L${W + sk * 2} ${hb * 0.06} L${sk - hb * 0.02} ${hb * 0.06} Z`} fill={st.akcent} />
        </Svg>
        <Animated.View style={{ position: "absolute", top: 0, bottom: 0, left: sk + (jestKarta ? mX + cw + hb * 0.2 : mX), flexDirection: "row", alignItems: "center", transform: [{ translateX: przewin }, { scale: skala }] }}>
          {Array.from({ length: ile }, (_, i) => <Text key={i} style={tekstTV(st.p, { color: i === 0 ? tekstPasa : tekstPasa, opacity: i === 0 ? 1 : 0.9, fontSize: fs, fontStyle: "italic", letterSpacing: gol ? 3 : 2, marginRight: fs * 0.9 })} numberOfLines={1}>{napis}</Text>)}
        </Animated.View>
      </Animated.View>
      {/* podpis (np. „PO ANALIZIE VAR”) — nad pasem z prawej, w ekranie */}
      {/* podpis (nazwa rozgrywek / „PO ANALIZIE VAR”) — nad pasem z prawej, tylko w wolnym miejscu (nie wchodzi na plakietkę klubu;
          przy karcie na wąskim ekranie — pominięty, nazwa rozgrywek jest na belce wyniku) */}
      {podpis && !(jestKarta && W < 760) ? <Animated.View style={{ position: "absolute", right: mX, top: yPas - hb * 0.42, opacity: kartaOp, maxWidth: jestKarta ? W * 0.34 : W - 2 * mX }}>
        <Text style={tekstTV(st.p, { color: st.tekst, fontSize: Math.round(hb * 0.22), letterSpacing: 1.2, backgroundColor: st.tlo, paddingHorizontal: hb * 0.15, paddingVertical: hb * 0.04 })} numberOfLines={1} ellipsizeMode="tail">{podpis.toUpperCase()}</Text>
      </Animated.View> : null}
      {jestKarta ? (<>
        {/* karta strzelca: plecy jego koszulki z meczu, nazwisko */}
        <Animated.View style={{ position: "absolute", left: mX, top: yKarta, width: cw, height: ch, opacity: kartaOp, transform: [{ translateY: kartaY }] }}>
          <View style={{ flex: 1, backgroundColor: st.tlo2, borderColor: st.akcent, borderWidth: Math.max(1, cw * 0.025), borderRadius: cw * 0.06, borderBottomLeftRadius: cw * 0.22, borderBottomRightRadius: cw * 0.22, overflow: "hidden", alignItems: "center", justifyContent: "flex-end", paddingBottom: ch * 0.08 }}>
            {min ? <Text style={tekstTV(st.p, { position: "absolute", top: ch * 0.03, right: cw * 0.08, color: st.akcent, fontSize: Math.round(cw * 0.11) })}>{min}</Text> : null}
            {/* decyzja gracza 23.12 (zastępuje 22.12): TWARZ — popiersie 3D w stroju, wycięte na tle karty (jak N8), dla każdego, także
                prawdziwych zawodników (ta sama twarz co w całej grze); plecy prawdziwej koszulki z meczu — tylko dla niepełnoletnich
                i dopóki portret się nie wyrenderuje (albo brak WebGL) */}
            {(() => { const koszulka = <KoszulkaZawodnikaTV s={s!} m={m!} osoba={osoba!} szer={Math.round(cw * 0.86)} uefa={o.rodzaj === "uefa" || o.rodzaj === "reprezentacja"} />;
              const zw = s!.zawodnicy[osoba!.id];
              return zw && (zw.wiek ?? 0) >= 18 ? <View style={{ position: "absolute", left: 0, right: 0, top: ch * 0.78 - Math.round(Math.min(cw * 0.98, ch * 0.7)), alignItems: "center" }}><TwarzZawodnika s={s!} z={zw} rozmiar={Math.round(Math.min(cw * 0.98, ch * 0.7))} popiersie zastepczy={<View style={{ marginTop: ch * 0.08 }}>{koszulka}</View>} /></View> : koszulka; })()}
            {/* dolne ~22% karty: ciemny pasek w barwie karty, na nim nazwisko (jak N8) — czytelne na każdym stroju; popiersie kończy się nad nim */}
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: ch * 0.22, backgroundColor: st.tlo, alignItems: "center", justifyContent: "center", borderTopWidth: Math.max(1, cw * 0.015), borderTopColor: st.akcent }}>
              <Text style={tekstTV(st.p, { color: st.tekst, fontSize: Math.round(Math.min(cw * 0.18, (cw * 1.2) / Math.max(4, osoba!.nazwisko.length))), maxWidth: cw * 0.94, textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 4 })} numberOfLines={1} adjustsFontSizeToFit>{osoba!.nazwisko.toUpperCase()}</Text>
            </View>
          </View>
        </Animated.View>
        {/* plakietka klubu tuż nad pasem: herb bez tła i nazwa */}
        {k ? <Animated.View style={{ position: "absolute", left: mX + cw + hb * 0.12, top: yPas - hb * 0.5, height: hb * 0.44, maxWidth: W - (mX + cw + hb * 0.12) - mX, opacity: kartaOp, flexDirection: "row", alignItems: "center", backgroundColor: "#ffffff", paddingHorizontal: hb * 0.14, gap: hb * 0.1 }}>
          <Text style={tekstTV(st.p, { color: "#111418", fontSize: Math.round(hb * 0.22) })} numberOfLines={1}>{nazwaWyswietlana(k.nazwa)}</Text>
          <HerbTV klub={k} rozmiar={Math.round(hb * 0.32)} />
          {wynik ? <Text style={tekstTV(st.p, { color: "#111418", fontSize: Math.round(hb * 0.22), marginLeft: hb * 0.06 })}>{wynik[0]}:{wynik[1]}</Text> : null}
        </Animated.View> : null}
      </>) : null}
    </View>);
}

// ——— warstwa ———
/** Seria rzutów karnych: kółka serii leżą pod belką wyniku (KarneTV / BelkaKadr) — napisy i ostrzeżenia schodzą niżej. */
export const TOP_PRZY_KARNYCH = 94;
// sesja 7: scena grywalna 3D (most3d) — dolne rogi i dół środka zajmuje HUD gry; prawy dół → prawy górny róg pod linią belki
const POZ_HUD = { position: "absolute", right: 8, top: 54, alignItems: "flex-end" };
const POZ: Record<Miejsce, object> = {
  gora: podBelka(54), // pod belką wyniku (góra, środek — mecz poziomy §9)
  dol: { position: "absolute", right: 8, bottom: 26, alignItems: "flex-end" }, // prawy dół (lewy dół — belki zdarzeń WarstwaOprawyTV)
  srodek: { position: "absolute", left: 0, right: 0, top: "30%", alignItems: "center" },
  ekran: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0 },
};

/** `gol` — gol odsłonięty w obrazie (MeczNaZywo: po wpadnięciu piłki w 3D, `golNapis`): zbocze → plansza „GOL!” ze strzelcem
 *  (jak Gra B N8 — karta w trakcie radości, przed powtórką; pokazywana także w czasie powtórki). */
export function WarstwaPlanszTV({ s, m, o, powt, wersja, gol }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; powt: boolean; wersja?: number; gol?: boolean }) {
  const st = useMemo(() => stylPlansz(s, m, o), [o]);
  const cisza = useTrwaPrzedmecz(); // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
  const kp: KompletPlansz = useMemo(() => kompletPlanszProfilu(st.p), [st]);
  const [rozm, setRozm] = useState({ w: 390, h: 244 });
  const kolejki = useRef<Record<Miejsce, Wpis[]>>({ gora: [], dol: [], srodek: [], ekran: [] });
  const [biezace, setBiezace] = useState<Partial<Record<Miejsce, Wpis>>>({});
  const [, odswiez] = useState(0);
  const widziane = useRef<Set<string> | null>(null);
  const dodaj = (w: Wpis) => { kolejki.current[w.miejsce].push(w); odswiez((x) => x + 1); };

  // zdarzenia z silnika (kontuzja, ostrzeżenie kartki) — każde raz; zaległe sprzed zamontowania nie wracają
  const auto = useMemo(() => {
    const out: Wpis[] = [];
    if (kp.kontuzja !== "brak") for (const u of kontuzjeTV(s, m)) out.push({ klucz: u.klucz, miejsce: "dol", czas: 5000, tresc: (st2, sz, _h, k) => <PlanszaKontuzjiTV s={s} st={st2} osoba={u.osoba} min={u.min} opis={u.opis} szer={sz} prosta={kp.kontuzja === "prosta"} onKoniec={k} /> });
    if (kp.ostrzezenieKartki !== "brak") for (const x of ostrzezeniaKartekTV(s, m)) out.push({ klucz: x.klucz, miejsce: "gora", czas: 3600, tresc: (st2, sz, _h, k) => <OstrzezenieKartkiTV st={st2} osoba={x.osoba} tekst={x.tekst} szer={sz} onKoniec={k} /> });
    return out;
  }, [wersja, m.urazy?.length, m.kartki.length]);
  if (!widziane.current) widziane.current = new Set(auto.map((w) => w.klucz));
  for (const w of auto) if (!widziane.current.has(w.klucz)) { widziane.current.add(w.klucz); kolejki.current[w.miejsce].push(w); }

  // koniec okresu z silnika: „PRZERWA” / „KONIEC MECZU” pod belką (zbocze stanu, raz)
  const okres = m.koniec ? "koniec" : wPrzerwie(m) ? "przerwa" : "gra";
  const bylOkres = useRef(okres);
  const zawodnikMeczuPokazany = useRef(false);
  useEffect(() => {
    if (okres !== bylOkres.current && okres !== "gra" && kp.napisSytuacji !== "brak") {
      const tekst = NAPISY_SYTUACJI[okres];
      dodaj({ klucz: `okres:${okres}:${m.polowa}`, miejsce: "gora", czas: 4000, tresc: (st2, _s, _h, k) => <NapisSytuacjiTV st={st2} tekst={tekst} czas={4000} onKoniec={k} /> });
    }
    // 2.1.24 (audyt próśb gracza): po końcowym gwizdku plansza „zawodnik meczu” (gotowa, nikt jej nie wołał) — wg profilu
    // oprawy (kp.zawodnikMeczu: pełny pakiet TV lub uroczystość), po napisie „KONIEC MECZU”, raz na mecz
    let t: ReturnType<typeof setTimeout> | undefined;
    if (okres === "koniec" && bylOkres.current !== "koniec" && kp.zawodnikMeczu !== "brak" && !zawodnikMeczuPokazany.current) {
      zawodnikMeczuPokazany.current = true;
      t = setTimeout(() => { const x = wpisZApi(s, m, o, st, kp, { id: 0, typ: "zawodnikMeczu", dane: {} } as never); if (x) dodaj(x); }, 4500);
    }
    bylOkres.current = okres;
    return () => { if (t) clearTimeout(t); };
  }, [okres]);

  // gol odsłonięty w obrazie — plansza zdarzenia „GOL!” z kartą strzelca (raz na gola; samobój — bez karty strzelca)
  const bylGol = useRef(!!gol), golePokazane = useRef(m.gole.length);
  useEffect(() => {
    if (gol && !bylGol.current && m.gole.length > golePokazane.current && kp.planszaZdarzenia !== "brak") {
      golePokazane.current = m.gole.length; const g = m.gole[m.gole.length - 1];
      const x = wpisZApi(s, m, o, st, kp, { id: -m.gole.length, typ: "planszaZdarzenia", dane: { zdarzenie: "gol", zawodnikId: g?.typ === "samoboj" ? undefined : g?.strzelec } } as never);
      if (x) dodaj({ ...x, mimoPowtorki: true });
    }
    bylGol.current = !!gol;
  }, [gol]);

  // API reżysera
  useEffect(() => subskrybujPlansze((w) => {
    if ("schowaj" in w) { if (!w.id) { for (const k of Object.keys(kolejki.current) as Miejsce[]) kolejki.current[k] = []; setBiezace({}); } return; }
    const x = wpisZApi(s, m, o, st, kp, w); if (x) dodaj(x);
  }), [st, kp]);

  const zajete = (mj: Miejsce) => !!biezace[mj];
  useEffect(() => {
    // podczas powtórki — tylko stinger (osobno) i plansza gola (wpis `mimoPowtorki`), reszta czeka
    const nowe: Partial<Record<Miejsce, Wpis>> = { ...biezace }; let zm = false;
    for (const mj of Object.keys(kolejki.current) as Miejsce[]) if (!zajete(mj) && kolejki.current[mj].length && (!powt || kolejki.current[mj][0].mimoPowtorki)) { nowe[mj] = kolejki.current[mj].shift()!; zm = true; }
    if (zm) setBiezace(nowe);
  });
  const koniec = (mj: Miejsce) => () => setBiezace((b) => { const n = { ...b }; delete n[mj]; return n; });
  if (cisza) return null;
  const naUklad = (e: LayoutChangeEvent) => { const { width: w, height: h } = e.nativeEvent.layout; if (Math.abs(w - rozm.w) > 2 || Math.abs(h - rozm.h) > 2) setRozm({ w, h }); };
  return (
    <View pointerEvents="none" onLayout={naUklad} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
      {(Object.keys(biezace) as Miejsce[]).map((mj) => { const w = biezace[mj]!; return (
        <View key={w.klucz} style={mj === "gora" && m.karne ? podBelka(TOP_PRZY_KARNYCH) : mj === "dol" && hudGryNadOprawa() ? POZ_HUD : POZ[mj]}>{w.tresc(st, rozm.w, rozm.h, koniec(mj))}</View>); })}
    </View>);
}

let nrApi = 0;
/** Wpis warstwy z wywołania API (null — plansza nie istnieje w tej realizacji: `kompletPlansz` = „brak”). */
export function wpisZApi(s: StanGry, m: MeczLive, o2: OprawaRozgrywek, st: StylPlansz, kp: KompletPlansz, w: WpisPlanszy): Wpis | null {
  const kl = `api:${w.typ}:${w.id}:${++nrApi}`;
  if (kp[w.typ] === "brak" && w.typ !== "przerwa" && w.typ !== "koniec") return null;
  switch (w.typ) {
    case "napisSytuacji": {
      const d = w.dane as { sytuacja?: keyof typeof NAPISY_SYTUACJI; tekst?: string };
      const tekst = d.sytuacja ? NAPISY_SYTUACJI[d.sytuacja] : (d.tekst ?? "").toUpperCase(); if (!tekst) return null;
      const czas = w.czas ?? (d.sytuacja ? czasNapisu(d.sytuacja) : 2200);
      return { klucz: kl, miejsce: "gora", czas, tresc: (st2, _s, _h, k) => <NapisSytuacjiTV st={st2} tekst={tekst} czas={czas} onKoniec={k} /> };
    }
    case "planszaZdarzenia": {
      const d = w.dane as { zdarzenie: ZdarzeniePlanszy; podpis?: string; zawodnikId?: string }; const [a1, b1, c1] = czasyPlanszyZdarzenia(d.zdarzenie);
      const os = d.zawodnikId ? osobaPlanszy(s, m, d.zawodnikId) ?? undefined : undefined;
      return { klucz: kl, miejsce: "ekran", czas: a1 + b1 + c1, tresc: (st2, sz, h, k) => <PlanszaZdarzeniaTV s={s} o={o2} st={st2} zdarzenie={d.zdarzenie} podpis={d.podpis} m={m} osoba={os} min={`${m.min}'`} wynik={d.zdarzenie === "gol" ? [m.gd, m.gg] : undefined} W={sz} H={h} onKoniec={k} /> };
    }
    case "przerwa": case "koniec": {
      const tekst = NAPISY_SYTUACJI[w.typ]; const czas = w.czas ?? 4000;
      return { klucz: kl, miejsce: "gora", czas, tresc: (st2, _s, _h, k) => <NapisSytuacjiTV st={st2} tekst={tekst} czas={czas} onKoniec={k} /> };
    }
    case "kontuzja": {
      const d = w.dane as { zawodnikId: string; min?: number }; const os = osobaPlanszy(s, m, d.zawodnikId); if (!os) return null;
      const u = (m.urazy ?? []).find((x) => x.id === d.zawodnikId);
      return { klucz: kl, miejsce: "dol", czas: w.czas ?? 5000, tresc: (st2, sz, _h, k) => <PlanszaKontuzjiTV s={s} st={st2} osoba={os} min={`${d.min ?? u?.min ?? m.min}'`} szer={sz} prosta={kp.kontuzja === "prosta"} czas={w.czas} onKoniec={k} /> };
    }
    case "ostrzezenieKartki": {
      const d = w.dane as { zawodnikId: string }; const os = osobaPlanszy(s, m, d.zawodnikId); if (!os) return null;
      return { klucz: kl, miejsce: "gora", czas: w.czas ?? 3600, tresc: (st2, sz, _h, k) => <OstrzezenieKartkiTV st={st2} osoba={os} tekst="KOLEJNA ŻÓŁTA KARTKA = CZERWONA" szer={sz} czas={w.czas} onKoniec={k} /> };
    }
    case "strzal": {
      const d = w.dane as { zawodnikId: string; strzaly: number; celne: number }; const b = belkaStrzaluTV(s, m, d.zawodnikId, d.strzaly, d.celne); if (!b) return null;
      return { klucz: kl, miejsce: "dol", czas: w.czas ?? 4200, tresc: (st2, sz, _h, k) => <BelkaStrzaluTV s={s} st={st2} osoba={b.osoba} strzaly={b.strzaly} celne={b.celne} gole={b.gole} szer={sz} czas={w.czas} onKoniec={k} /> };
    }
    case "zawodnikMeczu": {
      const d = w.dane as { zawodnikId?: string }; const z = zawodnikMeczuTV(s, m, d.zawodnikId); if (!z) return null;
      return { klucz: kl, miejsce: "srodek", czas: w.czas ?? 6000, tresc: (st2, sz, _h, k) => <ZawodnikMeczuPlanszaTV s={s} st={st2} osoba={z.osoba} ocena={z.ocena} gole={z.gole} asysty={z.asysty} szer={sz} czas={w.czas} onKoniec={k} /> };
    }
    case "wipePowtorki": {
      const d = w.dane as { napis?: string };
      return { klucz: kl, miejsce: "ekran", czas: 1000, tresc: (st2, sz, h, k) => <StingerTV o={o2} p={st2.p} W={sz} H={h} napis={d.napis ?? (st2.p.napisPowtorki ? "POWTÓRKA" : undefined)} onKoniec={k} /> };
    }
    case "statystyki": {
      const d = w.dane as { etap: "przerwa" | "koniec" };
      const sts = statystykiTV(s, m, st.p, d.etap); if (!sts) return null;
      return { klucz: kl, miejsce: "srodek", czas: w.czas ?? 8000, tresc: (st2, sz, _h, k) => <Cykl czas={w.czas ?? 8000} od="skala" onKoniec={k}><StatystykiTVKarta s={s} m={m} o={o2} p={st2.p} st={sts} szer={sz - 24} /></Cykl> };
    }
    default: return null;
  }
}
