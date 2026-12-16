// Ustrój klubu — forma prawna, władze i urzędy, z którymi klub ma do czynienia (deterministycznie z klubu i szczebla).
// Realia (do komentarzy, NIE do UI):
//  • ustawa o sporcie (2010) art. 15 ust. 2 — w ligach zawodowych grają wyłącznie kluby będące spółkami kapitałowymi
//    (Ekstraklasa; w praktyce także całe zaplecze — 1. Liga — to spółki akcyjne lub z o.o.);
//  • Prawo o stowarzyszeniach art. 10–11 — statut określa władze: walne zebranie członków, zarząd i organ kontroli
//    wewnętrznej (komisja rewizyjna); stowarzyszenie rejestrowane w KRS; uczniowski klub sportowy (ustawa o sporcie art. 4)
//    — ewidencja prowadzona przez starostę;
//  • KSH — w spółce akcyjnej rada nadzorcza jest obowiązkowa, w sp. z o.o. fakultatywna; ustawa o gospodarce komunalnej
//    art. 10a — w spółkach z udziałem gminy tworzy się radę nadzorczą; zgromadzenie wspólników spółki miejskiej = prezydent
//    / burmistrz / wójt w imieniu gminy;
//  • ustawa o rachunkowości art. 52, 53, 69 — sprawozdanie finansowe sporządza się w 3 miesiące od dnia bilansowego
//    (do 31 marca), zatwierdza najpóźniej w 6 miesięcy (do 30 czerwca), składa do KRS w 15 dni od zatwierdzenia;
//  • od 1 lipca 2021 r. wnioski do KRS składa się wyłącznie elektronicznie (Portal Rejestrów Sądowych);
//  • ustawa o działalności pożytku publicznego — status OPP i 1,5% podatku (od 2023 r.).
import { haszDna } from "../dna";
import { gminaKlubu, wlascicielKlubu } from "../generatorFinansow";
import type { TypGminy } from "../generatorFinansow/gminy";
import type { StanGry } from "../types";
import { szczebelZycia } from "./ludzie";
import type { SzczebelZycia } from "./typy";
import { przyNowejGrze } from "../resetModulow";

export type FormaKlubu = "stowarzyszenie" | "uks" | "spzoo" | "sa" | "spolkaMiejska";

export interface Ustroj {
  forma: FormaKlubu;
  nazwaFormy: string;           // „stowarzyszenie kultury fizycznej”, „spółka akcyjna”…
  spolka: boolean;              // spółka kapitałowa (prawo handlowe)
  organWlascicielski: string;   // „walne zebranie członków”, „zgromadzenie wspólników”, „walne zgromadzenie akcjonariuszy”
  organWlascicielskiD: string;  // dopełniacz („walnego zebrania członków”)
  rada: boolean;                // rada nadzorcza
  komisjaRewizyjna: boolean;    // organ kontroli wewnętrznej (stowarzyszenie)
  wlasciciel: "czlonkowie" | "miasto" | "prywatny" | "akcjonariusze";
  rejestr: string;              // „KRS (rejestr stowarzyszeń)”, „KRS (rejestr przedsiębiorców)”, „ewidencja starosty”
  opp: boolean;                 // organizacja pożytku publicznego (1,5% podatku)
  skladki: boolean;             // składki członkowskie
  szczebel: SzczebelZycia;
  gmina: { tys: number; typ: TypGminy; wies: boolean; rada: string; radaD: string; wlodarz: string; wlodarzD: string; wlodarzN: string; urzad: string };
}

