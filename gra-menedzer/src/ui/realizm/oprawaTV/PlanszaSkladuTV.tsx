// Plansza składu drużyny jak w telewizji (engine/realizmMeczu/oprawaTV.planszaSkladuTV) w dwóch realnych wariantach (spec. 3.2):
// • „pół ekranu” (nadawca publiczny: Betclic 1./2. Liga, STS PP, Superpuchar, eliminacje UEFA — wzorzec ze zrzutu gracza):
//   nagłówek w barwach klubu z herbem i pełną nazwą, lista nr — imię i nazwisko z (BR)/(K)/(M), po prawej boisko z ustawieniem
//   i koszulkami z numerami, na dole „TRENER”, w rogu logo ligi i znak realizatora;
// • „pełny ekran” (Ekstraklasa, LM/LE/LK, kadry): boisko na całą szerokość (poziomo albo pionowo wg ekranu), koszulki z numerem
//   i nazwiskiem pod spodem, „C” kapitana w kółku, rezerwowi w kolumnie, trener na dole.
// Wejście: kaskada wierszy (~50 ms), koszulki pojawiają się po kolei — jedna oś animacji (transform/opacity).
import type { ReactNode } from "react";
import { Animated, Text, View } from "react-native";
import type { StanGry } from "../../../engine/types";
import type { KoszulkaTV, PlanszaSkladuTV, ProfilOprawyTV, ZawodnikPlanszy } from "../../../engine/realizmMeczu/oprawaTV";
import { miesz, rgba, type OprawaRozgrywek } from "../../../engine/realizmMeczu/oprawaRozgrywek";
import { HerbTV } from "../../transmisja/HerbTV"; // herb na grafice TV — zawsze bez tła
import { CZCIONKA } from "../../styl";
import { LogoOprawy } from "./LogoOprawy";
import { KolkoKapitana, KoszulkaWektor, MurawaTV, ZnakRealizatora, kaskada, napisNaTle, nazwiskoNaPlansze, tekstTV, useOs, NapisDopasowany, krotszeNazwiska } from "./wspolne";

export interface KomplecikTV { pole: KoszulkaTV; br: KoszulkaTV }
interface Props { s: StanGry; o: OprawaRozgrywek; p: ProfilOprawyTV; pl: PlanszaSkladuTV; szer: number; wys: number; kit?: KomplecikTV; animuj?: boolean }

/** Pozycja koszulki na boisku planszy (y — od własnej bramki 0–100; x — od lewej linii). */
const naPionowym = (z: ZawodnikPlanszy, w: number, h: number) => ({ left: (z.x / 100) * w, top: h * (0.93 - z.y * 0.0093) });
const naPoziomym = (z: ZawodnikPlanszy, w: number, h: number) => ({ left: w * (0.07 + z.y * 0.0093), top: (z.x / 100) * h });

function Naglowek({ s, o, p, pl, wys, a }: { s: StanGry; o: OprawaRozgrywek; p: ProfilOprawyTV; pl: PlanszaSkladuTV; wys: number; a: Animated.Value }) {
  const [b1, b2] = pl.barwy; const nap = napisNaTle(b1); const k = s.kluby[pl.klubId];
  const op = a.interpolate({ inputRange: [0, 0.18], outputRange: [0, 1], extrapolate: "clamp" });
  const tx = a.interpolate({ inputRange: [0, 0.22], outputRange: [-40, 0], extrapolate: "clamp" });
  const fs = Math.max(13, Math.min(22, wys * 0.36));
  return (
    <Animated.View style={{ opacity: op, transform: [{ translateX: tx }] }}>
      <View style={{ height: wys, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, backgroundColor: b1 }}>
        {k && <HerbTV klub={k} rozmiar={Math.round(wys * 0.74)} />}
        <NapisDopasowany dwaWiersze style={tekstTV(p, { flex: 1, color: nap, fontSize: fs, textTransform: "uppercase" })}>{pl.nazwa}</NapisDopasowany>
        <Text style={tekstTV(p, { color: rgba(nap, 0.8), fontSize: fs * 0.62 })}>{pl.formacjaKrotka}</Text>
      </View>
      <View style={{ height: 4, backgroundColor: b2 === b1 ? miesz(b1, "#ffffff", 0.5) : b2 }} />
    </Animated.View>
  );
}

