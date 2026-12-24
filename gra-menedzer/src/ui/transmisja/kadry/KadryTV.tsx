// Grafika transmisji TV meczów REPREZENTACJI w skórce turnieju (./skorki.ts): belka wyniku, sekwencja otwarcia (logo turnieju →
// zapowiedź → hymny → skład gospodarzy → skład gości → sędziowie), plansza składu (nagłówek w barwach kraju z flagą i herbem
// federacji, lista nr — imię i nazwisko z „C” w kółku albo (BR)/(K), występy i gole w kadrze, boisko z ustawieniem i koszulkami
// z numerami, selekcjoner, logo turnieju), hymny, stinger powtórki, VAR, pasy gola/kartki/zmiany/doliczonego czasu, statystyki,
// seria rzutów karnych. Wspólne klocki (koszulka, murawa, kaskada, krój) — src/ui/realizm/oprawaTV/wspolne.tsx (oprawa TV
// krajowa i klubowa); dane meczu — engine/realizmMeczu/oprawaTV. Animacje tylko transform/opacity (wjazd/wipe — konwencja TV).
// Logo turniejów — z generatora logo edycji (engine/naszywkiReprezentacji); znak nadawcy — WYGENEROWANY (nigdy logo prawdziwej stacji).
import { POZ_BELKI_TV, podBelka } from "../ukladTV"; // mecz poziomy: belka na górze pośrodku (§9)
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Image, Platform, Pressable, Text, View, useWindowDimensions, type TextStyle, type ViewStyle } from "react-native";
import Svg, { Circle, G, Path, Polygon, Rect } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import type { MeczLive } from "../../../engine/meczNaZywo";
import { przerwa } from "../../../engine/meczNaZywo";
import type { StanGry } from "../../../engine/types";
import { miesz, napisNa, rgba, type OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { planszaSedziowTV, statystykiTV, zdarzeniaTV, type GrafikaZdarzenia, type ProfilOprawyTV, type ZawodnikPlanszy } from "../../../engine/realizmMeczu/oprawaTV";
import { kodKraju, nazwaRz } from "../../../engine/generatorSwiataReprezentacji/kraje";
import { flagaSvg, reprezentacjaZTeraz } from "../../../engine/reprezentacjeZagraniczne";
import { BARWY_FLAG } from "../../../engine/naszywkiReprezentacji/barwyFlag";
import { KolkoKapitana, KoszulkaWektor, MurawaTV, ZnakRealizatora, kaskada, nazwiskoNaPlansze, tekstTV, useOs, NATYWNIE, NapisDopasowany } from "../../realizm/oprawaTV/wspolne";
import { TablicaSedziegoTV } from "../../realizm/oprawaTV/ElementyTV";
import { LogoEdycji } from "../../reprezentacje/NaszywkiMeczuR";
import { EmblematFederacji } from "../../reprezentacje/EmblematFederacji";
import { CZCIONKA } from "../../styl";
import { ETAP_VAR, hymnyMeczu, krajTV, planszeKadr, profilKadr, seriaKarnych, skorkaMeczu, wczytajCapsy, zapowiedzMeczu, type Capsy, type HymnTV, type KrajTV, type PlanszaKadr, type StrzalKarny } from "./dane";
import { rozbierzKlucz, type SkorkaKadr } from "./skorki";

// ——— klocki ———
/** Styl tekstu skórki (krój rodziny, rozstaw, wersaliki). */
export function tk(sk: SkorkaKadr, extra: TextStyle = {}): TextStyle {
  return tekstTV({ krój: sk.kroj }, { letterSpacing: sk.rozstaw, ...(sk.wersaliki ? { textTransform: "uppercase" } : {}), ...extra });
}
const plotno = (k: TextStyle): TextStyle => ({ ...k, textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } });

/** Flaga kraju: plik flagi świata meczu (wektor) albo pasy barw flagi. */
export function FlagaTV({ kraj, wys, promien = 2, okragla }: { kraj: Pick<KrajTV, "kod" | "barwy" | "flagaUri">; wys: number; promien?: number; okragla?: boolean }) {
  const szer = okragla ? wys : Math.round(wys * 1.5);
  const ramka: ViewStyle = { width: szer, height: wys, borderRadius: okragla ? wys / 2 : promien, overflow: "hidden", borderWidth: 0.5, borderColor: "rgba(255,255,255,0.35)" };
  const xml = useMemo(() => { const u = kraj.flagaUri; if (!u || !NATYWNIE) return null; const i = u.indexOf(","); try { return decodeURIComponent(u.slice(i + 1)); } catch { return null; } }, [kraj.flagaUri]);
  if (kraj.flagaUri && !NATYWNIE) return <View style={ramka}><Image source={{ uri: kraj.flagaUri }} style={{ width: okragla ? szer * 1.5 : szer, height: wys, marginLeft: okragla ? -szer * 0.25 : 0 }} resizeMode="cover" /></View>;
  if (xml) return <View style={ramka}><SvgXml xml={xml} width={okragla ? szer * 1.5 : szer} height={wys} preserveAspectRatio="xMidYMid slice" /></View>;
  const b = kraj.barwy.length ? kraj.barwy : ["#2b3140", "#ffffff"];
  return <View style={[ramka, { flexDirection: "column" }]}>{b.slice(0, 3).map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}</View>;
}

