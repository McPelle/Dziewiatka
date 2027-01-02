// STEROWANIE MECZU: drążek, sześć przycisków, pasek siły, mini-mapa i nazwisko prowadzonego w jednym stylu (rysunekSterowania.ts). Zastępuje dawny wygląd z src/ui/mecz3d/hud;
// działanie, układ pod kciuki i pola dotyku są te same. Położenie drążka i siła idą prosto do elementów na ekranie, więc ruch palca nie odświeża całego ekranu meczu.
import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import type { Akcja } from "../../../../src/ui/mecz3d/hud/Sterowanie";
import { kropkiMapy } from "./barwyMapy";
import { useWieloDotyk } from "../../../../src/ui/mecz3d/hud/wieloDotyk";
import { useUkladPoziomy } from "../../../../src/ui/mecz3d/PowlokaPozioma";
import { CZCIONKA } from "../../../../src/ui/styl";
import { ustawieniaGry } from "../../podlaczenie/ustawieniaGry";
import { PROG_SPRINTU } from "../gra/wejscie";
import { AKCENT, drazek, pierscienSily, promien, tarcza, ZA_MOCNO, ZNAK_NAPISU } from "./rysunekSterowania";
import { zwodZPalca } from "../gra/wejscie";

type Zd = { nativeEvent: { pageX: number; pageY: number } };
const F = CZCIONKA ?? "system-ui, sans-serif", H_ = (x: string) => ({ __html: x }), POLE: React.CSSProperties = { position: "absolute", left: 0, top: 0, pointerEvents: "none" };
/** cienki ciemny obrys liter i miękki cień: biały napis czytelny także na piasku i parkiecie, bez plakietki */
const CIEN_NAPISU = (fs: number) => { const o = (fs * 0.06).toFixed(2), k = "rgba(4,7,11,.9)"; return `${[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => `${x < 0 ? "-" : ""}${o}px ${y < 0 ? "-" : ""}${o}px ${o}px ${k}`).join(", ")}, 0 0 ${(fs * 0.3).toFixed(1)}px ${k}, 0 0 ${(fs * 0.7).toFixed(1)}px rgba(4,7,11,.6)`; };
let miara: CanvasRenderingContext2D | null = null;
/** szerokość napisu pod przyciskiem w punktach ekranu */
const szerNapisu = (t: string, fs: number) => { miara ??= document.createElement("canvas").getContext("2d"); if (!miara) return t.length * fs * 0.75; miara.font = `650 ${fs}px ${F}`; return miara.measureText(t).width + t.length * fs * ODSTEP; }, ODSTEP = 0.04;

