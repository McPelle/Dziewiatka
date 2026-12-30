// PRZELOT przed meczem (PLAN_MECZ3D 2a i 4): kamera leci nad prawdziwą okolicą stadionu (otoczenie z danych OSM), zatacza łuk nad trybunami i schodzi
// nad murawę — w dzień widać cień dachu, w nocy jupitery. Na dole nazwa stadionu, miasto, godzina i pogoda. Dotknięcie pomija sam przelot (dalej tunel).
// Potem krótkie ujęcia po ok. 3 s, każde w ruchu: piłka meczowa z bliska na tle bramki, chorągiewka (w hali słupek i siatka) z bliska i zjazd z góry na koło środkowe; tło za
// bohaterem jest miękkie (głębia ostrości łańcucha obrazu, gdy telefon ją ma). Hala i plaża: bez lotu nad miastem. Własna krótka pętla przed sekwencją tunelu — tylko kamera i piłka.
import type * as THREE from "three";
import { zacznijPrzedmecz } from "../../../../src/ui/mecz3d/przedmecz/flaga";

export const CZAS_PRZELOTU = 7;
type P3 = [number, number, number];
const g = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, l = (a: number, b: number, t: number) => a + (b - a) * t;
/** Kadr przelotu w chwili u (0..1): z daleka i wysoka nad okolicą, łuk wokół stadionu, na końcu nisko nad przeciwległą trybuną. `r` — promień stadionu [m]. */
export function kadrPrzelotu(u: number, r: number): { poz: P3; cel: P3; fov: number } {
  // kamera patrzy zawsze ok. 33° w dół: brzeg terenu i mgła zostają poza kadrem, widać okolicę, dach, trybuny i murawę
  const e = u * 0.55 + g(0, 1, u) * 0.45, kat = l(-2.5, -0.95, e), R = l(r + 150, r * 0.74, g(0, 1, u)), y = l(168, 46, g(0, 1, u)); // −2,5 rad: od rogu za bramką, −0,95: nad dalszą trybuną
  return { poz: [Math.cos(kat) * R, y, Math.sin(kat) * R * 0.86], cel: [l(14, 0, u), 0, l(-8, 3, u)], fov: l(42, 44, u) };
}
/** Jedno ujęcie po przelocie: kamera i cel w chwili u (0..1); `ostrosc` — bohater ujęcia, na którym stoi ostrość. */
interface Wstep { s: number; kadr: (u: number) => { poz: P3; cel: P3; fov: number }; ostrosc?: P3; /** miejsce piłki */ pilka?: P3 }
/** Ujęcia z murawy: `X`, `Z` — połowy boiska, `kar` — odległość punktu karnego, `dys` — gra (11: bez wartości). */
export function ujeciaWstepu(X: number, Z: number, kar: number, dys: "futsal" | "plaza" | null, rP0: number, ziemia = 0): Wstep[] {
  const rP = rP0 + ziemia, m = (u: number) => u * 0.5 + g(0, 1, u) * 0.5, P: P3 = [X - kar, rP, 0], fl: P3 = dys === "futsal" ? [X, 1.7, -1.5] : [X, 1.32, -Z], gora = dys ? (dys === "futsal" ? 7.2 : 13) : 26;
  return [
    { s: 3, ostrosc: P, pilka: P, kadr: (u) => { const a = l(2.75, 3.3, m(u)), d = l(1.25, 0.86, m(u)); return { poz: [P[0] + Math.cos(a) * d, ziemia + l(0.3, 0.2, m(u)), P[2] + Math.sin(a) * d], cel: [P[0] + 0.05, rP + 0.03, P[2]], fov: 34 }; } }, // piłka nisko nad murawą, za nią bramka
    { s: 3, ostrosc: fl, kadr: (u) => { const a = l(2.05, 1.55, m(u)), d = dys === "futsal" ? 1.9 : 1.75; return { poz: [fl[0] + Math.cos(a) * d, fl[1] + l(0.02, 0.16, m(u)), fl[2] + Math.sin(a) * d], cel: [fl[0] + (dys === "futsal" ? 0 : -0.05), fl[1] - 0.03, fl[2] + (dys === "futsal" ? 0.35 : 0)], fov: 32 }; } }, // chorągiewka albo słupek; w tle trybuna
    { s: 3.4, kadr: (u) => { const e = g(0, 1, u); return { poz: [l(-1.5, 0, e), l(gora, dys ? 2.6 : 4.2, e), l(gora * 0.12, dys ? 9 : 17, e)], cel: [0, l(0, 0.8, e), l(0, -1.5, e)], fov: l(50, 40, e) }; } }, // z góry na koło środkowe
  ];
}
/** Przekątna obiektu [m] bez ludzi na ławkach: ich ramka liczona z kości zatrzymywała ekran na kilka sekund. */
export function rozmiarObiektu(g: THREE.Object3D): number { const w = new THREE.Box3(), b = new THREE.Box3(); g.updateMatrixWorld(true); g.traverse((x) => { const m = x as THREE.Mesh & { boundingBox?: THREE.Box3 | null; computeBoundingBox?: () => void }; if (!m.geometry || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return; if (m.boundingBox !== undefined) { if (m.boundingBox === null) m.computeBoundingBox?.(); b.copy(m.boundingBox!); } else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox!); } w.union(b.applyMatrix4(m.matrixWorld)); }); return w.isEmpty() ? 0 : w.getSize(new THREE.Vector3()).length(); }
export interface OpcjePrzelotu { /** bez lotu nad okolicą (hala, plaża) */ bezLotu?: boolean; boisko: { X: number; Z: number; karny: number }; dys?: "futsal" | "plaza" | null; /** piłka meczowa sceny i jej prawdziwy promień */ pilka?: THREE.Object3D; rPilki: number; skalaPilki: number; /** wysokość piasku (plaża) */ teren?: (x: number, z: number) => number; /** głębia ostrości: odległość, siła 0..1, ostra strefa [m] */ ostrosc?: (d: number, sila: number, strefa: number) => void; host: HTMLElement; /** mgła powietrza sceny (dobrana do kamery przy boisku): z wysoka odsunięta `mgla` razy, po przelocie wraca */ scena?: THREE.Scene; mgla?: number; kamera: THREE.PerspectiveCamera; rysuj: () => void; W: () => number; H: () => number; promien: number; tytul: string; podtytul: string; stoi: () => boolean; anulowano: () => boolean; klatka?: (t: number, dt: number, cel: P3) => void; gotowa?: () => void; czasNaKlatke?: () => number | undefined }