const _c = new Map<string, Ustroj>();
przyNowejGrze(() => _c.clear()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (id klubu z poprzedniej gry to inny klub)

/** Forma prawna i władze klubu (spójnie z kalendarzem: walne zebranie ↔ stowarzyszenie, zgromadzenie ↔ spółka). */
export function ustrojKlubu(s: StanGry, klubId: string): Ustroj | null {
  const k = s.kluby[klubId]; if (!k) return null;
  const wl = wlascicielKlubu(k);
  const klucz = `${klubId}|${k.poziom}|${wl}|${k.miasto}`;
  const z = _c.get(klucz); if (z) return z;
  const sz = szczebelZycia(k.poziom);
  const h = haszDna(`ustroj:${klubId}`);
  const g = gminaKlubu(k.miasto);
  const wies = g.typ === "gmina_wiejska";
  const mm = g.typ === "male_miasto";
  const gmina = {
    tys: g.tys, typ: g.typ, wies,
    rada: wies ? "rada gminy" : "rada miasta", radaD: wies ? "rady gminy" : "rady miasta",
    wlodarz: wies ? "wójt" : mm || g.typ === "miasto_srednie" && g.tys < 100 ? "burmistrz" : "prezydent miasta",
    wlodarzD: wies ? "wójta" : mm || g.typ === "miasto_srednie" && g.tys < 100 ? "burmistrza" : "prezydenta miasta",
    wlodarzN: wies ? "wójtem" : mm || g.typ === "miasto_srednie" && g.tys < 100 ? "burmistrzem" : "prezydentem miasta",
    urzad: wies ? "urząd gminy" : g.typ === "male_miasto" ? "urząd miasta i gminy" : "urząd miasta",
  };
  let forma: FormaKlubu;
  if (sz === "elita") forma = wl === "samorzad" ? "spolkaMiejska" : "sa";
  else if (stowarzyszenieKlubu(k.poziom, wl, klubId)) forma = sz === "gminny" && h % 11 === 0 ? "uks" : "stowarzyszenie";
  else forma = wl === "samorzad" ? "spolkaMiejska" : sz === "centralny" && h % 3 !== 0 ? "sa" : "spzoo";
  const spolka = forma === "sa" || forma === "spzoo" || forma === "spolkaMiejska";
  const sa = forma === "sa" || (forma === "spolkaMiejska" && sz === "elita");
  const u: Ustroj = {
    forma, spolka, szczebel: sz, gmina,
    nazwaFormy: forma === "stowarzyszenie" ? "stowarzyszenie kultury fizycznej" : forma === "uks" ? "uczniowski klub sportowy" : forma === "sa" ? "spółka akcyjna" : forma === "spzoo" ? "spółka z o.o." : sa ? "spółka akcyjna miasta" : "spółka miejska (z o.o.)",
    organWlascicielski: !spolka ? "walne zebranie członków" : sa ? "walne zgromadzenie akcjonariuszy" : "zgromadzenie wspólników",
    organWlascicielskiD: !spolka ? "walnego zebrania członków" : sa ? "walnego zgromadzenia akcjonariuszy" : "zgromadzenia wspólników",
    rada: sa || forma === "spolkaMiejska" || (forma === "spzoo" && h % 2 === 0),
    komisjaRewizyjna: !spolka,
    wlasciciel: forma === "spolkaMiejska" ? "miasto" : forma === "sa" ? (wl === "inwestor" ? "prywatny" : "akcjonariusze") : forma === "spzoo" ? "prywatny" : "czlonkowie",
    rejestr: forma === "uks" ? "ewidencja starosty" : spolka ? "KRS (rejestr przedsiębiorców)" : "KRS (rejestr stowarzyszeń)",
    opp: !spolka && forma !== "uks" && (sz === "regionalny" || sz === "trzecia" ? h % 3 === 0 : h % 5 === 0),
    skladki: !spolka,
  };
  if (_c.size > 3000) _c.clear();
  _c.set(klucz, u);
  return u;
}

/** Czy klub działa jak stowarzyszenie (walne zebranie członków, wybory zarządu co 4 lata). Ekstraklasa i 1. Liga — zawsze spółki. */
export function stowarzyszenieKlubu(poziom: number, wl: string, klubId = ""): boolean {
  const sz = szczebelZycia(poziom);
  if (sz === "elita") return false;
  if (sz === "gminny" || wl === "stowarzyszenie") return true;
  // liga wojewódzka/okręgówka: stowarzyszenie, chyba że klub prowadzi spółka (właściciel-firma) — jak funkcje w ludzie.ts
  if (sz === "regionalny") return wl !== "spolka" && wl !== "inwestor";
  // klub miejski wyżej: II liga — spółka miejska; III liga — pół na pół (stowarzyszenie z dotacją albo spółka gminy)
  if (wl === "samorzad") return sz === "trzecia" && haszDna(`ustroj-m:${klubId}`) % 2 === 0;
  return false;
}
