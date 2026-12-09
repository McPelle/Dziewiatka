// Tryby gry (lista 2: #199 „sezon jednej rundy”, #200 wyzwanie „Ratuj klub przed upadłością”).
import { zl } from "./losuj";
import type { StanGry } from "./types";
import { czTer } from "./audyt2026/rodzaj";
import { przytnijSkrzynke } from "./skrzynka";

export type TrybGry = "kariera" | "runda" | "ratuj";
type Dane = { tryb?: TrybGry; ratuj?: { dlug: number; sezon: number; rozliczony?: boolean } };
const dane = (s: StanGry): Dane => s as unknown as Dane;
export const trybGry = (s: StanGry): TrybGry => dane(s).tryb ?? "kariera";

const wiadomosc = (s: StanGry, tekst: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); przytnijSkrzynke(s); };

/** Sezon jednej rundy: każdy z każdym raz (pierwsza połowa terminarza) — szybka gra. */
export function przytnijDoJednejRundy(s: StanGry) {
  if (trybGry(s) !== "runda") return;
  for (const l of s.ligi) { const pol = Math.ceil(l.terminarz.length / 2); if (l.terminarz.length > pol && l.wyniki.length <= pol) l.terminarz = l.terminarz.slice(0, pol); }
}

/** Ustawia tryb po rozpoczęciu kariery. */
export function ustawTryb(s: StanGry, tryb: TrybGry) {
  dane(s).tryb = tryb;
  if (tryb === "runda") { przytnijDoJednejRundy(s); wiadomosc(s, "⚡ Tryb „sezon jednej rundy”: każdy gra z każdym raz — krótszy sezon, te same przepisy awansów i spadków."); }
  if (tryb === "ratuj") {
    const k = s.kluby[s.mojKlub];
    // dług ≈ 4× wyjściowej kasy klubu: większy niż zysk z jednego normalnego sezonu — trzeba ciąć koszty i sprzedawać
    const dlug = Math.round(Math.max(15000, Math.abs(k.kasa) * 4) / 1000) * 1000;
    k.kasa = -dlug; s.zarzad = 55;
    dane(s).ratuj = { dlug, sezon: s.sezon };
    wiadomosc(s, `🆘 Wyzwanie „Ratuj klub przed upadłością”: ${k.nazwa} ${czTer(k.nazwa, "ma", "mają")} ${zl(dlug)} długu (zaległe pensje, ZUS, faktury). Cel na koniec sezonu: wyjść na plus i utrzymać się w lidze. Grożą: odejścia zawodników z winy klubu, komornik, problemy z licencją i zgłoszeniem do rozgrywek.`);
  }
}

/** Rozliczenie wyzwania po ostatniej kolejce. */
export function rozliczWyzwanie(s: StanGry, spadek: boolean): string | null {
  const r = dane(s).ratuj; if (!r || r.rozliczony || trybGry(s) !== "ratuj") return null;
  r.rozliczony = true;
  const k = s.kluby[s.mojKlub];
  if (k.kasa >= 0 && !spadek) return `🏆 Wyzwanie zaliczone! Klub uratowany: dług ${zl(r.dlug)} spłacony, stan konta ${zl(k.kasa)}, utrzymanie w lidze. Gra toczy się dalej w normalnej karierze.`;
  return `💔 Wyzwanie nieudane: ${k.kasa < 0 ? `na koncie wciąż ${zl(k.kasa)}` : "finanse wyprostowane"}${spadek ? ", ale drużyna spadła" : ""}. Możesz grać dalej — klub żyje, ale zarząd pamięta.`;
}
