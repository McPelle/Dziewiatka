// Legenda klubu na oprawie: te same włosy, skóra, zarost i wiek, które ten zawodnik ma w grze (twarzParametry), przełożone na malowany portret. Bez zdjęć.
import { parametryTwarzy } from "../twarzParametry";
import type { OpisPortretu } from "./malowanyPortret";
const hex = (k: readonly number[]) => "#" + k.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, "0")).join("");
export function legendaPortret(l: { nazwa: string; dna?: number; realna?: boolean; wiek: number; kraj?: string }): Partial<OpisPortretu> {
  const p = parametryTwarzy({ dna: l.dna, seed: l.nazwa, realna: l.realna, wiek: l.wiek, kraj: l.kraj, rola: "zawodnik" }), s = p.siwizna, f = p.fryzura;
  const ogolona = f === 3 || p.lysina > 0.55 || p.dlugosc < 0.3, fryz = ogolona ? 3 : f === 1 ? 5 : f === 2 ? (/krecone/.test(p.fryzura3d ?? "") ? 2 : 1) : f === 4 || f === 5 ? 2 : f === 6 || p.fryzura3d === "zaczes" ? 4 : 0;
  return { wiek: Math.max(30, p.wiek), skora: hex(p.skora), wlosy: hex(p.wlosy.map((x, i) => x * (1 - s) + [0.66, 0.65, 0.63][i] * s)), fryz, zakola: Math.min(1, p.zakola * 0.8 + p.linia), broda: p.zarost === 3 || p.zarost === 2 ? 2 : p.zarost === 1 || p.zarost === 5 ? 1 : 0, wasy: p.zarost === 6 || p.zarost === 5 };
}
