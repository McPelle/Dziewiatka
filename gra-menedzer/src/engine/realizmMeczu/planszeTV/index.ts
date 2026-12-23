// Plansze transmisji — JEDEN katalog wszystkich grafik meczu i ich wariant w KAŻDYCH rozgrywkach (sesja 7, #74).
// Czysty TypeScript (bez React Native): dane dla src/ui/transmisja/plansze (WarstwaPlanszTV, API pokazPlansze).
// Wariant wynika z profilu oprawy TV (../oprawaTV/profil.ts — tam badanie realiów realizacji) — tu nic nowego o realiach,
// tylko komplet: każda plansza ma w każdych rozgrywkach wariant „pelna” | „prosta” | „brak” (tester parytetu 200–205).
// Przepisy (KROK 0, README modułu ui/transmisja/plansze): ostrzeżenie po pierwszej żółtej — IFAB Laws of the Game 2026/27,
// Przepis 12 (druga żółta kartka w meczu = wykluczenie).
import type { MeczLive } from "../../meczNaZywo";
import type { StanGry } from "../../types";
import type { OprawaRozgrywek } from "../oprawaRozgrywek/typy";
import { profilOprawyTV } from "../oprawaTV/profil";
import type { ProfilOprawyTV } from "../oprawaTV/typy";

/** Wszystkie plansze/grafiki transmisji meczu. */
export type TypPlanszy =
  | "belkaWyniku" | "zapowiedz" | "sklady" | "rezerwowi" | "sedziowie"
  | "gol" | "kartka" | "ostrzezenieKartki" | "zmiana" | "tablicaSedziego" | "kontuzja"
  | "napisSytuacji" | "planszaZdarzenia" | "var" | "doliczony" | "wipePowtorki" | "strzal"
  | "przerwa" | "koniec" | "statystyki" | "zawodnikMeczu" | "karne";

export const TYPY_PLANSZ: readonly TypPlanszy[] = [
  "belkaWyniku", "zapowiedz", "sklady", "rezerwowi", "sedziowie", "gol", "kartka", "ostrzezenieKartki", "zmiana", "tablicaSedziego",
  "kontuzja", "napisSytuacji", "planszaZdarzenia", "var", "doliczony", "wipePowtorki", "strzal", "przerwa", "koniec", "statystyki", "zawodnikMeczu", "karne",
];

export type WariantPlanszy = "pelna" | "prosta" | "brak";
export type KompletPlansz = Record<TypPlanszy, WariantPlanszy>;

/** Komplet plansz rozgrywek (deterministyczny — tylko z profilu oprawy TV). */
export function kompletPlanszProfilu(p: ProfilOprawyTV): KompletPlansz {
  const tv = p.pakiet === "liga" || p.pakiet === "nadawca" || p.pakiet === "organizator";
  const w = (x: "pelna" | "prosta" | "brak" | string): WariantPlanszy => (x === "pelna" ? "pelna" : x === "prosta" ? "prosta" : "brak");
  return {
    belkaWyniku: p.znakRealizatora === "rec" ? "prosta" : p.zegar === "minuta" ? "prosta" : "pelna",
    zapowiedz: p.otwarcie === "pelne" ? "pelna" : p.otwarcie === "proste" ? "prosta" : "brak",
    sklady: p.planszaSkladu === "pelnyEkran" || p.planszaSkladu === "polEkranu" ? "pelna" : p.planszaSkladu === "lista" ? "prosta" : "brak",
    rezerwowi: p.planszaRezerwowych ? "pelna" : p.planszaSkladu === "lista" ? "prosta" : "brak",
    sedziowie: p.planszaSedziow ? "pelna" : "brak",
    gol: w(p.gol), kartka: w(p.kartka), zmiana: w(p.zmiana),
    ostrzezenieKartki: p.kartka === "pelna" ? "pelna" : "brak",
    tablicaSedziego: p.tablicaSedziego === "elektroniczna" ? "pelna" : "brak", // ręczna — tabliczka kierownika w 3D, bez grafiki
    kontuzja: p.zmiana === "pelna" ? "pelna" : p.zmiana === "prosta" ? "prosta" : "brak",
    napisSytuacji: tv ? "pelna" : p.pakiet === "zwiazek" ? "prosta" : "brak",
    planszaZdarzenia: tv ? "pelna" : p.pakiet === "zwiazek" ? "prosta" : "brak",
    var: p.var ? "pelna" : "brak",
    doliczony: p.doliczony === "belka" ? "pelna" : p.doliczony === "tekst" ? "prosta" : "brak",
    wipePowtorki: p.przejscie !== "ciecie" ? "pelna" : p.napisPowtorki ? "prosta" : "brak",
    strzal: p.statystyki === "pelne" ? "pelna" : "brak",
    przerwa: p.statystyki !== "brak" ? "pelna" : p.znakRealizatora === "rec" ? "brak" : "prosta",
    koniec: p.statystyki !== "brak" ? "pelna" : p.znakRealizatora === "rec" ? "brak" : "prosta",
    statystyki: p.statystyki === "pelne" ? "pelna" : p.statystyki === "podstawowe" ? "prosta" : "brak",
    zawodnikMeczu: p.zawodnikMeczu ? "pelna" : "brak",
    karne: p.gol !== "brak" ? "pelna" : "prosta", // seria karnych zawsze widoczna (kółka w belce / tekst przy REC)
  };
}
export const kompletPlansz = (o: OprawaRozgrywek, sezon?: number): KompletPlansz => kompletPlanszProfilu(profilOprawyTV(o, sezon));

