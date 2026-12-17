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
// UPROSZCZENIA GRY: kluby AI — część ich 15-latków ma zgodę (deterministycznie z id), 14-latkowie AI nie grają;
// opinia ważna 6 miesięcy (jak orzeczenie zawodnika do 16 lat — ostrożny wariant, w regulaminach brak terminu).
import type { StanGry, Zawodnik } from "../types";
import { dzisSzybko, h01, stanPKJesli } from "./stan";

/** Czy zawodnik poniżej 16 lat może zagrać w meczu seniorów (true także dla 16+). */
export function uprawnionyMlodySenior(s: StanGry, z: Zawodnik): boolean {
  if (z.wiek >= 16) return true;
  if (z.wiek < 14) return false;
  if (z.klubId !== s.mojKlub) return z.wiek === 15 && h01(`zgoda15|${z.id}`) < 0.3; // klub AI: zgoda dla części 15-latków
  const zg = stanPKJesli(s)?.zgody[z.id];
  if (!zg || zg.etap !== "przyznana") return false;
  const dzis = dzisSzybko(s);
  return !zg.waznaDo || !dzis || dzis <= zg.waznaDo;
}
