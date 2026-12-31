// HUD nowego meczu 3D (etap B planu: kroki 10–13) — nasza oprawa TV, polskie napisy:
//  • tabelka wyniku u góry: herby, 3-literowe skróty, wynik (animowana zmiana), zegar, czerwony znaczek doliczonego „+N”,
//    pod nią na chwilę napis (SPALONY, RZUT WOLNY, AUT, RZUT OD BRAMKI, RZUT ROŻNY, PRZERWA, KONIEC MECZU),
//  • sterowanie dotykowe (gałka ze sprintem, przyciski kontekstowe): hud/Sterowanie.tsx,
//  • mini-mapa ustawienia na dole na środku z podpisem stylu gry.
// Znacznik nad sterowanym zawodnikiem rysuje scena (pozycja z projekcji kamery), tu jest tylko jego wygląd.
import { useEffect, useRef, useState } from "react";
import { Image, Platform, Text, View } from "react-native";
import { useUkladPoziomy } from "../PowlokaPozioma";

export interface StanTabelki {
  skroty: [string, string]; herby: [string | undefined, string | undefined]; barwy: [string, string];
  wynik: [number, number]; zegar: string; dolicz?: string; napis?: string | null; czerwone?: [number, number];
}
const CIEN = Platform.OS === "web" ? ({ textShadow: "0 1px 2px rgba(0,0,0,0.6)" } as object) : {};

/** Skrót 3-literowy klubu (nasza oprawa): pierwsze znaczące słowo nazwy bez przedrostków klubowych. */
export function skrotKlubu(nazwa: string): string {
  const slowa = nazwa.replace(/["„”]/g, "").split(/[\s-]+/).filter((w) => w && !/^(KS|MKS|GKS|LKS|TS|WKS|RKS|KKS|SKS|GLKS|MGKS|UKS|FC|AKS|KP|OKS|ZKS|SK|1\.)$/i.test(w));
  const w = (slowa[0] ?? nazwa).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/gi, "L").replace(/[^A-Za-z]/g, "");
  return w.slice(0, 3).toUpperCase().padEnd(3, "X");
}

/** Napisy, które przy oprawie rozgrywek daje już oprawa sesji 7 — bez dublowania: SPALONY i RZUT KARNY (most), PRZERWA
 *  i KONIEC MECZU (WarstwaPlanszTV przy zmianie okresu), POWTÓRKA (przejście powtórki z logo rozgrywek w moście). */
export const NAPISY_MOSTU = new Set(["SPALONY", "RZUT KARNY", "PRZERWA", "KONIEC MECZU", "POWTÓRKA"]);

/** `tylkoNapis` — przy oprawie rozgrywek (mostOprawyAktywny): belkę wyniku rysuje most sesji 7, scena daje tylko napis
 *  sytuacji (AUT, RZUT ROŻNY, RZUT WOLNY, RZUT OD BRAMKI) pod belką rozgrywek. */
export function Tabelka({ t, tylkoNapis }: { t: StanTabelki; tylkoNapis?: boolean }) {
  const uk = useUkladPoziomy();
  const [blysk, setBlysk] = useState(0); const ost = useRef(t.wynik.join(":"));
  useEffect(() => { const k = t.wynik.join(":"); if (k !== ost.current) { ost.current = k; setBlysk(1); const id = setTimeout(() => setBlysk(0), 1400); return () => clearTimeout(id); } }, [t.wynik[0], t.wynik[1]]);
  const herb = (i: 0 | 1) => t.herby[i]
    ? <Image source={{ uri: t.herby[i] }} style={{ width: 20, height: 20, marginHorizontal: 4 }} resizeMode="contain" />
    : <View style={{ width: 10, height: 20, backgroundColor: t.barwy[i], marginHorizontal: 4, borderRadius: 2 }} />;
  if (tylkoNapis) return t.napis && !NAPISY_MOSTU.has(t.napis) ? (
    <View pointerEvents="none" style={{ position: "absolute", top: uk.strefy.t + 58, alignSelf: "center", alignItems: "center", transform: [{ scale: 0.75 }] }} testID="napis-pod-oprawa">
      <View style={{ backgroundColor: "rgba(10,20,34,0.82)", borderRadius: 4, paddingHorizontal: 12, paddingVertical: 3, borderBottomWidth: 2, borderBottomColor: "#f4c430" }} testID="napis-meczu">
        <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12, letterSpacing: 1.5 }}>{t.napis}</Text>
      </View>
    </View>) : null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: uk.strefy.t + 6, alignSelf: "center", alignItems: "center", transform: [{ scale: 0.75 }] }} testID="tabelka-wyniku">
      <View style={{ flexDirection: "row", alignItems: "stretch", borderRadius: 6, overflow: "hidden", backgroundColor: "rgba(10,20,34,0.88)" }}>
        <View style={{ width: 4, backgroundColor: t.barwy[0] }} />
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 4 }}>
          {herb(0)}<Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, letterSpacing: 1, ...CIEN }}>{t.skroty[0]}</Text>
        </View>
        <View style={{ backgroundColor: blysk ? "#f4c430" : "#e8edf3", paddingHorizontal: 10, justifyContent: "center" }}>
          <Text style={{ color: "#0a1422", fontWeight: "900", fontSize: 16, fontVariant: ["tabular-nums"] }} testID="wynik">{t.wynik[0]} – {t.wynik[1]}</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6 }}>
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 14, letterSpacing: 1, ...CIEN }}>{t.skroty[1]}</Text>{herb(1)}
        </View>
        <View style={{ width: 4, backgroundColor: t.barwy[1] }} />
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, backgroundColor: "rgba(255,255,255,0.08)" }}>
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14, fontVariant: ["tabular-nums"] }} testID="zegar">{t.zegar}</Text>
          {t.dolicz ? <View style={{ marginLeft: 6, backgroundColor: "#d4232f", borderRadius: 3, paddingHorizontal: 4 }}><Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>{t.dolicz}</Text></View> : null}
        </View>
      </View>
      {t.napis ? (
        <View style={{ marginTop: 4, backgroundColor: "rgba(10,20,34,0.82)", borderRadius: 4, paddingHorizontal: 12, paddingVertical: 3, borderBottomWidth: 2, borderBottomColor: "#f4c430" }} testID="napis-meczu">
          <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12, letterSpacing: 1.5 }}>{t.napis}</Text>
        </View>
      ) : null}
    </View>
  );
}