// ——— napisy sytuacji pod belką wyniku (PLAN_MECZ3D pkt 10, 29, 33, 36) ———
export type Sytuacja = "spalony" | "rzutWolny" | "rzutKarny" | "aut" | "rzutOdBramki" | "rzutRozny" | "przerwa" | "koniec" | "dogrywka" | "seriaKarnych" | "przerwaWGrze";
export const NAPISY_SYTUACJI: Record<Sytuacja, string> = {
  spalony: "SPALONY", rzutWolny: "RZUT WOLNY", rzutKarny: "RZUT KARNY", aut: "AUT", rzutOdBramki: "RZUT OD BRAMKI", rzutRozny: "RZUT ROŻNY",
  przerwa: "PRZERWA", koniec: "KONIEC MECZU", dogrywka: "DOGRYWKA", seriaKarnych: "RZUTY KARNE", przerwaWGrze: "PRZERWA W GRZE",
};
/** Sytuacje „końca okresu” — zostają dłużej (4 s zamiast 2,2 s). */
export const czasNapisu = (x: Sytuacja): number => (x === "przerwa" || x === "koniec" || x === "dogrywka" || x === "seriaKarnych" ? 4000 : 2200);

// ——— pełnoekranowa plansza zdarzenia (FILMY_ANALIZA §7.2, Gra B: faul / róg / gol) ———
// Pas wjeżdża od prawej w 0,3 s, stoi 1,0 s, wyjeżdża w 0,3 s — razem 1,6 s. Napisy i wygląd nasze.
export type ZdarzeniePlanszy = "gol" | "faul" | "rozny" | "karny" | "spalony" | "wolny";
export const NAPISY_ZDARZEN: Record<ZdarzeniePlanszy, string> = { gol: "GOL!", faul: "FAUL", rozny: "RZUT ROŻNY", karny: "RZUT KARNY", spalony: "SPALONY", wolny: "RZUT WOLNY" };
/** Czasy planszy zdarzenia w ms: wjazd, przytrzymanie, wyjazd. */
export const czasyPlanszyZdarzenia = (_z: ZdarzeniePlanszy): [number, number, number] => [300, 1000, 300] /* wjazd 0,3 s, przytrzymanie, wyjazd 0,3 s — razem 1,6 s (FILMY_ANALIZA §6 pkt 4, §7.2) */;

// ——— dane plansz dla jednego zawodnika ———
export interface OsobaPlanszy { id: string; klubId: string; strona: "dom" | "gosc"; nr?: number; imie: string; nazwisko: string }
export function osobaPlanszy(s: StanGry, m: Pick<MeczLive, "dom" | "gosc">, id: string): OsobaPlanszy | null {
  const z = s.zawodnicy[id]; if (!z) return null;
  const wDom = [...m.dom.naBoisku, ...m.dom.start, ...m.dom.zagrali, ...m.dom.lawka].includes(id);
  const wGosc = !wDom && [...m.gosc.naBoisku, ...m.gosc.start, ...m.gosc.zagrali, ...m.gosc.lawka].includes(id);
  const strona = wDom ? "dom" : wGosc ? "gosc" : s.kluby[m.gosc.klubId]?.zawodnicy?.includes(id) ? "gosc" : "dom";
  return { id, klubId: strona === "dom" ? m.dom.klubId : m.gosc.klubId, strona, nr: z.numer, imie: z.imie, nazwisko: z.nazwisko };
}

