// Licznik klatek na ekranie (diagnostyka dla gracza: Więcej → Ustawienia → Grafika → „Licznik klatek”).
// Bez three.js i bez Reacta — zwykły element DOM nad grą (bezpieczne obszary iPhone'a), odświeżany 2× na sekundę:
//   „WebGPU · 59 kl./s · 16,9 ms (p95 21) · menu-stadion · 180 MB”.
// Czas klatki mierzony z requestAnimationFrame (to, co widzi gracz), tryb i nazwa sceny z fabryki renderera (zglosKlatke).
import { licznikFpsWlaczony } from "./ustawienia";

interface Zgloszenie { nazwa: string; tryb: string; t: number }
let ostatnie: Zgloszenie | null = null;
let el: HTMLDivElement | null = null, raf = 0, odsw = 0;
const czasy: number[] = [];

/** Dopisek sceny (nowy mecz 3D, sesja 4: profil urządzenia i szczebel jakości regulatora), np. „iPhone 17 Pro Max · 4K · jakość 4K · 100%”. */
let dopisek: string | null = null;
export function ustawDopisekFps(t: string | null) { dopisek = t; }

/** Fabryka renderera woła to przy każdej wyrenderowanej klatce (tanie: przypisanie). */
export function zglosKlatke(nazwa: string, tryb: string) { if (el) ostatnie = { nazwa, tryb, t: performance.now() }; }

function opis(): string {
  if (czasy.length < 3) return "…";
  const v = [...czasy].sort((a, b) => a - b), sr = v.reduce((a, b) => a + b, 0) / v.length, p95 = v[Math.min(v.length - 1, Math.floor(v.length * 0.95))];
  const teraz = performance.now();
  let tryb = "brak 3D", scena = "";
  if (ostatnie && teraz - ostatnie.t < 1500) { tryb = ostatnie.tryb === "webgpu" ? "WebGPU" : "WebGL"; scena = ostatnie.nazwa; }
  else if (document.querySelector("canvas")) tryb = "WebGL*"; // scena jeszcze bez fabryki renderera
  const pam = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  const mb = pam ? ` · ${Math.round(pam.usedJSHeapSize / 1048576)} MB` : "";
  const f = (x: number) => x.toFixed(1).replace(".", ",");
  return `${tryb} · ${Math.round(1000 / sr)} kl./s · ${f(sr)} ms (p95 ${Math.round(p95)})${scena ? " · " + scena : ""}${mb}${dopisek ? " · " + dopisek : ""}`;
}

function petla(t: number) {
  raf = requestAnimationFrame(petla);
  if (odsw) { czasy.push(t - odsw); if (czasy.length > 120) czasy.shift(); }
  odsw = t;
  if (el && (el.dataset.t === undefined || t - Number(el.dataset.t) > 500)) { el.dataset.t = String(t); el.textContent = opis(); }
}

/** Pokazuje / chowa licznik (zgodnie z ustawieniem dz_fps, albo wymuszenie `wl`). Bezpieczne do wołania wielokrotnie. */
export function odswiezLicznikFps(wl: boolean = licznikFpsWlaczony()) {
  if (typeof document === "undefined") return;
  if (wl && !el) {
    el = document.createElement("div");
    el.setAttribute("data-dz-fps", "1");
    Object.assign(el.style, {
      position: "fixed", left: "calc(env(safe-area-inset-left, 0px) + 6px)", top: "calc(env(safe-area-inset-top, 0px) + 4px)", zIndex: "2147483000",
      pointerEvents: "none", font: "600 11px/1.3 -apple-system, system-ui, sans-serif", color: "#fff", background: "rgba(0,0,0,0.62)",
      padding: "3px 7px", borderRadius: "6px", whiteSpace: "nowrap", letterSpacing: "0.2px",
    } as Partial<CSSStyleDeclaration>);
    document.body.appendChild(el); odsw = 0; czasy.length = 0; raf = requestAnimationFrame(petla);
  } else if (!wl && el) { cancelAnimationFrame(raf); el.remove(); el = null; ostatnie = null; }
}