/** Drążek pływający: w spoczynku przygaszony, pod kciukiem wyraźna obręcz i gałka, sprint (od połowy wychylenia) pokazuje dalszy pierścień. */
export function Galka({ onZmiana, jasne = false }: { onZmiana: (x: number, y: number, sprint: boolean) => void; /** parkiet albo piasek */ jasne?: boolean }) {
  const uk = useUkladPoziomy(), H = uk.H || 440, R = Math.round(H * 0.165), S = Math.round(R * 2.4), r = useMemo(() => drazek(S, H, jasne), [S, H, jasne]);
  const baza = useRef<HTMLDivElement>(null), glowka = useRef<HTMLDivElement>(null), kier = useRef<HTMLDivElement>(null), spr = useRef<HTMLDivElement>(null), srodek = useRef<[number, number] | null>(null);
  /** obraz drążka wprost na ekranie: miejsce podstawy, wychylenie (dx, dy) i sprint */
  const pokaz = (dx: number, dy: number) => {
    const b = baza.current, g = glowka.current, k = kier.current, q = spr.current; if (!b || !g || !k || !q) return; const c = srodek.current, w = Math.min(1, Math.hypot(dx, dy) / R), sp = w >= PROG_SPRINTU, kat = (Math.atan2(dy, dx) * 180) / Math.PI;
    b.style.transform = c ? `translate(${(c[0] - S / 2).toFixed(1)}px, ${(c[1] - S / 2).toFixed(1)}px)` : `translate(${Math.round(H * 0.06)}px, ${Math.round((H - uk.strefy.b) * 0.55 - H * 0.05 - S)}px)`; b.style.opacity = c ? "1" : jasne ? "0.75" : "0.6";
    g.style.transform = `translate(${(dx * 0.66).toFixed(1)}px, ${(dy * 0.66).toFixed(1)}px)`; g.dataset.testid = sp ? "galka-sprint" : "galka-glowka"; k.style.opacity = c && w > 0.08 && !sp ? "1" : "0"; q.style.opacity = sp ? "1" : "0"; if (w > 0.08) k.style.transform = q.style.transform = `rotate(${kat.toFixed(1)}deg)`;
  };
  // współrzędne strony przeliczane do układu poziomego (obrót 90° na iPhonie w pionie)
  const lok = (e: Zd): [number, number] => { const [x, y] = uk.mapuj(e.nativeEvent.pageX, e.nativeEvent.pageY); return [x - uk.strefy.l, y - (H - uk.strefy.b) * 0.45]; };
  const ruch = (e: Zd) => { const [lx, ly] = lok(e), c = srodek.current ?? [lx, ly]; let dx = lx - c[0], dy = ly - c[1]; const d = Math.hypot(dx, dy), M = R * 1.3; // kciuk daleko za obręczą: podstawa idzie za nim, więc zwrot w drugą stronę działa od razu
    if (d > M) srodek.current = [c[0] + dx * (1 - M / d), c[1] + dy * (1 - M / d)]; if (d > R) { dx *= R / d; dy *= R / d; } pokaz(dx, dy); onZmiana(dx / R, dy / R, Math.min(1, d / R) >= PROG_SPRINTU); };
  const dotyk = useWieloDotyk({ start: (e) => { srodek.current = lok(e); pokaz(0, 0); }, ruch, koniec: () => { srodek.current = null; pokaz(0, 0); onZmiana(0, 0, false); } });
  useEffect(() => { pokaz(0, 0); }, [S, H, uk.strefy.b]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div data-testid="galka" ref={dotyk as never} style={{ position: "absolute", left: uk.strefy.l, bottom: uk.strefy.b, width: "42%", height: "55%" }}>
      <div ref={baza} style={{ ...POLE, width: S, height: S, transition: "opacity .18s" }}>
        <div style={POLE} dangerouslySetInnerHTML={H_(r.baza)} />
        <div ref={kier} style={{ ...POLE, width: S, height: S, opacity: 0 }} dangerouslySetInnerHTML={H_(r.kierunek)} />
        <div ref={spr} style={{ ...POLE, width: S, height: S, opacity: 0 }} dangerouslySetInnerHTML={H_(r.sprint)} />
        <div ref={glowka} data-testid="galka-glowka" style={{ ...POLE, left: S / 2 - r.K, top: S / 2 - r.K, width: r.K * 2, height: r.K * 2 }} dangerouslySetInnerHTML={H_(r.galka)} />
      </div>
    </div>
  );
}

interface Def { akcja: Akcja; podpis: string; /** przytrzymanie ładuje siłę */ sila?: boolean }
/** Romb: [0] prawy (główny), [1] dolny, [2] lewy, [3] górny; [4], [5] — dodatkowe obok rombu. */
const ZESTAWY: Record<"atak" | "obrona", Def[]> = {
  atak: [{ akcja: "strzal", podpis: "STRZAŁ", sila: true }, { akcja: "podanieZiemia", podpis: "PODANIE", sila: true }, { akcja: "prostopadle", podpis: "PROSTOPADŁE", sila: true }, { akcja: "zwod", podpis: "ZWÓD" }, { akcja: "podanieGora", podpis: "GÓRĄ", sila: true }, { akcja: "oslona", podpis: "OSŁONA" }],
  obrona: [{ akcja: "pressing", podpis: "PRESSING", sila: true }, { akcja: "wslizg", podpis: "WŚLIZG" }, { akcja: "podwojenie", podpis: "PODWOJENIE" }, { akcja: "zmiana", podpis: "ZMIANA" }, { akcja: "odbior", podpis: "ODBIÓR" }, { akcja: "wyjscieBr", podpis: "WYJŚCIE" }],
};
const kolorSily = (s: number) => (s > 0.88 ? ZA_MOCNO : AKCENT), LADUJE = 900;

