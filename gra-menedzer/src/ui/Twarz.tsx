import { kluczWygladu } from "../engine/wygladOsoby"; // 2.0.0: edytor wyglądu w kluczu pamięci
import { portretOsoby, type RolaOsobyTla } from "./ubiorOsob";
import { kluczHistorii } from "../engine/generatorStarzenia";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Image, Platform, View } from "react-native";
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import type { StanGry, TwarzCechy, Zawodnik } from "../engine/types";
import { hashNazwy } from "./barwy";
import { web } from "./styl";
import { PORTRETY, PORTRETY_RASY, PORTRETY_WIEK } from "./zasoby/portrety";
import { portret3d, portret3dZPamieci, webglDostepny, type OsobaTwarzy } from "./leniwe/twarz3d"; // silnik twarzy 3D ładowany przy pierwszym portrecie
import { dnaTwarzy, zapamietajOsobe } from "./three/twarzParametry";
import { idPortretuPuli } from "./portretPuli";
import { dnaOsoby, type RolaOsoby } from "../engine/dna";
import { udzialCiemnejKarnacji } from "../engine/karnacja";
import { cechyWektoroweOsoby, indeksSkoryOsoby } from "./karnacjaPortretu";
import { obrazPortretu, sluchajWizerunkow, wersjaWizerunkow } from "./wizerunek"; // generator wizerunku: zdjęcie gracza (trener, własni zawodnicy) wszędzie
export { dnaOsoby } from "../engine/dna";

// Generowany awatar — realistyczny portret wektorowy (światłocień, rysy zależne od wieku, fryzury, zarost).
// Oryginalny, deterministyczny z nazwiska: ta sama osoba zawsze wygląda tak samo. NIE jest zdjęciem realnej osoby.
export const SKORY = ["#f6d6b8", "#efc7a4", "#e3b08b", "#d29b73", "#bd825a", "#9f6842", "#7f4f31", "#5e3922"];
export const WLOSY = ["#16110d", "#2a1d14", "#3d2b1c", "#5b3f26", "#7c5a35", "#a27b48", "#cdb07a", "#6f6a66", "#a9a6a2", "#d8c49a"];
const OCZY = ["#4b3424", "#5e4630", "#3c5f7d", "#5a7a5a", "#6d8aa8", "#2f2a26"];

// Karnacja wg kraju (realia polskich lig: większość zawodników to Polacy i Europejczycy) — zakres indeksów SKORY.
const AFRYKA = /Nigeria|Senegal|Ghana|Kamerun|Gwinea|Gambia|Angola|Kongo|Mali|Burkina|Wybrzeże|Uganda|Kenia|Erytrea|Komory|Zielonego|Tomasza|Mauretania|Martynika|Surinam|Dominikana|Honduras|Salwador/;
const POLUDNIE = /Brazylia|Hiszpania|Portugalia|Argentyna|Kolumbia|Wenezuela|Chile|Włochy|Grecja|Cypr|Albania|Kosowo|Turcja|Tunezja|Irak|Iran|Armenia|Azerbejdżan|Gruzja|Uzbekistan|Japonia/;
export function zakresSkory(kraj?: string): [number, number] {
  if (!kraj || kraj === "Polska") return [0, 2];
  if (AFRYKA.test(kraj)) return [5, 7];
  if (udzialCiemnejKarnacji(kraj) > 0) return [0, 7]; // kraje o mieszanej populacji (engine/karnacja.ts)
  if (POLUDNIE.test(kraj)) return [1, 5];
  return [0, 3];
}
export function domyslneCechy(seed: string, kraj?: string): TwarzCechy {
  const h = hashNazwy(seed);
  const [a, b] = zakresSkory(kraj);
  // kraje mieszane: udział ciemniejszych karnacji wg kraju (Francja ok. 40%, Niemcy ok. 14%), reszta jasna
  const sk = b - a >= 6 ? ((h % 1000) / 1000 >= udzialCiemnejKarnacji(kraj) ? h % 3 : 3 + ((h >>> 9) % 5)) : a + (h % (b - a + 1));
  const ciemna = sk >= 5;
  return {
    skora: sk,
    wlosy: ciemna ? (h >>> 3) % 2 : (h >>> 3) % 7, // siwizna dochodzi z wiekiem
    stylWlosow: (h >>> 7) % 8,
    zarost: (h >>> 11) % 4, // 0 gładko, 1 kilkudniowy, 2 broda, 3 wąsy + zarost
  };
}

export const LICZBA = { skory: SKORY.length, wlosy: WLOSY.length, style: 8, zarost: 4 };

const mix = (a: string, b: string, t: number) => {
  const ok = (x: unknown) => typeof x === "string" && /^#[0-9a-fA-F]{6}$/.test(x);
  if (!ok(a)) a = ok(b) ? b : "#888888"; if (!ok(b)) b = a;
  const p = (x: string, i: number) => parseInt(x.replace("#", "").slice(i, i + 2), 16);
  const c = [0, 2, 4].map((i) => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, "0"));
  return `#${c.join("")}`;
};

// Portret 3D (twarz3d.ts): na webie z WebGL — generowana głowa 3D unikalna dla DNA osoby; najpierw pokazujemy portret z puli,
// po wyrenderowaniu (kolejka w tle, pamięć RAM + IndexedDB) podmieniamy go. Bez WebGL zostaje pula portretów z Blendera.
const portrety3d = Platform.OS === "web"; type Kolko = ComponentRef<typeof View>;
/** obraz — gotowy portret 3D; czeka — portret 3D w drodze (pierwsza próba trwa): UI pokazuje lekki zastępnik (sylwetka),
 *  bez pobierania obrazu z puli, który za chwilę i tak zostałby podmieniony (P19: start kariery bez dekodowania puli). */
