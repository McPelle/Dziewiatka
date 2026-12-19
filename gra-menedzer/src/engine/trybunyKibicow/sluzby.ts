// Łatka 1.10 — ochrona meczu: służba porządkowa i informacyjna wg ustawy o bezpieczeństwie imprez masowych (liczebność wg
// frekwencji i kategorii meczu), kierownik ds. bezpieczeństwa, koszty klubu (firma ochrony), policja (z urzędu, bez opłat):
// pododdziały prewencji na meczach podwyższonego ryzyka, konwoje kibiców gości. Jeden silnik: wylicza z planZabezpieczenia
// (engine/bezpieczenstwo.ts — minimum ustawowe wg rozporządzenia: 10 osób na pierwsze 300 widzów + 1 na każde kolejne 100, podwyższone ryzyko 15 na pierwsze 200 + 2 na kolejne 100), tu tylko podział i policja.
// Uproszczenia gry (do weryfikacji z tekstem ustawy i rozporządzeń — README łatki): udział służby informacyjnej 25% obsady,
// pluton prewencji ≈ 30 funkcjonariuszy, konwój od 50 kibiców gości na meczu podwyższonego ryzyka (1 radiowóz na 150 osób).
import { minimumSluzbUBIM, planZabezpieczenia } from "../bezpieczenstwo";
import { odm } from "../losuj";
import type { Klub, StanGry } from "../types";
import type { PlanSluzb } from "./typy";

/** Minimum ustawowe członków służby porządkowej i informacyjnej (impreza masowa) — ta sama reguła co plan zabezpieczenia
 *  (łatka 1.17, bezpieczenstwo.ts minimumSluzbUBIM: 10 na pierwsze 300 osób + 1 na każde kolejne 100; podwyższone ryzyko
 *  15 na pierwsze 200 + 2 na każde kolejne 100). Wcześniej osobny, starszy wzór (⌈widzowie/300⌉ × 10/15) — rozjechany z planem. */
export const minimumUstawowe = (widzowie: number, podwyzszoneRyzyko: boolean) => minimumSluzbUBIM(widzowie, podwyzszoneRyzyko).razem;
export const UDZIAL_INFORMACYJNEJ = 0.25;
export const PLUTON = 30;

export function planSluzb(s: StanGry, kd: Klub, kg: Klub | undefined, widzowie: number, gosci: number, podwyzszoneRyzyko: boolean): PlanSluzb {
  const z = planZabezpieczenia(s, kd, widzowie, podwyzszoneRyzyko, kg);
  const informacyjna = z.masowa ? Math.ceil(z.ochroniarze * UDZIAL_INFORMACYJNEJ) : 0;
  const plutony = z.masowa && podwyzszoneRyzyko ? Math.max(1, Math.ceil(z.policja / PLUTON)) : 0;
  const konwoj = podwyzszoneRyzyko && gosci >= 50 ? Math.max(2, Math.ceil(gosci / 150)) : 0;
  return {
    masowa: z.masowa, podwyzszoneRyzyko, minimum: z.minimum, porzadkowa: z.ochroniarze - informacyjna, informacyjna,
    kierownikBezpieczenstwa: z.masowa ? 1 : 0, policja: z.policja, plutonyPrewencji: plutony, konwoj, koszt: z.koszt,
  };
}

/** Opis planu (wiadomość przed meczem / widok Bezpieczeństwo). */
export function opisSluzb(p: PlanSluzb): string {
  if (!p.masowa) return `Mecz nie jest imprezą masową — ${p.porzadkowa} porządkowych klubu, ${p.policja ? `policja: ${p.policja} funkcjonariuszy` : "bez policji na stadionie"}.`;
  return `Impreza masowa${p.podwyzszoneRyzyko ? " podwyższonego ryzyka" : ""}: minimum ustawowe ${p.minimum} osób; służba porządkowa ${p.porzadkowa}, informacyjna ${p.informacyjna}, kierownik ds. bezpieczeństwa.`
    + ` Policja z urzędu: ${p.policja} funkcjonariuszy${p.plutonyPrewencji ? ` (${odm(p.plutonyPrewencji, "pluton", "plutony", "plutonów")} prewencji)` : ""}${p.konwoj ? `, konwój kibiców gości pod eskortą (${odm(p.konwoj, "radiowóz", "radiowozy", "radiowozów")})` : ""}.`;
}
