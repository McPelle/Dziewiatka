// TREŚĆ BAND LED (czysta logika, sesja 7, #75) — co i jak długo pokazuje obwodowy system LED w meczu:
//   • rotacja: każda plansza z planBandTV.lista dostaje czas ekspozycji; marki z umów klubu proporcjonalnie do wartości umowy
//     (mechanika gry — droższa umowa = dłuższa ekspozycja, jak w systemie sponsorów gry), plansze ligi/klubu — czas bazowy;
//   • gol: „GOL!” i nazwisko strzelca w barwach klubu strzelca (stadion klubu); na stadionie „czystym” (UEFA, PP od 1/4,
//     kadry) — w barwach rozgrywek (treść LED w dyspozycji organizatora: Regulamin LM 2026/27 art. 74.02, LE art. 73);
//   • stadion „czysty” — system LED wymagany (Regulamin LM 2026/27 art. 74.01 „for each match … LED advertising board
//     systems”; LE 2026/27 art. 73.01) — źródła i zakres w README.md obok.
// Nic tu nie jest grafiką — dane dla ui/three/stadion3d.ts (bandy) i Mecz3D (hak gola).
import type { Klub, StanGry } from "../types";
import type { MeczOpis } from "../generatorNaszywek/typy";
import { umowyKlubu } from "../generatorReklamStroju/sponsorzyKlubu";
import { odkodujPlansze, planBandTV, type PlanBandTV } from "./bandyTV";
import { barwyKlubu } from "../../data/barwy";

/** Czas bazowy planszy w rotacji (s) i granice (tester 210). */
export const CZAS_LED_BAZA = 5, CZAS_LED_MIN = 4, CZAS_LED_MAX = 12, PRZEJSCIE_LED = 0.6;

export interface SlotLed { tekst: string; czas: number; marka: boolean }
export interface RotacjaLed { sloty: SlotLed[]; cykl: number }

/** Rotacja LED dla listy band (kolejność jak w planBandTV.lista). `wartosci` — wartość umowy wg nazwy marki. */
export function rotacjaLed(lista: string[], wartosci: Record<string, number>): RotacjaLed {
  const marki = lista.filter((t) => !odkodujPlansze(t));
  const w = marki.map((t) => Math.max(0, wartosci[t] ?? 0)); const sr = w.length ? w.reduce((a, b) => a + b, 0) / w.length : 0;
  const sloty = lista.map((t) => {
    const marka = !odkodujPlansze(t);
    if (!marka || sr <= 0) return { tekst: t, czas: CZAS_LED_BAZA, marka };
    const c = CZAS_LED_BAZA * Math.sqrt(Math.max(0.05, (wartosci[t] ?? sr) / sr)); // pierwiastek: różnice widoczne, nikt nie znika
    return { tekst: t, czas: Math.round(Math.min(CZAS_LED_MAX, Math.max(CZAS_LED_MIN, c)) * 10) / 10, marka };
  });
  return { sloty, cykl: sloty.reduce((a, s) => a + s.czas + PRZEJSCIE_LED, 0) };
}

/** Rotacja LED meczu na stadionie `klub` (pusta, gdy bandy nie są LED). */
export function rotacjaLedMeczu(s: StanGry | null, klub: Klub, mecz: MeczOpis = null, plan?: PlanBandTV): RotacjaLed {
  const p = plan ?? planBandTV(s, klub, mecz);
  if (!p.led) return { sloty: [], cykl: 0 };
  const wart: Record<string, number> = {};
  try { for (const u of umowyKlubu(s, klub)) wart[u.nazwa] = Math.max(wart[u.nazwa] ?? 0, (u as { wartosc?: number }).wartosc ?? 0); } catch { /* brak umów */ }
  return rotacjaLed(p.lista.slice(0, 8), wart);
}

/** Treść LED przy golu (null — bandy nie są LED albo strzela gość na stadionie klubu: LED gospodarza nie świętuje gola gości). */
export function trescLedGola(s: Pick<StanGry, "kluby" | "zawodnicy">, opcje: { klubStrzelcaId: string; gospodarzId: string; strzelecId?: string; samoboj?: boolean; czysty?: boolean; paletaRozgrywek?: { tlo: string; akcent: string } }): { tlo: string; akcent: string; napis: string } | null {
  const { klubStrzelcaId, gospodarzId, strzelecId, samoboj, czysty, paletaRozgrywek } = opcje;
  if (!czysty && klubStrzelcaId !== gospodarzId) return null;
  const z = strzelecId && !samoboj ? s.zawodnicy[strzelecId] : undefined;
  const napis = z ? `GOL! ${z.nazwisko.toUpperCase()}` : "GOL!";
  if (czysty && paletaRozgrywek) return { tlo: paletaRozgrywek.tlo, akcent: paletaRozgrywek.akcent, napis };
  const [b1, b2] = barwyKlubu(s.kluby[klubStrzelcaId]?.nazwa ?? "");
  return { tlo: b1, akcent: b2, napis };
}
