// Siatki bramkowe: wzór oczek (kwadratowe, rombowe, heksagonalne „plaster miodu”, grube szkółkowe, dwukolorowe pasy) i kolor
// z DNA stadionu i szczebla. Realia: przepisy gry (IFAB, Reguła 1) dopuszczają siatki przymocowane do bramek i podłoża, byle nie
// przeszkadzały bramkarzowi — wzór i kolor są dowolne. Ekstraklasa i reprezentacja: heksagonalne lub kwadratowe z grubej linki
// (często w barwach klubu); niższe ligi: zwykła biała siatka kwadratowa / rombowa z cienkiej żyłki, na wsi bywa szara, sprana.
import * as THREE from "three";

export type WzorSiatki = "kwadrat" | "romb" | "heks" | "gruba" | "pasy";
export interface SiatkaBramki { wzor: WzorSiatki; kolor: string; kolor2?: string; grubosc: number }
export const NAZWA_SIATKI: Record<WzorSiatki, string> = { kwadrat: "kwadratowe oczka", romb: "rombowe oczka", heks: "heksagonalna (plaster miodu)", gruba: "gruba linka, duże oczka", pasy: "dwukolorowa w pasy" };

/** Wybór siatki dla stadionu: z ziarna (dnaStadionu) i szczebla; `kolorKlubu` — RGB „r,g,b” barwy klubu. */
export function siatkaStadionu(los: () => number, poziom: number, kolorKlubu: string): SiatkaBramki {
  const r = los();
  if (poziom <= 2) { // Ekstraklasa / I liga: heks albo gruba kwadratowa; bywa w barwach klubu albo dwukolorowa
    const wzor: WzorSiatki = r < 0.45 ? "heks" : r < 0.75 ? "kwadrat" : r < 0.9 ? "pasy" : "gruba";
    const kol = los() < 0.6 ? "255,255,255" : kolorKlubu;
    return { wzor, kolor: kol, kolor2: wzor === "pasy" ? kolorKlubu : undefined, grubosc: 3 };
  }
  if (poziom <= 5) return { wzor: r < 0.5 ? "kwadrat" : r < 0.75 ? "romb" : r < 0.9 ? "heks" : "gruba", kolor: los() < 0.75 ? "255,255,255" : kolorKlubu, grubosc: 2 };
  return { wzor: r < 0.6 ? "kwadrat" : "romb", kolor: los() < 0.7 ? "235,235,230" : "190,190,185", grubosc: 1.6 }; // niższe ligi: sprana biała/szara
}

/** Tekstura kafla siatki (64×64, powtarzalna) w zadanym wzorze. */
export function teksturaSiatki(s: SiatkaBramki): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  x.lineWidth = s.grubosc; x.lineCap = "round"; x.strokeStyle = `rgba(${s.kolor},0.88)`;
  const l = (a: number, b: number, cc: number, d: number) => { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); };
  if (s.wzor === "kwadrat" || s.wzor === "gruba" || s.wzor === "pasy") {
    const k = s.wzor === "gruba" ? 16 : 8;
    for (let i = 0; i <= 64; i += k) { if (s.wzor === "pasy") x.strokeStyle = `rgba(${Math.floor(i / 16) % 2 && s.kolor2 ? s.kolor2 : s.kolor},0.9)`; l(i, 0, i, 64); }
    x.strokeStyle = `rgba(${s.kolor},0.88)`; for (let i = 0; i <= 64; i += k) l(0, i, 64, i);
  } else if (s.wzor === "romb") {
    for (let i = -64; i <= 64; i += 11) { l(i, 0, i + 64, 64); l(i + 64, 0, i, 64); }
  } else { // heks: rząd sześciokątów (kafel 64×64 dopasowany do powtarzania: 2 kolumny × 2 rzędy oczek)
    const R = 9.24, w = R * Math.sqrt(3); // promień ≈ tak, by 2 oczka (w) mieściły się w 32 px
    const hex = (cx: number, cy: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k + Math.PI / 6; const px = cx + R * Math.cos(a), py = cy + R * Math.sin(a); if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); x.stroke(); };
    const sx = 64 / Math.round(64 / w), sy = 64 / 4; // kolumny co sx, rzędy co 16 (przesunięte co drugi)
    for (let row = -1; row <= 4; row++) for (let col = -1; col <= Math.round(64 / w) + 1; col++) hex(col * sx + (row % 2 ? sx / 2 : 0), row * sy);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
