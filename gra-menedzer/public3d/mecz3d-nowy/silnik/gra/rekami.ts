// Piłka w rękach w silniku gry (wspólne dla 11, hali i plaży): jaki to będzie rzut, ile trwa zamach i gdzie w tym czasie jest piłka. Liczby z ruch/rekami.ts, więc ciało w obrazie i piłka w silniku spotykają się w tym samym punkcie.
import { CZAS_REKAMI, pilkaWRekach, PUSZCZA, wybierzWyrzut, type Rekami } from "../ruch/rekami";
import { Los } from "../ruch/skladacz";
import type { Plan, StanMeczu, Zaw } from "./stan";

export { CZAS_REKAMI, PUSZCZA };
/** Rzut albo wykop z ręki, który zaczyna ten, kto trzyma piłkę; null — zagranie nogą z podłoża. */
export function rekami(g: StanMeczu, z: Zaw, plan: Plan): Rekami | "wykop" | null { if (plan.typ === "aut") return "aut"; if (plan.typ === "wykop") return "wykop"; if (plan.typ !== "wyrzut") return null; return wybierzWyrzut(Math.hypot(plan.cel[0] - z.c.p[0], plan.cel[2] - z.c.p[1]), plan.cel[1], new Los(`${z.id}|rek|${g.nrDotk}|${Math.round(g.t * 10)}`)); }
/** Środek piłki trzymanej w akcji (układ boiska) albo null — trzyma ją i nic z nią nie robi. */
export function wRekach(h: Zaw): [number, number, number] | null { const a = h.a; if (a?.r !== "kop" || !a.rekami) return null; const q = pilkaWRekach(a.rekami, a.t, a.kontakt, a.noga === "l", h.wzrost / 180), c = h.c; return [c.p[0] + c.h[1] * q[0] + c.h[0] * q[1], q[2], c.p[1] - c.h[0] * q[0] + c.h[1] * q[1]]; }