export interface PlanszaKontuzji { klucz: string; osoba: OsobaPlanszy; min: string; opis: string; ciezka: boolean }
/** Kontuzje meczu (m.urazy z silnika meczNaZywo — długość urazu z silnika, nie zmyślona). */
export function kontuzjeTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "urazy">): PlanszaKontuzji[] {
  const out: PlanszaKontuzji[] = [];
  for (const u of m.urazy ?? []) {
    const o = osobaPlanszy(s, m, u.id); if (!o) continue;
    out.push({ klucz: `uraz:${u.id}:${u.min}`, osoba: o, min: `${u.min}'`, opis: opisUrazu(u.opis), ciezka: (u.tyg ?? 0) >= 4 });
  }
  return out;
}
/** Opis z silnika bez emoji i bez długości przerwy (TV nie podaje prognozy w trakcie meczu). */
function opisUrazu(t: string): string {
  const c = (t ?? "").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?/gu, "").replace(/\s*[—–-]\s*(przerwa|pauza|nie zagra).*$/i, "").replace(/\s+/g, " ").trim();
  return c.length > 60 ? c.slice(0, 58).trimEnd() + "…" : c;
}

export interface OstrzezenieKartki { klucz: string; osoba: OsobaPlanszy; min: string; tekst: string }
/** Po PIERWSZEJ żółtej kartce zawodnika w meczu: „kolejna żółta = czerwona” (IFAB Przepis 12). */
export function ostrzezeniaKartekTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "kartki">): OstrzezenieKartki[] {
  const ile = new Map<string, number>(), out: OstrzezenieKartki[] = [];
  for (const k of [...(m.kartki ?? [])].sort((a, b) => a.min - b.min)) {
    const n = (ile.get(k.id) ?? 0) + 1; ile.set(k.id, n);
    if (k.typ !== "zolta" || n !== 1) continue;
    const o = osobaPlanszy(s, m, k.id); if (!o) continue;
    out.push({ klucz: `ostrz:${k.id}:${k.min}`, osoba: o, min: `${k.min}'`, tekst: "KOLEJNA ŻÓŁTA KARTKA = CZERWONA" });
  }
  // zawodnik, który potem dostał drugą żółtą/czerwoną — ostrzeżenie już nieaktualne, ale zostaje w historii (klucz raz pokazany)
  return out;
}

export interface BelkaStrzalu { osoba: OsobaPlanszy; strzaly: number; celne: number; gole: number }
/** Belka po celnym strzale: liczby strzałów podaje wywołujący (scena 3D liczy strzały zawodnika); gole — z silnika. */
export function belkaStrzaluTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "gole">, id: string, strzaly: number, celne: number): BelkaStrzalu | null {
  const o = osobaPlanszy(s, m, id); if (!o) return null;
  const gole = (m.gole ?? []).filter((g) => g.strzelec === id && g.typ !== "samoboj").length;
  const c = Math.max(gole, Math.min(Math.max(0, Math.floor(celne)), Math.max(0, Math.floor(strzaly))));
  return { osoba: o, strzaly: Math.max(c, Math.floor(strzaly)), celne: c, gole };
}

export interface ZawodnikMeczuTV { osoba: OsobaPlanszy; ocena: string; gole: number; asysty: number }
/** Zawodnik meczu: najwyższa ocena z silnika (m.oceny) — ta sama reguła co StatystykiTV.zawodnikMeczu. */
export function zawodnikMeczuTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "gole" | "oceny">, id?: string): ZawodnikMeczuTV | null {
  const naj = id ? [id, m.oceny?.[id] ?? 0] as const : Object.entries(m.oceny ?? {}).sort((a, b) => b[1] - a[1])[0];
  if (!naj) return null;
  const o = osobaPlanszy(s, m, naj[0]); if (!o) return null;
  const gole = (m.gole ?? []).filter((g) => g.strzelec === o.id && g.typ !== "samoboj").length;
  const asysty = (m.gole ?? []).filter((g) => g.asysta === o.id).length;
  return { osoba: o, ocena: Number(naj[1]).toFixed(1).replace(".", ","), gole, asysty };
}
