// EW1 (2.4.0): klocki ekranów wejścia — czcionka nagłówków, obrazy z naszego silnika, ruch tylko na karcie graficznej (transform, opacity). Tylko web.
import { createElement, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Text, type TextStyle } from "react-native";
import { ograniczRuch } from "../ds/ruch";
import { parametryAktywne } from "../jakosc4k/profil";
import { CZCIONKA, K, web } from "../styl";
import { uriZasobu } from "../uriZasobu";
import { BARLOW } from "../zasoby/fontBarlow";

const RODZINA = "Barlow Condensed DZ", DOM = typeof document !== "undefined";
/** Czcionka nagłówków wejścia (Barlow Condensed, OFL): z paczki, bez sieci; zanim się wczyta — wąska systemowa. */
export const CZCIONKA_NAGLOWKA = `"${RODZINA}", "Arial Narrow", "Roboto Condensed", ${CZCIONKA ?? "sans-serif"}`;
if (DOM && typeof FontFace !== "undefined") for (const w of [700, 800] as const) { try { const f = new FontFace(RODZINA, `url(data:font/woff2;base64,${BARLOW[w]})`, { weight: String(w), display: "swap" }); document.fonts.add(f); void f.load().catch(() => undefined); } catch { /* stara przeglądarka: czcionka systemowa */ } }

/** Ozdobny ruch tła i postaci: nie na słabym telefonie i nie przy systemowym „ogranicz ruch” (wtedy nieruchomy obraz). */
export const ruchWejscia = (): boolean => !ograniczRuch() && parametryAktywne().profil !== "slaby";
if (DOM && !document.getElementById("dz-wejscie-css")) { const el = document.createElement("style"); el.id = "dz-wejscie-css"; el.textContent = `
@keyframes dzw-zoom{from{transform:scale(1.002)}to{transform:scale(1.075)}}
@keyframes dzw-oddech{0%,100%{transform:scale(1)}50%{transform:scale(1.0045,1.0085)}}
@keyframes dzw-puls{0%,100%{opacity:1}50%{opacity:.42}}
@keyframes dzw-wjazd{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes dzw-latarki{0%,100%{opacity:.12}45%{opacity:1}70%{opacity:.5}}
@keyframes dzw-pasek{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion: reduce){.dzw-ruch{animation:none!important}}`; document.head.appendChild(el); }

type Zrodlo = unknown;
const szeroki = (a: Zrodlo, b: Zrodlo) => [a, b] as const;
/** Obrazy z silnika meczu gry (scripts/grafika4k/wejscie). Para: duży na 4K i komputer, mniejszy na telefon. */
export const OBRAZY = {
  start: {
    stadion: { panel: szeroki(require("../../../assets/wejscie/start-stadion.webp"), require("../../../assets/wejscie/start-stadion-m.webp")), pas: require("../../../assets/wejscie/start-stadion-t.webp") },
    hala: { panel: szeroki(require("../../../assets/wejscie/start-hala.webp"), require("../../../assets/wejscie/start-hala-m.webp")), pas: require("../../../assets/wejscie/start-hala-t.webp") },
    plaza: { panel: szeroki(require("../../../assets/wejscie/start-plaza.webp"), require("../../../assets/wejscie/start-plaza-m.webp")), pas: require("../../../assets/wejscie/start-plaza-t.webp") },
  },
  tlo: {
    stadion: { poziom: szeroki(require("../../../assets/wejscie/tlo-stadion.webp"), require("../../../assets/wejscie/tlo-stadion-m.webp")), pion: require("../../../assets/wejscie/tlo-stadion-t.webp") },
    hala: { poziom: szeroki(require("../../../assets/wejscie/tlo-hala.webp"), require("../../../assets/wejscie/tlo-hala-m.webp")), pion: require("../../../assets/wejscie/tlo-hala-t.webp") },
    plaza: { poziom: szeroki(require("../../../assets/wejscie/tlo-plaza.webp"), require("../../../assets/wejscie/tlo-plaza-m.webp")), pion: require("../../../assets/wejscie/tlo-plaza-t.webp") },
  },
  kafel: { menedzer: require("../../../assets/wejscie/kafel-menedzer.webp"), zawodnik: require("../../../assets/wejscie/kafel-zawodnik.webp"), mecz: require("../../../assets/wejscie/kafel-mecz.webp"), trening: require("../../../assets/wejscie/kafel-trening.webp"), ustawienia: require("../../../assets/wejscie/kafel-ustawienia.webp") },
  /** „9” w stroju gry — dopóki gracz nie ma kariery */ dziewiatka: require("../../../assets/wejscie/dziewiatka.webp"),
  /** biała „9” w złocie, ta sama co na ikonie, bez tła */ znak: require("../../../assets/wejscie/znak.webp"),
} as const;
export const ZNAK_PROPORCJE = 636 / 760;
export type Swiat = keyof typeof OBRAZY.tlo;
export const SWIATY: [Swiat, string][] = [["stadion", "Stadion"], ["hala", "Hala"], ["plaza", "Plaża"]];
/** Wersja obrazu do szerokości na ekranie: większa dopiero, gdy mniejsza byłaby nieostra (devicePixelRatio zawiera skalę interfejsu). */
export const adresObrazu = (z: Zrodlo | readonly [Zrodlo, Zrodlo], szerPt: number, granica = 1500): string | undefined => uriZasobu(Array.isArray(z) ? (szerPt * (DOM ? window.devicePixelRatio || 1 : 1) > granica && parametryAktywne().profil !== "slaby" ? z[0] : z[1]) : z);
/** Wczytanie z wyprzedzeniem (menu pod ekranem startowym). */
export const wczytajZawczasu = (u: string | undefined) => { if (!u || !DOM) return; const i = new Image(); i.decoding = "async"; i.src = u; void i.decode?.().catch(() => undefined); };