function usePortret3d(o: OsobaTwarzy | null, miejsce: React.RefObject<Kolko | null>): { obraz: string | null; czeka: boolean } {
  const [obraz, setObraz] = useState<string | null>(() => (o ? portret3dZPamieci(o) : null));
  const [czeka, setCzeka] = useState(true);
  const klucz = o ? `${kluczWygladu(o.dna)}${kluczHistorii(o.dna)}${o.przezroczyste ? (o.popiersie ? "tp" : "t") : ""}|${o.dna}|${o.seed}|${o.wiek}|${o.kraj}|${o.rola}|${o.nastroj}|${o.cechy?.skora}|${o.cechy?.wlosy}|${o.cechy?.stylWlosow}|${o.cechy?.zarost}|${o.stroj ? JSON.stringify(o.stroj).length + o.stroj.baza + o.stroj.dodatek + (o.stroj.wzor ?? "") + (o.stroj.sponsor ?? "") + (o.stroj.kolnierz ?? "") : ""}` : "";
  useEffect(() => {
    if (!o) { setObraz(null); return; }
    const z = portret3dZPamieci(o); setObraz(z);
    if (z) return;
    setCzeka(true);
    // render nieudany (utracony kontekst WebGL na iOS, mecz 3D zajmuje GPU, niewczytane zasoby) — silnik sam ponawia kilka razy,
    // a tu ponawiamy jeszcze później; do tego czasu portret z puli (albo twarz wektorowa)
    let zyje = true, n = 0, t: ReturnType<typeof setTimeout> | null = null;
    // 2.3.0 (BL3): na czas liczenia awatara lekki portret tej samej osoby; podmiana dopiero po zdekodowaniu nowego obrazu (bez mignięcia pustym kółkiem)
    let zastepczy = false; const pokaz = (u: string) => { if (!zastepczy || typeof document === "undefined") { setObraz(u); return; } const im = document.createElement("img"); im.src = u; const gotowe = () => { if (zyje) setObraz(u); }; if (typeof im.decode === "function") im.decode().then(gotowe, gotowe); else gotowe(); };
    const czekam = { szybki: (u: string) => { if (zyje) { zastepczy = true; setObraz((x) => x ?? u); } }, odEkranu: () => (zyje ? odEkranu(miejsce.current) : null), potrzebny: () => zyje };
    const proba = () => { portret3d(o, czekam).then((u) => { if (!zyje) return; setCzeka(false); if (u) pokaz(u); else if (n < PONOWIENIA_3D.length) t = setTimeout(proba, PONOWIENIA_3D[n++]); }).catch(() => undefined); };
    proba();
    return () => { zyje = false; if (t) clearTimeout(t); };
  }, [klucz]); // eslint-disable-line react-hooks/exhaustive-deps
  return { obraz, czeka };
}
const PONOWIENIA_3D = [15000, 45000, 120000, 300000];
/** Ile px kółko portretu ma do ekranu: 0 — widać je teraz (z małym zapasem na przewijanie), null — jeszcze go nie ma. */
function odEkranu(w: Kolko | null): number | null {
  const r = (w as unknown as { getBoundingClientRect?: () => DOMRect } | null)?.getBoundingClientRect?.(); if (!r || !r.width) return null; const W = window.innerWidth, H = window.innerHeight;
  return Math.max(0, r.top - H, -r.bottom, r.left - W, -r.right);
}
// 2.1.22 (sesja 2): rejestr DNA osób, których portret 3D jest już gotowy — ekran może poczekać (np. skład w menu pauzy),
// zamiast pokazywać zastępczą sylwetkę. Słuchacze dostają znak przy każdym nowym gotowym portrecie.
const gotowePortrety = new Set<number>();
const sluchaczeGotowych = new Set<() => void>();
function zglosPortretGotowy(dna: number) { const k = dna >>> 0; if (gotowePortrety.has(k)) return; gotowePortrety.add(k); setTimeout(() => sluchaczeGotowych.forEach((f) => f()), 0); } // po renderze, nie w trakcie
/** czy portret 3D osoby o tym DNA już się wyrenderował (bez WebGL zawsze true — wtedy nie ma na co czekać) */
export const portretGotowy = (dna: number) => !(portrety3d && webglDostepny()) || gotowePortrety.has(dna >>> 0);
export function sluchajGotowychPortretow(f: () => void): () => void { sluchaczeGotowych.add(f); return () => { sluchaczeGotowych.delete(f); }; }
/** DNA twarzy zawodnika — to samo, co dostaje TwarzZawodnika */
export const dnaZawodnika = (z: Zawodnik) => z.dna ?? dnaOsoby("zawodnik", z.id);

// Pula portretów: w wydaniu strony (scripts/build-strona.mjs) obrazy puli to osobne pliki assets/osadzone/*.webp pobierane
// z sieci / pamięci service workera. Nieudane pobranie (GitHub Pages 429, brak sieci w PWA, pamięć wyczyszczona przez iOS)
// zostawiało PUSTY medalion — tło i kołnierz bez głowy, na stałe. Teraz obraz puli pokazujemy dopiero po wczytaniu
// i zdekodowaniu; do tego czasu (i po błędzie) — twarz wektorowa tej osoby, a pobranie ponawiamy z rosnącą przerwą.
const pulaGotowa = new Set<string>();
const pulaLadowanie = new Map<string, Promise<boolean>>();
const pulaBledy = new Map<string, number>();
function wczytajPule(uri: string): Promise<boolean> {
  const w = pulaLadowanie.get(uri); if (w) return w;
  const nowa = Image.prefetch(uri).then(() => { pulaGotowa.add(uri); pulaBledy.delete(uri); return true; },
    () => { pulaBledy.set(uri, (pulaBledy.get(uri) ?? 0) + 1); return false; }).finally(() => pulaLadowanie.delete(uri));
  pulaLadowanie.set(uri, nowa);
  return nowa;
}
function usePulaGotowa(uri: string | null): boolean {
  const [, odswiez] = useState(0);
  useEffect(() => {
    if (!uri || pulaGotowa.has(uri) || Platform.OS !== "web") return;
    let zyje = true, t: ReturnType<typeof setTimeout> | null = null;
    const proba = () => { wczytajPule(uri).then((ok) => {
      if (!zyje) return; odswiez((x) => x + 1);
      if (!ok) t = setTimeout(proba, Math.min(60000, 1500 * 2 ** ((pulaBledy.get(uri) ?? 1) - 1)));
    }); };
    proba();
    return () => { zyje = false; if (t) clearTimeout(t); };
  }, [uri]);
  if (!uri) return false;
  if (Platform.OS !== "web" || pulaGotowa.has(uri)) return true;
  return uri.startsWith("data:") && !pulaBledy.has(uri); // osadzony obraz — od razu (chyba że przeglądarka go nie zdekodowała)
}

