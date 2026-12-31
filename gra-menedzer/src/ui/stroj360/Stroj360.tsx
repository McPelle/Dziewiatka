// Strój 360° — jeden komponent do obracania CAŁEGO kompletu palcem (dotyk) albo myszą, wszędzie, gdzie gra pokazuje strój:
// profil zawodnika (wprost), zakładka strojów klubu i reprezentacji (wprost), a miniatury (historia kariery, wybór kompletu przed
// meczem, podglądy kadr i klubów europejskich, prezentacja, sklep, zdjęcie drużyny, kreator klubu) — po dotknięciu w oknie 360°.
// Ta część NIE importuje three.js: scena 3D (Widok360 → scena360) to osobny kawałek ładowany przy pierwszym otwarciu podglądu
// (sprawdza: node scripts/paczka/graf.mjs). Do wczytania sceny i bez WebGL działa obrót 2D (przód/tył kompletu ze Studia strojów).
import { krojNaKoszulce } from "../../engine/wygladDodatki";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Modal, PanResponder, Platform, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { leniwy } from "../leniwe/leniwy";
import { webglDostepny } from "../leniwe/stroj3d";
import { StrojSvg } from "../StrojSvg";
import { uriZasobu } from "../uriZasobu";
import { CZCIONKA, K, TLO_OKNA_PELNEGO, web } from "../styl";
import type { OpcjeStroju3D } from "../three/wzorStroju";
import type { PropsWidoku360 } from "./Widok360";
import { wyborSprzetu } from "../../engine/wygladOsoby";
import { POGODY_360, type Api360, type Cel360, type Getry360, type Komplet360, type Opcje360, type Pogoda360, type Rekaw360, type Tryb360 } from "./typy";
import { PrzyciskZamknij } from "../ds/zamknij";
import { wstrzymajObrazy3D } from "../obraz3d/wstrzymanie";
import { oznaczEkran } from "../stabilnosc/czarnaSkrzynka";
export type { Api360, Cel360, Komplet360, Opcje360, Rozgrywki360 } from "./typy";

const Scena = leniwy<PropsWidoku360>(() => import("./Widok360").then((m) => m.Widok360Scena));
/** Wczytanie kawałka 3D z wyprzedzeniem (np. gdy palec dotknął miniatury). */
export const przygotuj360 = () => { void Scena.wczytaj().catch(() => undefined); };

/** Komplet z listy → opcje stroju 3D (jak StrojSvg: naszywka ligi z obrazka, sponsor na piersi, herb, edycja, opaski). */
export function opcjeKompletu(o: Opcje360, k: Komplet360): OpcjeStroju3D {
  const kit = k.kit;
  const nsz = o.naszywka ? (() => { const u = uriZasobu(o.naszywka!.logo); return u ? { uri: u, tlo: o.naszywka!.tlo, obwodka: o.naszywka!.obwodka, prop: o.naszywka!.prop, promien: o.naszywka!.promien } : null; })() : null;
  return {
    baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki, getry: kit.getry, kolnierz: kit.kolnierz, wyglad: kit.wyglad, bramkarz: k.bramkarz,
    numer: (k.numer ?? o.numer ?? (k.bramkarz ? 1 : undefined)) || undefined, nazwisko: k.nazwisko ?? o.nazwisko, herb: o.herb ?? null, sponsorzy: o.sponsorzy,
    ...(o.zawodnik?.dna != null ? { krojNapisu: krojNaKoszulce(o.zawodnik.dna, { poziom: o.poziom, klub: o.zawodnik.klubId ?? undefined }) } : {}), // 2.1.10: krój napisu (kreator: wybór zawodnika)
    naszywka: nsz, naszywki: o.naszywki, edycja: k.bramkarz ? undefined : k.edycja ?? o.edycja, opaski: (() => { const op = k.opaski ?? o.opaski, wl = wyborSprzetu(o.zawodnik?.dna).opaskaRamie; return wl && !k.bramkarz ? { ...op, wlasna: wl } : op; })(), // P21: własna opaska na ramię z kreatora
  };
}

