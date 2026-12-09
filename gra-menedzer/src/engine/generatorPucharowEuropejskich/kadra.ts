// Zgłoszenie zawodników do rozgrywek UEFA (Regulamin LM 2026/27, art. 31 — zrodla REG_LM): Lista A — maks. 25 zawodników,
// w tym min. 8 „szkolonych lokalnie” (w tym maks. 4 „szkolonych w federacji”; miejsc dla nich nie można zająć innymi —
// bez nich lista A ma odpowiednio mniej miejsc), min. 2 bramkarzy; Lista B — zawodnicy urodzeni 1.01.(rok−21) lub później
// (2026/27: od 1.01.2005), bez limitu. Terminy zgłoszeń 2026/27: 2.07 (I runda), 16.07 (II), 30.07 (III), 13.08 (play-off),
// 2.09 (faza ligowa), zimowe okno — 3.02 (faza pucharowa, maks. 3 nowe nazwiska). W grze: lista ustawiana automatycznie
// przez asystenta w każdym terminie (najlepsi dostępni), bez zgłoszenia zawodnik nie może zagrać w meczu UEFA.
import type { StanGry, Zawodnik } from "../types";
import { przesunDate } from "./terminy";
import { inicjalINazwisko } from "../odmiana";
import { odm } from "../losuj";
import { limitListyA } from "../ksiegaFinansow/uefaKosztyKadry";

export const TERMINY_ZGLOSZEN_2026 = ["2026-07-02", "2026-07-16", "2026-07-30", "2026-08-13", "2026-09-02", "2027-02-03"];
export const terminyZgloszen = (rok: number) => TERMINY_ZGLOSZEN_2026.map((d) => przesunDate(d, rok));

export interface KadraUefa { A: string[]; B: string[]; data: string; uwagi: string[]; klubowo: number; federacyjnie: number }

const rokUr = (z: Zawodnik, rokSezonu: number): number => {
  const m = z.dataUr?.match(/(\d{4})$/); return m ? Number(m[1]) : rokSezonu - z.wiek;
};
/** Zawodnik szkolony w klubie (wychowanek) / w federacji (Polak spoza akademii klubu — przybliżenie gry). */
export function szkolenie(z: Zawodnik, nazwaKlubu: string): "klub" | "federacja" | null {
  if (z.wychowanek && z.wychowanek === nazwaKlubu) return "klub";
  if (!z.kraj || z.kraj === "Polska") return z.wiek >= 18 ? "federacja" : "klub";
  return null;
}
/** Automatyczne zgłoszenie (asystent): najlepsi wg umiejętności z zachowaniem kwot UEFA. */
export function zglosKadre(s: StanGry, klubId: string, rok: number, data: string): KadraUefa {
  const k = s.kluby[klubId]; const uwagi: string[] = [];
  const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const graniczny = rok - 21;
  const B = zaw.filter((z) => rokUr(z, rok) >= graniczny);
  const doA = zaw.filter((z) => !B.includes(z));
  const lok = doA.filter((z) => szkolenie(z, k.nazwa));
  const klub = lok.filter((z) => szkolenie(z, k.nazwa) === "klub"), fed = lok.filter((z) => szkolenie(z, k.nazwa) === "federacja");
  const lokWybrani = [...klub.slice(0, 8)];
  for (const z of fed) { if (lokWybrani.length >= 8) break; if (lokWybrani.filter((x) => szkolenie(x, k.nazwa) === "federacja").length < 4) lokWybrani.push(z); }
  const miejscaInni = 17; // 25 − 8 miejsc zarezerwowanych dla szkolonych lokalnie
  const inni = doA.filter((z) => !lokWybrani.includes(z)).slice(0, miejscaInni);
  let A = [...inni, ...lokWybrani];
  // min. 2 bramkarzy na liście A (jeśli są w kadrze)
  const br = A.filter((z) => z.poz === "BR").length;
  if (br < 2) { const zapas = doA.filter((z) => z.poz === "BR" && !A.includes(z)).slice(0, 2 - br); for (const z of zapas) { const i = A.findIndex((x) => x.poz !== "BR" && !lokWybrani.includes(x)); if (i >= 0) A.splice(i, 1, z); else A.push(z); } }
  A = A.slice(0, limitListyA(s, klubId)); // 25; po istotnym naruszeniu wskaźnika kosztów kadry UEFA — mniej (ksiegaFinansow)
  if (lokWybrani.length < 8) uwagi.push(`Za mało zawodników szkolonych lokalnie (${lokWybrani.length}/8) — lista A ma tylko ${odm(A.length, "miejsce", "miejsca", "miejsc")}.`);
  const poza = doA.filter((z) => !A.includes(z));
  if (poza.length) uwagi.push(`Poza listą A (nie mogą grać w meczach UEFA): ${poza.slice(0, 6).map((z) => inicjalINazwisko(z)).join(", ")}${poza.length > 6 ? ` i ${poza.length - 6} innych` : ""}.`);
  return { A: A.map((z) => z.id), B: B.map((z) => z.id), data, uwagi, klubowo: lokWybrani.filter((z) => szkolenie(z, k.nazwa) === "klub").length, federacyjnie: lokWybrani.filter((z) => szkolenie(z, k.nazwa) === "federacja").length };
}
/** Czy zawodnik jest zgłoszony do rozgrywek UEFA (lista A lub B). */
export const zgloszony = (kd: KadraUefa | undefined, id: string) => !kd || kd.A.includes(id) || kd.B.includes(id);
