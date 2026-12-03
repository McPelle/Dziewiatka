// Strój 360° — jeden komponent do obracania CAŁEGO kompletu palcem (dotyk) albo myszą, wszędzie, gdzie gra pokazuje strój:
// profil zawodnika (wprost), zakładka strojów klubu i reprezentacji (wprost), a miniatury (historia kariery, wybór kompletu przed
// meczem, podglądy kadr i klubów europejskich, prezentacja, sklep, zdjęcie drużyny, kreator klubu) — po dotknięciu w oknie 360°.
// Ta część NIE importuje three.js: scena 3D (Widok360 → scena360) to osobny kawałek ładowany przy pierwszym otwarciu podglądu
// (sprawdza: node scripts/paczka/graf.mjs). Do wczytania sceny i bez WebGL działa obrót 2D (przód/tył kompletu ze Studia strojów).
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal, PanResponder, Platform, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { leniwy } from "../leniwe/leniwy";
import { webglDostepny } from "../leniwe/stroj3d";
import { StrojSvg } from "../StrojSvg";
import { uriZasobu } from "../uriZasobu";
import { CZCIONKA, K, web } from "../styl";
import type { OpcjeStroju3D } from "../three/wzorStroju";
import type { PropsWidoku360 } from "./Widok360";
import type { Api360, Cel360, Komplet360, Opcje360, Pogoda360, Tryb360 } from "./typy";
export type { Api360, Cel360, Komplet360, Opcje360 } from "./typy";

const Scena = leniwy<PropsWidoku360>(() => import("./Widok360").then((m) => m.Widok360Scena));
/** Wczytanie kawałka 3D z wyprzedzeniem (np. gdy palec dotknął miniatury). */
export const przygotuj360 = () => { void Scena.wczytaj().catch(() => undefined); };

// ——— kolory tła: studio w barwach klubu ———
const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); const n = parseInt(f, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mieszaj = (a: string, b: string, t: number) => { const A = rgb(a), B = rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
function tloStudia(baza: string, dodatek: string): ViewStyle {
  const s = mieszaj(baza, "#0a0f16", 0.5), z = mieszaj(baza, "#05080d", 0.82), d = mieszaj(dodatek, "#05080d", 0.7);
  return { backgroundColor: z, ...web({ backgroundImage: `radial-gradient(ellipse 70% 55% at 50% 40%, ${s} 0%, ${z} 62%, ${d} 100%)` }) } as ViewStyle;
}

/** Komplet z listy → opcje stroju 3D (jak StrojSvg: naszywka ligi z obrazka, sponsor na piersi, herb, edycja, opaski). */
export function opcjeKompletu(o: Opcje360, k: Komplet360): OpcjeStroju3D {
  const kit = k.kit;
  const nsz = o.naszywka ? (() => { const u = uriZasobu(o.naszywka!.logo); return u ? { uri: u, tlo: o.naszywka!.tlo, obwodka: o.naszywka!.obwodka, prop: o.naszywka!.prop, promien: o.naszywka!.promien } : null; })() : null;
  return {
    baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki, getry: kit.getry, kolnierz: kit.kolnierz, wyglad: kit.wyglad, bramkarz: k.bramkarz,
    numer: k.numer ?? o.numer ?? (k.bramkarz ? 1 : undefined), nazwisko: k.nazwisko ?? o.nazwisko, herb: o.herb ?? null, sponsorzy: o.sponsorzy,
    naszywka: nsz, naszywki: o.naszywki, edycja: k.bramkarz ? undefined : k.edycja ?? o.edycja, opaski: k.opaski ?? o.opaski,
  };
}

// ——— zapas 2D: obrót przód ↔ tył przeciąganiem (bez WebGL i do wczytania sceny 3D) ———
function Obrot2D({ o, k, szer, wys, katPocz, api }: { o: Opcje360; k: Komplet360; szer: number; wys: number; katPocz: number; api?: (a: Api360 | null) => void }) {
  const [kat, setKat] = useState(katPocz);
  const ref = useRef({ start: 0, kat: katPocz }); ref.current.kat = kat;
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
    onPanResponderGrant: () => { ref.current.start = ref.current.kat; },
    onPanResponderMove: (_e, g) => setKat(ref.current.start + (g.dx / Math.max(80, szer)) * Math.PI * 1.7),
    onPanResponderRelease: (_e, g) => { const k2 = ref.current.start + (g.dx / Math.max(80, szer)) * Math.PI * 1.7; setKat(Math.round(k2 / Math.PI) * Math.PI); }, // dosuwa do przodu albo tyłu
  }), [szer]);
  const apiRef = useRef(api); apiRef.current = api;
  useEffect(() => { apiRef.current?.({ reset: () => setKat(0), pokaz: (c) => setKat(c === "plecy" ? Math.PI : 0), ustaw: (kk) => setKat(kk) }); return () => apiRef.current?.(null); }, []);
  const c = Math.cos(kat), tyl = c < 0;
  const W = Math.min(szer * 0.78, wys / 1.5) * (Platform.OS === "web" ? 1 : 0.95);
  const sk = opcjeKompletu(o, k);
  return (
    <View {...pr.panHandlers} style={{ flex: 1, alignItems: "center", justifyContent: "center", ...web({ cursor: "grab", touchAction: "pan-y", userSelect: "none" }) }}>
      <View style={{ transform: [{ scaleX: Math.max(0.06, Math.abs(c)) }] }}>
        <StrojSvg kit={k.kit} szer={W} bramkarz={k.bramkarz} tyl={tyl} numer={tyl ? sk.numer ?? (k.bramkarz ? 1 : 10) : undefined} nazwisko={tyl ? sk.nazwisko : undefined}
          herb={o.herb ?? null} sponsorzy={o.sponsorzy} naszywka={o.naszywka} naszywki={o.naszywki} edycja={sk.edycja} opaski={sk.opaski} />
      </View>
      <View style={{ position: "absolute", bottom: 6, left: "30%", right: "30%", height: 10, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.35)" }} />
    </View>
  );
}

