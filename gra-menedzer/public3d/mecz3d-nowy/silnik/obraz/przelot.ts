// PRZELOT przed meczem (PLAN_MECZ3D 2a i 4): kamera leci nad prawdziwą okolicą stadionu (otoczenie z danych OSM), zatacza łuk nad trybunami i schodzi
// nad murawę — w dzień widać cień dachu, w nocy jupitery. Na dole nazwa stadionu, miasto, godzina i pogoda. Dotknięcie pomija sam przelot (dalej tunel).
// Własna krótka pętla przed sekwencją tunelu; niczego w scenie nie zmienia, tylko prowadzi kamerę.
import type * as THREE from "three";
import { zacznijPrzedmecz } from "../../../../src/ui/mecz3d/przedmecz/flaga";

export const CZAS_PRZELOTU = 8.5;
type P3 = [number, number, number];
const g = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, l = (a: number, b: number, t: number) => a + (b - a) * t;
/** Kadr przelotu w chwili u (0..1): z daleka i wysoka nad okolicą, łuk wokół stadionu, na końcu nisko nad przeciwległą trybuną. `r` — promień stadionu [m]. */
export function kadrPrzelotu(u: number, r: number): { poz: P3; cel: P3; fov: number } {
  // kamera patrzy zawsze ok. 33° w dół: brzeg terenu i mgła zostają poza kadrem, widać okolicę, dach, trybuny i murawę
  const e = u * 0.55 + g(0, 1, u) * 0.45, kat = l(-2.5, -0.95, e), R = l(r + 150, r * 0.74, g(0, 1, u)), y = l(168, 46, g(0, 1, u)); // −2,5 rad: od rogu za bramką, −0,95: nad dalszą trybuną
  return { poz: [Math.cos(kat) * R, y, Math.sin(kat) * R * 0.86], cel: [l(14, 0, u), 0, l(-8, 3, u)], fov: l(42, 44, u) };
}
export interface OpcjePrzelotu { host: HTMLElement; /** mgła powietrza sceny (dobrana do kamery przy boisku): z wysoka odsunięta `mgla` razy, po przelocie wraca */ scena?: THREE.Scene; mgla?: number; kamera: THREE.PerspectiveCamera; rysuj: () => void; W: () => number; H: () => number; promien: number; tytul: string; podtytul: string; stoi: () => boolean; anulowano: () => boolean; klatka?: (t: number, dt: number, cel: P3) => void; gotowa?: () => void; czasNaKlatke?: () => number | undefined }

export function odegrajPrzelot(o: OpcjePrzelotu): Promise<void> {
  const w = document.createElement("div"); w.setAttribute("data-testid", "przelot"); Object.assign(w.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
  const p = document.createElement("div"); Object.assign(p.style, { position: "absolute", left: "max(18px, env(safe-area-inset-left))", bottom: "9%", padding: "9px 16px 8px 13px", background: "linear-gradient(90deg, rgba(9,18,32,.92), rgba(9,18,32,.62))", borderLeft: "4px solid #f4c430", borderRadius: "3px", transform: "translateX(-120%)", transition: "transform .6s cubic-bezier(.2,.8,.2,1)", color: "#fff", fontFamily: "system-ui, sans-serif" });
  const a = document.createElement("div"); a.textContent = o.tytul; Object.assign(a.style, { font: "800 17px system-ui, sans-serif", letterSpacing: ".4px" }); const b = document.createElement("div"); b.textContent = o.podtytul; Object.assign(b.style, { font: "600 12px system-ui, sans-serif", color: "#cfd8e3", marginTop: "2px" }); p.append(a, b);
  const d = document.createElement("div"); d.textContent = "Dotknij, aby pominąć"; Object.assign(d.style, { position: "absolute", right: "max(14px, env(safe-area-inset-right))", bottom: "3%", font: "600 11px system-ui, sans-serif", color: "rgba(255,255,255,.75)", textShadow: "0 1px 3px #000" });
  const cz = document.createElement("div"); Object.assign(cz.style, { position: "absolute", inset: "0", background: "#000", opacity: "1" }); w.append(p, d, cz); o.host.append(w);
  const fg = o.scena?.fog as (THREE.Fog | null | undefined), fg0 = fg && "near" in fg ? [fg.near, fg.far] : null; if (fg && fg0) { fg.near = fg0[0] * (o.mgla ?? 1); fg.far = fg0[1] * (o.mgla ?? 1); }
  const koniecFlagi = zacznijPrzedmecz(); // belka wyniku, plansze i komentarz milczą jak w tunelu
  return new Promise((ok) => {
    let t = 0, ost = performance.now(), n = 0, kon = -1; const pomin = () => { if (n > 0 && kon < 0) kon = Math.max(t, 0); }; window.addEventListener("pointerdown", pomin);
    const zakoncz = () => { window.removeEventListener("pointerdown", pomin); if (fg && fg0) [fg.near, fg.far] = fg0; setTimeout(koniecFlagi, 1200); cz.style.opacity = "1"; ok(); setTimeout(() => w.remove(), 260); }; // czerń schodzi razem z pierwszą klatką tunelu
    const krok = () => {
      if (o.anulowano()) return zakoncz(); const teraz = performance.now(), ms = teraz - ost; ost = teraz; if (o.stoi()) return void requestAnimationFrame(krok);
      const dt = o.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000); t += n ? dt : 0; const K = kadrPrzelotu(Math.min(1, t / CZAS_PRZELOTU), o.promien), c = o.kamera;
      c.position.set(...K.poz); c.lookAt(...K.cel); c.fov = K.fov; c.aspect = o.W() / o.H(); c.updateProjectionMatrix(); try { o.klatka?.(teraz / 1000, dt, K.cel); } catch { /* bez życia sceny */ }
      o.rysuj(); if (++n === 1) o.gotowa?.(); if (n === 2) p.style.transform = "translateX(0)"; const koniec = kon >= 0 ? kon + 0.3 : CZAS_PRZELOTU; cz.style.opacity = String(Math.max(1 - t / 0.5, g(koniec - 0.3, koniec, t))); if (t > koniec - 0.9) p.style.transform = "translateX(-120%)";
      if (t >= koniec) return zakoncz(); requestAnimationFrame(krok);
    };
    requestAnimationFrame(krok);
  });
}