const Przycisk = memo(function Przycisk({ d, x, y, D, H, nl, np, glowny, jasne, przygas, nieaktywny, powtorzony, napisy, onAkcja, pasek }: { d: Def; x: number; y: number; D: number; H: number; /** od–do: miejsce na napis względem środka przycisku */ nl: number; np: number; glowny: boolean; jasne: boolean; przygas: boolean; nieaktywny: boolean; /** robi to samo co główny przycisk (rożny, wykop): działa, ale nie zajmuje ekranu */ powtorzony: boolean; napisy: boolean; onAkcja: (a: Akcja, sila: number) => void; pasek: (d: Def, s: number) => void }) {
  const [wcis, setWcis] = useState(false), kolo = useRef<SVGPathElement>(null), t0 = useRef(0), raf = useRef(0), znak = ZNAK_NAPISU[d.podpis] ?? d.akcja, strzal = d.akcja === "strzal";
  const [spocz, naci] = useMemo(() => [false, true].map((w) => tarcza(d.akcja, znak, D, { glowny, strzal, wcisniety: w, jasne })), [d.akcja, znak, D, glowny, strzal, jasne]), P = useMemo(() => pierscienSily(D, glowny), [D, glowny]), r = promien(D, glowny), fs = pismo(H);
  // długi napis („PROSTOPADŁE”) odsuwa się od sąsiedniej tarczy; dopiero gdy i to nie starcza, jest węższy, nigdy mniejszy
  const [nx, skala] = useMemo(() => { const w = szerNapisu(d.podpis, fs), k = Math.max(0.72, Math.min(1, (np - nl) / w)), p = (w * k) / 2; return [Math.max(nl + p, Math.min(np - p, 0)), k]; }, [d.podpis, fs, nl, np]);
  /** ZWÓD: gdzie palec dotknął przycisku — przesunięcie wybiera widowiskowy trik w tę stronę */ const skad = useRef<[number, number]>([0, 0]);
  const wcisk = (z: { nativeEvent: { pageX: number; pageY: number } }) => { setWcis(true); t0.current = performance.now(); skad.current = [z.nativeEvent.pageX, z.nativeEvent.pageY]; if (!d.sila) return; const k = () => { const s = Math.min(1, (performance.now() - t0.current) / LADUJE), e = kolo.current; if (e) { e.setAttribute("stroke-dasharray", `${(s * 100).toFixed(1)} 100`); e.setAttribute("stroke", kolorSily(s)); } pasek(d, s); raf.current = requestAnimationFrame(k); }; raf.current = requestAnimationFrame(k); };
  const pusc = (z: { nativeEvent: { pageX: number; pageY: number } }) => { setWcis(false); cancelAnimationFrame(raf.current); if (d.akcja === "zwod") { const { pageX: x1, pageY: y1 } = z.nativeEvent, jest = x1 !== 0 || y1 !== 0; /* (0, 0): przycisk zniknął spod palca */ return onAkcja("zwod", zwodZPalca((performance.now() - t0.current) / LADUJE, jest ? x1 - skad.current[0] : 0, jest ? y1 - skad.current[1] : 0, Math.max(18, D * 0.3))); } const s = d.sila ? Math.max(0.15, Math.min(1, (performance.now() - t0.current) / LADUJE)) : 1; if (d.sila) pasek(d, -1); onAkcja(d.akcja, s); };
  const dotyk = useWieloDotyk({ start: wcisk, koniec: pusc, czynny: !nieaktywny }); useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return (
    <div data-testid={`przycisk-${d.akcja}`} role="button" aria-label={d.podpis.toLowerCase()} aria-disabled={nieaktywny} ref={dotyk as never} style={{ position: "absolute", left: x - D / 2, top: y - D / 2, width: D, height: D, opacity: nieaktywny ? 0 : wcis ? 1 : powtorzony ? 0 : przygas ? 0.3 : 0.9, pointerEvents: nieaktywny ? "none" : undefined, transition: "opacity .14s" }}>
      <div style={{ ...POLE, width: D, height: D, transform: wcis ? "scale(.95)" : "none", transition: wcis ? "transform .05s" : "transform .16s ease-out" }}>
        <div style={{ ...POLE, opacity: wcis ? 0 : 1 }} dangerouslySetInnerHTML={H_(spocz)} /><div style={{ ...POLE, opacity: wcis ? 1 : 0, transition: wcis ? "none" : "opacity .18s" }} dangerouslySetInnerHTML={H_(naci)} />
      </div>
      {wcis && d.sila ? <svg width={D} height={D} viewBox={`0 0 ${D} ${D}`} style={{ ...POLE, overflow: "visible" }}><path d={P.d} fill="none" stroke="#05080d" strokeOpacity={0.5} strokeWidth={P.g * 1.25} /><path ref={kolo} d={P.d} pathLength={100} fill="none" stroke={kolorSily(0)} strokeWidth={P.g} strokeDasharray="0 100" strokeLinecap="round" /></svg> : null}
      {napisy ? <div data-testid="napis-przycisku" style={{ position: "absolute", left: D * -2.5 + nx, width: D * 6, top: D / 2 + r + fs * NAD + (wcis && d.sila ? D * 0.1 : 0), textAlign: "center", whiteSpace: "nowrap", pointerEvents: "none", font: `650 ${fs.toFixed(1)}px/1.25 ${F}`, letterSpacing: `${ODSTEP}em`, color: "#fff", textShadow: CIEN_NAPISU(fs), transform: skala < 1 ? `scaleX(${skala.toFixed(3)})` : undefined }}>{d.podpis}</div> : null}
    </div>
  );
});