const Chip = ({ t, on, akt, maly }: { t: string; on: () => void; akt?: boolean; maly?: boolean }) => (
  <Pressable onPress={on} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: !!akt }}
    style={{ paddingVertical: maly ? 3 : 5, paddingHorizontal: maly ? 7 : 10, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : "rgba(255,255,255,0.22)", backgroundColor: akt ? "rgba(255,206,71,0.22)" : "rgba(5,8,13,0.55)", marginRight: 5, marginBottom: 5 }}>
    <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: maly ? 10.5 : 12, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
  </Pressable>
);
const Ikona = ({ t, on, opis }: { t: string; on: () => void; opis: string }) => (
  <Pressable onPress={on} hitSlop={6} accessibilityRole="button" accessibilityLabel={opis}
    style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(5,8,13,0.6)", borderWidth: 1, borderColor: "rgba(255,255,255,0.22)", marginLeft: 5 }}>
    <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800", lineHeight: 18 }}>{t}</Text>
  </Pressable>
);
const CELE: [Cel360, string][] = [["przod", "Przód"], ["herb", "Herb"], ["rekaw", "Rękaw"], ["plecy", "Plecy"], ["spodenki", "Spodenki"], ["korki", "Getry i korki"]];

export interface PropsStroj360 extends Opcje360 {
  szer?: number; wys?: number;
  /** pełny widok (okno 360°): wszystkie przełączniki, kadry, gest szczypania bez przewijania strony */ pelny?: boolean;
  /** mały podgląd w karcie (profil): przycisk powiększenia otwiera okno 360° */ kompakt?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Podgląd stroju 360° (wprost na ekranie). */
export function Stroj360(p: PropsStroj360) {
  const { komplety, pelny, kompakt } = p;
  const [idx, setIdx] = useState(Math.min(p.start ?? 0, Math.max(0, komplety.length - 1)));
  const [tryb, setTryb] = useState<Tryb360>(p.tryb ?? (p.zawodnik ? "postac" : "stroj"));
  const [pogoda, setPogoda] = useState<Pogoda360>("lato");
  const [stan, setStan] = useState<"laduje" | "gotowy" | "blad">("laduje");
  const [podp, setPodp] = useState(true);
  const [okno, setOkno] = useState(false);
  const api = useRef<Api360 | null>(null);
  const k = komplety[idx] ?? komplety[0];
  const w3d = Platform.OS === "web" && webglDostepny();
  const komplet = useMemo(() => (k ? { stroj: opcjeKompletu(p, k), tryb, pogoda, zawodnik: p.zawodnik, poziom: p.poziom, osoba: p.osoba } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k, tryb, pogoda, p.zawodnik, p.poziom, p.osoba, p.herb, p.sponsorzy, p.naszywka, p.naszywki, p.edycja, p.opaski, p.numer, p.nazwisko]);
  if (!k || !komplet) return null;
  const szer = p.szer ?? 300, wys = p.wys ?? Math.round(szer * 1.45);
  const pokaz2D = !w3d || stan !== "gotowy";
  return (
    <View style={[{ width: pelny ? "100%" : szer }, p.style]}>
      <View style={[{ width: "100%", height: wys, borderRadius: pelny ? 16 : 12, overflow: "hidden", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" }, tloStudia(k.kit.baza, k.kit.dodatek)]}
        accessibilityLabel={`Strój ${k.etykieta} — przeciągnij, aby obrócić o 360 stopni`}>
        {pokaz2D ? <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, opacity: w3d && stan === "laduje" ? 0.85 : 1 }}><Obrot2D key={idx} o={p} k={k} szer={szer} wys={wys} katPocz={0} api={w3d ? undefined : (a) => (api.current = a)} /></View> : null}
        {w3d && stan !== "blad" ? <Scena komplet={komplet} pelny={!!pelny} api={(a) => (api.current = a)} onStan={(s) => setStan(s)} onDotyk={() => setPodp(false)} /> : null}
        {/* sterowanie w rogu: reset i (w karcie) okno 360° */}
        <View style={{ position: "absolute", top: 6, right: 6, flexDirection: "row" }} pointerEvents="box-none">
          {!kompakt ? <Ikona t="⟲" opis="Ustaw przodem" on={() => api.current?.reset()} /> : null}
          {kompakt ? <Ikona t="⤢" opis="Pełny podgląd 360°" on={() => setOkno(true)} /> : null}
        </View>
        {w3d && stan === "laduje" ? <Text style={{ position: "absolute", left: 8, top: 8, color: "rgba(255,255,255,0.7)", fontSize: 10, fontFamily: CZCIONKA }}>3D…</Text> : null}
        {podp && !kompakt ? (
          <View pointerEvents="none" style={{ position: "absolute", bottom: 8, left: 0, right: 0, alignItems: "center" }}>
            <Text style={{ color: "rgba(255,255,255,0.82)", fontSize: 11.5, fontFamily: CZCIONKA, backgroundColor: "rgba(0,0,0,0.35)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, overflow: "hidden" }}>
              ↔ przeciągnij, by obrócić · {Platform.OS === "web" ? "kółko/szczypanie" : "szczypanie"} — zbliżenie · dwuklik — przód
            </Text>
          </View>
        ) : null}
        {kompakt ? <Text pointerEvents="none" style={{ position: "absolute", bottom: 3, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,0.75)", fontSize: 9.5, fontWeight: "700", fontFamily: CZCIONKA }}>↔ 360°</Text> : null}
      </View>
      {/* przełączniki: komplet, z zawodnikiem / sam strój, pogoda, kadry */}
      {komplety.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}>
          {komplety.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === idx} maly={kompakt} on={() => { setIdx(i); setStan((s) => (s === "blad" ? s : "laduje")); }} />)}
        </ScrollView>
      ) : kompakt ? <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 3, fontWeight: "700", fontFamily: CZCIONKA }}>{k.etykieta}</Text> : null}
      {!kompakt && w3d && stan !== "blad" ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
          <Chip t="Z zawodnikiem" akt={tryb === "postac"} on={() => setTryb("postac")} />
          <Chip t="Sam strój" akt={tryb === "stroj"} on={() => setTryb("stroj")} />
          {tryb === "postac" ? <Chip t={pogoda === "zima" ? "❄ Zimowy (termo, rękawiczki)" : "☀ Letni"} akt={pogoda === "zima"} on={() => setPogoda((x) => (x === "zima" ? "lato" : "zima"))} /> : null}
        </View>
      ) : null}
      {!kompakt ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 2 }}>
          {CELE.filter(([c]) => w3d || c === "przod" || c === "plecy").map(([c, t]) => <Chip key={c} t={t} maly on={() => { setPodp(false); api.current?.pokaz(c); }} />)}
        </View>
      ) : null}
      {kompakt && okno ? <Okno360 widoczny onZamknij={() => setOkno(false)} opcje={(({ szer: _s, wys: _w, pelny: _p, kompakt: _k, style: _st, ...o }) => ({ ...o, start: idx, tryb }))(p)} /> : null}
    </View>
  );
}