function Stopka({ o, p, pl, a, fs }: { o: OprawaRozgrywek; p: ProfilOprawyTV; pl: PlanszaSkladuTV; a: Animated.Value; fs: number }) {
  const P = o.paleta;
  const op = a.interpolate({ inputRange: [0, 0.75, 0.95], outputRange: [0, 0, 1], extrapolate: "clamp" });
  return (
    <Animated.View style={{ opacity: op, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: rgba("#000000", 0.32), borderTopWidth: 1, borderTopColor: rgba(P.akcent, 0.5) }}>
      <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.82 })}>{p.trener}</Text>
      <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs, fontWeight: "700" })} numberOfLines={1}>{pl.trener}</Text>
      {pl.stopka ? <Text style={{ color: rgba("#ffffff", 0.6), fontSize: fs * 0.72, fontFamily: CZCIONKA }} numberOfLines={1}>{pl.stopka}</Text> : null}
      {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={Math.round(fs * 1.7)} maxSzer={70} plakietka cien={false} />}
      {p.znakRealizatora === "nadawca" && <ZnakRealizatora nazwa={o.realizator} akcent={P.akcent} />}
    </Animated.View>
  );
}

/** Oznaczenia za nazwiskiem: (BR) (K) (M) albo „C” w kółku. */
function Oznaczenia({ z, p, kolor, fs }: { z: ZawodnikPlanszy; p: ProfilOprawyTV; kolor: string; fs: number }) {
  const O = p.oznaczenia; const t: string[] = [];
  if (z.br && O.br) t.push(`(${O.br})`);
  if (z.k && !O.kolkoKapitana) t.push(`(${O.k})`);
  if (z.m && O.m) t.push(`(${O.m})`);
  return <>
    {t.length > 0 && <Text style={tekstTV(p, { color: kolor, fontSize: fs * 0.86, marginLeft: 4 })}>{t.join(" ")}</Text>}
    {z.k && O.kolkoKapitana && <View style={{ marginLeft: 4 }}><KolkoKapitana rozmiar={fs * 1.05} /></View>}
  </>;
}

/** Koszulki XI na boisku (pojawiają się po kolei). */
function Koszulki({ p, pl, kit, w, h, pionowo, a, podpis, fs }: { p: ProfilOprawyTV; pl: PlanszaSkladuTV; kit: KomplecikTV; w: number; h: number; pionowo: boolean; a: Animated.Value; podpis: boolean; fs: number }) {
  const r = Math.max(18, Math.min(46, pionowo ? Math.min(w / 5.2, h / 8.2) : Math.min(w / 9, h / 5.6)));
  // kolejność pojawiania się: od bramkarza do napastników
  const kol = [...pl.xi].sort((x, y) => x.y - y.y);
  return <>{kol.map((z, i) => {
    const pos = pionowo ? naPionowym(z, w, h) : naPoziomym(z, w, h); const k = kaskada(a, i, kol.length, 0.3, 1);
    const przes = Math.max(0, r * 1.4 - pos.left) - Math.max(0, pos.left + r * 1.4 - w); // 2.1.24: koszulka przy krawędzi murawy — podpis w ramce
    return (
      <Animated.View key={z.id} style={{ position: "absolute", left: pos.left - r * 1.4, top: pos.top - r / 2, width: r * 2.8, alignItems: "center", opacity: k.opacity, transform: [{ scale: k.sk }] }}>
        <KoszulkaWektor kit={z.br ? kit.br : kit.pole} nr={z.nr} rozmiar={r} />
        {z.k && p.oznaczenia.kolkoKapitana && <View style={{ position: "absolute", top: -2, left: r * 1.4 + r * 0.32 }}><KolkoKapitana rozmiar={Math.max(11, r * 0.36)} /></View>}
        {podpis && <NapisDopasowany min={0.6} style={tekstTV(p, { alignSelf: "stretch", color: "#fff", fontSize: fs, textAlign: "center", marginTop: -1, textTransform: "uppercase", textShadowColor: "rgba(0,0,0,0.9)", textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 }, ...(przes ? { transform: [{ translateX: przes }] } : {}) })}>{z.nazwisko}</NapisDopasowany>}
      </Animated.View>);
  })}</>;
}