/** pismo podpisów: na telefonie co najmniej 11 px (tylko ekran niższy niż 355 px ma mniejsze); `NAD` — odstęp od tarczy w wysokościach pisma */
const pismo = (H: number) => Math.max(Math.min(11, H * 0.031), H * 0.025), NAD = 0.2;
/** Przyciski zależne od sytuacji; płynne przejście atak / obrona. `zaslona` — piłka i zawodnik z piłką: przycisk nad nimi przygasa. `podpisy` — co przycisk robi teraz, `ukryj` — karny rywala. */
export function PrzyciskiMeczu({ tryb, onAkcja, zaslona = [], nieaktywne, podpisy, ukryj, bezMapy, jasne = false }: { tryb: "atak" | "obrona"; onAkcja: (a: Akcja, sila: number) => void; zaslona?: [number, number][]; nieaktywne?: ReadonlySet<Akcja>; podpisy?: Partial<Record<Akcja, string>>; ukryj?: boolean; /** ujęcie karnego albo wolnego: bez mini-mapy */ bezMapy?: boolean; /** parkiet albo piasek */ jasne?: boolean }) {
  const uk = useUkladPoziomy(), H = uk.H || 440, W = uk.W || 956, [widoczny, setWidoczny] = useState(tryb), [zanik, setZanik] = useState(false), pasek = useRef<HTMLDivElement>(null), akcja = useRef(onAkcja); akcja.current = onAkcja;
  useEffect(() => { if (tryb === widoczny) return; setZanik(true); const t = setTimeout(() => { setWidoczny(tryb); setZanik(false); }, 110); return () => clearTimeout(t); }, [tryb, widoczny]);
  const stale = useRef({ onAkcja: (a: Akcja, s: number) => akcja.current(a, s), pasek: (d: Def, s: number) => { const e = pasek.current; if (!e) return; if (s < 0) { e.style.opacity = "0"; e.dataset.testid = "pasek-sily-pusty"; return; } e.style.opacity = "1"; e.dataset.testid = "pasek-sily"; const [n, p, w] = [e.children[0], e.children[1], e.children[2].firstElementChild] as HTMLElement[]; if (n.textContent !== d.podpis) n.textContent = d.podpis; p.textContent = `${Math.round(s * 100)}%`; w.style.transform = `scaleX(${s.toFixed(3)})`; w.style.background = kolorSily(s); } }).current;
  const D = Math.round(H * 0.15), Dg = Math.round(H * 0.18), Dd = Math.round(H * 0.112), s = Math.round(H * 0.134), cx = W - uk.strefy.r - Math.round(H * 0.25), cy = H - uk.strefy.b - Math.round(H * 0.25), xe = W - uk.strefy.r - Dd / 2 - 6;
  const poz: [number, number, number][] = [[cx + s, cy, Dg], [cx, cy + s, D], [cx - s, cy, D], [cx, cy - s, D], [xe, cy - s * 1.38, Dd], [xe, cy - s * 1.38 - Dd - Math.max(12, Math.round(H * 0.027)), Dd]], szer = Math.round(H * 0.46), fs = Math.max(9, H * 0.024), widac = !zanik && !ukryj;
  const miejsce = useMemo(() => poz.map(([x, y, dd], i): [number, number] => { const g = y + promien(dd, !i) + pismo(H) * NAD, d = g + pismo(H) * 1.1; let l = uk.strefy.l - x, p = W - uk.strefy.r - 2 - x; // ile napis ma miejsca w lewo i w prawo: bez wchodzenia na sąsiednie tarcze i za brzeg ekranu
    poz.forEach(([a, b, d2], j) => { const q = promien(d2, !j) + 3, h = Math.max(g - b, b - d, 0); if (j === i || a === x || h >= q) return; const w = Math.sqrt(q * q - h * h); if (a < x) l = Math.max(l, a + w - x); else p = Math.min(p, a - w - x); }); return [l, p]; }), [W, H, uk.strefy.l, uk.strefy.r, uk.strefy.b]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <div data-testid={`przyciski-${widoczny}`} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, pointerEvents: "none", opacity: widac ? 1 : 0, transition: `opacity ${zanik ? 110 : 160}ms` }}>
      {ZESTAWY[widoczny].map((q, i) => { const [x, y, dd] = poz[i], n = podpisy?.[q.akcja]; return <div key={q.akcja} style={{ pointerEvents: ukryj ? "none" : "auto" }}><Przycisk d={n ? podpisany(q, n) : q} x={x} y={y} D={dd} H={H} nl={miejsce[i][0]} np={miejsce[i][1]} jasne={jasne} glowny={i === 0} przygas={zaslona.some(([px, py]) => Math.hypot(px - x, py - y) < dd / 2 + 10)} nieaktywny={!!nieaktywne?.has(q.akcja) || !!ukryj} powtorzony={i > 3 && !!n && n === podpisy?.strzal} napisy={ustawieniaGry.napisy} onAkcja={stale.onAkcja} pasek={stale.pasek} /></div>; })}
    </div>
    {/* pasek siły na dole: kciuk zasłania przycisk, więc siła jest też tutaj */}
    <div ref={pasek} data-testid="pasek-sily-pusty" style={{ position: "absolute", left: (W - szer) / 2, bottom: bezMapy ? uk.strefy.b + 10 : "24%" /* tuż nad mini-mapą, a przy karnym i wolnym (bez niej) na samym dole: wyżej pasek kładł się na nogi zawodnika i piłkę */, width: szer, pointerEvents: "none", opacity: 0, transition: "opacity .1s", display: "grid", gridTemplateColumns: "1fr auto", rowGap: 4, font: `600 ${fs.toFixed(1)}px/1.2 ${F}`, letterSpacing: ".06em", color: "#fff", textShadow: CIEN_NAPISU(fs) }}><span /><span /><div style={{ gridColumn: "1 / 3", height: Math.max(4, Math.round(H * 0.011)), borderRadius: 4, background: "rgba(5,8,13,.55)", boxShadow: "0 0 0 1px rgba(255,255,255,.35)", overflow: "hidden" }}><div style={{ width: "100%", height: "100%", transformOrigin: "0 0", transform: "scaleX(0)", background: AKCENT }} /></div></div>
  </>;
}
const nazwane = new Map<string, Def>(), podpisany = (d: Def, n: string): Def => { const k = `${d.akcja}|${n}`; let w = nazwane.get(k); if (!w) nazwane.set(k, (w = { ...d, podpis: n })); return w; };

