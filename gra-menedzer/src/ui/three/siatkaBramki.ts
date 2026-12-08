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
    return { wzor, kolor: kol, kolor2: wzor === "pasy" ? kolorKlubu : undefined, grubosc: wzor === "gruba" ? 3 : 2 };
  }
  if (poziom <= 5) return { wzor: r < 0.5 ? "kwadrat" : r < 0.75 ? "romb" : r < 0.9 ? "heks" : "gruba", kolor: los() < 0.75 ? "255,255,255" : kolorKlubu, grubosc: 1.8 };
  return { wzor: r < 0.6 ? "kwadrat" : "romb", kolor: los() < 0.7 ? "235,235,230" : "190,190,185", grubosc: 1.5 }; // niższe ligi: sprana biała/szara
}

/** Tekstura kafla siatki (64×64, powtarzalna) w zadanym wzorze. */
export function teksturaSiatki(s: SiatkaBramki): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!;
  x.lineWidth = s.grubosc; x.lineCap = "round"; x.strokeStyle = `rgba(${s.kolor},0.88)`;
  const l = (a: number, b: number, cc: number, d: number) => { x.beginPath(); x.moveTo(a, b); x.lineTo(cc, d); x.stroke(); };
  if (s.wzor === "kwadrat" || s.wzor === "gruba" || s.wzor === "pasy") {
    const k = s.wzor === "gruba" ? 32 : 16; // kafel 64 px ≈ 0,4 m bramki → oczko ok. 10 cm (gruba linka: 20 cm), jak w prawdziwych siatkach
    for (let i = 0; i <= 64; i += k) { if (s.wzor === "pasy") x.strokeStyle = `rgba(${Math.floor(i / 16) % 2 && s.kolor2 ? s.kolor2 : s.kolor},0.9)`; l(i, 0, i, 64); }
    x.strokeStyle = `rgba(${s.kolor},0.88)`; for (let i = 0; i <= 64; i += k) l(0, i, 64, i);
  } else if (s.wzor === "romb") {
    for (let i = -64; i <= 128; i += 16) { l(i, 0, i + 64, 64); l(i, 0, i - 64, 64); } // krok 8 px — kafel powtarza się bez szwu
  } else { // heks
    // ostrosłupowe sześciokąty: 4 kolumny co 16 px (√3·Rx) i 4 rzędy co 16 px (1,5·Ry), co drugi rząd przesunięty — kafel się powtarza
    const Rx = 16 / Math.sqrt(3), Ry = 16 / 1.5;
    const hex = (cx: number, cy: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = (Math.PI / 3) * k + Math.PI / 6; const px = cx + Rx * Math.cos(a), py = cy + Ry * Math.sin(a); if (k) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); x.stroke(); };
    for (let row = -1; row <= 5; row++) for (let col = -1; col <= 5; col++) hex(col * 16 + (((row % 2) + 2) % 2 ? 8 : 0), row * 16);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
