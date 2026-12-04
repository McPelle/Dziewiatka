// Ruch w interfejsie: przejścia i mikroanimacje (kartka kalendarza, gwizdek, siatka bramki, pulsujące „na żywo”, szkielety
// ładowania). Zasady wydajności:
//  • tylko opacity/transform (kompozytor GPU), bez animowania layoutu — zero skoków układu;
//  • tryb lekki (iPhone domyślnie, Więcej → Grafika) i systemowe „ogranicz ruch” wyłączają ozdobne animacje;
//  • pętle rysowane w JS (canvas, three.js) dostają limit klatek: 60/s na komputerze, 30/s na iPhonie / w trybie lekkim.
// Klatki kluczowe są dopisywane raz do <head> (web); na natywnych helpery zwracają pusty styl.
import { lekkaGrafika } from "../leniwe/grafika";
import { RUCH, WEB } from "./tokeny";

/** Użytkownik prosi system o ograniczenie ruchu (prefers-reduced-motion). */
export const ograniczRuch = (): boolean => WEB && typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** Ozdobne animacje włączone? (nie w trybie lekkim i nie przy „ogranicz ruch”) */
export const ozdobnyRuch = (): boolean => !ograniczRuch() && !lekkaGrafika();
/** Limit klatek dla pętli JS: 30/s w trybie lekkim (iPhone), 60/s na komputerze. */
export const limitKlatek = (): number => (lekkaGrafika() ? 30 : 60);
/** Minimalny odstęp między klatkami (ms) do porównania z `performance.now()` w pętli requestAnimationFrame. */
export const odstepKlatki = (): number => 1000 / limitKlatek() - 1;

/** Pętla rysowania z limitem klatek i pauzą, gdy karta jest w tle. Zwraca funkcję zatrzymującą. */
export function petlaKlatek(krok: (dt: number, t: number) => void): () => void {
  if (typeof requestAnimationFrame === "undefined") return () => {};
  let raf = 0, ost = 0, zyje = true;
  const f = (n: number) => {
    if (!zyje) return;
    raf = requestAnimationFrame(f);
    if (typeof document !== "undefined" && document.hidden) return;
    if (ost && n - ost < odstepKlatki()) return;
    const dt = ost ? Math.min(0.1, (n - ost) / 1000) : 1 / limitKlatek(); ost = n;
    krok(dt, n / 1000);
  };
  raf = requestAnimationFrame(f);
  return () => { zyje = false; cancelAnimationFrame(raf); };
}

const KLATKI = `
@keyframes dz-wejscie{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes dz-wejscie-bok{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
@keyframes dz-skala{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
@keyframes dz-kartka{0%{transform:perspective(420px) rotateX(0)}45%{transform:perspective(420px) rotateX(-88deg);opacity:.2}55%{transform:perspective(420px) rotateX(88deg);opacity:.2}100%{transform:perspective(420px) rotateX(0);opacity:1}}
@keyframes dz-gwizdek{0%,100%{transform:rotate(0)}15%{transform:rotate(-14deg) scale(1.08)}30%{transform:rotate(10deg) scale(1.08)}45%{transform:rotate(-6deg)}60%{transform:rotate(3deg)}}
@keyframes dz-fala{0%{transform:scale(.6);opacity:.7}100%{transform:scale(1.9);opacity:0}}
@keyframes dz-siatka{0%{transform:perspective(300px) translateZ(0)}30%{transform:perspective(300px) translateZ(-22px) scale(1.04,.97)}60%{transform:perspective(300px) translateZ(6px)}100%{transform:perspective(300px) translateZ(0)}}
@keyframes dz-puls{0%,100%{opacity:1}50%{opacity:.35}}
@keyframes dz-blysk{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
@keyframes dz-pasek{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes dz-zrywanie{0%{transform:perspective(900px) translateY(0) rotateX(0) rotateZ(0);opacity:1}85%{opacity:1}100%{transform:perspective(900px) translateY(-170px) rotateX(-100deg) rotateZ(-8deg);opacity:0}}
@keyframes dz-opadanie{from{transform:perspective(900px) translateY(-60px) rotateX(70deg) scale(.8);opacity:0}to{transform:none;opacity:1}}
@keyframes dz-zaslona{from{opacity:0}to{opacity:1}}
@keyframes dz-obrot{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){[class*="dz-anim"]{animation:none!important}}
`;
let wstrzykniete = false;
/** Dopisuje klatki kluczowe do dokumentu (raz). Wywoływane leniwie przez helpery poniżej. */
export function klatkiKluczowe(): void {
  if (wstrzykniete || !WEB || typeof document === "undefined") return;
  wstrzykniete = true;
  if (document.getElementById("dz-ruch")) return;
  const el = document.createElement("style"); el.id = "dz-ruch"; el.textContent = KLATKI; document.head.appendChild(el);
}

export type NazwaAnimacji = "wejscie" | "wejscie-bok" | "skala" | "kartka" | "gwizdek" | "fala" | "siatka" | "puls" | "blysk" | "pasek" | "zrywanie" | "opadanie" | "zaslona" | "obrot";
/** Styl animacji CSS (web). `zawsze` — także w trybie lekkim (np. puls „na żywo” niosący informację). */
export function anim(nazwa: NazwaAnimacji, o: { czas?: number; opoznienie?: number; powtorz?: boolean; krzywa?: string; zawsze?: boolean } = {}): object {
  if (!WEB) return {};
  if (!(o.zawsze ? !ograniczRuch() : ozdobnyRuch())) return {};
  klatkiKluczowe();
  return {
    animationName: `dz-${nazwa}`,
    animationDuration: `${o.czas ?? RUCH.sredni}ms`,
    animationTimingFunction: o.krzywa ?? RUCH.wejscie,
    animationDelay: o.opoznienie ? `${o.opoznienie}ms` : undefined,
    animationIterationCount: o.powtorz ? "infinite" : 1,
    animationFillMode: "both",
  };
}
/** Kaskadowe wejście elementów listy: opóźnienie rośnie z indeksem, ale maks. 8 elementów (dalsze bez czekania). */
export const kaskada = (i: number, krok = 40): object => anim("wejscie", { opoznienie: Math.min(i, 8) * krok, czas: RUCH.sredni });