export function domyslnyKomplet(pl: PlanszaSkladuTV): KomplecikTV { return { pole: pl.koszulka, br: pl.koszulkaBr }; }

/** Plansza „pół ekranu” — wzorzec nadawcy publicznego. */
export function PlanszaPolEkranuTV({ s, o, p, pl, szer, wys, kit, animuj = true }: Props) {
  const a = useOs(1300, animuj);
  const P = o.paleta; const K = kit ?? domyslnyKomplet(pl);
  const W = Math.round(Math.min(szer, szer > wys * 1.15 ? Math.max(420, szer * 0.6) : szer));
  const H = Math.round(Math.min(wys, W * (szer > wys * 1.15 ? 0.78 : 1.02)));
  const hNag = Math.max(34, Math.min(56, H * 0.12)); const hSt = Math.max(28, H * 0.08);
  const hCial = H - hNag - 4 - hSt - 12;
  const rowH = hCial / 11.2; const fs = Math.max(10.5, Math.min(17, rowH * 0.56));
  const wLista = W * 0.56, wBoisko = W - wLista - 16;
  const znakow = Math.floor((wLista - fs * 2.4 - fs * 4) / (fs * 0.52));
  return (
    <View style={{ width: W, height: H, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo }}>
      <Naglowek s={s} o={o} p={p} pl={pl} wys={hNag} a={a} />
      <View style={{ flexDirection: "row", height: hCial + 12, paddingVertical: 6, paddingHorizontal: 6, gap: 4, backgroundColor: miesz(P.tlo, P.tlo2, 0.4) }}>
        <View style={{ width: wLista }}>
          {pl.xi.map((z, i) => { const k = kaskada(a, i, pl.xi.length, 0.12, 0.8); return (
            <Animated.View key={z.id} style={{ height: rowH, flexDirection: "row", alignItems: "center", opacity: k.opacity, transform: [{ translateX: k.tx }], backgroundColor: i % 2 ? "transparent" : rgba("#ffffff", 0.05), borderRadius: 2 }}>
              <Text style={tekstTV(p, { width: fs * 2.1, textAlign: "right", color: P.akcent, fontSize: fs, marginRight: fs * 0.5 })}>{z.nr}</Text>
              <Text style={tekstTV(p, { color: P.tekst, fontSize: fs, fontWeight: "700", flexShrink: 1 })} numberOfLines={1}>{nazwiskoNaPlansze(z.imie, z.nazwisko, znakow)}</Text>
              <Oznaczenia z={z} p={p} kolor={P.akcent} fs={fs} />
            </Animated.View>); })}
        </View>
        <MurawaTV szer={wBoisko} wys={hCial} pionowo kolor={miesz("#1f6a34", P.tlo, 0.25)}>
          <Koszulki p={p} pl={pl} kit={K} w={wBoisko} h={hCial} pionowo a={a} podpis={wBoisko >= 150} fs={Math.max(7.5, fs * 0.58)} />
        </MurawaTV>
      </View>
      <Stopka o={o} p={p} pl={pl} a={a} fs={Math.max(10.5, fs * 0.9)} />
    </View>
  );
}