/** Flaga kraju sędziego: wektor flagi ze świata reprezentacji (ładowany leniwie), do czasu wczytania — pasy barw flagi. */
const FLAGI_SEDZIOW = new Map<string, string | null>();
function FlagaKrajuTV({ kod, wys }: { kod: string; wys: number }) {
  const [uri, setUri] = useState<string | null | undefined>(FLAGI_SEDZIOW.get(kod));
  useEffect(() => {
    if (uri !== undefined) return; let zyje = true;
    flagaSvg(nazwaRz(kod), kod).then((x) => { const u = x ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(x)}` : null; FLAGI_SEDZIOW.set(kod, u); if (zyje) setUri(u); }, () => { FLAGI_SEDZIOW.set(kod, null); });
    return () => { zyje = false; };
  }, [kod]);
  return <FlagaTV kraj={{ kod, barwy: BARWY_FLAG[kod] ?? [], flagaUri: uri ?? undefined }} wys={wys} />;
}

/** Herb federacji (prawdziwy plik albo rysunek gry wg opisu). */
function HerbFederacji({ kraj, wys }: { kraj: KrajTV; wys: number }) {
  const em = useMemo(() => reprezentacjaZTeraz(nazwaRz(kraj.kod))?.emblemat, [kraj.kod]);
  return <EmblematFederacji emblemat={em} kod={kraj.kod} barwy={[kraj.barwy[0] ?? "#2b3140", kraj.barwy[1] ?? "#ffffff"]} rozmiar={Math.round(wys / 1.2)} />;
}

/** Logo edycji turnieju (wektor bez tła z generatora logo edycji). */
function LogoTurnieju({ o, wys }: { o: OprawaRozgrywek; wys: number }) {
  return o.logoObraz ? <LogoEdycji o={o.logoObraz} wys={wys} /> : null;
}

/** Ozdoba w stylu marki turnieju (statyczna, za treścią planszy). */
export function OzdobaKadr({ sk, szer, wys, slabo }: { sk: SkorkaKadr; szer: number; wys: number; /** plansza z treścią (lista, statystyki): motyw przygaszony, nie zasłania tekstu */ slabo?: boolean }) {
  const oz = sk.paleta.ozdoby.length ? sk.paleta.ozdoby : [sk.paleta.akcent];
  const k = (i: number) => oz[i % oz.length];
  let el: ReactNode = null;
  switch (sk.motyw) {
    case "ksztalty26": { // kształty marki (koła, ćwiartki, prostokąty) w czterech barwach — po animacji grafika w większości czarna
      const r = Math.min(szer, wys) * 0.16;
      el = <G opacity={0.9}>
        <Circle cx={szer - r * 0.6} cy={r * 0.5} r={r * 0.7} fill={k(0)} />
        <Path d={`M${szer} ${wys} h${-r * 1.6} a${r * 1.6} ${r * 1.6} 0 0 1 ${r * 1.6} ${-r * 1.6} Z`} fill={k(1)} />
        <Rect x={szer - r * 2.3} y={wys - r * 0.9} width={r * 0.7} height={r * 0.9} fill={k(2)} />
        <Path d={`M0 ${wys} v${-r * 1.1} a${r * 1.1} ${r * 1.1} 0 0 1 ${r * 1.1} ${r * 1.1} Z`} fill={k(3)} />
      </G>; break;
    }
    case "segmenty": { // pierścień segmentów w barwach gospodarzy (trofeum w kolorze)
      const cx = szer - Math.min(szer, wys) * 0.12, cy = wys * 0.5, R = Math.min(szer, wys) * 0.42, n = 12;
      el = <G opacity={0.22}>{Array.from({ length: n }, (_, i) => { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.86) / n) * Math.PI * 2;
        const p = (a: number, r: number) => `${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}`;
        return <Path key={i} d={`M${p(a0, R * 0.62)} L${p(a0, R)} A${R} ${R} 0 0 1 ${p(a1, R)} L${p(a1, R * 0.62)} A${R * 0.62} ${R * 0.62} 0 0 0 ${p(a0, R * 0.62)} Z`} fill={k(i)} />; })}</G>; break;
    }
    case "pasyFlag": el = <G>{oz.map((c, i) => <Rect key={i} x={0} y={wys - 6 + 0} width={szer} height={0} fill={c} />)}{oz.map((c, i) => <Rect key={`p${i}`} x={(i * szer) / oz.length} y={wys - 5} width={szer / oz.length} height={5} fill={c} />)}</G>; break;
    case "mozaika": { // gwiazdy ośmioramienne (mozaika zellige)
      const a = Math.max(14, Math.min(szer, wys) * 0.09);
      el = <G opacity={0.16}>{Array.from({ length: 12 }, (_, i) => { const x = szer - a * (1 + (i % 4) * 1.6), y = a * (1 + Math.floor(i / 4) * 1.6);
        return <G key={i}><Rect x={x - a / 2} y={y - a / 2} width={a} height={a} fill={k(i)} /><Rect x={x - a / 2} y={y - a / 2} width={a} height={a} fill={k(i + 1)} transform={`rotate(45 ${x} ${y})`} /></G>; })}</G>; break;
    }
    case "trofeum": { // sylwetka logo-trofeum na środku (motyw Złotego Pucharu)
      const cx = szer - wys * 0.35, h = wys * 0.8, w = h * 0.5, y0 = wys * 0.1;
      el = <G opacity={0.14}><Path d={`M${cx - w / 2} ${y0} h${w} q0 ${h * 0.45} ${-w * 0.28} ${h * 0.55} v${h * 0.22} h${w * 0.2} v${h * 0.13} h${-w * 0.84} v${-h * 0.13} h${w * 0.2} v${-h * 0.22} q${-w * 0.28} ${-h * 0.1} ${-w * 0.28} ${-h * 0.55} Z`} fill={k(0)} /></G>; break;
    }
    case "wznoszace": el = <G opacity={0.2}>{[0, 1, 2].map((i) => <Polygon key={i} points={`${szer - 30 - i * 34},${wys} ${szer - 10 - i * 34},${wys} ${szer + 30 - i * 34},${wys * 0.2} ${szer + 10 - i * 34},${wys * 0.2}`} fill={k(i)} />)}</G>; break;
    case "fala": el = <G opacity={0.18}>{[0, 1, 2].map((i) => <Path key={i} d={`M0 ${wys * (0.72 + i * 0.09)} C${szer * 0.3} ${wys * (0.6 + i * 0.09)} ${szer * 0.6} ${wys * (0.86 + i * 0.09)} ${szer} ${wys * (0.7 + i * 0.09)}`} stroke={k(i)} strokeWidth={3} fill="none" />)}</G>; break;
    default: el = null;
  }
  if (!el) return null;
  return <Svg pointerEvents="none" width={szer} height={wys} style={{ position: "absolute", left: 0, top: 0, opacity: slabo ? 0.3 : 1 }}>{el}</Svg>;
}

/** Sekundy zegara między krokami symulacji (MM:SS jak w TV): interpolacja z czasu trwania poprzedniej minuty. */
export function useSekundy(min: number, biegnie: boolean): number {
  const [, setT] = useState(0); const ref = useRef({ min, t0: Date.now(), dl: 1500 });
  if (ref.current.min !== min) { const now = Date.now(); const d = now - ref.current.t0; ref.current = { min, t0: now, dl: Math.max(200, Math.min(20000, d)) }; }
  useEffect(() => { if (!biegnie) return; const id = setInterval(() => setT((x) => x + 1), 250); return () => clearInterval(id); }, [biegnie]);
  const r = ref.current; return biegnie ? Math.min(59, Math.floor(((Date.now() - r.t0) / r.dl) * 60)) : 0;
}

/** Zegar MM:SS jak w TV (po 45:00 i 90:00 biegnie dalej, doliczony czas — osobne pole „+N”). */
export const zegarTV = (min: number, sek: number) => `${String(min).padStart(2, "0")}:${String(Math.max(0, Math.min(59, Math.floor(sek)))).padStart(2, "0")}`;

// ——— belka wyniku ———
const Kartki = ({ n }: { n: number }) => n > 0 ? <View style={{ flexDirection: "row", gap: 1.5, marginHorizontal: 2 }}>{Array.from({ length: Math.min(3, n) }, (_, i) => <View key={i} style={{ width: 5, height: 8, borderRadius: 1, backgroundColor: "#e3191e" }} />)}</View> : null;

/** Belka wyniku meczu kadr w skórce turnieju (lewy górny róg obrazu). */
export function BelkaKadr({ s, m, o, wynik, sk: sk0, sekundy }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; wynik?: [number, number]; sk?: SkorkaKadr; sekundy?: number }) {
  const sk = useMemo(() => sk0 ?? skorkaMeczu(s, m, o), [sk0, o.klucz]);
  const [kd, kg] = useMemo(() => [krajTV(s, m.dom.klubId), krajTV(s, m.gosc.klubId)], [m.dom.klubId, m.gosc.klubId]);
  const kit = useMemo(() => { try { const p = planszeKadr(s, m, o, profilKadr(o, sk)); return [p[0].kit.pole.baza, p[1].kit.pole.baza]; } catch { return [kd.barwy[0], kg.barwy[0]]; } }, []);
  const biegnie = !m.koniec && !przerwa(m) && !m.karne;
  const sek = useSekundy(m.min, biegnie && sekundy == null);
  const [gd, gg] = wynik ?? [m.gd, m.gg];
  const P = sk.paleta; const B = sk.belka; const h = 26;
  const czerw = (id: string) => m.kartki.filter((k) => k.klubId === id && k.typ === "czerwona").length;
  const pol = m.polowa; const z = { glowny: zegarTV(m.min, sekundy ?? sek) };
  const dolN = pol <= 2 && m.dolUst?.[pol - 1] && m.min >= (pol === 1 ? 45 : 90) ? m.dolicz[pol - 1] : 0;
  const dolTxt = dolN > 0 ? (B.dolicz === "min" ? `+${dolN} MIN` : `+${dolN}`) : "";
  const zegar = m.karne ? "KARNE" : m.koniec ? "KONIEC" : przerwa(m) ? "PRZERWA" : z.glowny;
  const dogr = pol >= 3 && !m.karne;
  const Wsk = ({ kol }: { kol: string }) => B.wskaznik === "kropka"
    ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: kol, borderWidth: 1, borderColor: rgba("#ffffff", 0.6), marginHorizontal: 4 }} />
    : <View style={{ width: 4, height: h - 8, backgroundColor: kol, marginHorizontal: 4, borderRadius: 1 }} />;
  const Kod = ({ k, kol, lewa, id }: { k: KrajTV; kol: string; lewa: boolean; id: string }) => (
    <View style={{ flexDirection: lewa ? "row" : "row-reverse", alignItems: "center", paddingHorizontal: 5 }}>
      {B.flagi && <FlagaTV kraj={k} wys={h * 0.52} okragla={B.ksztalt === "pigulka"} />}
      <Wsk kol={kol} />
      <Text style={tk(sk, { color: P.tekst, fontSize: 13.5 })}>{k.kod}</Text>
      <Kartki n={czerw(id)} />
    </View>);
  const Wynik = ({ v }: { v: number }) => <View style={{ minWidth: 20, height: h, alignItems: "center", justifyContent: "center", paddingHorizontal: 3 }}><Text style={tk(sk, { color: P.tekst, fontSize: 16, fontWeight: "900" })}>{v}</Text></View>;
  const logo = o.logoObraz && B.logo !== "brak" ? <View style={{ height: h, paddingHorizontal: 5, justifyContent: "center", backgroundColor: B.logo === "lewo" ? P.tlo2 : "transparent" }}><LogoTurnieju o={o} wys={h - 6} /></View> : null;
  const tloBelki: ViewStyle = { flexDirection: "row", alignItems: "center", height: h, backgroundColor: P.tlo, borderRadius: B.ksztalt === "pigulka" ? h / 2 : B.promien, overflow: "hidden",
    ...(B.ksztalt === "skos" ? { borderTopRightRadius: 0, borderBottomLeftRadius: 0 } : {}) };
  const srodekPola = B.ksztalt === "pigulka" || B.ksztalt === "blok";
  const glowna = (
    <View style={tloBelki}>
      {!srodekPola && logo}
      <Kod k={kd} kol={kit[0]} lewa id={m.dom.klubId} />
      {srodekPola ? <>
        <Wynik v={gd} />
        <View style={{ height: h, minWidth: 28, alignItems: "center", justifyContent: "center", backgroundColor: B.ksztalt === "blok" ? P.akcent : "transparent", paddingHorizontal: 4 }}>{o.logoObraz ? <LogoTurnieju o={o} wys={h - 5} /> : <Text style={tk(sk, { color: P.akcent, fontSize: 11 })}>{sk.belka.separator}</Text>}</View>
        <Wynik v={gg} />
      </> : <View style={{ flexDirection: "row", alignItems: "center", height: h, backgroundColor: P.wynikTlo, paddingHorizontal: 6 }}>
        <Text style={tk(sk, { color: P.wynikTekst, fontSize: 16, fontWeight: "900" })}>{gd}{B.separator}{gg}</Text>
      </View>}
      <Kod k={kg} kol={kit[1]} lewa={false} id={m.gosc.klubId} />
    </View>);
  const zeg = (
    <View style={{ flexDirection: "row", alignItems: "center", height: h, marginLeft: 3, borderRadius: B.ksztalt === "pigulka" ? h / 2 : B.promien, overflow: "hidden", backgroundColor: P.zegarTlo }}>
      <Text style={tk(sk, { color: P.zegarTekst, fontSize: 13, paddingHorizontal: 8 })}>{zegar}</Text>
      {dolTxt ? <View style={{ height: h, justifyContent: "center", paddingHorizontal: 6, backgroundColor: P.akcent }}><Text style={tk(sk, { color: napisNa(P.akcent), fontSize: 11.5 })}>{dolTxt}</Text></View> : null}
    </View>);
  return (
    <View pointerEvents="none" style={POZ_BELKI_TV}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <View>
          {B.cien && <View style={[tloBelki, { position: "absolute", left: 3, top: 3, right: -3, bottom: -3, backgroundColor: B.cien }]} />}
          {glowna}
        </View>
        {zeg}
      </View>
      {(dogr || o.znak) && !m.karne && (
        <View style={{ marginTop: 3, flexDirection: "row", gap: 4 }}>
          {dogr && <View style={{ backgroundColor: P.akcent, paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 2 }}><Text style={tk(sk, { color: napisNa(P.akcent), fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>DOGRYWKA</Text></View>}
          {m.min <= 3 && o.znak && <View style={{ backgroundColor: rgba(P.tlo, 0.85), paddingHorizontal: 6, paddingVertical: 1.5, borderRadius: 2 }}><Text style={tk(sk, { color: P.tekst, fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{o.znak}</Text></View>}
        </View>)}
      {m.karne && <KarneKadr s={s} m={m} sk={sk} kraje={[kd, kg]} />}
    </View>
  );
}

/** Seria rzutów karnych pod belką: trafiony / nietrafiony / do wykonania (MŚ 2026: kółko i krzyżyk — czytelne bez barw). */
export function KarneKadr({ s, m, sk, kraje }: { s: StanGry; m: MeczLive; sk: SkorkaKadr; kraje: [KrajTV, KrajTV] }) {
  const sr = seriaKarnych(s, m); if (!sr) return null; const P = sk.paleta;
  const Znak = ({ v }: { v: StrzalKarny }) => {
    const kol = v === "gol" ? "#27c26c" : v === "pudlo" ? "#e3343c" : "transparent";
    const r = 13;
    return <View style={{ width: r, height: r, borderRadius: r / 2, backgroundColor: kol, borderWidth: 1.2, borderColor: v === "czeka" ? rgba("#ffffff", 0.6) : kol, alignItems: "center", justifyContent: "center", marginHorizontal: 1.5 }}>
      {sk.karne === "kolkoKrzyzyk" && v !== "czeka" && <Text style={{ color: "#fff", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", lineHeight: 11, fontFamily: CZCIONKA }}>{v === "gol" ? "○" : "✕"}</Text>}
    </View>;
  };
  const Rzad = ({ k, l, w }: { k: KrajTV; l: StrzalKarny[]; w: number }) => (
    <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 2 }}>
      <FlagaTV kraj={k} wys={10} />
      <Text style={tk(sk, { color: P.tekst, fontSize: 11, width: 34, marginLeft: 4 })}>{k.kod}</Text>
      {l.map((v, i) => <Znak key={i} v={v} />)}
      <Text style={tk(sk, { color: P.akcent, fontSize: 12.5, marginLeft: 6, minWidth: 12 })}>{w}</Text>
    </View>);
  return (
    <View style={{ marginTop: 3, backgroundColor: rgba(P.tlo, 0.92), borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 }}>
      <Text style={tk(sk, { color: P.akcent, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, marginBottom: 1 })}>RZUTY KARNE</Text>
      <Rzad k={kraje[0]} l={sr.dom} w={sr.wynik[0]} />
      <Rzad k={kraje[1]} l={sr.gosc} w={sr.wynik[1]} />
      {sr.nastepny && <Text style={tk(sk, { color: rgba(P.tekst, 0.8), fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, marginTop: 1 })}>STRZELA: {sr.nastepny.nazwisko}</Text>}
    </View>);
}

// ——— plansze przedmeczowe ———
/** Rozsunięcie zawodników stojących zbyt blisko (np. środek 5-3-2 w jednej kolumnie): koszulki i nazwiska nie nachodzą na siebie. */
function rozsun<T extends { x: number; y: number }>(xi: T[]): T[] {
  const o = xi.map((z) => ({ ...z }));
  for (let it = 0; it < 6; it++) for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) {
    const a = o[i], b = o[j]; const dx = Math.abs(a.x - b.x), dy = b.y - a.y;
    if (dx < 16 && Math.abs(dy) < 11) { const d = (11 - Math.abs(dy)) / 2; const s = dy >= 0 ? 1 : -1; a.y = Math.max(4, a.y - d * s); b.y = Math.min(96, b.y + d * s); }
  }
  return o;
}

/** Nagłówek planszy w barwach kraju: pasy barw flagi, flaga, herb federacji, nazwa kraju, logo turnieju. */
function NaglowekKadry({ sk, o, k, wys, a, prawa, szer }: { sk: SkorkaKadr; o: OprawaRozgrywek; k: KrajTV; wys: number; a: Animated.Value; prawa?: ReactNode; szer?: number }) {
  const P = sk.paleta; const b1 = sk.plansza.naglowek === "kraj" ? k.barwy[0] ?? P.tlo2 : P.tlo2; const b2 = k.barwy[1] ?? P.akcent;
  const tlo = sk.plansza.naglowek === "kraj" ? miesz(b1, "#000000", 0.18) : P.tlo2;
  const nap = napisNa(tlo);
  const op = a.interpolate({ inputRange: [0, 0.18], outputRange: [0, 1], extrapolate: "clamp" });
  const tx = a.interpolate({ inputRange: [0, 0.22], outputRange: [-40, 0], extrapolate: "clamp" });
  // długie nazwy (NOWA ZELANDIA, BOŚNIA I HERCEGOWINA) mieszczą się w pasie: miejsce = szerokość − herb, flaga, logo
  const miejsce = (szer ?? 390) - 20 - wys * 0.82 - wys * 0.63 - (o.logoObraz ? wys * 0.78 + 6 : 0) - 24;
  const fs = Math.max(12, Math.min(24, wys * 0.4, miejsce / (Math.max(4, k.nazwa.length) * 0.72)));
  return (
    <Animated.View style={{ opacity: op, transform: [{ translateX: tx }] }}>
      <View style={{ height: wys, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, backgroundColor: tlo }}>
        <HerbFederacji kraj={k} wys={wys * 0.82} />
        <FlagaTV kraj={k} wys={wys * 0.42} />
        <NapisDopasowany dwaWiersze style={tk(sk, { flex: 1, color: nap, fontSize: fs })}>{k.nazwa}</NapisDopasowany>
        {prawa}
        {o.logoObraz && <View style={{ height: wys, justifyContent: "center", paddingLeft: 6 }}><LogoTurnieju o={o} wys={wys * 0.78} /></View>}
      </View>
      <View style={{ height: 4, flexDirection: "row" }}>{(sk.plansza.naglowek === "kraj" ? k.barwy.slice(0, 3) : [P.akcent, ...P.ozdoby.slice(0, 3)]).map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c === tlo ? b2 : c }} />)}</View>
    </Animated.View>
  );
}

/** Koszulki XI na boisku planszy (kolejno od bramkarza). */
function KoszulkiKadr({ sk, pk, w, h, pionowo, a, fs }: { sk: SkorkaKadr; pk: PlanszaKadr; w: number; h: number; pionowo: boolean; a: Animated.Value; fs: number }) {
  const r = Math.max(18, Math.min(44, pionowo ? Math.min(w / 5.2, h / 8.4) : Math.min(w / 9, h / 5.8)));
  const kol = rozsun([...pk.pl.xi].sort((x, y) => x.y - y.y));
  return <>{kol.map((z, i) => {
    const pos = pionowo ? { left: (z.x / 100) * w, top: h * (0.93 - z.y * 0.0093) } : { left: w * (0.07 + z.y * 0.0093), top: (z.x / 100) * h };
    const k = kaskada(a, i, kol.length, 0.3, 1);
    return (
      <Animated.View key={z.id} style={{ position: "absolute", left: pos.left - r * 1.4, top: pos.top - r / 2, width: r * 2.8, alignItems: "center", opacity: k.opacity, transform: [{ scale: k.sk }] }}>
        <KoszulkaWektor kit={z.br ? pk.kit.br : pk.kit.pole} nr={z.nr} rozmiar={r} />
        {z.k && sk.plansza.kapitan === "kolko" && <View style={{ position: "absolute", top: -2, left: r * 1.4 + r * 0.32 }}><KolkoKapitana rozmiar={Math.max(11, r * 0.36)} kolor={sk.paleta.akcent} /></View>}
        <NapisDopasowany min={0.6} style={plotno(tk(sk, { alignSelf: "stretch", color: "#fff", fontSize: fs, textAlign: "center", marginTop: -1 }))}>{z.nazwisko}</NapisDopasowany>
      </Animated.View>);
  })}</>;
}

/** Oznaczenia za nazwiskiem wg skórki: (BR) (K) — pakiet nadawcy; „C” w kółku — pakiet organizatora. */
function Oznaczenia({ z, sk, fs }: { z: ZawodnikPlanszy; sk: SkorkaKadr; fs: number }) {
  const t: string[] = [];
  if (z.br && sk.plansza.bramkarz === "BR") t.push("(BR)");
  if (z.k && sk.plansza.kapitan === "K") t.push("(K)");
  return <>
    {t.length > 0 && <Text style={tk(sk, { color: sk.paleta.akcent, fontSize: fs * 0.86, marginLeft: 4, textTransform: "none" })}>{t.join(" ")}</Text>}
    {z.k && sk.plansza.kapitan === "kolko" && <View style={{ marginLeft: 4 }}><KolkoKapitana rozmiar={fs * 1.05} kolor={sk.paleta.akcent} /></View>}
  </>;
}

/** Plansza składu kadry — pełny ekran (organizator) albo pół ekranu (nadawca gospodarza, wzorzec ze zrzutu gracza). */
export function PlanszaSkladuKadr({ o, sk, pk, szer, wys, capsy, animuj = true }: { o: OprawaRozgrywek; sk: SkorkaKadr; pk: PlanszaKadr; szer: number; wys: number; capsy?: Capsy; animuj?: boolean }) {
  const a = useOs(1400, animuj); const P = sk.paleta; const pl = pk.pl;
  const poziomo = szer > wys * 1.15; const pelny = sk.plansza.wariant === "pelnyEkran";
  const W = Math.round(szer), H = Math.round(wys);
  const hNag = Math.max(36, Math.min(60, H * (poziomo ? 0.14 : 0.075)));
  const hSt = Math.max(30, H * (poziomo ? 0.09 : 0.055));
  const ileCaps = sk.plansza.capsy && capsy ? pl.xi.filter((z) => capsy[z.id]?.mecze != null).length : 0;
  const pokazCaps = ileCaps >= 6;
  // układ: lista po lewej, boisko po prawej (pionowo na telefonie: boisko u góry, lista pod spodem)
  const bW = poziomo ? W * (pelny ? 0.5 : 0.42) : W - 16;
  const bH = poziomo ? H - hNag - hSt - 20 : Math.min(H * (pelny ? 0.5 : 0.44), bW * 1.3);
  const wLista = poziomo ? W - bW - 28 : W - 16;
  const hLista = poziomo ? H - hNag - hSt - 20 : H - hNag - hSt - bH - 30;
  const rowH = Math.max(14, Math.min(26, hLista / (11 + (pelny ? 0 : 0) + 1.4)));
  const fs = Math.max(10, Math.min(15, rowH * 0.6));
  const znakow = Math.floor((wLista - fs * 2.4 - (pokazCaps ? fs * 5.5 : 0) - fs * 2) / (fs * 0.56));
  const Lista = (
    <View style={{ width: wLista, height: hLista }}>
      <View style={{ flexDirection: "row", alignItems: "center", height: rowH * 0.9 }}>
        <Text style={tk(sk, { flex: 1, color: P.akcent, fontSize: fs * 0.78 })}>PIERWSZY SKŁAD · {pl.formacjaKrotka}</Text>
        {pokazCaps && <><Text style={tk(sk, { width: fs * 2.8, textAlign: "right", color: rgba(P.tekst, 0.65), fontSize: fs * 0.7 })}>WYST.</Text><Text style={tk(sk, { width: fs * 2.6, textAlign: "right", color: rgba(P.tekst, 0.65), fontSize: fs * 0.7 })}>GOLE</Text></>}
      </View>
      {pl.xi.map((z, i) => { const k = kaskada(a, i, pl.xi.length, 0.12, 0.8); const c = capsy?.[z.id]; return (
        <Animated.View key={z.id} style={{ height: rowH, flexDirection: "row", alignItems: "center", opacity: k.opacity, transform: [{ translateX: k.tx }], backgroundColor: i % 2 ? "transparent" : rgba("#ffffff", 0.05), borderRadius: 2 }}>
          <Text style={tk(sk, { width: fs * 2.1, textAlign: "right", color: P.akcent, fontSize: fs, marginRight: fs * 0.5 })}>{z.nr}</Text>
          <Text style={tk(sk, { color: z.br && sk.plansza.bramkarz === "kolor" ? miesz(P.tekst, pk.kit.br.baza, 0.35) : P.tekst, fontSize: fs, flexShrink: 1, textTransform: "none" })} numberOfLines={1}>{nazwiskoNaPlansze(z.imie, z.nazwisko.toUpperCase(), znakow)}</Text>
          <Oznaczenia z={z} sk={sk} fs={fs} />
          <View style={{ flex: 1 }} />
          {pokazCaps && <><Text style={tk(sk, { width: fs * 2.8, textAlign: "right", color: rgba(P.tekst, 0.85), fontSize: fs * 0.88 })}>{c?.mecze ?? "–"}</Text><Text style={tk(sk, { width: fs * 2.6, textAlign: "right", color: rgba(P.tekst, 0.85), fontSize: fs * 0.88 })}>{c?.gole ?? "–"}</Text></>}
        </Animated.View>); })}
    </View>);
  const Boisko = (
    <MurawaTV szer={bW} wys={bH} pionowo={!poziomo || !pelny} kolor={miesz("#1f6a34", P.tlo, 0.3)}>
      <KoszulkiKadr sk={sk} pk={pk} w={bW} h={bH} pionowo={!poziomo || !pelny} a={a} fs={Math.max(7.5, fs * 0.66)} />
    </MurawaTV>);
  const opSt = a.interpolate({ inputRange: [0, 0.75, 0.95], outputRange: [0, 0, 1], extrapolate: "clamp" });
  return (
    <View style={{ width: W, height: H, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo }}>
      <OzdobaKadr sk={sk} szer={W} wys={H} slabo />
      <NaglowekKadry sk={sk} o={o} k={pk.kraj} wys={hNag} a={a} szer={W} />
      <View style={{ flex: 1, flexDirection: poziomo ? "row" : "column-reverse", padding: 8, gap: 10, justifyContent: "flex-end" }}>
        {Lista}{Boisko}
      </View>
      <Animated.View style={{ opacity: opSt, height: hSt, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, backgroundColor: rgba("#000000", 0.35), borderTopWidth: 1, borderTopColor: rgba(P.akcent, 0.5) }}>
        {!!pl.trener && <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.85 })}>{sk.trener}</Text>}
        <Text style={tk(sk, { flex: 1, color: P.tekst, fontSize: fs, textTransform: "none" })} numberOfLines={1}>{pl.trener}</Text>
        <Text style={tk(sk, { color: rgba(P.tekst, 0.75), fontSize: fs * 0.75 })} numberOfLines={1}>REZ.: {pl.rezerwowi.length}</Text>
        {sk.pakiet === "nadawca" && <ZnakRealizatora nazwa={o.realizator} akcent={P.akcent} />}
      </Animated.View>
    </View>
  );
}

/** Rezerwowi obu kadr (osobna plansza po składach — dwie kolumny). */
export function PlanszaRezerwowychKadr({ o, sk, pl, szer, wys: wysMax }: { o: OprawaRozgrywek; sk: SkorkaKadr; pl: [PlanszaKadr, PlanszaKadr]; szer: number; wys: number }) {
  const a = useOs(900); const P = sk.paleta; const fs = Math.max(10, Math.min(14, szer / 36));
  // wysokość wg treści (bez pustego pola pod listą): nagłówek + kraje + najdłuższa ława + selekcjonerzy
  const wys = Math.min(wysMax, Math.round(fs * 2.2 + 20 + fs * 2.6 + Math.max(pl[0].pl.rezerwowi.length, pl[1].pl.rezerwowi.length) * fs * 1.45 + fs * 3.2));
  return (
    <View style={{ width: szer, height: wys, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo }}>
      <OzdobaKadr sk={sk} szer={szer} wys={wys} slabo />
      <View style={{ flexDirection: "row", alignItems: "center", padding: 10, gap: 8, backgroundColor: P.tlo2 }}>
        <Text style={tk(sk, { flex: 1, color: P.tekst, fontSize: fs * 1.25 })}>REZERWOWI</Text>
        <LogoTurnieju o={o} wys={fs * 2.2} />
      </View>
      <View style={{ flexDirection: "row", padding: 10, gap: 12, flex: 1 }}>
        {pl.map((x) => (
          <View key={x.pl.strona} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4, paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: x.kraj.barwy[0] }}>
              <FlagaTV kraj={x.kraj} wys={fs * 1.1} /><NapisDopasowany style={tk(sk, { flex: 1, color: P.tekst, fontSize: fs })}>{x.kraj.nazwa}</NapisDopasowany>
            </View>
            {x.pl.rezerwowi.map((z, i) => { const k = kaskada(a, i, x.pl.rezerwowi.length, 0.1, 0.9); return (
              <Animated.View key={z.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 1.5, opacity: k.opacity }}>
                <Text style={tk(sk, { width: fs * 1.9, textAlign: "right", color: P.akcent, fontSize: fs * 0.92, marginRight: 5 })}>{z.nr}</Text>
                <Text style={tk(sk, { color: P.tekst, fontSize: fs * 0.92, flexShrink: 1, textTransform: "none" })} numberOfLines={1}>{nazwiskoNaPlansze(z.imie, z.nazwisko.toUpperCase(), 18)}</Text>
                {z.br && sk.plansza.bramkarz === "BR" && <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.8, marginLeft: 4, textTransform: "none" })}>(BR)</Text>}
              </Animated.View>); })}
            {!!x.pl.trener && <Text style={tk(sk, { color: rgba(P.tekst, 0.75), fontSize: fs * 0.8, marginTop: 6, textTransform: "none" })} numberOfLines={1}>{sk.trener === "TRENER" ? "Trener" : "Selekcjoner"}: {x.pl.trener}</Text>}
          </View>))}
      </View>
    </View>);
}

/** Otwarcie: logo turnieju na tle marki (pierwsza grafika transmisji). */
export function OtwarcieKadr({ o, sk, szer, wys }: { o: OprawaRozgrywek; sk: SkorkaKadr; szer: number; wys: number }) {
  const a = useOs(900); const P = sk.paleta;
  const sc = a.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  return (
    <View style={{ width: szer, height: wys, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo, alignItems: "center", justifyContent: "center" }}>
      <OzdobaKadr sk={sk} szer={szer} wys={wys} />
      <Animated.View style={{ opacity: a, transform: [{ scale: sc }], alignItems: "center", gap: 8 }}>
        <LogoTurnieju o={o} wys={Math.min(wys * 0.5, 160)} />
        {!o.logoObraz && <Text style={tk(sk, { color: P.tekst, fontSize: 26 })}>{o.krotka}</Text>}
        <Text style={tk(sk, { color: P.akcent, fontSize: 13 })}>{o.znak ?? o.faza}</Text>
      </Animated.View>
    </View>);
}

/** Zapowiedź meczu: flagi, nazwy krajów, faza, stadion i miasto (wjazd z boku). */
export function ZapowiedzKadr({ s, m, o, sk, szer, wys }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; sk: SkorkaKadr; szer: number; wys: number }) {
  const a = useOs(900); const P = sk.paleta; const z = zapowiedzMeczu(s, m, o);
  const kd = krajTV(s, m.dom.klubId), kg = krajTV(s, m.gosc.klubId);
  const fl = Math.min(wys * 0.2, szer * 0.16);
  const tx = (od: number) => a.interpolate({ inputRange: [0, 1], outputRange: [od, 0] });
  const Druz = ({ k, od }: { k: KrajTV; od: number }) => (
    <Animated.View style={{ flex: 1, alignItems: "center", gap: 6, opacity: a, transform: [{ translateX: tx(od) }] }}>
      <HerbFederacji kraj={k} wys={fl * 1.1} />
      <FlagaTV kraj={k} wys={fl * 0.5} />
      <Text style={tk(sk, { color: P.tekst, fontSize: Math.max(14, Math.min(24, szer / 18)), textAlign: "center" })} numberOfLines={2}>{k.nazwa}</Text>
    </Animated.View>);
  return (
    <View style={{ width: szer, height: wys, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo, padding: 12 }}>
      <OzdobaKadr sk={sk} szer={szer} wys={wys} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <LogoTurnieju o={o} wys={Math.min(48, wys * 0.13)} />
        <View style={{ flex: 1 }}>
          <Text style={tk(sk, { color: P.tekst, fontSize: 14 })} numberOfLines={1}>{o.nazwa}</Text>
          <Text style={tk(sk, { color: P.akcent, fontSize: 11.5 })} numberOfLines={1}>{[z.faza.toLowerCase() === z.naglowek.toLowerCase() ? "" : z.faza, z.kategoria].filter(Boolean).join(" · ")}</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Druz k={kd} od={-40} />
        <Text style={tk(sk, { color: P.akcent, fontSize: 18 })}>—</Text>
        <Druz k={kg} od={40} />
      </View>
      <View style={{ alignItems: "center", paddingTop: 6, borderTopWidth: 1, borderTopColor: rgba(P.akcent, 0.4) }}>
        <Text style={tk(sk, { color: P.tekst, fontSize: 12.5, textTransform: "none" })} numberOfLines={1}>{z.stadion}{z.miasto && !z.stadion.includes(z.miasto) ? ` · ${z.miasto}` : ""}</Text>
        {z.temp != null && <Text style={tk(sk, { color: rgba(P.tekst, 0.7), fontSize: 10.5, textTransform: "none" })}>{z.temp}°C{z.pogoda ? ` · ${z.pogoda}` : ""}</Text>}
      </View>
    </View>);
}

/** Hymn państwowy — dolny pas (flaga, „HYMN PAŃSTWOWY”, kraj, tytuł hymnu). */
export function HymnKadr({ sk, h, szer, kraj: k }: { sk: SkorkaKadr; h: HymnTV; szer: number; kraj?: KrajTV }) {
  const a = useOs(600); const P = sk.paleta;
  const kraj: Pick<KrajTV, "kod" | "barwy" | "flagaUri"> = k ?? { kod: h.kod, barwy: BARWY_FLAG[h.kod] ?? ["#2b3140", "#ffffff"], flagaUri: undefined };
  const tx = a.interpolate({ inputRange: [0, 1], outputRange: [-30, 0] });
  return (
    <Animated.View style={{ width: Math.min(szer, 520), opacity: a, transform: [{ translateX: tx }], flexDirection: "row", alignItems: "stretch", borderRadius: sk.belka.ksztalt === "pigulka" ? 22 : 4, overflow: "hidden", backgroundColor: P.tlo }}>
      <View style={{ width: 6, backgroundColor: P.akcent }} />
      <View style={{ padding: 8, justifyContent: "center" }}><FlagaTV kraj={kraj} wys={28} okragla={sk.belka.ksztalt === "pigulka"} /></View>
      <View style={{ flex: 1, paddingVertical: 6, paddingRight: 10 }}>
        <Text style={tk(sk, { color: P.akcent, fontSize: 10 })}>HYMN PAŃSTWOWY · {h.kraj}</Text>
        <Text style={tk(sk, { color: P.tekst, fontSize: 15, textTransform: "none" })} numberOfLines={1}>{h.tytul || h.kraj}</Text>
      </View>
    </Animated.View>);
}

/** Sędziowie meczu (plansza przedmeczowa) — z flagą federacji sędziego. */
export function SedziowieKadr({ s, m, o, sk, szer, wys: wysMax }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; sk: SkorkaKadr; szer: number; wys: number }) {
  const pl = useMemo(() => { try { return planszaSedziowTV(s, m, o); } catch { return null; } }, []);
  const a = useOs(800); const P = sk.paleta; if (!pl) return null;
  const fs = Math.max(11, Math.min(15, szer / 32));
  const wys = Math.min(wysMax, Math.round(24 + fs * 2.4 + 8 + pl.osoby.length * (fs * 1.3 + 10) + 10));
  return (
    <View style={{ width: szer, height: wys, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo, padding: 12 }}>
      <OzdobaKadr sk={sk} szer={szer} wys={wys} slabo />
      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
        <Text style={tk(sk, { flex: 1, color: P.tekst, fontSize: fs * 1.3 })}>{pl.naglowek}</Text>
        <LogoTurnieju o={o} wys={fs * 2.4} />
      </View>
      {pl.osoby.map((x, i) => { const k = kaskada(a, i, pl.osoby.length, 0.1, 0.9); const kod = kodKraju(x.skad) ?? "";
        return (
          <Animated.View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: rgba("#ffffff", 0.08), opacity: k.opacity, transform: [{ translateX: k.tx }] }}>
            <Text style={tk(sk, { width: fs * (szer >= 560 ? 10.6 : 8.4), color: P.akcent, fontSize: fs * 0.78 })} numberOfLines={1}>{szer < 560 && x.rola === "SĘDZIA TECHNICZNY" ? "SĘDZIA TECHN." : x.rola}</Text>
            {kod ? <FlagaKrajuTV kod={kod} wys={fs * 0.9} /> : null}
            <Text style={tk(sk, { flex: 1, color: P.tekst, fontSize: fs, textTransform: "none" })} numberOfLines={1}>{[x.imie, x.nazwisko.toUpperCase()].filter(Boolean).join(" ")}</Text>
            {x.skad ? <Text style={tk(sk, { color: rgba(P.tekst, 0.6), fontSize: fs * 0.72, textTransform: "none" })} numberOfLines={1}>{x.skad}</Text> : null}
          </Animated.View>); })}
    </View>);
}

/** Kroki sekwencji przedmeczowej. */
export type KrokOtwarcia = "otwarcie" | "zapowiedz" | "hymnGosci" | "hymnGosp" | "skladDom" | "skladGosc" | "rezerwowi" | "sedziowie";
export const KROKI_OTWARCIA: KrokOtwarcia[] = ["otwarcie", "zapowiedz", "hymnGosci", "hymnGosp", "skladDom", "skladGosc", "rezerwowi", "sedziowie"];
const CZAS_KROKU: Record<KrokOtwarcia, number> = { otwarcie: 4000, zapowiedz: 7000, hymnGosci: 6000, hymnGosp: 6000, skladDom: 12000, skladGosc: 12000, rezerwowi: 7000, sedziowie: 6000 };

/** Czas kroku sekwencji (ms) — wspólna sekwencja przedmeczowa (realizm/oprawaTV/SekwencjaPrzedmeczowaTV) przełącza wg niego. */
export const czasKrokuKadr = (k: string): number => CZAS_KROKU[k as KrokOtwarcia] ?? 6000;
/** Kroki sekwencji meczu kadr (hymny tylko tam, gdzie skórka je przewiduje — w turniejach kadr zawsze). */
export function krokiOtwarciaKadr(s: StanGry, m: Pick<MeczLive, "dom">, o: OprawaRozgrywek): KrokOtwarcia[] {
  const sk = skorkaMeczu(s, m, o); return KROKI_OTWARCIA.filter((k) => (k !== "hymnGosci" && k !== "hymnGosp") || sk.hymny);
}

type KityMeczu = { dom: { pole: PlanszaKadr["kit"]["pole"]; br: PlanszaKadr["kit"]["br"] }; gosc: { pole: PlanszaKadr["kit"]["pole"]; br: PlanszaKadr["kit"]["br"] } };
const DANE_SEKW = new WeakMap<object, { sk: SkorkaKadr; pl: [PlanszaKadr, PlanszaKadr] | null; hymny: HymnTV[] }>();
function daneSekwencji(s: StanGry, m: MeczLive, o: OprawaRozgrywek, stroje?: KityMeczu) {
  let d = DANE_SEKW.get(m);
  if (!d) {
    const sk = skorkaMeczu(s, m, o); const p = profilKadr(o, sk);
    let pl: [PlanszaKadr, PlanszaKadr] | null = null; try { pl = planszeKadr(s, m, o, p); } catch { pl = null; }
    if (pl && stroje) { pl = [{ ...pl[0], kit: stroje.dom }, { ...pl[1], kit: stroje.gosc }]; } // komplety wybrane na mecz
    d = { sk, pl, hymny: hymnyMeczu(s, m) }; DANE_SEKW.set(m, d);
  }
  return d;
}

/** Jedna plansza sekwencji przedmeczowej meczu kadr (bez własnego zegara — przełącza wspólna sekwencja albo `SekwencjaOtwarciaKadr`). */
export function KrokOtwarciaKadr({ s, m, o, krok, szer, wys, stroje }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; krok: KrokOtwarcia; szer: number; wys: number; stroje?: KityMeczu }) {
  const { sk, pl, hymny } = daneSekwencji(s, m, o, stroje);
  const { kat } = rozbierzKlucz(o);
  const dom = krok === "skladDom"; const pk = pl?.[dom ? 0 : 1];
  const [capsy, setCapsy] = useState<Capsy | undefined>(undefined);
  useEffect(() => { if (!pk || !sk.plansza.capsy || (krok !== "skladDom" && krok !== "skladGosc")) return; let ok = true;
    void wczytajCapsy(pk.kraj.kod, kat).then((c) => ok && setCapsy(c)); return () => { ok = false; }; }, [krok]);
  const H = Math.round(wys);
  switch (krok) {
    case "otwarcie": return <OtwarcieKadr o={o} sk={sk} szer={szer} wys={Math.min(H, szer * 0.75)} />;
    case "zapowiedz": return <ZapowiedzKadr s={s} m={m} o={o} sk={sk} szer={szer} wys={Math.min(H, Math.max(300, szer * 0.75))} />;
    case "hymnGosci": case "hymnGosp": { const h = hymny[krok === "hymnGosci" ? 0 : 1];
      return <HymnKadr key={krok} sk={sk} h={h} szer={szer} kraj={krajTV(s, h.strona === "dom" ? m.dom.klubId : m.gosc.klubId)} />; }
    case "skladDom": case "skladGosc": return pk ? <PlanszaSkladuKadr key={krok} o={o} sk={sk} pk={pk} szer={szer} wys={H} capsy={capsy} /> : null;
    case "rezerwowi": return pl ? <PlanszaRezerwowychKadr o={o} sk={sk} pl={pl} szer={szer} wys={Math.min(H, 420)} /> : null;
    case "sedziowie": return <SedziowieKadr s={s} m={m} o={o} sk={sk} szer={szer} wys={Math.min(H, 380)} />;
  }
}

/** Samodzielna sekwencja otwarcia (podgląd, generator plansz): przełączana automatycznie albo dotknięciem. `krok` — stały krok. */
export function SekwencjaOtwarciaKadr({ s, m, o, szer, wys, krok: krokStaly }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; szer: number; wys?: number; krok?: KrokOtwarcia }) {
  const kroki = useMemo(() => krokiOtwarciaKadr(s, m, o), [o.klucz]);
  const [i, setI] = useState(0);
  const krok = krokStaly ?? kroki[i % kroki.length];
  useEffect(() => { if (krokStaly) return; const t = setTimeout(() => setI((x) => (x + 1 < kroki.length ? x + 1 : x)), CZAS_KROKU[krok]); return () => clearTimeout(t); }, [i, krokStaly]);
  const H = Math.round(wys ?? Math.min(szer * (szer > 600 ? 0.56 : 1.45), 760));
  const akc = daneSekwencji(s, m, o).sk.paleta.akcent;
  return (
    <Pressable onPress={() => setI((x) => (x + 1) % kroki.length)} style={{ marginTop: 6 }}>
      <KrokOtwarciaKadr s={s} m={m} o={o} krok={krok} szer={szer} wys={H} />
      {!krokStaly && <View style={{ flexDirection: "row", justifyContent: "center", gap: 5, marginTop: 5 }}>{kroki.map((k, j) => <View key={k} style={{ width: j === i ? 14 : 6, height: 6, borderRadius: 3, backgroundColor: j === i ? akc : rgba("#ffffff", 0.3) }} />)}</View>}
    </Pressable>);
}

// ——— w trakcie meczu ———
/** Stinger powtórki: pełnoekranowy pas w barwach turnieju z logo (MŚ 2026: złoty z dużym napisem „FIFA”), wipe przez obraz. */
export function StingerKadr({ o, sk, zamroz }: { o: OprawaRozgrywek; sk: SkorkaKadr; zamroz?: number }) {
  const a = useRef(new Animated.Value(zamroz ?? 0)).current;
  useEffect(() => { if (zamroz != null) return; const t = Animated.timing(a, { toValue: 1, duration: sk.stinger.czasMs, easing: Easing.inOut(Easing.cubic), useNativeDriver: NATYWNIE }); t.start(); return () => t.stop(); }, []);
  const P = sk.paleta; const zloto = sk.stinger.typ === "zloto";
  const tx = a.interpolate({ inputRange: [0, 0.45, 0.55, 1], outputRange: [-420, 0, 0, 420] });
  const op = a.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 1, 1, 0] });
  const pasy = sk.stinger.typ === "pasy" || sk.stinger.typ === "segmenty" ? sk.paleta.ozdoby : [];
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", left: -40, right: -40, top: 0, bottom: 0, opacity: op, transform: [{ translateX: tx }, { skewX: "-12deg" }], flexDirection: "row" }}>
      {pasy.map((c, i) => <View key={i} style={{ width: 18, backgroundColor: c }} />)}
      <View style={{ flex: 1, backgroundColor: zloto ? "#c8a24a" : P.tlo, alignItems: "center", justifyContent: "center", transform: [{ skewX: "12deg" }] }}>
        {sk.stinger.napis ? <Text style={tk(sk, { color: zloto ? "#3a2a06" : P.akcent, fontSize: 64, fontWeight: "900", letterSpacing: 6 })}>{sk.stinger.napis}</Text> : null}
        <LogoTurnieju o={o} wys={sk.stinger.napis ? 40 : 70} />
      </View>
      {[...pasy].reverse().map((c, i) => <View key={`r${i}`} style={{ width: 18, backgroundColor: c }} />)}
    </Animated.View>);
}

/** VAR: złoty „ekran” (MŚ 2026) albo plakietka pod belką; etap sprawdzanie → decyzja. */
export function VarKadr({ sk, incydent, decyzja, etap }: { sk: SkorkaKadr; incydent: string; decyzja?: string; etap: "sprawdzanie" | "analiza" | "decyzja" }) {
  const a = useOs(400); const P = sk.paleta;
  if (sk.var.styl === "zlotyEkran") return (
    <Animated.View pointerEvents="none" style={{ ...podBelka(66), alignSelf: "center", opacity: a, flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#0c0c0c", borderRadius: 6, borderWidth: 2, borderColor: "#c8a24a", paddingHorizontal: 10, paddingVertical: 5 }}>
      <View style={{ width: 34, height: 24, borderRadius: 3, borderWidth: 2, borderColor: "#c8a24a", alignItems: "center", justifyContent: "center" }}><Text style={tk(sk, { color: "#c8a24a", fontSize: 10 })}>VAR</Text></View>
      <View><Text style={tk(sk, { color: "#c8a24a", fontSize: 10 })}>{ETAP_VAR[etap]}</Text><Text style={tk(sk, { color: "#fff", fontSize: 12.5 })}>{etap === "decyzja" && decyzja ? decyzja : incydent}</Text></View>
    </Animated.View>);
  return (
    <Animated.View pointerEvents="none" style={{ ...podBelka(40), alignSelf: "center", opacity: a, flexDirection: "row", alignItems: "stretch", borderRadius: 3, overflow: "hidden" }}>
      <View style={{ backgroundColor: P.akcent, paddingHorizontal: 7, justifyContent: "center" }}><Text style={tk(sk, { color: napisNa(P.akcent), fontSize: 11.5 })}>VAR</Text></View>
      <View style={{ backgroundColor: rgba(P.tlo, 0.95), paddingHorizontal: 8, paddingVertical: 3 }}>
        <Text style={tk(sk, { color: rgba(P.tekst, 0.75), fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{ETAP_VAR[etap]}</Text>
        <Text style={tk(sk, { color: P.tekst, fontSize: 12 })}>{etap === "decyzja" && decyzja ? decyzja : incydent}</Text>
      </View>
    </Animated.View>);
}

/** Dolny pas zdarzenia (gol, kartka, zmiana, doliczony czas) w skórce turnieju. */
export function PasZdarzeniaKadr({ s, m, sk, z, szer }: { s: StanGry; m: Pick<MeczLive, "dom" | "gosc">; sk: SkorkaKadr; z: GrafikaZdarzenia; szer: number }) {
  const a = useOs(450); const P = sk.paleta; const W = Math.min(szer - 16, 460);
  const tx = a.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });
  if (z.typ === "var") return null;
  const k = "klubId" in z ? krajTV(s, z.klubId) : krajTV(s, m.dom.klubId);
  const os = (x: { nr?: number; imie: string; nazwisko: string }) => `${x.nr != null ? `${x.nr}  ` : ""}${x.imie ? `${x.imie} ` : ""}${x.nazwisko.toUpperCase()}`;
  let ikona: ReactNode = null, gora = "", dol = "", prawa = "";
  if (z.typ === "gol") { ikona = <Text style={{ fontSize: 16 }}>⚽</Text>; gora = z.rodzaj === "samoboj" ? "GOL SAMOBÓJCZY" : z.rodzaj === "karny" ? "GOL · RZUT KARNY" : "GOL"; dol = os(z); prawa = z.min; }
  if (z.typ === "kartka") { ikona = <View style={{ flexDirection: "row" }}>{z.kolor === "druga_zolta" && <View style={{ width: 11, height: 15, borderRadius: 1.5, backgroundColor: "#f5d90a", marginRight: -5, transform: [{ rotate: "-10deg" }] }} />}<View style={{ width: 11, height: 15, borderRadius: 1.5, backgroundColor: z.kolor === "zolta" ? "#f5d90a" : "#e3191e" }} /></View>; gora = z.kolor === "zolta" ? "ŻÓŁTA KARTKA" : z.kolor === "druga_zolta" ? "DRUGA ŻÓŁTA — CZERWONA" : "CZERWONA KARTKA"; dol = os(z); prawa = z.min; }
  if (z.typ === "doliczony") { gora = z.polowa === 1 ? "DOLICZONY CZAS · 1. POŁOWA" : "DOLICZONY CZAS · 2. POŁOWA"; dol = sk.belka.dolicz === "min" ? `+${z.minuty} MIN` : `+${z.minuty} MIN.`; }
  return (
    <Animated.View pointerEvents="none" style={{ position: "absolute", bottom: 14, left: 8, width: W, opacity: a, transform: [{ translateX: tx }], flexDirection: "row", alignItems: "stretch", borderRadius: sk.belka.ksztalt === "pigulka" ? 20 : 4, overflow: "hidden", backgroundColor: rgba(P.tlo, 0.96) }}>
      <View style={{ width: 5, backgroundColor: P.akcent }} />
      {z.typ !== "doliczony" && <View style={{ paddingHorizontal: 8, justifyContent: "center" }}><FlagaTV kraj={k} wys={22} okragla={sk.belka.ksztalt === "pigulka"} /></View>}
      {z.typ === "zmiana" ? (
        <View style={{ flex: 1, paddingVertical: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={{ color: "#27c26c", fontSize: 12, fontWeight: "900", width: 14 }}>▲</Text><Text style={tk(sk, { color: P.tekst, fontSize: 12.5, flex: 1, textTransform: "none" })} numberOfLines={1}>{os(z.wchodzi)}</Text></View>
          <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={{ color: "#e3343c", fontSize: 12, fontWeight: "900", width: 14 }}>▼</Text><Text style={tk(sk, { color: rgba(P.tekst, 0.75), fontSize: 12, flex: 1, textTransform: "none" })} numberOfLines={1}>{os(z.schodzi)}{z.kontuzja ? "  (uraz)" : ""}</Text></View>
        </View>
      ) : (
        <View style={{ flex: 1, paddingVertical: 5, justifyContent: "center" }}>
          <Text style={tk(sk, { color: P.akcent, fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{gora}</Text>
          <Text style={tk(sk, { color: P.tekst, fontSize: 13.5, textTransform: "none" })} numberOfLines={1}>{dol}</Text>
        </View>)}
      {ikona && <View style={{ justifyContent: "center", paddingHorizontal: 6 }}>{ikona}</View>}
      {z.typ === "zmiana" && <View style={{ justifyContent: "center", paddingHorizontal: 8, backgroundColor: P.tlo2 }}>
        <Text style={tk(sk, { color: P.tekst, fontSize: 12 })}>{z.min}</Text>
        {sk.zmianaPozostale && z.limit ? <Text style={tk(sk, { color: P.akcent, fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>ZOSTAŁO: {Math.max(0, z.limit - z.ktora)}</Text> : null}
      </View>}
      {prawa ? <View style={{ justifyContent: "center", paddingHorizontal: 9, backgroundColor: P.tlo2 }}><Text style={tk(sk, { color: P.tekst, fontSize: 13 })}>{prawa}</Text></View> : null}
    </Animated.View>);
}

/** Nakładka na obraz meczu kadr: stinger powtórki (wejście i wyjście), dolne pasy zdarzeń (kolejka — każdy raz), VAR, tablica
 *  sędziego technicznego (wspólny klocek oprawy TV: zmiana i doliczony czas), znak WYGENEROWANEGO nadawcy. */
export function NakladkaKadr({ s, m, o, powt, ukryjWynik, szer: szer0 }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; powt?: boolean; ukryjWynik?: boolean; szer?: number }) {
  const sk = useMemo(() => skorkaMeczu(s, m, o), [o.klucz]);
  const p = useMemo(() => profilKadr(o, sk), [sk]);
  const [szerU, setSzerU] = useState(szer0 ?? 390); const szer = szer0 ?? szerU;
  const zd = (() => { try { return zdarzeniaTV(s, m, o, p); } catch { return []; } })();
  const widziane = useRef<Set<string> | null>(null);
  const [kolejka, setKolejka] = useState<GrafikaZdarzenia[]>([]);
  const [teraz, setTeraz] = useState<GrafikaZdarzenia | null>(null);
  if (!widziane.current) widziane.current = new Set(zd.map((x) => x.klucz)); // stan wejściowy — bez zalewu starych grafik
  const nowe = zd.filter((x) => !widziane.current!.has(x.klucz));
  useEffect(() => { if (!nowe.length) return; nowe.forEach((x) => widziane.current!.add(x.klucz)); setKolejka((q) => [...q, ...nowe]); }, [nowe.map((x) => x.klucz).join("|")]);
  // gol czeka na koniec powtórki i odsłonięcie wyniku (pas strzelca PO powtórce); reszta — też nie w trakcie powtórki
  useEffect(() => { if (teraz || !kolejka.length || powt || ukryjWynik) return; const [g, ...r] = kolejka; setTeraz(g); setKolejka(r); }, [kolejka, teraz, powt, ukryjWynik]);
  useEffect(() => { if (!teraz) return; const t = setTimeout(() => setTeraz(null), teraz.typ === "var" ? 5000 : 6000); return () => clearTimeout(t); }, [teraz]);
  const [stinger, setStinger] = useState(0); const pop = useRef(!!powt);
  useEffect(() => { if (!!powt !== pop.current) { pop.current = !!powt; setStinger((x) => x + 1); } }, [powt]);
  useEffect(() => { if (!stinger) return; const t = setTimeout(() => setStinger(0), sk.stinger.czasMs + 50); return () => clearTimeout(t); }, [stinger]);
  const tablica = teraz && o.zasady.tablicaZmian === "elektroniczna" ? (teraz.typ === "zmiana" ? [{ tekst: String(teraz.schodzi.nr ?? "–").padStart(2, " "), kolor: "#ff2a2a" }, { tekst: String(teraz.wchodzi.nr ?? "–").padStart(2, " "), kolor: "#2bff6a" }]
    : teraz.typ === "doliczony" ? [{ tekst: `+${teraz.minuty}`, kolor: "#ff2a2a" }] : null) : null;
  return (
    <View pointerEvents="none" onLayout={(e) => { const w = e.nativeEvent.layout.width; if (Math.abs(w - szerU) > 2) setSzerU(w); }} style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, overflow: "hidden" }}>
      {!powt && teraz && teraz.typ === "var" && <VarKadr sk={sk} incydent={teraz.incydent} decyzja={teraz.decyzja} etap={teraz.etap} />}
      {!powt && teraz && teraz.typ !== "var" && <PasZdarzeniaKadr key={teraz.klucz} s={s} m={m} sk={sk} z={teraz} szer={szer} />}
      {!powt && tablica && <TablicaSedziegoTV key={`${teraz!.klucz}:t`} o={o} wiersze={tablica} />}
      <ZnakRealizatora nazwa={o.realizator} akcent={sk.paleta.akcent} styl={{ position: "absolute", top: 8, right: 8 }} />
      {stinger > 0 && <StingerKadr key={stinger} o={o} sk={sk} />}
    </View>);
}

/** Statystyki przerwy i końca (paski w barwach kadr, zawodnik meczu) w skórce turnieju. */
export function StatystykiKadr({ s, m, o, etap, szer: szer0, wynik }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; etap: "przerwa" | "koniec"; szer?: number; wynik?: [number, number] }) {
  const okno = useWindowDimensions(); const szer = szer0 ?? Math.min(okno.width - 24, 560);
  const sk = useMemo(() => skorkaMeczu(s, m, o), [o.klucz]);
  const p: ProfilOprawyTV = useMemo(() => profilKadr(o, sk), [sk]);
  const st = (() => { try { return statystykiTV(s, m, p, etap); } catch { return null; } })();
  const a = useOs(900); const P = sk.paleta; if (!st) return null;
  const kd = krajTV(s, m.dom.klubId), kg = krajTV(s, m.gosc.klubId);
  const kit = (() => { try { const x = planszeKadr(s, m, o, p); return [x[0].kit.pole.baza, x[1].kit.pole.baza]; } catch { return [kd.barwy[0], kg.barwy[0]]; } })();
  const [gd, gg] = wynik ?? [m.gd, m.gg]; const W = Math.min(szer, 620); const fs = Math.max(10.5, Math.min(14, W / 34));
  const kar = seriaKarnych(s, m);
  const strzelcy = (id: string) => m.gole.filter((g) => g.klubId === id).map((g) => `${s.zawodnicy[g.strzelec]?.nazwisko ?? "?"} ${g.min}'${g.typ === "karny" ? " (k)" : g.typ === "samoboj" ? " (sam.)" : ""}`);
  return (
    <View style={{ width: W, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo, marginTop: 6 }}>
      <OzdobaKadr sk={sk} szer={W} wys={120} slabo />
      <View style={{ flexDirection: "row", alignItems: "center", padding: 10, gap: 8 }}>
        <View style={{ flex: 1, alignItems: "center", gap: 4 }}><FlagaTV kraj={kd} wys={fs * 1.8} /><NapisDopasowany style={tk(sk, { alignSelf: "stretch", textAlign: "center", color: P.tekst, fontSize: fs * 1.05 })}>{kd.nazwa}</NapisDopasowany></View>
        <View style={{ alignItems: "center" }}>
          <LogoTurnieju o={o} wys={fs * 2.2} />
          <View style={{ backgroundColor: P.wynikTlo, borderRadius: 4, paddingHorizontal: 10, marginTop: 3 }}><Text style={tk(sk, { color: P.wynikTekst, fontSize: fs * 2 })}>{gd}{sk.belka.separator}{gg}</Text></View>
          {kar && <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.8, marginTop: 2 })}>KARNE {kar.wynik[0]}{sk.belka.separator}{kar.wynik[1]}</Text>}
          <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.75, marginTop: 2 })}>{etap === "przerwa" ? "PRZERWA" : "KONIEC MECZU"}</Text>
        </View>
        <View style={{ flex: 1, alignItems: "center", gap: 4 }}><FlagaTV kraj={kg} wys={fs * 1.8} /><NapisDopasowany style={tk(sk, { alignSelf: "stretch", textAlign: "center", color: P.tekst, fontSize: fs * 1.05 })}>{kg.nazwa}</NapisDopasowany></View>
      </View>
      <View style={{ flexDirection: "row", paddingHorizontal: 10, gap: 8 }}>
        <Text style={tk(sk, { flex: 1, color: rgba(P.tekst, 0.8), fontSize: fs * 0.78, textTransform: "none" })}>{strzelcy(m.dom.klubId).join(", ")}</Text>
        <Text style={tk(sk, { flex: 1, color: rgba(P.tekst, 0.8), fontSize: fs * 0.78, textAlign: "right", textTransform: "none" })}>{strzelcy(m.gosc.klubId).join(", ")}</Text>
      </View>
      <View style={{ padding: 10, gap: 6 }}>
        <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.85 })}>{st.naglowek}</Text>
        {st.wiersze.map((w, i) => { const k = kaskada(a, i, st.wiersze.length, 0.1, 0.9); return (
          <Animated.View key={w.etykieta} style={{ opacity: k.opacity }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={tk(sk, { width: fs * 3.4, color: P.tekst, fontSize: fs })}>{w.dom}</Text>
              <Text style={tk(sk, { flex: 1, textAlign: "center", color: rgba(P.tekst, 0.75), fontSize: fs * 0.78 })}>{w.etykieta}</Text>
              <Text style={tk(sk, { width: fs * 3.4, textAlign: "right", color: P.tekst, fontSize: fs })}>{w.gosc}</Text>
            </View>
            <View style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", marginTop: 2, backgroundColor: rgba("#ffffff", 0.08) }}>
              <View style={{ flex: Math.max(0.02, w.udzial), backgroundColor: kit[0] }} />
              <View style={{ width: 2 }} />
              <View style={{ flex: Math.max(0.02, 1 - w.udzial), backgroundColor: kit[1] }} />
            </View>
          </Animated.View>); })}
        {st.zawodnikMeczu && (
          <View style={{ marginTop: 4, flexDirection: "row", alignItems: "center", gap: 8, padding: 8, borderRadius: 4, backgroundColor: rgba(P.akcent, 0.15), borderWidth: 1, borderColor: rgba(P.akcent, 0.6) }}>
            <FlagaTV kraj={krajTV(s, st.zawodnikMeczu.klubId)} wys={fs * 1.3} />
            <View style={{ flex: 1 }}>
              <Text style={tk(sk, { color: P.akcent, fontSize: fs * 0.75 })}>ZAWODNIK MECZU</Text>
              <Text style={tk(sk, { color: P.tekst, fontSize: fs * 1.1, textTransform: "none" })} numberOfLines={1}>{st.zawodnikMeczu.imie} {st.zawodnikMeczu.nazwisko.toUpperCase()}</Text>
            </View>
            <Text style={tk(sk, { color: P.tekst, fontSize: fs * 1.3 })}>{st.zawodnikMeczu.ocena}</Text>
          </View>)}
      </View>
    </View>);
}
