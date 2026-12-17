// Gra 14- i 15-latków w zespole seniorów (#15) — szybkie sprawdzenie uprawnienia (hak: mecz.dostepny).
//
// Przepisy (regulaminy rozgrywek ZPN 2025/26 — Małopolski § 12 ust. 6–9, Warmińsko-Mazurski, Śląski, Pomorski art. 14.3 —
// powtarzają zasadę uchwały PZPN o organizacji rozgrywek; sprawdzone w tekstach regulaminów):
//  • juniorzy grają w seniorach po ukończeniu 16. roku życia;
//  • 15-latka organ prowadzący rozgrywki może uprawnić po: (1) pisemnej zgodzie rodziców/opiekunów prawnych,
//    (2) pozytywnej opinii przychodni sportowo-lekarskiej lub lekarza specjalisty medycyny sportowej „w zakresie udziału
//    w rozgrywkach seniorów” (to inny dokument niż zwykła karta zdrowia — WMZPN); WMZPN wymaga też wniosku klubu
//    z uzasadnieniem i zgody OBOJGA rodziców;
//  • 14-latka — dodatkowo: co najmniej jeden mecz w reprezentacji Polski dowolnej kategorii wiekowej i pozytywna opinia
//    Komisji Technicznej PZPN;
//  • dokumentacja medyczna z adnotacją „zgoda na grę w seniorach” jest załącznikiem do uprawnienia w Extranecie.
// UPROSZCZENIA GRY: opinia ważna 6 miesięcy (jak orzeczenie zawodnika do 16 lat — ostrożny wariant, w regulaminach brak terminu).
// JEDNA REGUŁA (punkt 43): o uprawnieniu decyduje mecz.ts → mozeGracWSeniorach (pole Zawodnik.zgodaSeniorzy z łatki 1.17);
// proces wniosku (zgodySeniorskie.ts) ustawia to pole po decyzji organu i zdejmuje je, gdy opinia lekarska wygaśnie.
import type { StanGry, Zawodnik } from "../types";
import { mozeGracWSeniorach } from "../mecz";
import { dzisSzybko, stanPKJesli } from "./stan";

/** Czy zawodnik poniżej 16 lat może zagrać w meczu seniorów (true także dla 16+). */
export function uprawnionyMlodySenior(s: StanGry, z: Zawodnik): boolean {
  if (!mozeGracWSeniorach(z)) return false;
  if (z.wiek >= 16) return true;
  const zg = stanPKJesli(s)?.zgody[z.id];
  const dzis = dzisSzybko(s);
  return !zg?.waznaDo || !dzis || dzis <= zg.waznaDo;
}