/** Obwódka kropki na ciemnej mapie: ciemne barwy (np. butelkowa zieleń, granat, czerń) dostają jasną, jasne — ciemną; inaczej kropka ginie w tle. */
export function obwodkaKropki(kolor: string): string {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(kolor.trim()); if (!m) return "rgba(255,255,255,0.8)";
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1], [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.55 ? "rgba(255,255,255,0.8)" : "rgba(8,14,22,0.75)";
}

/** Mini-mapa: kropki zawodników obu drużyn (układ ekranu: x boiska w prawo), piłka, podpis stylu gry. */
export function MiniMapa({ kropki, pilka, barwy, styl, boisko = { dl: 105, sz: 68 } }: { kropki: { x: number; z: number; sd: 0 | 1; ja?: boolean }[]; pilka: [number, number]; barwy: [string, string]; styl: string;
  /** wymiary boiska [m] (futsal / plaża z profilu dyscypliny; domyślnie 105 × 68) — mapa w proporcjach boiska */ boisko?: { dl: number; sz: number } }) {
  // rozmiar jak w nowszych filmach: ≈ 12% szerokości × 13% wysokości kadru (FILMY_ANALIZA §7.5), mapa pozioma
  const uk = useUkladPoziomy();
  const obwodka = barwy.map(obwodkaKropki);
  const W = Math.round(Math.max(96, (uk.W || 900) * 0.11)), H = Math.round(W * boisko.sz / boisko.dl), px = (x: number) => ((x + boisko.dl / 2) / boisko.dl) * W, pz = (z: number) => ((z + boisko.sz / 2) / boisko.sz) * H;
  return (
    <View pointerEvents="none" style={{ position: "absolute", bottom: uk.strefy.b + 6, alignSelf: "center", alignItems: "center" }} testID="minimapa">
      <View style={{ width: W, height: H, backgroundColor: "rgba(8,14,22,0.42)", borderWidth: 1, borderColor: "rgba(255,255,255,0.4)", borderRadius: 3 }}>
        <View style={{ position: "absolute", left: W / 2, top: 0, bottom: 0, width: 1, backgroundColor: "rgba(255,255,255,0.5)" }} />
        {kropki.map((k, i) => <View key={i} style={{ position: "absolute", left: px(k.x) - (k.ja ? 4 : 3), top: pz(k.z) - (k.ja ? 4 : 3), width: k.ja ? 8 : 6, height: k.ja ? 8 : 6, borderRadius: 4, backgroundColor: barwy[k.sd], borderWidth: k.ja ? 1.5 : 1, borderColor: k.ja ? "#fff" : obwodka[k.sd] }} />)}
        <View style={{ position: "absolute", left: px(pilka[0]) - 2, top: pz(pilka[1]) - 2, width: 4, height: 4, borderRadius: 2, backgroundColor: "#fff" }} />
      </View>
      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700", marginTop: 2, ...CIEN }}>{styl}</Text>
    </View>
  );
}

/** Znacznik nad sterowanym zawodnikiem: strzałka i nazwisko (pozycję ustawia scena przez ref → style.transform). */
export function Znacznik({ nazwisko, kolor, refEl }: { nazwisko: string; kolor: string; refEl: (e: unknown) => void }) {
  // mała etykieta + mały trójkąt nad głową (FILMY_ANALIZA §7.4: nazwisko ≈ 1,5–2% wysokości kadru)
  return (
    <View ref={refEl as never} pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, alignItems: "center" }} testID="znacznik">
      <View style={{ backgroundColor: "rgba(10,20,34,0.62)", borderRadius: 2, paddingHorizontal: 3, paddingVertical: 0 }}>
        <Text style={{ color: "#fff", fontSize: 7.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "700", letterSpacing: 0.2 }}>{nazwisko}</Text>
      </View>
      <View style={{ width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderTopWidth: 5, borderLeftColor: "transparent", borderRightColor: "transparent", borderTopColor: kolor, marginTop: 1 }} />
    </View>
  );
}
