// Grafika transmisji w stylu ROZGRYWEK meczu (engine/realizmMeczu/oprawaRozgrywek): belka wyniku (kształt, faktura, typografia
// i animacja wejścia wg ligi/rundy/fazy), plansza otwierająca, składy, przerwa/koniec ze strzelcami, tabela na żywo, pasek
// kolejki i przerywnik powtórki. Emblematy rozgrywek — oryginalne z assets/ligi przez <LogoLigi>; barwy — z identyfikacji ligi;
// stacje — wymyślone (generatorTransmisji). Bez logo prawdziwych nadawców i bez zdjęć.
import { POZ_BELKI_TV, podBelka } from "../transmisja/ukladTV"; // mecz poziomy: belka na górze pośrodku (§9)
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Text, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import { przerwa, type MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { pasekKolejki, planszaOtwarcia, rgba, stanBelki, strzelcyPlanszy, tabelaNaZywo, type OprawaRozgrywek } from "../../engine/realizmMeczu/oprawaRozgrywek";
import { barwyKlubu } from "../../data/barwy";
import { nazwaWyswietlana } from "../../data/aliasyNazwKlubow";
import { HerbTV } from "../transmisja/HerbTV"; // herb na grafice TV — zawsze bez tła
import { CZCIONKA, web } from "../styl";
import { planszaSkladuTV, profilOprawyTV, statystykiTV, zegarMMSS, type ProfilOprawyTV } from "../../engine/realizmMeczu/oprawaTV"; // grafiki TV wg spec. oprawy (zegar MM:SS, stinger, statystyki)
import { KarneTV, StatystykiTVKarta, StingerTV } from "./oprawaTV/ElementyTV";
import { PlanszaListySkladowTV } from "./oprawaTV/PlanszaSkladuTV";
import { NATYWNIE, NapisDopasowany } from "./oprawaTV/wspolne";
import { czyKadry } from "../transmisja/kadry/dane";
import { BelkaKadr, StatystykiKadr } from "../transmisja/kadry/KadryTV";

import { LogoOprawy } from "./oprawaTV/LogoOprawy";
import { useTrwaPrzedmecz } from "../mecz3d/przedmecz/flaga"; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
export { LogoOprawy };

const ZLOTO = "linear-gradient(135deg, #f6e27a 0%, #d4a72c 45%, #fff2b0 60%, #b8860b 100%)";
/** Tło wg faktury oprawy (na webie gradienty; natywnie — kolor). */
function tloFaktury(o: OprawaRozgrywek, kol: string, kol2: string): ViewStyle {
  const f = o.stylBelki.faktura;
  const g = f === "gradient" ? `linear-gradient(180deg, ${kol2} 0%, ${kol} 100%)`
    : f === "szklo" ? `linear-gradient(180deg, ${rgba(kol2, 0.95)} 0%, ${rgba(kol, 0.85)} 100%)`
    : f === "gwiazdy" ? `radial-gradient(circle at 18% 30%, rgba(255,255,255,0.35) 0 1px, transparent 1.5px), radial-gradient(circle at 62% 70%, rgba(255,255,255,0.25) 0 1px, transparent 1.5px), radial-gradient(circle at 85% 25%, rgba(255,255,255,0.3) 0 1px, transparent 1.5px), linear-gradient(180deg, ${kol2} 0%, ${kol} 100%)`
    : f === "zloto" ? `linear-gradient(180deg, ${kol2} 0%, ${kol} 100%)`
    : f === "siatka" ? `repeating-linear-gradient(90deg, ${rgba("#ffffff", 0.04)} 0 1px, transparent 1px 6px), linear-gradient(180deg, ${kol2} 0%, ${kol} 100%)` : undefined;
  return { backgroundColor: kol, ...(g ? (web({ backgroundImage: g }) as ViewStyle) : {}) };
}
const T = (o: OprawaRozgrywek, extra: object = {}) => ({ fontFamily: CZCIONKA, fontWeight: o.stylBelki.typografia.waga, letterSpacing: o.stylBelki.typografia.rozstaw, fontStyle: o.stylBelki.typografia.kursywa ? "italic" as const : "normal" as const, ...extra });

/** Animacja wejścia belki/planszy wg stylu ligi: wysunięcie z boku, rozwinięcie, zanikanie albo bez animacji. */
function Wejscie({ o, children, style }: { o: OprawaRozgrywek; children: ReactNode; style?: ViewStyle }) {
  const a = useRef(new Animated.Value(o.stylBelki.wejscie === "brak" ? 1 : 0)).current;
  useEffect(() => { if (o.stylBelki.wejscie !== "brak") Animated.timing(a, { toValue: 1, duration: o.stylBelki.wejscie === "zanikanie" ? 380 : 520, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, []);
  const w = o.stylBelki.wejscie;
  const tr = w === "wysuniecie" ? [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-60, 0] }) }] : w === "rozwiniecie" ? [{ scaleX: a.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] : [];
  return <Animated.View pointerEvents="none" style={[style, { opacity: a, transform: tr }]}>{children}</Animated.View>;
}

const Kartki = ({ n }: { n: number }) => n > 0 ? <View style={{ flexDirection: "row", gap: 1.5, marginHorizontal: 2 }}>{Array.from({ length: Math.min(3, n) }, (_, i) => <View key={i} style={{ width: 5, height: 8, borderRadius: 1, backgroundColor: "#e3191e" }} />)}</View> : null;

/** Zegar MM:SS realizacji TV: minuta z silnika, sekundy płyną w tempie ostatniej minuty meczu (stoi w przerwie i po końcu). */
function ZegarMMSS({ m, cap, styl }: { m: MeczLive; cap: number; styl: object }) {
  const t0 = useRef({ min: m.min, t: Date.now(), dl: 2500 }); const [, tik] = useState(0);
  if (t0.current.min !== m.min) { const now = Date.now(); t0.current = { min: m.min, t: now, dl: Math.max(400, Math.min(12000, now - t0.current.t)) }; }
  const stoi = m.koniec || przerwa(m) || m.min === 0 || !!m.karne;
  useEffect(() => { if (stoi) return; const i = setInterval(() => tik((x) => x + 1), 250); return () => clearInterval(i); }, [stoi]);
  const sek = stoi ? 0 : Math.min(59, Math.floor(((Date.now() - t0.current.t) / t0.current.dl) * 60));
  const min = stoi ? Math.min(m.min, cap) : Math.max(0, m.min - 1);
  return <Text style={styl}>{zegarMMSS(min, sek)}</Text>;
}
/** Wynik „przewraca się” przy golu (skalowanie w pionie, transform). */
function Klapka({ tekst, styl }: { tekst: string; styl: object }) {
  const a = useRef(new Animated.Value(1)).current; const pop = useRef(tekst);
  useEffect(() => { if (pop.current === tekst) return; pop.current = tekst; a.setValue(0); Animated.timing(a, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(1.6)), useNativeDriver: NATYWNIE }).start(); }, [tekst]);
  return <Animated.Text style={[styl, { transform: [{ scaleY: a.interpolate({ inputRange: [0, 1], outputRange: [0.05, 1] }) }] }]}>{tekst}</Animated.Text>;
}