/** Mini-mapa: moi (jasna obwódka) i rywale (ciemna), barwy dobrane tak, żeby strony różniły się na pierwszy rzut oka (barwyMapy.ts); piłka; prowadzony z obwódką w kolorze akcentu. `styl` — ustawienie i styl gry drużyny. */
export function MiniMapa({ kropki, pilka, barwy, nasi = 0, styl, boisko = { dl: 105, sz: 68 } }: { kropki: { x: number; z: number; sd: 0 | 1; ja?: boolean }[]; pilka: [number, number]; /** koszulki gospodarzy i gości */ barwy: [string, string]; /** która z nich to drużyna gracza */ nasi?: 0 | 1; styl?: string; boisko?: { dl: number; sz: number } }) {
  const q = kropkiMapy(barwy, nasi);
  const uk = useUkladPoziomy(), W = Math.round(Math.max(96, (uk.W || 900) * 0.11)), H = Math.round((W * boisko.sz) / boisko.dl), x = (q: number) => ((q + boisko.dl / 2) / boisko.dl) * W, z = (q: number) => ((q + boisko.sz / 2) / boisko.sz) * H, bi = "rgba(255,255,255,.45)";
  return <div data-testid="minimapa" style={{ position: "absolute", left: Math.round(((uk.W || 900) - W) / 2), bottom: uk.strefy.b + 8, width: W, height: H, pointerEvents: "none", borderRadius: 6, background: "rgba(10,15,23,var(--mapaTlo,.5))", transition: "background .25s", boxShadow: `inset 0 0 0 1px ${bi}, 0 0 0 1px rgba(4,7,11,.3)` }}>
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: "block", overflow: "visible" }}><path d={`M${W / 2} 0V${H}`} stroke="#fff" strokeOpacity={0.5} /><circle cx={W / 2} cy={H / 2} r={H * 0.14} fill="none" stroke="#fff" strokeOpacity={0.5} />
      {kropki.map((k, i) => <circle key={i} cx={x(k.x)} cy={z(k.z)} r={k.ja ? 3.8 : 2.8} fill={q.barwy[k.sd]} stroke={k.ja ? AKCENT : q.obwodki[k.sd]} strokeWidth={k.ja ? 1.6 : 1} />)}
      <circle cx={x(pilka[0])} cy={z(pilka[1])} r={2} fill="#fff" stroke="#05080d" strokeWidth={0.8} /></svg>
    {/* ustawienie i styl gry: tylko na chwilę, na początku i po zmianie */}{styl ? <div key={styl} style={{ position: "absolute", left: -60, right: -60, top: -17, textAlign: "center", whiteSpace: "nowrap", font: `600 10px/1.2 ${F}`, color: "#fff", textShadow: CIEN_NAPISU(10), animation: "mm-styl 4s forwards" }}><style>{"@keyframes mm-styl{0%,80%{opacity:1}100%{opacity:0}}"}</style>{styl}</div> : null}
  </div>;
}