// ——— zapas 2D: obrót przód ↔ tył przeciąganiem (bez WebGL i do wczytania sceny 3D) ———
function Obrot2D({ o, k, szer, wys, katPocz, api, onStukniecie, chwilowy }: { /** scena 3D właśnie się wczytuje: bez renderu miniatury w drugim kontekście WebGL (pamięć i czas telefonu) */ chwilowy?: boolean; o: Opcje360; k: Komplet360; szer: number; wys: number; katPocz: number; api?: (a: Api360 | null) => void; onStukniecie?: () => void }) {
  const stuk = useRef(onStukniecie); stuk.current = onStukniecie;
  const [kat, setKat] = useState(katPocz);
  const ref = useRef({ start: 0, kat: katPocz }); ref.current.kat = kat;
  const pr = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
    onPanResponderGrant: () => { ref.current.start = ref.current.kat; },
    onPanResponderMove: (_e, g) => setKat(ref.current.start + (g.dx / Math.max(80, szer)) * Math.PI * 1.7),
    onPanResponderRelease: (_e, g) => { if (Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6 && stuk.current) { stuk.current(); return; } const k2 = ref.current.start + (g.dx / Math.max(80, szer)) * Math.PI * 1.7; setKat(Math.round(k2 / Math.PI) * Math.PI); }, // dosuwa do przodu albo tyłu
  }), [szer]);
  const apiRef = useRef(api); apiRef.current = api;
  useEffect(() => { apiRef.current?.({ reset: () => setKat(0), pokaz: (c) => setKat(c === "plecy" ? Math.PI : 0), ustaw: (kk) => setKat(kk) }); return () => apiRef.current?.(null); }, []);
  const c = Math.cos(kat), tyl = c < 0;
  const W = Math.min(szer * 0.78, wys / 1.5) * (Platform.OS === "web" ? 1 : 0.95);
  const sk = opcjeKompletu(o, k);
  return (
    <View {...pr.panHandlers} style={{ flex: 1, alignItems: "center", justifyContent: "center", ...web({ cursor: "grab", touchAction: "pan-y", userSelect: "none" }) }}>
      <View style={{ transform: [{ scaleX: Math.max(0.06, Math.abs(c)) }] }}>
        <StrojSvg tylkoZPamieci={chwilowy} kit={k.kit} szer={W} bramkarz={k.bramkarz} tyl={tyl} numer={tyl ? sk.numer ?? (k.bramkarz ? 1 : 10) : undefined} nazwisko={tyl ? sk.nazwisko : undefined}
          herb={o.herb ?? null} sponsorzy={o.sponsorzy} naszywka={o.naszywka} naszywki={o.naszywki} edycja={sk.edycja} opaski={sk.opaski} />
      </View>
    </View>
  );
}