/** Plansza „pełny ekran” — Ekstraklasa, UEFA, kadry. */
export function PlanszaPelnyEkranTV({ s, o, p, pl, szer, wys, kit, animuj = true }: Props) {
  const a = useOs(1400, animuj);
  const P = o.paleta; const K = kit ?? domyslnyKomplet(pl);
  const poziomo = szer > wys * 1.15;
  const W = Math.round(szer), H = Math.round(wys);
  const hNag = Math.max(36, Math.min(60, H * (poziomo ? 0.13 : 0.07)));
  const hSt = Math.max(30, H * 0.06);
  const fs = Math.max(10, Math.min(15, W / (poziomo ? 62 : 34)));
  // boisko: poziomo — 72% szerokości, rezerwowi z prawej; pionowo — pod nagłówkiem, rezerwowi niżej w dwóch kolumnach
  const bW = poziomo ? W * 0.7 : W - 16;
  const bH = poziomo ? H - hNag - hSt - 20 : Math.min(H * 0.6, bW * 1.35);
  const rez = pl.rezerwowi;
  const Rezerwowi = ({ kolumny }: { kolumny: number }) => (
    <View style={{ flex: 1, paddingHorizontal: 8, paddingTop: 4 }}>
      <Text style={tekstTV(p, { color: P.akcent, fontSize: fs * 0.9, marginBottom: 3 })}>REZERWOWI</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {rez.map((z, i) => { const k = kaskada(a, i, rez.length, 0.5, 1); return (
          <Animated.View key={z.id} style={{ width: `${100 / kolumny}%` as `${number}%`, flexDirection: "row", alignItems: "center", paddingVertical: 1.5, opacity: k.opacity }}>
            <Text style={tekstTV(p, { width: fs * 1.9, textAlign: "right", color: P.akcent, fontSize: fs * 0.92, marginRight: 5 })}>{z.nr}</Text>
            <NapisDopasowany min={0.85} warianty={krotszeNazwiska(z.imie, z.nazwisko)} style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 0.92, fontWeight: "700" })}>{nazwiskoNaPlansze(z.imie, z.nazwisko, kolumny > 1 ? 16 : 22)}</NapisDopasowany>
          </Animated.View>); })}
      </View>
    </View>);
  return (
    <View style={{ width: W, height: H, borderRadius: 6, overflow: "hidden", backgroundColor: P.tlo }}>
      <View style={{ flexDirection: "row", alignItems: "stretch" }}>
        <View style={{ flex: 1 }}><Naglowek s={s} o={o} p={p} pl={pl} wys={hNag} a={a} /></View>
        {(o.logo || o.logoObraz) && <View style={{ justifyContent: "center", paddingHorizontal: 8, backgroundColor: P.tlo2 }}><LogoOprawy o={o} rozmiar={Math.round(hNag * 0.62)} maxSzer={90} plakietka cien={false} /></View>}
      </View>
      <View style={{ flex: 1, flexDirection: poziomo ? "row" : "column", padding: 8, gap: 6 }}>
        <MurawaTV szer={bW} wys={bH} pionowo={!poziomo} kolor={miesz("#1f6a34", P.tlo, 0.3)}>
          <Koszulki p={p} pl={pl} kit={K} w={bW} h={bH} pionowo={!poziomo} a={a} podpis fs={Math.max(8, fs * 0.78)} />
        </MurawaTV>
        <Rezerwowi kolumny={poziomo ? 1 : 2} />
      </View>
      <Stopka o={o} p={p} pl={{ ...pl, stopka: "" }} a={a} fs={fs} />
    </View>
  );
}

/** Plansza składu wg profilu (pół ekranu / pełny ekran); `lista` i `brak` — patrz PlanszaListySkladowTV. */
export function PlanszaSkladuTV(props: Props) {
  return props.p.planszaSkladu === "pelnyEkran" ? <PlanszaPelnyEkranTV {...props} /> : <PlanszaPolEkranuTV {...props} />;
}