/** Belka wyniku w rogu obrazu — w stylu rozgrywek meczu. */
export function BelkaRozgrywek({ s, m, o, wynik }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; wynik?: [number, number] }) {
  if (czyKadry(o)) return <BelkaKadr s={s} m={m} o={o} wynik={wynik} />; // mecze kadr: belka w skórce turnieju (ui/transmisja/kadry)
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const b = stanBelki(m, wynik); const P = o.paleta, st = o.stylBelki, e = o.elementy;
  const rz = st.typografia.rozmiar;
  const skr = (k: typeof kd) => (k?.skrot ?? k?.nazwa ?? "").slice(0, 3).toUpperCase();
  const [bd] = barwyKlubu(kd?.nazwa ?? ""), [bg] = barwyKlubu(kg?.nazwa ?? "");
  // ——— nagranie telefonem (klasy A/B/C, małe okręgówki, wczesne rundy pucharu podokręgu) ———
  if (o.realizacja === "telefon") {
    const sek = (m.min * 60 + 17) % 3600; const czas = `00:${String(Math.floor(sek / 60)).padStart(2, "0")}:${String(sek % 60).padStart(2, "0")}`;
    return (
      <View pointerEvents="none" style={{ position: "absolute", top: 8, left: 8, right: 8, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#ff3b30" }} />
          <Text style={[{ color: "#fff", fontSize: 11, fontWeight: "800", fontFamily: CZCIONKA }, web({ textShadow: "0 1px 2px #000" })]}>REC {czas}</Text>
          <Text style={[{ color: "#fff", fontSize: 11, fontWeight: "900", fontFamily: CZCIONKA, marginLeft: 6 }, web({ textShadow: "0 1px 2px #000" })]}>{skr(kd)} {b.wynik[0]}:{b.wynik[1]} {skr(kg)}</Text>
        </View>
        {(o.logo || o.logoObraz) && st.logo !== "brak" && <View style={{ opacity: 0.9, alignItems: "flex-end" }}><LogoOprawy o={o} rozmiar={18} plakietka cien={false} /></View>}
      </View>);
  }
  const pTV = profilOprawyTV(o, s.sezon); const cap = m.polowa === 1 ? 45 : m.polowa === 2 ? 90 : m.polowa === 3 ? 105 : 120;
  const biegnie = b.zegar.endsWith("'");
  const zegarTxt = (styl: object) => pTV.zegar === "mmss" && biegnie ? <ZegarMMSS m={m} cap={cap} styl={styl} /> : <Text style={styl}>{b.zegar}</Text>;
  const kolkaKarnych = !!b.karne && pTV.planszaSkladu !== "brak" && !!m.karne; // spec. 3.5: kółka serii pod belką (TV i streamy)
  const jubileusz = pTV.jubileusz && ((m.polowa === 1 && m.min <= 3) || (m.polowa === 2 && m.min >= 46 && m.min <= 48) || przerwa(m)) ? pTV.jubileusz : undefined;
  const herb = (k: typeof kd) => e.herby && k ? <HerbTV klub={k} rozmiar={Math.round(rz * 1.35)} /> : null;
  const pasek = (kol: string) => st.paskiBarw ? <View style={{ width: 3, alignSelf: "stretch", backgroundColor: kol }} /> : null;
  const logo = (o.logo || o.logoObraz) && st.logo !== "brak" ? <LogoOprawy o={o} rozmiar={st.logo === "duze" ? rz * 1.9 : rz * 1.5} maxSzer={st.logo === "duze" ? 64 : 44} plakietka cien={false} znak={o.poziom === 1 && o.rodzaj === "liga"} /> : null;
  const druzyna = (k: typeof kd, kol: string, cz: number, prawa: boolean) => (
    <View style={{ flexDirection: prawa ? "row-reverse" : "row", alignItems: "center", gap: 4, paddingHorizontal: 5 }}>
      {pasek(kol)}{herb(k)}
      <Text style={T(o, { color: P.tekst, fontSize: rz })}>{skr(k)}</Text>
      {e.kartki && <Kartki n={cz} />}
    </View>);
  const wynikTxt = `${b.wynik[0]}${st.ksztalt === "kapsula" ? " : " : " – "}${b.wynik[1]}`;
  const zegar = e.zegar && (
    <View style={{ flexDirection: "row", alignItems: "stretch" }}>
      <View style={{ backgroundColor: P.zegarTlo, paddingHorizontal: 6, justifyContent: "center", minWidth: pTV.zegar === "mmss" ? 44 : 34, alignItems: "center" }}>{zegarTxt(T(o, { color: P.zegarTekst, fontSize: rz - 0.5, fontVariant: ["tabular-nums"] }))}</View>
      {e.doliczony && b.dolicz && <View style={{ backgroundColor: P.akcent2, paddingHorizontal: 4, justifyContent: "center" }}><Text style={T(o, { color: P.tlo, fontSize: rz - 1.5 })}>{b.dolicz}</Text></View>}
    </View>);
  const varChip = e.varSygnal && b.varTeraz && !pTV.var; // przy pełnym VAR stan pokazuje VarTV (warstwa oprawy TV)
  const dodatki = (b.karne || b.dwumecz || varChip || o.faza || jubileusz) ? (
    <View style={{ flexDirection: "row", alignSelf: "center", marginTop: 2, gap: 3 }}>
      {o.faza && st.uklad !== "minimalny" && o.rodzaj !== "liga" && <View style={{ backgroundColor: rgba(P.tlo, 0.9), paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 2, borderLeftWidth: 2, borderLeftColor: P.akcent }}><Text style={T(o, { color: P.tekst, fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{o.faza}</Text></View>}
      {b.karne && <View style={{ backgroundColor: P.akcent, paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 2 }}><Text style={T(o, { color: P.zegarTekst === P.tlo ? P.tlo : "#000", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>KARNE {b.karne[0]}:{b.karne[1]}</Text></View>}
      {kolkaKarnych && <KarneTV m={m} o={o} wBelce />}
      {jubileusz && <View style={[{ backgroundColor: "#c9a54a", paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 2 }, web({ backgroundImage: ZLOTO })]}><Text style={T(o, { color: "#1a1406", fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{jubileusz}</Text></View>}
      {b.dwumecz && <View style={{ backgroundColor: rgba(P.tlo2, 0.95), paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 2 }}><Text style={T(o, { color: P.tekst, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>DWUMECZ {b.dwumecz[0]}:{b.dwumecz[1]}</Text></View>}
      {varChip && <View style={{ backgroundColor: "#ffffff", paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 2 }}><Text style={T(o, { color: "#111", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>VAR · SPRAWDZANIE</Text></View>}
    </View>) : null;
  // ——— tabliczka (stream klubu / ZPN, IV–V liga, okręgówka, puchary ZPN) ———
  if (st.ksztalt === "tabliczka") return (
    <Wejscie o={o} style={POZ_BELKI_TV}>
      <View style={[{ borderRadius: st.promien, overflow: "hidden", borderWidth: 1, borderColor: P.linia }, tloFaktury(o, P.tlo, P.tlo2), web({ boxShadow: "0 2px 8px rgba(0,0,0,0.45)" })]}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 4, paddingVertical: 2 }}>
          {logo && <View style={{ marginRight: 3 }}>{logo}</View>}
          {druzyna(kd, bd, b.czerwone[0], false)}
          <View style={{ backgroundColor: P.wynikTlo, borderRadius: 2, paddingHorizontal: 5, paddingVertical: 0.5 }}><Klapka tekst={`${b.wynik[0]}:${b.wynik[1]}`} styl={T(o, { color: P.wynikTekst, fontSize: rz + 1 })} /></View>
          {druzyna(kg, bg, b.czerwone[1], true)}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: rgba("#000000", 0.35), paddingHorizontal: 5, paddingVertical: 1.5, gap: 5 }}>
          {e.zegar && <View style={{ flexDirection: "row" }}>{zegarTxt(T(o, { color: P.tekst, fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontVariant: ["tabular-nums"] }))}{b.dolicz && e.doliczony ? <Text style={T(o, { color: P.tekst, fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}> {b.dolicz}</Text> : null}</View>}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: "#ff3b30" }} /><Text style={{ color: "#fff", fontSize: 8 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900" }}>LIVE</Text></View>
          <Text style={{ color: rgba("#ffffff", 0.75), fontSize: 8 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "700", maxWidth: 150 }} numberOfLines={1}>{o.znak ?? o.krotka}</Text>
        </View>
      </View>
      {dodatki}
    </Wejscie>);
  // ——— skos / kapsuła / prosty (TV i transmisje lig centralnych, pucharów i UEFA) ———
  const kaps = st.ksztalt === "kapsula", skos = st.ksztalt === "skos";
  return (
    <Wejscie o={o} style={POZ_BELKI_TV}>
      <View style={[{ flexDirection: "row", alignItems: "stretch", borderRadius: kaps ? st.promien : st.promien, overflow: "hidden", height: Math.round(rz * 2.1) },
        st.faktura === "zloto" ? web({ border: "1.5px solid transparent", backgroundImage: `linear-gradient(${P.tlo}, ${P.tlo}), ${ZLOTO}`, backgroundOrigin: "border-box", backgroundClip: "padding-box, border-box" }) : null,
        web({ boxShadow: "0 3px 10px rgba(0,0,0,0.55)" })]}>
        {logo && <View style={[{ justifyContent: "center", paddingHorizontal: 5, backgroundColor: P.tlo2 }, skos ? web({ clipPath: "polygon(0 0, 100% 0, 88% 100%, 0 100%)", paddingRight: 9 }) : null, kaps ? { borderTopLeftRadius: st.promien, borderBottomLeftRadius: st.promien } : null]}>{logo}</View>}
        <View style={[{ flexDirection: "row", alignItems: "center" }, tloFaktury(o, P.tlo, P.tlo2)]}>
          {druzyna(kd, bd, b.czerwone[0], false)}
          <View style={[{ alignSelf: "stretch", justifyContent: "center", paddingHorizontal: kaps ? 9 : 7, backgroundColor: P.wynikTlo }, skos ? web({ clipPath: "polygon(8% 0, 100% 0, 92% 100%, 0 100%)", paddingHorizontal: 10 }) : null]}>
            <Klapka tekst={wynikTxt} styl={T(o, { color: P.wynikTekst, fontSize: rz + 1.5 })} />
          </View>
          {druzyna(kg, bg, b.czerwone[1], true)}
        </View>
        {zegar}
      </View>
      {dodatki}
    </Wejscie>);
}

/** Plansza otwierająca przed pierwszym gwizdkiem. */
export function PlanszaOtwarciaTV({ s, m, o, sedzia }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; sedzia?: string }) {
  const p = planszaOtwarcia(s, m, o, sedzia); const P = o.paleta;
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const tel = o.realizacja === "telefon";
  const zespol = (k: typeof kd) => (
    <View style={{ flex: 1, alignItems: "center", gap: 4 }}>
      {k && <HerbTV klub={k} rozmiar={tel ? 34 : 46} />}
      <Text style={T(o, { color: P.tekst, fontSize: 12, textAlign: "center" })} numberOfLines={2}>{nazwaWyswietlana(k?.nazwa)}</Text>
    </View>);
  return (
    <Wejscie o={o} style={{ marginTop: 8 }}>
      <View style={[{ borderRadius: 10, overflow: "hidden", borderWidth: o.uroczystosc >= 2 ? 1.5 : 1, borderColor: o.uroczystosc >= 2 ? "#e0b84a" : P.linia }, tloFaktury(o, P.tlo, P.tlo2)]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 10, paddingBottom: 6 }}>
          {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={34} maxSzer={110} plakietka />}
          <View style={{ flex: 1 }}>
            <Text style={T(o, { color: P.tekst, fontSize: 14 })} numberOfLines={2}>{p.rozgrywki}</Text>
            <Text style={T(o, { color: P.akcent, fontSize: 11 })} numberOfLines={1}>{[p.faza, o.znak && o.rodzaj === "liga" ? o.znak : ""].filter(Boolean).join(" · ")}</Text>
          </View>
        </View>
        {p.jubileusz && <View style={[{ marginHorizontal: 10, marginBottom: 4, paddingVertical: 2, alignItems: "center", borderRadius: 3 }, { backgroundColor: "#c9a54a" }, web({ backgroundImage: ZLOTO })]}><Text style={T(o, { color: "#1a1406", fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })}>{p.jubileusz}</Text></View>}
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 6 }}>
          {zespol(kd)}
          <Text style={T(o, { color: P.akcent, fontSize: 16, paddingHorizontal: 6 })}>{tel ? "vs" : "—"}</Text>
          {zespol(kg)}
        </View>
        <View style={{ backgroundColor: rgba("#000000", 0.3), paddingHorizontal: 10, paddingVertical: 6, gap: 2 }}>
          <Text style={{ color: "#fff", fontSize: 11, fontFamily: CZCIONKA, fontWeight: "700" }} numberOfLines={1}>🏟 {p.stadion}</Text>
          {p.sedzia && <Text style={{ color: "#dde", fontSize: 11, fontFamily: CZCIONKA }} numberOfLines={1}>Sędzia: {p.sedzia}</Text>}
          {o.realizacja === "telefon" && p.linie.map((t, i) => <Text key={i} style={{ color: rgba("#ffffff", 0.78), fontSize: 10.5 }} numberOfLines={2}>• {t}</Text>)}
          <Text style={{ color: P.akcent2 === "#ffffff" ? rgba("#ffffff", 0.6) : P.akcent2, fontSize: 10, marginTop: 2, fontWeight: "700" }} numberOfLines={1}>{tel ? "📱 " : "📡 "}{p.realizator}</Text>
        </View>
      </View>
    </Wejscie>
  );
}

/** Plansza składów w stylu rozgrywek pod obrazem meczu — lista oprawy TV (numer, nazwisko, oznaczenia wg profilu: (BR)/(K)/(M)
 *  w pakiecie krajowym, „C” w kółku w UEFA i Ekstraklasie; młodzieżowiec tylko tam, gdzie regulamin go wymaga). */
export function PlanszaSkladowLigi({ s, m, o }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek }) {
  const p = useMemo(() => profilOprawyTV(o, s.sezon), [o]);
  const pl = useMemo(() => [planszaSkladuTV(s, m, "dom", o, p), planszaSkladuTV(s, m, "gosc", o, p)] as const, [m.dom.start.join(), m.gosc.start.join()]);
  const [szer, setSzer] = useState(0);
  const naUklad = (e: LayoutChangeEvent) => { const w = e.nativeEvent.layout.width; if (Math.abs(w - szer) > 2) setSzer(w); };
  return <View onLayout={naUklad} style={{ marginTop: 8 }}>{szer > 0 && <PlanszaListySkladowTV s={s} o={o} p={p} pl={[pl[0], pl[1]]} szer={szer} animuj={false} />}</View>;
}

/** Plansza przerwy / końca meczu: wynik, strzelcy, karne, dwumecz, statystyki. */
export function PlanszaWynikuTV({ s, m, o, etap, wynik }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; etap: "przerwa" | "koniec"; wynik?: [number, number] }) {
  if (czyKadry(o)) return <StatystykiKadr s={s} m={m} o={o} etap={etap} wynik={wynik} />; // mecze kadr: statystyki w skórce turnieju
  const P = o.paleta, b = stanBelki(m, wynik); const [sd, sg] = strzelcyPlanszy(s, m);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  const lista = (l: typeof sd, prawa: boolean) => <View style={{ flex: 1, alignItems: prawa ? "flex-end" : "flex-start" }}>{l.map((g, i) => <Text key={i} style={{ color: P.tekst, fontSize: 10.5, lineHeight: 13, fontFamily: CZCIONKA, textAlign: prawa ? "right" : "left" }} numberOfLines={2}>{prawa ? "" : "⚽ "}{g.nazwisko} {g.min}{g.typ === "karny" ? " (k)" : g.typ === "samoboj" ? " (sam.)" : ""}{prawa ? " ⚽" : ""}</Text>)}</View>;
  return (
    <Wejscie o={o} style={{ marginVertical: 8 }}>
      <View style={[{ borderRadius: 10, overflow: "hidden", borderWidth: 1, borderColor: P.linia }, tloFaktury(o, P.tlo, P.tlo2)]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: rgba("#000000", 0.28) }}>
          {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={20} maxSzer={70} plakietka cien={false} />}
          <Text style={T(o, { color: P.akcent, fontSize: 12, flex: 1 })}>{etap === "przerwa" ? "PRZERWA" : "KONIEC MECZU"}</Text>
          <Text style={T(o, { color: rgba("#ffffff", 0.8), fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */ })} numberOfLines={1}>{o.faza}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", padding: 10, gap: 8 }}>
          <View style={{ flex: 1, alignItems: "center", gap: 3 }}>{kd && <HerbTV klub={kd} rozmiar={36} />}<Text style={T(o, { color: P.tekst, fontSize: 11, textAlign: "center" })} numberOfLines={2}>{nazwaWyswietlana(kd?.nazwa)}</Text></View>
          <View style={{ backgroundColor: P.wynikTlo, borderRadius: 6, paddingHorizontal: 14, paddingVertical: 4 }}><Text style={T(o, { color: P.wynikTekst, fontSize: 24 })}>{b.wynik[0]}:{b.wynik[1]}</Text></View>
          <View style={{ flex: 1, alignItems: "center", gap: 3 }}>{kg && <HerbTV klub={kg} rozmiar={36} />}<Text style={T(o, { color: P.tekst, fontSize: 11, textAlign: "center" })} numberOfLines={2}>{nazwaWyswietlana(kg?.nazwa)}</Text></View>
        </View>
        {(sd.length > 0 || sg.length > 0) && <View style={{ flexDirection: "row", paddingHorizontal: 10, paddingBottom: 6, gap: 8 }}>{lista(sd, false)}{lista(sg, true)}</View>}
        {(b.karne || b.dwumecz) && <Text style={T(o, { color: P.akcent, fontSize: 11, textAlign: "center", paddingBottom: 6 })}>{b.karne ? `rzuty karne ${b.karne[0]}:${b.karne[1]}` : ""}{b.karne && b.dwumecz ? " · " : ""}{b.dwumecz ? `dwumecz ${b.dwumecz[0]}:${b.dwumecz[1]}` : ""}</Text>}
      </View>
      <StatystykiPlanszy s={s} m={m} o={o} etap={etap} />
    </Wejscie>
  );
}

/** Statystyki w przerwie / po meczu pod planszą wyniku (paski w barwach drużyn, zawodnik meczu) — wg profilu oprawy TV. */
function StatystykiPlanszy({ s, m, o, etap }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; etap: "przerwa" | "koniec" }) {
  const p = useMemo(() => profilOprawyTV(o, s.sezon), [o]); const [szer, setSzer] = useState(0);
  const st = useMemo(() => { try { return statystykiTV(s, m, p, etap); } catch { return null; } }, [etap, m.min]);
  if (!st) return null;
  return <View onLayout={(e) => { const w = e.nativeEvent.layout.width; if (Math.abs(w - szer) > 2) setSzer(w); }} style={{ marginTop: 6 }}>{szer > 0 && <StatystykiTVKarta s={s} m={m} o={o} p={p} st={st} szer={szer} />}</View>;
}

/** Tabela na żywo (liga) — pozycje ze strzałkami po bieżącym wyniku. */
export function TabelaNaZywoTV({ s, m, o, wynik, wierszy = 8 }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek; wynik?: [number, number]; wierszy?: number }) {
  const t = tabelaNaZywo(s, m, wynik); if (!t) return null; const P = o.paleta;
  const graja = t.wiersze.filter((w) => w.gra).map((w) => w.poz);
  const pokaz = t.wiersze.filter((w) => w.poz <= 3 || graja.some((g) => Math.abs(g - w.poz) <= 1)).slice(0, wierszy);
  return (
    <View style={[{ borderRadius: 10, overflow: "hidden", marginVertical: 8, borderWidth: 1, borderColor: P.linia }, tloFaktury(o, P.tlo, P.tlo2)]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 5, backgroundColor: rgba("#000000", 0.28) }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={18} maxSzer={60} plakietka cien={false} />}
        <Text style={T(o, { color: P.akcent, fontSize: 11.5, flex: 1 })}>TABELA NA ŻYWO</Text>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}><View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: "#ff3b30" }} /><Text style={{ color: "#fff", fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900" }}>LIVE</Text></View>
      </View>
      {pokaz.map((w, i) => { const k = s.kluby[w.klubId]; const przerwa = i > 0 && w.poz - pokaz[i - 1].poz > 1; return (
        <View key={w.klubId} style={[{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 3, gap: 6, backgroundColor: w.gra ? rgba(P.akcent, 0.2) : "transparent" }, przerwa ? { borderTopWidth: 1, borderTopColor: rgba("#ffffff", 0.2), borderStyle: "dashed" as const } : null]}>
          <Text style={T(o, { color: P.tekst, fontSize: 11, width: 18, textAlign: "right" })}>{w.poz}</Text>
          <Text style={{ width: 10, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, color: w.zmiana > 0 ? "#3fd47f" : w.zmiana < 0 ? "#ff6470" : "transparent" }}>{w.zmiana > 0 ? "▲" : w.zmiana < 0 ? "▼" : "•"}</Text>
          {k && <HerbTV klub={k} rozmiar={14} />}
          <NapisDopasowany min={0.75} style={{ flex: 1, color: P.tekst, fontSize: 11, fontFamily: CZCIONKA, fontWeight: w.gra ? "800" : "500" }}>{nazwaWyswietlana(k?.nazwa) ?? ""}</NapisDopasowany>
          <Text style={{ color: rgba("#ffffff", 0.7), fontSize: 10, width: 22, textAlign: "right" }}>{w.m}</Text>
          <Text style={{ color: rgba("#ffffff", 0.7), fontSize: 10, width: 38, textAlign: "right" }}>{w.bramki}</Text>
          <Text style={T(o, { color: P.tekst, fontSize: 11.5, width: 26, textAlign: "right" })}>{w.pkt}</Text>
        </View>); })}
    </View>
  );
}

/** Pasek informacyjny na dole obrazu: pozostałe mecze kolejki i wyniki poprzedniej (przesuwany jak w telewizji). */
export function PasekKolejkiTV({ s, m, o }: { s: StanGry; m: MeczLive; o: OprawaRozgrywek }) {
  const p = pasekKolejki(s, m); const a = useRef(new Animated.Value(0)).current; const cisza = useTrwaPrzedmecz();
  useEffect(() => { const l = Animated.loop(Animated.timing(a, { toValue: 1, duration: 26000, easing: Easing.linear, useNativeDriver: false })); l.start(); return () => l.stop(); }, []);
  if (cisza) return null; // 2.1.25 (S3, za zgodą S7): cisza nakładki podczas przedmeczu nowej sceny 3D (mecz3d/przedmecz/flaga — jedna flaga)
  if (!p || (!p.teraz.length && !p.poprzednia.length)) return null; const P = o.paleta;
  const tekst = [p.teraz.length ? `${o.faza}: ${p.teraz.join("  ·  ")}` : "", p.poprzednia.length ? `POPRZEDNIA KOLEJKA: ${p.poprzednia.join("  ·  ")}` : "", p.lider ? `LIDER: ${p.lider}` : ""].filter(Boolean).join("     ▸     ");
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 20, flexDirection: "row", alignItems: "center", backgroundColor: rgba(P.tlo, 0.92), borderTopWidth: 2, borderTopColor: P.akcent, overflow: "hidden" }}>
      <View style={{ paddingHorizontal: 5, height: "100%", justifyContent: "center", backgroundColor: P.tlo2, zIndex: 2 }}>{(o.logo || o.logoObraz) ? <LogoOprawy o={o} rozmiar={13} maxSzer={50} plakietka cien={false} znak /> : null}</View>
      <View style={{ flex: 1, overflow: "hidden" }}>
        <Animated.Text numberOfLines={1} style={[{ color: P.tekst, fontSize: 10, fontWeight: "800", fontFamily: CZCIONKA, width: 2400 }, { transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [380, -1600] }) }] }]}>{tekst}</Animated.Text>
      </View>
    </View>
  );
}