const Chip = ({ t, on, akt, maly }: { t: string; on: () => void; akt?: boolean; maly?: boolean }) => (
  <Pressable onPress={on} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: !!akt }}
    style={{ paddingVertical: maly ? 3 : 5, paddingHorizontal: maly ? 7 : 10, borderRadius: 14, borderWidth: 1, borderColor: akt ? K.akcent : "rgba(255,255,255,0.22)", backgroundColor: akt ? "rgba(255,206,71,0.22)" : "rgba(5,8,13,0.55)", marginRight: 5, marginBottom: 5 }}>
    <Text style={{ color: akt ? K.akcent : K.tekst, fontSize: maly ? 10.5 : 12, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
  </Pressable>
);
const CELE: [Cel360, string][] = [["przod", "Przód"], ["herb", "Herb"], ["rekaw", "Rękaw"], ["plecy", "Plecy"], ["spodenki", "Spodenki"], ["korki", "Getry i korki"]];

export interface PropsStroj360 extends Opcje360 {
  szer?: number; wys?: number;
  /** pełny widok (okno 360°): wszystkie przełączniki, kadry, gest szczypania bez przewijania strony */ pelny?: boolean;
  /** mały podgląd w karcie (profil): stuknięcie bez przeciągania otwiera okno 360°, przeciąganie obraca */ kompakt?: boolean;
  style?: StyleProp<ViewStyle>;
  /** łatka 1.12: uchwyt sterowania dla przycisków obok podglądu (kreatory) */ onApi?: (a: Api360 | null) => void;
}

/** Podgląd stroju 360° (wprost na ekranie). */
export function Stroj360(p0: PropsStroj360) {
  const { komplety, pelny, kompakt } = p0;
  // rozgrywki: chip przełącza naszywki i reklamy na żywo (liga / puchar / UEFA / reprezentacja…); start i zmiany z zewnątrz synchronizowane
  const [ir, setIr] = useState(p0.rozgrywkiStart ?? 0);
  useEffect(() => { if (p0.rozgrywkiStart != null) setIr(p0.rozgrywkiStart); }, [p0.rozgrywkiStart]);
  const rz = p0.rozgrywki?.[ir];
  const p: PropsStroj360 = useMemo(() => (rz ? { ...p0, naszywki: rz.naszywki, sponsorzy: rz.sponsorzy ?? p0.sponsorzy } : p0), [p0, rz]);
  const [idx, setIdx] = useState(Math.min(p.start ?? 0, Math.max(0, komplety.length - 1)));
  const [tryb, setTryb] = useState<Tryb360>(p.tryb ?? (p.zawodnik ? "postac" : "stroj"));
  const [pogoda, setPogoda] = useState<Pogoda360>(p.pogoda ?? "lato");
  const [rekaw, setRekaw] = useState<Rekaw360>(p.rekaw ?? "auto");
  const [getry, setGetry] = useState<Getry360>(p.getry ?? "auto");
  // kreator: rękaw i getry z wyglądu zawodnika (zmiana opcji → podgląd na żywo)
  useEffect(() => { if (p.rekaw) setRekaw(p.rekaw); }, [p.rekaw]);
  useEffect(() => { if (p.getry) setGetry(p.getry); }, [p.getry]);
  const podglad = !!p.podglad;
  const [opisUb, setOpisUb] = useState("");
  const [stan, setStan] = useState<"laduje" | "gotowy" | "blad">("laduje");
  const [okno, setOkno] = useState(false);
  const api = useRef<Api360 | null>(null);
  const onApi = useRef(p0.onApi); onApi.current = p0.onApi;
  const ustawApi = (a: Api360 | null) => { api.current = a; onApi.current?.(a); };
  const k = komplety[idx] ?? komplety[0];
  const w3d = Platform.OS === "web" && webglDostepny();
  const komplet = useMemo(() => (k ? { stroj: opcjeKompletu(p, k), tryb, pogoda, rekaw, getry, zawodnik: p.zawodnik, poziom: p.poziom, osoba: p.osoba, odswiez: p.odswiez, cywil: p.cywil, stopy: p.stopy } : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k, tryb, pogoda, rekaw, getry, p.zawodnik, p.poziom, p.osoba, p.odswiez, p.stopy ? JSON.stringify(p.stopy) : "", p.cywil ? JSON.stringify(p.cywil) : "", p.herb, p.sponsorzy, p.naszywka, p.naszywki, p.edycja, p.opaski, p.numer, p.nazwisko]);
  // obraz zastępczy 2D od razu; gdy 3D gotowe — płynne przejście (płótno pojawia się, 2D znika, potem odmontowany)
  const [zniknal2D, setZniknal2D] = useState(false);
  useEffect(() => { if (stan !== "gotowy") { setZniknal2D(false); return; } const t = setTimeout(() => setZniknal2D(true), 420); return () => clearTimeout(t); }, [stan]);
  if (!k || !komplet) return null;
  const szer = p.szer ?? 300, wys = p.wys ?? Math.round(szer * 1.45);
  const pokaz2D = !w3d || stan !== "gotowy" || !zniknal2D;
  return (
    <View style={[{ width: pelny ? "100%" : szer }, p.style]}>
      <View style={{ width: "100%", height: wys }} /* decyzja gracza: bez tła, ramki i strzałek — sam strój, obrót palcem */
        accessibilityLabel={`Strój ${k.etykieta} — przeciągnij, aby obrócić o 360 stopni`}>
        {pokaz2D && p.cywil ? <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}><Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{w3d && stan === "laduje" ? "Wczytywanie postaci 3D…" : "Podgląd 3D niedostępny na tym urządzeniu"}</Text></View>
          : pokaz2D ? <View pointerEvents={w3d && stan === "gotowy" ? "none" : "auto"} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, opacity: w3d && stan === "gotowy" ? 0 : w3d && stan === "laduje" ? 0.85 : 1, ...web({ transition: "opacity 0.35s ease" }) }}><Obrot2D key={idx} chwilowy={w3d && stan !== "blad"} /* także w czasie przejścia do 3D: bez miniatury w drugim kontekście WebGL */ o={p} k={k} szer={szer} wys={wys} katPocz={0} api={w3d ? undefined : ustawApi} onStukniecie={kompakt ? () => setOkno(true) : undefined} /></View> : null}
        {w3d && stan !== "blad" ? <Scena komplet={komplet} pelny={!!pelny} api={ustawApi} onStan={(s) => setStan(s)} onUbior={setOpisUb} onStukniecie={kompakt ? () => setOkno(true) : undefined} /> : null}
      </View>
      {/* przełączniki: komplet, z zawodnikiem / sam strój, pogoda, kadry */}
      {podglad ? null : komplety.length > 1 ? (kompakt ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6, flexGrow: 0 }}>
          {komplety.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === idx} maly on={() => { setIdx(i); setStan((s) => (s === "blad" ? s : "laduje")); }} />)}
        </ScrollView>
      ) : (
        // pełny podgląd: chipy kompletów zawijane (bez poziomego przewijania — na wąskim ekranie nic nie jest ucięte z boku)
        <View style={{ marginTop: 6, flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
          {komplety.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === idx} on={() => { setIdx(i); setStan((s) => (s === "blad" ? s : "laduje")); }} />)}
        </View>
      )) : kompakt ? <Text style={{ color: K.szary, fontSize: 10.5, textAlign: "center", marginTop: 3, fontWeight: "700", fontFamily: CZCIONKA }}>{k.etykieta}</Text> : null}
      {!kompakt && !podglad && p0.rozgrywki && p0.rozgrywki.length > 1 ? (
        <View style={{ marginTop: 4 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
            {p0.rozgrywki.map((x, i) => <Chip key={i} t={x.etykieta} akt={i === ir} on={() => setIr(i)} />)}
          </View>
          {rz?.opis ? <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA, marginBottom: 2 }} numberOfLines={3}>{rz.opis}</Text> : null}
        </View>
      ) : null}
      {!kompakt && !podglad && w3d && stan !== "blad" ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 4 }}>
          <Chip t="Z zawodnikiem" akt={tryb === "postac"} on={() => setTryb("postac")} />
          <Chip t="Sam strój" akt={tryb === "stroj"} on={() => setTryb("stroj")} />
        </View>
      ) : null}
      {!kompakt && !podglad && w3d && stan !== "blad" ? (
        // ubiór (generator ubioru: nawyk zawodnika z DNA + pogoda; IFAB 4 — termo w kolorze rękawa, lajkry w kolorze spodenek,
        // nagolenniki zakryte getrem): pogoda, warstwa na ręce, getry
        <View style={{ marginTop: 2 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {POGODY_360.map((x) => <Chip key={x.id} t={x.etykieta} maly akt={pogoda === x.id} on={() => setPogoda(x.id)} />)}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {([["auto", "Rękaw: nawyk"], ["krotki", "Krótki"], ["dlugi", "Długi"], ["termo", "Krótki + termo"]] as [Rekaw360, string][]).map(([v, t]) => <Chip key={v} t={t} maly akt={rekaw === v} on={() => setRekaw(v)} />)}
            {p.stopy?.boso ? null : ([["auto", "Getry: nawyk"], ["nadKolano", "Nad kolano"], ["doKolana", "Do kolana"], ["opuszczone", "Opuszczone"]] as [Getry360, string][]).map(([v, t]) => <Chip key={v} t={t} maly akt={getry === v} on={() => setGetry(v)} />)}
          </View>
          {opisUb && tryb === "postac" && !p.stopy?.boso ? <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }} numberOfLines={2}>{opisUb}</Text> : null}
        </View>
      ) : null}
      {!kompakt && !podglad ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 2 }}>
          {CELE.filter(([c]) => w3d || c === "przod" || c === "plecy").map(([c, t]) => <Chip key={c} t={t} maly on={() => { api.current?.pokaz(c); }} />)}
        </View>
      ) : null}
      {kompakt && okno ? <Okno360 widoczny onZamknij={() => setOkno(false)} opcje={(({ szer: _s, wys: _w, pelny: _p, kompakt: _k, style: _st, ...o }) => ({ ...o, start: idx, tryb, pogoda, rozgrywkiStart: ir }))(p0)} /> : null}
    </View>
  );
}