/** Pełnoekranowe okno 360° (modal). */
export function Okno360({ widoczny, onZamknij, opcje }: { widoczny: boolean; onZamknij: () => void; opcje: Opcje360 }) {
  if (!widoczny) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZamknij}>
      <View style={{ flex: 1, backgroundColor: "rgba(3,6,10,0.94)", paddingTop: 10, paddingHorizontal: 10, paddingBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, maxWidth: 720, width: "100%", alignSelf: "center" }}>
          <Text style={{ flex: 1, color: K.tekst, fontSize: 16, fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={1}>{opcje.tytul ?? "Strój 360°"}</Text>
          <Pressable onPress={onZamknij} hitSlop={10} accessibilityRole="button" accessibilityLabel="Zamknij podgląd stroju"
            style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.3)" }}>
            <Text style={{ color: K.tekst, fontWeight: "800", fontFamily: CZCIONKA }}>✕ Zamknij</Text>
          </Pressable>
        </View>
        <OknoTresc opcje={opcje} />
      </View>
    </Modal>
  );
}
function OknoTresc({ opcje }: { opcje: Opcje360 }) {
  const [rozm, setRozm] = useState<{ w: number; h: number } | null>(null);
  return (
    <View style={{ flex: 1, maxWidth: 720, width: "100%", alignSelf: "center" }} onLayout={(e) => setRozm({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {rozm ? <Stroj360 {...opcje} pelny szer={rozm.w} wys={Math.max(240, rozm.h - (rozm.w < 420 ? 118 : 96))} /> : null}
    </View>
  );
}

/** Miniatura stroju (statyczna) — dotknięcie otwiera okno 360°. */
export function Dotknij360({ opcje, children, style }: { opcje: Opcje360; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [okno, setOkno] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOkno(true)} onPressIn={przygotuj360} accessibilityRole="imagebutton" accessibilityLabel="Obejrzyj strój w 360°" style={[style, web({ cursor: "zoom-in" }) as ViewStyle]}>{children}</Pressable>
      <Okno360 widoczny={okno} onZamknij={() => setOkno(false)} opcje={opcje} />
    </>
  );
}