export function odegrajPrzelot(o: OpcjePrzelotu): Promise<void> {
  const w = document.createElement("div"); w.setAttribute("data-testid", "przelot"); Object.assign(w.style, { position: "absolute", inset: "0", pointerEvents: "none", overflow: "hidden" });
  const p = document.createElement("div"); Object.assign(p.style, { position: "absolute", left: "max(18px, env(safe-area-inset-left))", bottom: "9%", padding: "9px 16px 8px 13px", background: "linear-gradient(90deg, rgba(9,18,32,.92), rgba(9,18,32,.62))", borderLeft: "4px solid #f4c430", borderRadius: "3px", transform: "translateX(-120%)", transition: "transform .6s cubic-bezier(.2,.8,.2,1)", color: "#fff", fontFamily: "system-ui, sans-serif" });
  const a = document.createElement("div"); a.textContent = o.tytul; Object.assign(a.style, { font: "800 17px system-ui, sans-serif", letterSpacing: ".4px" }); const b = document.createElement("div"); b.textContent = o.podtytul; Object.assign(b.style, { font: "600 12px system-ui, sans-serif", color: "#cfd8e3", marginTop: "2px" }); p.append(a, b);
  const d = document.createElement("div"); d.textContent = "Dotknij, aby pominąć"; Object.assign(d.style, { position: "absolute", right: "max(14px, env(safe-area-inset-right))", bottom: "3%", font: "600 11px system-ui, sans-serif", color: "rgba(255,255,255,.75)", textShadow: "0 1px 3px #000" });
  const cz = document.createElement("div"); Object.assign(cz.style, { position: "absolute", inset: "0", background: "#000", opacity: "1" }); w.append(...(o.tytul ? [p] : []), d, cz); o.host.append(w);
  const fg = o.scena?.fog as (THREE.Fog | null | undefined), fg0 = fg && "near" in fg ? [fg.near, fg.far] : null; if (fg && fg0) { fg.near = fg0[0] * (o.mgla ?? 1); fg.far = fg0[1] * (o.mgla ?? 1); }
  const koniecFlagi = zacznijPrzedmecz(); // belka wyniku, plansze i komentarz milczą jak w tunelu
  const LOT = o.bezLotu ? 0 : CZAS_PRZELOTU, U = ujeciaWstepu(o.boisko.X, o.boisko.Z, o.boisko.karny, o.dys ?? null, o.rPilki, o.teren?.(o.boisko.X - o.boisko.karny, 0) ?? 0), P = o.pilka, P0 = P && { v: P.visible, p: P.position.clone(), s: P.scale.clone(), r: P.rotation.clone() };
  return new Promise((ok) => {
    let t = 0, ost = performance.now(), n = 0, kon = -1; const pomin = () => { if (n > 0 && kon < 0) kon = Math.max(t, 0); }; window.addEventListener("pointerdown", pomin);
    const zakoncz = () => { window.removeEventListener("pointerdown", pomin); if (fg && fg0) [fg.near, fg.far] = fg0; o.ostrosc?.(10, 0, 1); if (P && P0) { P.visible = P0.v; P.position.copy(P0.p); P.scale.copy(P0.s); P.rotation.copy(P0.r); } setTimeout(koniecFlagi, 1200); cz.style.opacity = "1"; ok(); setTimeout(() => w.remove(), 260); }; // czerń schodzi razem z pierwszą klatką tunelu
    const krok = () => {
      if (o.anulowano()) return zakoncz(); const teraz = performance.now(), ms = teraz - ost; ost = teraz; if (o.stoi()) return void requestAnimationFrame(krok);
      const dt = o.czasNaKlatke?.() ?? Math.min(0.05, ms / 1000); t += n ? dt : 0; const c = o.kamera; let tu = t - LOT, ktore = tu < 0 ? -1 : 0; while (ktore >= 0 && ktore < U.length - 1 && tu > U[ktore].s) tu -= U[ktore++].s; const q = ktore < 0 ? null : U[ktore], K = q ? q.kadr(Math.min(1, tu / q.s)) : kadrPrzelotu(Math.min(1, t / LOT), o.promien);
      if (q?.pilka && P) { P.visible = true; P.position.set(...q.pilka); P.scale.setScalar(o.skalaPilki); P.rotation.set(0.5, t * 0.12, 0.2); } if (o.ostrosc) { const f = q?.ostrosc, d = f ? Math.hypot(f[0] - K.poz[0], f[1] - K.poz[1], f[2] - K.poz[2]) : 10; o.ostrosc(d, f ? 1 : 0, d * 0.16); }

      c.position.set(...K.poz); c.lookAt(...K.cel); c.fov = K.fov; c.aspect = o.W() / o.H(); c.updateProjectionMatrix(); try { o.klatka?.(teraz / 1000, dt, K.cel); } catch { /* bez życia sceny */ }
      o.rysuj(); if (++n === 1) o.gotowa?.(); if (n === 2) p.style.transform = "translateX(0)"; const koniec = kon >= 0 ? kon + 0.3 : LOT + U.reduce((a, x) => a + x.s, 0); cz.style.opacity = String(Math.max(1 - t / 0.5, g(koniec - 0.3, koniec, t))); if (t > koniec - 0.9) p.style.transform = "translateX(-120%)";
      if (t >= koniec) return zakoncz(); requestAnimationFrame(krok);
    };
    requestAnimationFrame(krok);
  });
}