/** Pełnoekranowe okno 360° (modal). */
export function Okno360({ widoczny, onZamknij, opcje }: { widoczny: boolean; onZamknij: () => void; opcje: Opcje360 }) {
  useEffect(() => (widoczny ? wstrzymajObrazy3D() : undefined), [widoczny]); // miniatury w tle czekają na zamknięcie okna
  useEffect(() => (widoczny ? oznaczEkran("strój 360°") : undefined), [widoczny]); // 2.3.0: czarna skrzynka wie, gdzie gra się zamknęła
  if (!widoczny) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onZamknij}>
      <View style={{ flex: 1, backgroundColor: TLO_OKNA_PELNEGO, paddingTop: 10, paddingHorizontal: 10, ...web({ paddingTop: "max(10px, env(safe-area-inset-top))" }) }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8, maxWidth: 720, width: "100%", alignSelf: "center" }}>
          <Text style={{ flex: 1, color: K.tekst, fontSize: 16, fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={1}>{opcje.tytul ?? "Strój 360°"}</Text>
          <PrzyciskZamknij onPress={onZamknij} etykieta="Zamknij podgląd stroju" />
        </View>
        <OknoTresc opcje={opcje} />
      </View>
    </Modal>
  );
}
// Okno na telefonie (zgłoszenie 1.6: iPhone ucinał dolne przełączniki): podgląd 3D o elastycznej wysokości + przewijana część
// sterowania z dolną bezpieczną strefą. Scena w pełnym widoku łapie dotyk (touch-action: none — obrót palcem), więc przewija
// się, ciągnąc palcem po przełącznikach; dlatego scena zostawia na telefonie ok. 40% wysokości na widoczne przełączniki.
/** Wysokość sceny w oknie 360° dla obszaru w × h (px). */
export function wysokoscSceny360(w: number, h: number): number {
  const reszta = h - (w < 420 ? 118 : 96);
  const udzial = w < 600 || h < 760 ? 0.6 : 0.74;
  return Math.max(220, Math.min(reszta, Math.round(h * udzial)));
}
function OknoTresc({ opcje }: { opcje: Opcje360 }) {
  const [rozm, setRozm] = useState<{ w: number; h: number } | null>(null);
  return (
    <View style={{ flex: 1, maxWidth: 720, width: "100%", alignSelf: "center" }} onLayout={(e) => setRozm({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {rozm ? (
        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 16, ...web({ paddingBottom: "max(16px, calc(env(safe-area-inset-bottom, 0px) + 12px))" }) }}>
          <Stroj360 {...opcje} pelny szer={rozm.w} wys={wysokoscSceny360(rozm.w, rozm.h)} />
        </ScrollView>
      ) : null}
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