/** Statyczna plansza „SKŁADY” streamu (związek, klub): dwie kolumny tekstu z herbami — jak szablon w OBS. */
/** 2.1.23 (hala i plaża): `herb` — herb drużyny spoza klubów świata gry (sam, bez tła) po stronie planszy; pusty `trener` — bez wiersza
 *  trenera (dane drużyny go nie mają). Bez tych pól — jak dotąd.
 *  2.1.27 (sesja 3, nagrania transmisji FE): `portret` — portret zawodnika podstawowego składu przed numerem (plansza składów hali z twarzami);
 *  bez pola — wiersze jak dotąd. */
export function PlanszaListySkladowTV({ s, o, p, pl, szer, animuj = true, herb, portret }: { s: StanGry; o: OprawaRozgrywek; p: ProfilOprawyTV; pl: [PlanszaSkladuTV, PlanszaSkladuTV]; szer: number; animuj?: boolean; herb?: (strona: "dom" | "gosc", rozmiar: number) => ReactNode; portret?: (strona: "dom" | "gosc", z: ZawodnikPlanszy, rozmiar: number) => ReactNode }) {
  const a = useOs(700, animuj);
  const P = o.paleta; const W = Math.min(szer, 560); const fs = Math.max(10.5, Math.min(14, W / 34));
  return (
    <Animated.View style={{ width: W, borderRadius: 6, overflow: "hidden", backgroundColor: rgba(P.tlo, 0.94), opacity: a }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, padding: 8, backgroundColor: P.tlo2 }}>
        {(o.logo || o.logoObraz) && <LogoOprawy o={o} rozmiar={22} maxSzer={70} plakietka cien={false} />}
        <Text style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs * 1.15 })}>SKŁADY</Text>
        <Text style={tekstTV(p, { color: rgba("#ffffff", 0.75), fontSize: fs * 0.8 })} numberOfLines={1}>{o.faza}</Text>
      </View>
      <View style={{ flexDirection: "row", padding: 8, gap: 10 }}>
        {pl.map((x) => { const k = s.kluby[x.klubId]; return (
          <View key={x.strona} style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 4, paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: x.barwy[0] }}>
              {k ? <HerbTV klub={k} rozmiar={20} /> : herb?.(x.strona, 20) ?? null}
              <NapisDopasowany style={tekstTV(p, { flex: 1, color: P.tekst, fontSize: fs, textTransform: "uppercase" })}>{x.nazwa}</NapisDopasowany>
            </View>
            {x.xi.map((z) => (
              <View key={z.id} style={{ flexDirection: "row", alignItems: "center", paddingVertical: portret ? 2 : 1 }}>
                {portret ? <View style={{ width: Math.round(fs * 2.3), height: Math.round(fs * 2.3), marginRight: 2, borderRadius: Math.round(fs * 1.15), overflow: "hidden", backgroundColor: rgba(x.barwy[0], 0.35) }}>{portret(x.strona, z, Math.round(fs * 2.3))}</View> : null}
                <Text style={tekstTV(p, { width: fs * 1.8, textAlign: "right", color: P.akcent, fontSize: fs * 0.92, marginRight: 4 })}>{z.nr}</Text>
                <Text style={tekstTV(p, { color: P.tekst, fontSize: fs * 0.92, fontWeight: "600", flexShrink: 1 })} numberOfLines={1}>{nazwiskoNaPlansze(z.imie, z.nazwisko, 18)}</Text>
                <Oznaczenia z={z} p={p} kolor={P.akcent} fs={fs * 0.92} />
              </View>))}
            {x.rezerwowi.length > 0 && <Text style={{ color: rgba("#ffffff", 0.6), fontSize: fs * 0.78, marginTop: 4, fontFamily: CZCIONKA }} numberOfLines={3}>Rezerwowi: {x.rezerwowi.map((z) => `${z.nr} ${z.nazwisko}`).join(", ")}</Text>}
            {x.trener ? <Text style={{ color: rgba("#ffffff", 0.7), fontSize: fs * 0.8, marginTop: 3, fontFamily: CZCIONKA }} numberOfLines={1}>{p.trener === "TRENER" ? "Trener" : "Selekcjoner"}: {x.trener}</Text> : null}
          </View>); })}
      </View>
    </Animated.View>
  );
}