/** Obraz wypełniający rodzica; pojawia się płynnie dopiero zdekodowany (bez rysowania od góry po pasku). */
export function Obrazek({ src, poz = "50% 50%", pilny, styl, klasa, naGotowe, wypelnij = true }: { src?: string; poz?: string; pilny?: boolean; styl?: CSSProperties; klasa?: string; naGotowe?: () => void; wypelnij?: boolean }) {
  const [gotowy, setGotowy] = useState<string | null>(null); if (!src) return null;
  return createElement("img", { src, alt: "", "aria-hidden": true, draggable: false, decoding: "async", fetchPriority: pilny ? "high" : "auto", className: klasa,
    onLoad: (e: { currentTarget: HTMLImageElement }) => { const im = e.currentTarget, ok = () => { setGotowy(src); naGotowe?.(); }; if (im.decode) im.decode().then(ok, ok); else ok(); },
    style: { position: "absolute", ...(wypelnij ? { inset: 0, width: "100%", height: "100%" } : {}), objectFit: "cover", objectPosition: poz, opacity: gotowy === src ? 1 : 0, transition: "opacity .32s ease-out", userSelect: "none", pointerEvents: "none", ...styl } });
}
export const Warstwa = ({ tlo, styl, klasa, children }: { tlo?: string; styl?: CSSProperties; klasa?: string; children?: ReactNode }) => createElement("div", { className: klasa, "aria-hidden": children ? undefined : true, style: { position: "absolute", inset: 0, pointerEvents: "none", ...(tlo ? { backgroundImage: tlo } : {}), ...styl } }, children);

/** Napis wąskim pismem gry (wersaliki tylko w wyglądzie — treść zostaje zwykła dla czytników ekranu). */
export const Naglowek = ({ children, rozmiar, styl, kolor = "#fff", wiersze = 1, gruby = true, rozstrzel, cien = true }: { children: ReactNode; rozmiar: number; styl?: TextStyle; kolor?: string; wiersze?: number; gruby?: boolean; rozstrzel?: number; /** cień liter; przy limicie wierszy przeglądarka ucina go do prostokąta, więc na karcie i kaflach jest wyłączony (kafel ma cień na całym bloku) */ cien?: boolean }) => <Text numberOfLines={wiersze} style={{ color: kolor, fontSize: rozmiar, lineHeight: Math.round(rozmiar * 1.12), fontWeight: gruby ? "800" : "700", letterSpacing: rozstrzel ?? rozmiar * 0.01, textTransform: "uppercase", fontFamily: CZCIONKA_NAGLOWKA, ...(cien ? web({ textShadow: "0 2px 10px rgba(0,0,0,.75)" }) : {}), ...styl }}>{children}</Text>;
export const Drobny = ({ children, rozmiar, styl, kolor = "#c3d0e0", wiersze = 1 }: { children: ReactNode; rozmiar: number; styl?: TextStyle; kolor?: string; wiersze?: number }) => <Text numberOfLines={wiersze} style={{ color: kolor, fontSize: rozmiar, lineHeight: Math.round(rozmiar * 1.3), fontWeight: "500", fontFamily: CZCIONKA, ...styl }}>{children}</Text>;
export const ZLOTO = "linear-gradient(180deg,#fff0a6 0%,#ffd54a 28%,#f2b322 62%,#d6930f 100%)";
export const AKCENT = K.akcent;

/** Strefy, w których nic nie stoi: wcięcie i wyspa, zaokrąglone rogi, pasek domowy (env(safe-area-inset-*)); po obrocie liczone od nowa. */
export function useStrefy(W: number, H: number): { gora: number; dol: number; lewo: number; prawo: number } {
  const licz = () => { if (!DOM) return { gora: 0, dol: 0, lewo: 0, prawo: 0 }; const d = document.createElement("div"); d.style.cssText = "position:fixed;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)"; document.body.appendChild(d); const s = getComputedStyle(d), n = (v: string) => Math.round(parseFloat(v) || 0), w = { gora: n(s.paddingTop), prawo: n(s.paddingRight), dol: n(s.paddingBottom), lewo: n(s.paddingLeft) }; d.remove(); return w; };
  const [b, setB] = useState(licz); useEffect(() => { setB((x) => { const n = licz(); return (["gora", "dol", "lewo", "prawo"] as const).every((k) => n[k] === x[k]) ? x : n; }); }, [W, H]); return b;
}