/** Nazwisko nad głową prowadzonego z cienkim paskiem kondycji (--kond ustawia scena) i grotem w barwie drużyny. Miejsce ustawia scena przez `refEl`. */
export function Znacznik({ nazwisko, kolor, refEl }: { nazwisko: string; kolor: string; refEl: (e: unknown) => void }) {
  const uk = useUkladPoziomy(), fs = Math.max(11, Math.min(16, (uk.H || 440) * 0.028));
  return <div ref={refEl as never} data-testid="znacznik" style={{ position: "absolute", left: 0, top: 0, display: "flex", flexDirection: "column", alignItems: "center", pointerEvents: "none", font: `650 ${fs.toFixed(1)}px/1.2 ${F}`, color: "#fff" }}>
    <div style={{ textShadow: CIEN_NAPISU(fs), letterSpacing: ".02em" }}><div style={{ whiteSpace: "nowrap" }}>{nazwisko}</div><div style={{ height: Math.max(2, fs * 0.19), borderRadius: 2, background: "rgba(5,8,13,.6)", overflow: "hidden" }}><div style={{ width: "var(--kond, 100%)", height: "100%", background: "var(--kond-kolor, #fff)" }} /></div></div>
    <svg width={fs * 1.1} height={fs * 0.8} viewBox="0 0 22 16" style={{ display: "block", marginTop: 2, overflow: "visible" }}><path d="M3 2.5H19L11 13Z" fill={kolor} stroke="#fff" strokeWidth={2.2} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 1.5px rgba(4,7,11,.9))" }} /></svg>
  </div>;
}