/** Zdjęcie gracza dla portretu (klucz „wiz:…” z pola zdjęcia albo DNA osoby) — odświeża się, gdy zdjęcie wczyta się z pamięci urządzenia. */
function useWizerunekPortretu(zdjecie: string | undefined, dna: number | undefined, R: number) {
  const [, setW] = useState(wersjaWizerunkow());
  useEffect(() => sluchajWizerunkow(() => setW(wersjaWizerunkow())), []);
  return obrazPortretu(zdjecie, dna, R);
}

export function Twarz({ seed, rozmiar = 48, zdjecie, cechy, jersey, kraj, wiek, dodatek, wzor, dna, rola, nastroj, bezRamki, sponsor, herb, kolnierz, plec, wektor, realna, ubior, popiersie, zastepczy }: {
  seed: string;
  /** prawdziwa osoba z danych gry (z.realny, trenerReal) — tylko wtedy cechy wyglądu z data/cechyRealnych (nie po samym imieniu) */ realna?: boolean; rozmiar?: number; zdjecie?: string; cechy?: TwarzCechy; jersey?: string; kraj?: string; wiek?: number; dodatek?: string; wzor?: string;
  /** portret 3D: sponsor na piersi koszulki i herb klubu (uri) */ sponsor?: string; herb?: string | null;
  /** portret 3D: kołnierz kompletu (Kit.kolnierz — kod generatora kołnierzy #1155) */ kolnierz?: string;
  /** DNA wyglądu (engine/dna.ts) — klucz unikalności twarzy; brak → z napisu seed */
  dna?: number; rola?: RolaOsoby; /** −1..1 — mina na portrecie */ nastroj?: number;
  /** 2.1.13: rola ubioru na portrecie (ui/ubiorOsob — agent: garnitur, skaut, rodzina…), gdy rola twarzy jej nie wyznacza */ ubior?: RolaOsobyTla;
  /** płeć z danych osoby (np. sztab: c.plec) — brak = z imienia w seed (gdy seed to techniczne id, kobieta dostałaby męską twarz) */ plec?: "M" | "K";
  /** sama postać (głowa z szyją) na przezroczystym tle — bez medalionu i koszulki (np. zdjęcie drużyny) */ bezRamki?: boolean;
  /** sesja 7 (karta strzelca na grafice TV): popiersie 3D W STROJU na przezroczystym tle, bez medalionu; dopóki portret 3D nie jest
   *  gotowy (albo brak WebGL) — `zastepczy` (np. plecy prawdziwej koszulki z meczu), nigdy sylwetka ani twarz wektorowa */ popiersie?: boolean; zastepczy?: React.ReactNode;
  /** wymuś twarz wektorową 2D (zapas bez WebGL) — studio grafiki i testy spójności 2D ↔ 3D */ wektor?: boolean;
}) {
  // 2.1.12: osoba spoza drużyny bez podanego stroju (agent, dziennikarz, rodzina, prezes, kibic…) — ubiór roli z jednego źródła
  // (ui/ubiorOsob), nie zielona koszulka piłkarska; zawodnik bez stroju — jak dotąd domyślny komplet
  if (typeof jersey !== "string" || !/^#[0-9a-fA-F]{6}$/.test(jersey)) { const po = portretOsoby(rola, seed, ubior); jersey = po?.jersey ?? "#1f7a43"; if (po && !dodatek) { dodatek = po.dodatek; wzor = wzor ?? po.wzor; } }
  // portret 3D także dla twarzy z kreatora (cechy.wektor): kreator przekazuje karnację, kolor włosów, fryzurę i zarost
  const foto = useWizerunekPortretu(zdjecie, dna, rozmiar);
  zdjecie = foto?.uri;
  const uzyj3d = portrety3d && !zdjecie && !wektor && webglDostepny();
  const kolDod = dodatek && /^#[0-9a-fA-F]{6}$/.test(dodatek) ? dodatek : mix(jersey, "#ffffff", 0.55);
  const osoba: OsobaTwarzy = { seed: seed || "?", dna, wiek, kraj, rola, nastroj, plec, ...(realna ? { realna: true } : {}), cechy: cechy ?? undefined, przezroczyste: bezRamki || popiersie || undefined, ...(popiersie && !bezRamki ? { popiersie: true } : {}),
    stroj: bezRamki ? undefined : { baza: jersey, dodatek: kolDod, wzor: wzor ?? "jednolity", ...(sponsor ? { sponsor } : {}), ...(herb ? { herb } : {}), ...(kolnierz ? { kolnierz } : {}) } };
  // rejestr: sceny 3D znające tylko DNA (trener na konferencji) biorą stąd imię, wiek i kraj — ta sama twarz co na portrecie
  if (foto?.cechy && dna != null) zapamietajOsobe({ ...osoba, dna: dna >>> 0, cechy: { ...(cechy ?? {}), ...foto.cechy }, nastroj: undefined, przezroczyste: undefined, stroj: undefined }); // model 3D: karnacja i włosy ze zdjęcia
  if (!zdjecie && !cechy?.wektor) zapamietajOsobe({ ...osoba, dna: dnaTwarzy(osoba), nastroj: undefined, przezroczyste: undefined });
  const miejsce = useRef<Kolko | null>(null), p3d = usePortret3d(uzyj3d ? osoba : null, miejsce), obraz3d = p3d.obraz;
  if ((obraz3d || !uzyj3d || (!p3d.czeka && !obraz3d)) && dna != null) zglosPortretGotowy(dna); // 2.1.22 (sesja 2): menu pauzy czeka na portrety składu — bez sylwetek
  const czeka3d = uzyj3d && !obraz3d && p3d.czeka; // pierwszy portret 3D w drodze — sylwetka zamiast puli (nieudany render → pula jak dawniej)
  const h = hashNazwy(seed || "?");
  const lata = wiek ?? 18 + (h % 20);
  // ——— portret z Blendera (realistyczna twarz tej samej osoby w kolejnych latach życia) ———
  const uriPuli = (() => {
    if (zdjecie || wektor || !PORTRETY_RASY.length || cechy?.wektor) return null;
    const wiekP = PORTRETY_WIEK.reduce((a, b) => (Math.abs(b - lata) < Math.abs(a - lata) ? b : a), PORTRETY_WIEK[0]);
    const id = idPortretuPuli(osoba, wiekP, h);
    return PORTRETY[`o${String(id).padStart(2, "0")}_${wiekP}`] ?? null;
  })();
  const pulaOk = usePulaGotowa(obraz3d || czeka3d ? null : uriPuli);
  const R = rozmiar;
  const ramka = { width: R, height: R, borderRadius: R / 2, borderWidth: Math.max(1, R / 24), borderColor: "rgba(255,255,255,0.15)", overflow: "hidden" as const, backgroundColor: "#22384d" };
  // (prawdziwe zdjęcia z puli ZDJECIA wyłączone — wszystkie twarze są generowane; zostaje tylko zdjęcie wgrane przez gracza)
  if (zdjecie && bezRamki) // zdjęcie drużyny: owal twarzy bez medalionu (kadr z edytora wizerunku)
    return <View style={{ width: R, height: R, alignItems: "center" }}><Image source={{ uri: zdjecie }} style={[{ width: R * 0.76, height: R * 0.98, borderRadius: R * 0.38 }, web({ borderRadius: "50%" })]} resizeMode="cover" /></View>;
  if (zdjecie) return (
    <View style={ramka}>
      <Image source={{ uri: zdjecie }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" />
      {Platform.OS === "web" && R >= 30 ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: R, height: R, borderRadius: R / 2,
        ...web({ boxShadow: `inset 0 ${-R * 0.05}px ${R * 0.12}px rgba(0,0,0,0.3), inset 0 ${Math.max(1, R * 0.02)}px 0 rgba(255,255,255,0.2)` }) }} /> : null}
    </View>
  );

  const c = { ...domyslneCechy(seed || "?", kraj), ...(cechy ?? {}) };
  if (cechy?.skora == null) c.skora = indeksSkoryOsoby(osoba); // ta sama karnacja co portret 3D (DNA + kraj + pochodzenie)
  // #52: włosy, fryzura, łysienie, zarost i oczy z tych samych parametrów co portret 3D i model 3D (poza twarzą z kreatora)
  const w3 = cechy?.wektor ? null : cechyWektoroweOsoby(osoba);
  const skora = SKORY[Math.abs(Math.floor(c.skora || 0)) % SKORY.length];
  const cien = mix(skora, "#3a2418", 0.32), swiatlo = mix(skora, "#ffffff", 0.22), rumieniec = mix(skora, "#c4574a", 0.18);
  let wlosy = w3 ? w3.wlosy : WLOSY[Math.abs(Math.floor(c.wlosy || 0)) % WLOSY.length];
  if (!w3) { if (lata >= 50) wlosy = mix(wlosy, "#b9b6b2", 0.75); else if (lata >= 40) wlosy = mix(wlosy, "#9d9a96", 0.35); }
  const styl = w3 ? w3.styl : Math.abs(Math.floor(c.stylWlosow || 0)) % 8;
  const portret = pulaOk ? uriPuli : null; // niewczytany obraz puli → twarz wektorowa (nigdy pusty medalion)
  // wiek zmienia twarz: junior — bez zarostu, krąglejsza twarz; z wiekiem mocniejsza szczęka, zmarszczki, siwizna, łysienie
  const zarost = w3 ? w3.zarost : lata < 18 ? 0 : lata < 20 ? Math.min(1, (c.zarost || 0) % 4) : (c.zarost || 0) % 4;
  const lysienie = w3 ? w3.lysienie : (lata >= 38 && (h >>> 13) % 3 === 0) || (lata >= 52 && (h >>> 13) % 3 === 1);
  if (!w3 && lata >= 58) wlosy = mix(wlosy, "#e2e0dc", 0.6);
  const oko = w3 ? w3.oczy : OCZY[(c.skora || 0) >= 4 ? (h >>> 5) % 2 : (h >>> 5) % OCZY.length];
  const id = `t${h % 100000}`;
  // proporcje (siatka 100×100)
  const mlody = lata <= 19, dojrz = Math.max(0, Math.min(1, (lata - 18) / 14));
  const szer = 34 + ((h >>> 9) % 5) + (mlody ? 1.5 : 0), szczeka = 22 + ((h >>> 15) % 6) + dojrz * 3, dlug = 45 + ((h >>> 17) % 5) + dojrz * 2.5;
  const top = 22, cx = 50, oczyY = top + dlug * 0.47, nosY = top + dlug * 0.66, ustaY = top + dlug * 0.8;
  const glowa = `M${cx - szer / 2},${top + dlug * 0.38} C${cx - szer / 2},${top + 4} ${cx + szer / 2},${top + 4} ${cx + szer / 2},${top + dlug * 0.38} C${cx + szer / 2},${top + dlug * 0.7} ${cx + szczeka / 2},${top + dlug * 0.95} ${cx},${top + dlug} C${cx - szczeka / 2},${top + dlug * 0.95} ${cx - szer / 2},${top + dlug * 0.7} ${cx - szer / 2},${top + dlug * 0.38} Z`;
  const kark = mix(jersey, "#000000", 0.25);
  const fryzura = () => {
    const L = cx - szer / 2 - 1.5, P = cx + szer / 2 + 1.5, g = top - 1;
    if (styl === 3 || (lysienie && styl !== 4)) return <Path d={`M${L},${top + 20} Q${L - 1},${top + 26} ${L + 2},${top + 30} L${L + 3},${top + 20} Z M${P},${top + 20} Q${P + 1},${top + 26} ${P - 2},${top + 30} L${P - 3},${top + 20} Z`} fill={wlosy} opacity={0.85} />;
    const fade = styl === 1 || styl === 7;
    const korona = styl === 4 ? `M${L - 3},${top + 18} Q${L - 5},${g - 6} ${cx},${g - 9} Q${P + 5},${g - 6} ${P + 3},${top + 18} Z`
      : styl === 5 ? `M${L - 2},${top + 34} Q${L - 4},${g - 4} ${cx},${g - 5} Q${P + 4},${g - 4} ${P + 2},${top + 34} L${P - 1},${top + 16} Q${cx},${top + 6} ${L + 1},${top + 16} Z`
      : styl === 6 ? `M${L},${top + 17} Q${L - 1},${g - 3} ${cx},${g - 3} Q${P + 1},${g - 3} ${P},${top + 17} Q${cx + 8},${top + 13} ${cx - 4},${top + 16} Q${cx - 10},${top + 18} ${L},${top + 17} Z`
      : styl === 7 ? `M${cx - 6},${top + 12} Q${cx - 6},${g - 7} ${cx},${g - 8} Q${cx + 6},${g - 7} ${cx + 6},${top + 12} Z`
      : `M${L},${top + 17} Q${L - 1},${g - (styl === 0 ? 3 : 1)} ${cx},${g - (styl === 0 ? 3 : 1)} Q${P + 1},${g - (styl === 0 ? 3 : 1)} ${P},${top + 17} Q${cx},${top + (styl === 2 ? 9 : 11)} ${L},${top + 17} Z`;
    return (
      <G>
        <Path d={`M${L},${top + 17} Q${L - 1},${g} ${cx},${g} Q${P + 1},${g} ${P},${top + 17} L${P},${top + 27} L${P - 2},${top + 18} Q${cx},${top + 10} ${L + 2},${top + 18} L${L},${top + 27} Z`} fill={wlosy} opacity={fade ? 0.45 : 0.95} />
        <Path d={korona} fill={wlosy} />
        {styl === 4 && [0, 1, 2, 3, 4, 5].map((i) => <Circle key={i} cx={L + 2 + i * (P - L - 4) / 5} cy={g - 4 + (i % 2) * 2} r={4.2} fill={wlosy} />)}
        {styl === 2 && <Path d={`M${cx - 6},${g + 1} L${cx - 4},${top + 13}`} stroke={mix(wlosy, "#000", 0.4)} strokeWidth={0.8} />}
        <Path d={`M${L + 4},${g + 3} Q${cx},${g - 1} ${P - 6},${g + 4}`} stroke={mix(wlosy, "#ffffff", 0.25)} strokeWidth={1.2} fill="none" opacity={0.5} />
      </G>
    );
  };
  if (popiersie) return obraz3d ? <View ref={miejsce} style={{ width: R, height: R }}><Image source={{ uri: obraz3d }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" /></View> : <>{zastepczy ?? null}</>;
  if (czeka3d) return <SylwetkaPortretu R={R} jersey={jersey} ramka={bezRamki ? null : ramka} miejsce={miejsce} />;
  if (obraz3d && !bezRamki) { // portret 3D z koszulką (kołnierz na szyi, barwy i wzór stroju) — bez nakładki SVG
    return (
      <View ref={miejsce} style={ramka}>
        <Image source={{ uri: obraz3d }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" />
        {Platform.OS === "web" && R >= 30 ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: R, height: R, borderRadius: R / 2,
          ...web({ boxShadow: `inset 0 ${-R * 0.06}px ${R * 0.16}px rgba(0,0,0,0.38), inset 0 ${Math.max(1, R * 0.02)}px 0 rgba(255,255,255,0.22)`, backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 38%)" }) }} /> : null}
      </View>
    );
  }
  if (obraz3d && bezRamki) return <View ref={miejsce} style={{ width: R, height: R }}><Image source={{ uri: obraz3d }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" /></View>;
  if (portret && bezRamki) { // bez medalionu: przezroczyste tło (portret 3D albo portret z puli — oba mają alfę)
    return (
      <View style={{ width: R, height: R }}>
        {obraz3d ? <Image source={{ uri: obraz3d }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" />
          : <Image source={{ uri: portret }} style={{ position: "absolute", left: R * 0.08, top: R * 0.06, width: R * 0.84, height: R * 0.84 }} resizeMode="cover" />}
      </View>
    );
  }
  if (portret) {
    const kol = dodatek && /^#[0-9a-fA-F]{6}$/.test(dodatek) ? dodatek : mix(jersey, "#ffffff", 0.55);
    return (
      <View style={ramka}>
        <Svg width={R} height={R} viewBox="0 0 100 100" style={{ position: "absolute" }}>
          <Defs><RadialGradient id={`${id}tl`} cx="35%" cy="25%" r="85%"><Stop offset="0" stopColor="#3b5d7c" /><Stop offset="1" stopColor="#172736" /></RadialGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill={`url(#${id}tl)`} />
        </Svg>
        {obraz3d ? <Image source={{ uri: obraz3d }} style={{ position: "absolute", left: 0, top: 0, width: R, height: R }} resizeMode="cover" /> : (() => { const v = (n: number, z: number) => ((h >>> n) % 1000) / 1000 * z; const sx = 0.93 + v(2, 0.14), sy = 0.95 + v(9, 0.1), lustro = (h >>> 4) % 2 === 1;
          const filtr = `brightness(${(0.96 + v(21, 0.08)).toFixed(2)}) contrast(${(1.0 + v(5, 0.06)).toFixed(2)})`;
          return <Image source={{ uri: portret }} style={[{ position: "absolute", left: R * 0.08, top: R * 0.06 + (1 - sy) * R * 0.4, width: R * 0.84, height: R * 0.84, transform: [{ scaleX: lustro ? -sx : sx }, { scaleY: sy }] }, web({ filter: filtr })]} resizeMode="cover" />; })()}
        <Svg width={R} height={R} viewBox="0 0 100 100" style={{ position: "absolute" }}>
          <Defs><LinearGradient id={`${id}ko`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={mix(jersey, "#ffffff", 0.18)} /><Stop offset="1" stopColor={mix(jersey, "#000000", 0.3)} /></LinearGradient></Defs>
          <Path d="M0,104 L0,88 Q8,80 30,78 L40,76 Q50,84 60,76 L70,78 Q92,80 100,88 L100,104 Z" fill={`url(#${id}ko)`} />
          {wzor === "pasy" && dodatek && [18, 36, 64, 82].map((x) => <Path key={`p${x}`} d={`M${x - 4},79 L${x + 4},79 L${x + 5},104 L${x - 5},104 Z`} fill={dodatek} opacity={0.92} />)}
          {wzor === "rekaw" && dodatek && <><Path d="M0,104 L0,88 Q8,81 18,79 L22,104 Z" fill={dodatek} /><Path d="M100,104 L100,88 Q92,81 82,79 L78,104 Z" fill={dodatek} /></>}
          <Path d="M38,76.5 Q50,86 62,76.5" stroke={kol} strokeWidth={2.4} fill="none" />
        </Svg>
        {/* medalion (studio graficzne): szklany połysk u góry i miękka winieta przy krawędzi — portret „osadzony”, nie wklejony */}
        {Platform.OS === "web" && R >= 30 ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, width: R, height: R, borderRadius: R / 2,
          ...web({ boxShadow: `inset 0 ${-R * 0.06}px ${R * 0.16}px rgba(0,0,0,0.38), inset 0 ${Math.max(1, R * 0.02)}px 0 rgba(255,255,255,0.22)`, backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 38%)" }) }} /> : null}
      </View>
    );
  }
  return (
    <View style={ramka}>
      <Svg width={R} height={R} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`${id}tlo`} cx="35%" cy="25%" r="85%"><Stop offset="0" stopColor="#3b5d7c" /><Stop offset="1" stopColor="#172736" /></RadialGradient>
          <RadialGradient id={`${id}sk`} cx="38%" cy="35%" r="70%"><Stop offset="0" stopColor={swiatlo} /><Stop offset="0.55" stopColor={skora} /><Stop offset="1" stopColor={cien} /></RadialGradient>
          <LinearGradient id={`${id}kosz`} x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor={mix(jersey, "#ffffff", 0.18)} /><Stop offset="1" stopColor={mix(jersey, "#000000", 0.3)} /></LinearGradient>
          <LinearGradient id={`${id}szyja`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={cien} /><Stop offset="1" stopColor={skora} /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={100} height={100} fill={`url(#${id}tlo)`} />
        {/* szyja z cieniem pod brodą — POD koszulką: kołnierz obejmuje szyję */}
        <Path d={`M${cx - 8},${top + dlug - 6} L${cx - 10},76 Q${cx},82 ${cx + 10},76 L${cx + 8},${top + dlug - 6} Z`} fill={`url(#${id}szyja)`} />
        {/* ramiona i koszulka z kołnierzykiem */}
        <Path d={`M8,104 Q10,78 30,74 L42,70 L58,70 L70,74 Q90,78 92,104 Z`} fill={`url(#${id}kosz)`} />
        {wzor === "pasy" && dodatek && [22, 38, 62, 78].map((x) => <Path key={`p${x}`} d={`M${x - 4},${x < 50 ? 76 : 73} L${x + 4},${x < 50 ? 73 : 76} L${x + 5},104 L${x - 5},104 Z`} fill={dodatek} opacity={0.92} />)}
        {wzor === "rekaw" && dodatek && <><Path d="M8,104 Q10,80 22,76 L26,104 Z" fill={dodatek} /><Path d="M92,104 Q90,80 78,76 L74,104 Z" fill={dodatek} /></>}
        <Path d={`M42,70 L50,80 L58,70`} fill={kark} />
        <Path d={`M40,70 L50,83 L60,70`} stroke={dodatek && /^#[0-9a-fA-F]{6}$/.test(dodatek) ? dodatek : mix(jersey, "#ffffff", 0.55)} strokeWidth={2} fill="none" />
        {/* uszy */}
        <Ellipse cx={cx - szer / 2 - 1} cy={oczyY + 3} rx={3.2} ry={5.5} fill={cien} />
        <Ellipse cx={cx + szer / 2 + 1} cy={oczyY + 3} rx={3.2} ry={5.5} fill={skora} />
        {/* głowa */}
        <Path d={glowa} fill={`url(#${id}sk)`} />
        {/* cień policzka (światło z lewej góry) */}
        <Path d={`M${cx + szer / 2 - 6},${oczyY + 2} Q${cx + szer / 2 - 2},${nosY + 6} ${cx + 6},${top + dlug - 2}`} stroke={cien} strokeWidth={5} opacity={0.22} fill="none" />
        <Ellipse cx={cx - 10} cy={nosY + 1} rx={5} ry={3} fill={rumieniec} opacity={0.35} />
        {/* zmarszczki z wiekiem */}
        {lata >= 33 && <Path d={`M${cx - 9},${top + 15} Q${cx},${top + 13} ${cx + 9},${top + 15}`} stroke={cien} strokeWidth={0.7} fill="none" opacity={Math.min(0.6, (lata - 30) / 40)} />}
        {lata >= 35 && [-9, 9].map((dx) => <Path key={`w${dx}`} d={`M${cx + dx - 4},${oczyY + 3} Q${cx + dx},${oczyY + 5.2} ${cx + dx + 4},${oczyY + 3}`} stroke={cien} strokeWidth={0.7} fill="none" opacity={Math.min(0.55, (lata - 32) / 30)} />)}
        {lata >= 45 && [[-14, -1], [14, 1]].map(([dx, k]) => <Path key={`k${dx}`} d={`M${cx + dx},${oczyY - 1} l${k * 3},-1.5 M${cx + dx},${oczyY + 0.5} l${k * 3},0.5 M${cx + dx},${oczyY + 2} l${k * 3},2`} stroke={cien} strokeWidth={0.6} opacity={0.45} />)}
        {lata >= 55 && <Path d={`M${cx - 10},${top + 18.5} Q${cx},${top + 16.5} ${cx + 10},${top + 18.5}`} stroke={cien} strokeWidth={0.6} fill="none" opacity={0.45} />}
        {mlody && <Ellipse cx={cx} cy={ustaY + 5} rx={szczeka / 2} ry={3} fill={swiatlo} opacity={0.25} />}
        {lata >= 40 && <Path d={`M${cx - 7},${nosY + 3} Q${cx - 9},${ustaY - 2} ${cx - 7},${ustaY + 1} M${cx + 7},${nosY + 3} Q${cx + 9},${ustaY - 2} ${cx + 7},${ustaY + 1}`} stroke={cien} strokeWidth={0.8} fill="none" opacity={0.45} />}
        {/* brwi */}
        <Path d={`M${cx - 15},${oczyY - 5} Q${cx - 9},${oczyY - 8} ${cx - 3},${oczyY - 5.5}`} stroke={mix(wlosy, "#000", 0.2)} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        <Path d={`M${cx + 3},${oczyY - 5.5} Q${cx + 9},${oczyY - 8} ${cx + 15},${oczyY - 5}`} stroke={mix(wlosy, "#000", 0.2)} strokeWidth={2.2} strokeLinecap="round" fill="none" />
        {/* oczy */}
        {[-9, 9].map((dx) => (
          <G key={dx}>
            <Ellipse cx={cx + dx} cy={oczyY} rx={4.4} ry={2.4} fill="#f4efe9" />
            <Circle cx={cx + dx + 0.3} cy={oczyY} r={1.9} fill={oko} />
            <Circle cx={cx + dx + 0.3} cy={oczyY} r={0.9} fill="#120d0a" />
            <Circle cx={cx + dx - 0.4} cy={oczyY - 0.6} r={0.45} fill="#ffffff" />
            <Path d={`M${cx + dx - 4.6},${oczyY - 0.4} Q${cx + dx},${oczyY - 3.4} ${cx + dx + 4.6},${oczyY - 0.4}`} stroke={mix(skora, "#2a1a12", 0.6)} strokeWidth={0.9} fill="none" />
          </G>
        ))}
        {/* nos */}
        <Path d={`M${cx - 1},${oczyY + 2} Q${cx - 2},${nosY - 2} ${cx - 4},${nosY + 1} Q${cx},${nosY + 3.5} ${cx + 4},${nosY + 1}`} stroke={cien} strokeWidth={1.1} fill="none" opacity={0.8} />
        <Ellipse cx={cx + 2} cy={nosY - 3} rx={1.6} ry={4} fill={swiatlo} opacity={0.35} />
        {/* zarost */}
        {zarost >= 1 && <Path d={`M${cx - szer / 2 + 3},${oczyY + 8} C${cx - szer / 2 + 3},${top + dlug * 0.82} ${cx - szczeka / 2},${top + dlug} ${cx},${top + dlug + (zarost === 2 ? 3 : 0)} C${cx + szczeka / 2},${top + dlug} ${cx + szer / 2 - 3},${top + dlug * 0.82} ${cx + szer / 2 - 3},${oczyY + 8} Q${cx},${nosY + 10} ${cx - szer / 2 + 3},${oczyY + 8} Z`} fill={wlosy} opacity={zarost === 2 ? 0.85 : 0.28} />}
        {zarost === 3 && <Path d={`M${cx - 7},${ustaY - 3} Q${cx},${ustaY - 6} ${cx + 7},${ustaY - 3} L${cx + 6},${ustaY - 1.5} Q${cx},${ustaY - 3.5} ${cx - 6},${ustaY - 1.5} Z`} fill={wlosy} opacity={0.9} />}
        {/* usta */}
        <Path d={`M${cx - 6},${ustaY} Q${cx},${ustaY + 2.2} ${cx + 6},${ustaY}`} stroke={mix(skora, "#7a3a32", 0.55)} strokeWidth={1.4} strokeLinecap="round" fill="none" />
        <Path d={`M${cx - 4},${ustaY + 1.8} Q${cx},${ustaY + 3.6} ${cx + 4},${ustaY + 1.8}`} stroke={mix(skora, "#ffffff", 0.15)} strokeWidth={1} fill="none" opacity={0.5} />
        {fryzura()}
      </Svg>
    </View>
  );
}

import { herbZKluczem, strojSztabu, strojZawodnikaTeraz, type KontekstStroju, type StrojOsoby } from "./strojOsoby";
import { herbKadryUri } from "../engine/generatorReprezentacji/stroje";
import { uriHerbu } from "./Herb";
/** Nastrój na portrecie: morale (0–100) i forma (−5..+5) → −1..1. */
export function nastrojZawodnika(z: Zawodnik): number {
  const m = Number.isFinite(z.morale) ? (z.morale - 50) / 50 : 0, f = Number.isFinite(z.forma) ? z.forma / 5 : 0;
  return Math.max(-1, Math.min(1, m * 0.7 + f * 0.3));
}
/** Właściwości stroju dla <Twarz> (barwy, wzór, sponsor, herb z kluczem pamięci: klub + sezon) — z bieżącego stanu gry. */
export function propsStroju(s: Pick<StanGry, "sezon">, st: StrojOsoby): { jersey: string; dodatek: string; wzor: string; sponsor?: string; herb: string | null; kolnierz?: string } {
  const herb = st.herbUri === "kadra" ? herbKadryUri() : st.herbKlubu && st.klubStroju ? herbZKluczem(uriHerbu(st.klubStroju), st, s.sezon) : null;
  return { jersey: st.kit.baza, dodatek: st.kit.dodatek, wzor: st.kit.wzorSvg ?? st.kit.wzor, ...(st.sponsor ? { sponsor: st.sponsor } : {}), herb,
    ...(st.kit.kolnierz && (st.rodzaj === "meczowy" || st.rodzaj === "bramkarski" || st.rodzaj === "rezerwy" || st.rodzaj === "kadra") ? { kolnierz: st.kit.kolnierz } : {}) }; // kołnierz kompletu meczowego (#1155)
}
/** Portret zawodnika w stroju AKTUALNEGO klubu, liczonym przy każdym renderze (strojOsoby.ts): po transferze, wypożyczeniu
 *  (barwy klubu wypożyczającego), wolnym transferze i powrocie sam zmienia barwy. Rezerwy — strój pierwszej drużyny, junior
 *  akademii — strój akademii, wolny zawodnik — neutralny treningowy, weteran bez klubu — cywilny; `kontekst` kadra — strój reprezentacji. */
export function TwarzZawodnika({ s, z, rozmiar, kontekst, popiersie, zastepczy }: { s: StanGry; z: Zawodnik; rozmiar?: number; kontekst?: KontekstStroju; /** popiersie bez medalionu (Twarz) */ popiersie?: boolean; zastepczy?: React.ReactNode }) {
  const st = strojZawodnikaTeraz(s, z, kontekst);
  return <Twarz key={st.klucz} seed={z.imie + z.nazwisko} rozmiar={rozmiar} zdjecie={z.zdjecie} cechy={z.twarz} kraj={z.kraj} wiek={z.wiek} {...propsStroju(s, st)}
    dna={z.dna ?? dnaOsoby("zawodnik", z.id)} rola={z.poz === "BR" ? "bramkarz" : z.wiek < 19 ? "junior" : "zawodnik"} nastroj={nastrojZawodnika(z)} realna={!!z.realny} popiersie={popiersie} zastepczy={zastepczy} />;
}
/** Portret trenera / członka sztabu / prezesa w stroju sztabu klubu (po zmianie klubu — nowe barwy). */
export function TwarzSztabu({ s, klubId, osobaId, rozmiar, rola = "sztab", ...reszta }: { s: StanGry; klubId: string | null | undefined; osobaId: string; rozmiar?: number; rola?: "trener" | "sztab" | "prezes" }
  & Pick<Parameters<typeof Twarz>[0], "seed" | "zdjecie" | "dna" | "wiek" | "kraj" | "nastroj" | "plec" | "realna">) {
  const st = strojSztabu(s, klubId, osobaId, rola);
  return <Twarz key={st.klucz} rozmiar={rozmiar} rola={rola === "prezes" ? "prezes" : rola === "trener" ? "trener" : "sztab"} {...reszta} {...propsStroju(s, st)} />;
}

/** Lekki zastępnik portretu (P19, styl ds): sylwetka głowy i barków w barwie koszulki — do chwili, gdy portret 3D się
 *  wyrenderuje (silnik twarzy rusza w bezczynności po pierwszej klatce ekranu). Bez obrazów i bez WebGL. */
function SylwetkaPortretu({ R, jersey, ramka, miejsce }: { R: number; jersey: string; ramka: object | null; miejsce: React.RefObject<Kolko | null> }) {
  const glowa = "rgba(195,209,225,0.30)";
  const rys = (
    <Svg width={R} height={R} viewBox="0 0 100 100">
      <Ellipse cx={50} cy={40} rx={16} ry={19} fill={glowa} />
      <Path d="M18,100 C20,74 34,64 50,64 C66,64 80,74 82,100 Z" fill={jersey} opacity={0.55} />
      <Path d="M42,64 L50,72 L58,64" stroke="rgba(255,255,255,0.35)" strokeWidth={2} fill="none" />
    </Svg>
  );
  return ramka ? <View ref={miejsce} style={ramka} accessibilityLabel="portret">{rys}</View> : <View ref={miejsce} style={{ width: R, height: R }}>{rys}</View>;
}