/** Przerywnik powtórki (spec. różnica 6): pełnoekranowy stinger w stylu rozgrywek (LM — gwiazdy, LE — kanciasta fala, LK —
 *  łagodna fala, krajowe — skos z logo, Ekstraklasa z „100. SEZON LIGI”). Napis „POWTÓRKA” tylko w streamach (profil). */
export function PrzerywnikPowtorki({ o, s }: { o: OprawaRozgrywek; s?: Pick<StanGry, "sezon"> }) {
  if (czyKadry(o)) return null; // mecze kadr: stinger rysuje NakladkaKadr (ui/transmisja/kadry) na obu zboczach powtórki
  const p: ProfilOprawyTV = useMemo(() => profilOprawyTV(o, s?.sezon), [o]);
  const [rozm, setRozm] = useState<{ w: number; h: number } | null>(null); const [poStingerze, setPo] = useState(p.przejscie === "ciecie");
  const a = useRef(new Animated.Value(0)).current; const P = o.paleta;
  useEffect(() => { if (poStingerze) Animated.timing(a, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: NATYWNIE }).start(); }, [poStingerze]);
  const naUklad = (e: LayoutChangeEvent) => { const { width, height } = e.nativeEvent.layout; if (!rozm || Math.abs(rozm.w - width) > 2 || Math.abs(rozm.h - height) > 2) setRozm({ w: width, h: height }); };
  return (
    <View pointerEvents="none" onLayout={naUklad} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0 }}>
      {rozm && !poStingerze && <StingerTV o={o} p={p} W={rozm.w} H={rozm.h} onKoniec={() => setPo(true)} />}
      {poStingerze && p.napisPowtorki && <Animated.View style={[{ position: "absolute", top: 8, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: o.stylBelki.promien, borderLeftWidth: 3, borderLeftColor: P.akcent, opacity: a, transform: [{ translateX: a.interpolate({ inputRange: [0, 1], outputRange: [-40, 0] }) }] }, tloFaktury(o, P.tlo, P.tlo2)]}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={16} maxSzer={56} plakietka cien={false} znak />}
        <Text style={T(o, { color: P.tekst, fontSize: 11 })}>⟲ POWTÓRKA</Text>
      </Animated.View>}
    </View>
  );
}
