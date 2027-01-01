// EW1 (2.4.0): ekran startowy „Trzy światy” — stadion, hala i plaża naraz, w trzech ukośnych kadrach z naszego silnika. Dotknięcie, klik albo dowolny klawisz: kadry rozjeżdżają się,
// pod nimi czeka już gotowe menu, a logo dolatuje na swoje miejsce w menu. Pokazuje się raz, przy otwarciu gry (Wejscie.tsx); w tle wczytuje się w tym czasie silnik i zapis.
import { createElement, useEffect, useRef, useState } from "react";
import { Image, useWindowDimensions } from "react-native";
import { useUklad } from "../ds/responsywnosc";
import { LOGO_NAPIS, LOGO_NAPIS_WH } from "../zasoby/logo";
import { PELNA_NAZWA_GRY, PODTYTUL_GRY } from "../nazwaGry";
import { AKCENT, CZCIONKA_NAGLOWKA, OBRAZY, Obrazek, TARCZA_PROPORCJE, Warstwa, adresObrazu, ruchWejscia, wczytajZawczasu } from "./wspolne";
import { obrysCss, ukladStartu } from "./uklad";
import { uriZasobu } from "../uriZasobu";

const KADRY = ["stadion", "hala", "plaza"] as const, CZAS = 720, KRZYWA = "cubic-bezier(.72,0,.18,1)";
/** Gdzie w menu ląduje logo: elementy z data-dzw="tarcza" i "napis". */
const cel = (n: string) => document.querySelector<HTMLElement>(`[data-dzw="${n}"]`);

/** Obrazy startu zamawiane, zanim powstanie ekran (Wejscie.tsx): na wolnym telefonie React buduje pierwszy widok kilkaset milisekund. */
export function wczytajStart(W: number, H: number): void { const u = ukladStartu(W, H); for (const [i, k] of KADRY.entries()) wczytajZawczasu(u.typ === "pion" ? uriZasobu(OBRAZY.start[k].pas) : adresObrazu(OBRAZY.start[k].panel, u.panele[i].w, 860)); wczytajZawczasu(uriZasobu(OBRAZY.tarcza)); }

export function EkranStartowy({ naKoniec }: { naKoniec: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), mysz = useUklad().mysz, u = ukladStartu(W, H), ruch = ruchWejscia(), pion = u.typ === "pion";
  const korzen = useRef<HTMLDivElement | null>(null), idzie = useRef(false), [wychodzi, setWychodzi] = useState(false);
  const dalej = () => {
    if (idzie.current) return; idzie.current = true; setWychodzi(true); const k = korzen.current; let koniec = false; const gotowe = () => { if (!koniec) { koniec = true; naKoniec(); } };
    if (!k || typeof k.animate !== "function" || document.hidden) { gotowe(); return; }
    setTimeout(gotowe, CZAS + 500); // przerwana animacja nigdy nie zostawia zasłoniętego menu
    if (!ruch) { k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" }).finished.then(gotowe, gotowe); return; }
    const o = { duration: CZAS, easing: KRZYWA, fill: "forwards" as const };
    k.querySelectorAll<HTMLElement>("[data-panel]").forEach((p, i) => { const [x, y] = u.panele[i].odjazd; p.animate([{ transform: "translate3d(0,0,0)" }, { transform: `translate3d(${x * W}px,${y * H}px,0)` }], { ...o, delay: i === 1 && !pion ? 40 : 0 }); });
    k.querySelectorAll<HTMLElement>("[data-znika]").forEach((p) => p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CZAS * 0.45, easing: "ease-out", fill: "forwards" }));
    let ost: Animation | undefined; for (const n of ["tarcza", "napis"]) { const a = k.querySelector<HTMLElement>(`[data-start="${n}"]`), b = cel(n); if (!a) continue; const ra = a.getBoundingClientRect(), rb = b?.getBoundingClientRect(), z = ra.width / (a.offsetWidth || ra.width) || 1; // z: skala interfejsu komputera (CSS zoom)
      ost = rb && rb.width ? a.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: `translate3d(${(rb.left - ra.left) / z}px,${(rb.top - ra.top) / z}px,0) scale(${rb.width / ra.width})` }], o) : a.animate([{ opacity: 1 }, { opacity: 0 }], o); }
    (ost?.finished ?? Promise.resolve()).then(gotowe, gotowe);
  };
  const dalejRef = useRef(dalej); dalejRef.current = dalej;
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || /^(F\d+|Tab|Shift|Escape)$/.test(e.key)) return; e.preventDefault(); dalejRef.current(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, []);
  const napis = mysz ? "Kliknij, aby rozpocząć" : "Dotknij, aby rozpocząć", L = u.logo, wysN = L.napis * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0];
  return createElement("div", { ref: korzen, role: "button", tabIndex: 0, "aria-label": `${PELNA_NAZWA_GRY}. ${napis}`, "data-dzw-start": "1", onClick: dalej, style: { position: "fixed", inset: 0, zIndex: 40, overflow: "hidden", cursor: "pointer", outline: "none", background: wychodzi ? "transparent" : "#060b13", touchAction: "manipulation", WebkitTapHighlightColor: "transparent" } },
    ...u.panele.map((p, i) => createElement("div", { key: KADRY[i], "data-panel": "1", style: { position: "absolute", left: p.x, top: p.y, width: p.w, height: p.h, willChange: wychodzi ? "transform" : undefined, pointerEvents: "none" } },
      createElement("div", { style: { position: "absolute", inset: 0, clipPath: obrysCss(p.obrys), overflow: "hidden", background: ["#0b1322", "#1a2230", "#24425e"][i] } },
        <Obrazek pilny src={pion ? uriZasobu(OBRAZY.start[KADRY[i]].pas) : adresObrazu(OBRAZY.start[KADRY[i]].panel, p.w, 860)} poz={p.kadr} klasa={ruch ? "dzw-ruch" : undefined} styl={{ transition: "opacity .16s ease-out", ...(ruch ? { animation: `dzw-zoom ${15 + i * 2}s ease-in-out ${i * -4}s infinite alternate`, transformOrigin: (pion ? ["50% 84%", "50% 14%", "47% 12%"] : ["42% 62%", "50% 55%", "50% 30%"])[i] /* powolne zbliżenie nie wypycha kolan, głowy ani piłki za krawędź kadru */ } : {}) }} />,
        <Warstwa tlo={pion ? "linear-gradient(180deg, rgba(4,8,15,.16) 0%, rgba(4,8,15,0) 40%, rgba(4,8,15,.28) 100%)" : "linear-gradient(0deg, rgba(4,8,15,.95) 0%, rgba(4,8,15,.72) 24%, rgba(4,8,15,0) 50%), linear-gradient(180deg, rgba(4,8,15,.5) 0%, rgba(4,8,15,0) 20%)"} />),
      createElement("svg", { width: p.w, height: p.h, style: { position: "absolute", inset: 0, overflow: "visible" }, "aria-hidden": true }, ...p.linie.map(([a, b], j) => createElement("line", { key: j, x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: AKCENT, strokeWidth: u.linia }))))),
    createElement("div", { key: "dol", style: { position: "absolute", left: 0, right: 0, bottom: `calc(${L.dol}px + env(safe-area-inset-bottom, 0px) * .7)`, display: "flex", flexDirection: L.pion ? "column" : "row", justifyContent: "center", alignItems: "center", gap: L.pion ? L.tarcza * 0.12 : L.tarcza * 0.22, pointerEvents: "none" } },
      createElement("div", { "data-start": "tarcza", style: { width: L.tarcza, height: L.tarcza / TARCZA_PROPORCJE, position: "relative", transformOrigin: "0 0", willChange: "transform" } }, <Obrazek pilny src={uriZasobu(OBRAZY.tarcza)} styl={{ objectFit: "contain", filter: "drop-shadow(0 8px 18px rgba(0,0,0,.6))" }} />),
      createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: L.pion ? "center" : "flex-start" } },
        createElement("div", { "data-start": "napis", style: { width: L.napis, height: wysN, transformOrigin: "0 0", willChange: "transform" } }, <Image source={{ uri: LOGO_NAPIS }} style={{ width: L.napis, height: wysN }} resizeMode="contain" />),
        createElement("div", { "data-znika": "1", style: { color: AKCENT, fontFamily: CZCIONKA_NAGLOWKA, fontWeight: 700, fontSize: L.napis * 0.052, letterSpacing: L.napis * 0.0195, textTransform: "uppercase", paddingLeft: L.pion ? L.napis * 0.0195 : L.napis * 0.01, marginTop: L.napis * 0.026, textShadow: "0 2px 10px rgba(0,0,0,.9)" } }, PODTYTUL_GRY))),
    createElement("div", { key: "tekst", "data-znika": "1", style: { position: "absolute", left: 0, right: 0, bottom: `calc(${u.tekst.dol}px + env(safe-area-inset-bottom, 0px) * .7)`, display: "flex", flexDirection: "column", alignItems: "center", gap: u.tekst.pismo * 0.4, pointerEvents: "none" } },
      createElement("div", { className: ruch ? "dzw-ruch" : undefined, style: { color: "#fff", fontFamily: CZCIONKA_NAGLOWKA, fontWeight: 700, fontSize: u.tekst.pismo, letterSpacing: u.tekst.pismo * 0.14, textTransform: "uppercase", textShadow: "0 2px 14px rgba(0,0,0,.9)", ...(ruch ? { animation: "dzw-puls 2.4s ease-in-out infinite" } : {}) } }, napis),
      createElement("div", { style: { width: u.tekst.pismo * 12, height: 3, background: `linear-gradient(90deg, transparent, ${AKCENT}, transparent)` } })));
}
