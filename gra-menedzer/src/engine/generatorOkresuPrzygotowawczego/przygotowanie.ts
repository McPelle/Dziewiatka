// Sesja 5 (decyzje L1–L3, MODEL GRY): „przygotowanie” zawodnika po okresie przygotowawczym — jedna ścieżka dla klubu gracza
// (kariera menedżera i kariera zawodnika — ten sam okres.ts) i klubów AI (ai.ts: efektPrzygotowanAI).
//   P = wagaOkresu × u + (1 − wagaOkresu) × o   (0–1), gdzie
//     u — udział w pracy okresu: obciążenie dni (OBC × plan obciążeń), w których zawodnik trenował zdrowy, przez obciążenie
//         planu zrównoważonego całego okresu (maks. 1; plan lekki ≈ 0,75, nieobecność i uraz obniżają);
//     o — praca na obozie: suma premii kondycji obozu z dni obozu (efekty.kondycja × mnożnik dnia) / CEL_OBOZU (maks. 1).
//   L1 sufit kondycji z P — łamana (MODEL GRY, decyzja koordynatora sesji 5: klub bez obozu też trenuje na miejscu):
//      P = 0 (bez przygotowań — uraz/dołączył po okresie) 88, P = 1/3 (pełny okres bez obozu) 95, P = 1 (pełny okres
//      z dobrym obozem) 100; między punktami liniowo (88 + 21 × P do 1/3, potem 95 + 7,5 × (P − 1/3)). Wcześniej 85 + 15 × P
//      (85 / 90 / 100) — za duża kara za brak obozu: zespół trenujący cały okres u siebie zaczynał ligę 10 pkt za obozowiczami.
//      W okresie sufit liczony z dotychczasowej pracy; w rundzie sufit regeneracji tygodniowej rośnie liniowo do 100 po 5. kolejce.
//   L2 ochrona przed urazami mięśniowymi w meczu: f = 0,18 × P przez 6 kolejek rundy, potem liniowo do 0 w 13. kolejce
//      (urazyMeczu.ts). Kierunek z literatury (przewlekłe obciążenie chroni — Gabbett 2016, Windt 2017); liczby to MODEL GRY.
// Stare zapisy: brak `z.przygotowanie` (lub okres zaczęty przed tą wersją — licznik bez początku okresu) = sufit 100 i brak
// ochrony, czyli zachowanie sprzed zmiany.
import type { StanGry, Zawodnik } from "../types";
import type { TypDnia } from "./fazy";

export const PRZYGOTOWANIE = {
  sufitMin: 88, sufitBezObozu: 95, sufitMaks: 100, wagaOkresu: 1 / 3, celObozu: 16,
  kolejekWyrownania: 4, ochronaMaks: 0.18, ochronaPelnaKolejek: 6, ochronaKoniecKolejek: 12,
} as const;

/** Licznik pracy okresu klubu gracza (w s.okres.gen.przyg). `pelny` — licznik od pierwszego dnia przygotowań. */
export interface LicznikPrzygotowania { den: number; num: Record<string, number>; ob: Record<string, number>; pelny: boolean }
/** Stopień przygotowania zawodnika na rundę: p (0–1), kolejka startu rundy, sezon. */
export interface PrzygotowanieZawodnika { p: number; k0: number; sez: number }

const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const stopienPrzygotowania = (u: number, o: number): number =>
  Math.max(0, Math.min(1, PRZYGOTOWANIE.wagaOkresu * Math.min(1, Math.max(0, u)) + (1 - PRZYGOTOWANIE.wagaOkresu) * Math.min(1, Math.max(0, o))));
/** L1: sufit kondycji z przygotowania P (0–1): łamana 88 (P = 0) → 95 (P = wagaOkresu, pełny okres bez obozu) → 100 (P = 1). */
export function sufitZPrzygotowania(p: number): number {
  const { sufitMin: a, sufitBezObozu: b, sufitMaks: c, wagaOkresu: w } = PRZYGOTOWANIE;
  const x = Math.max(0, Math.min(1, p));
  return x <= w ? a + ((b - a) * x) / w : b + ((c - b) * (x - w)) / (1 - w);
}

/** Mnożnik kondycji dnia przygotowań (ten sam co gra.ts: dzienPrzygotowanGen → mnKondycja). */
export function mnKondycjiDnia(typ: TypDnia, fazaIdx: number, planKondycja: number): number {
  return typ === "wolne" ? 1.5 : typ === "regeneracja" ? 1.4 : typ === "badania" ? 0.3 : fazaIdx === 4 ? 2 * planKondycja : (typ === "dwaTreningi" ? 1.35 : 1) * planKondycja;
}

// ——— okres klubu gracza ———
type OkresZGen = { dzien: number; dniUrlopu: number; gen?: { przyg?: LicznikPrzygotowania } };
const okresGen = (s: StanGry) => s.okres as OkresZGen | undefined;

/** Licznik bieżącego okresu (tworzony leniwie; `pelny` tylko gdy powstał najpóźniej w 1. dniu przygotowań). */
export function licznikPrzygotowania(s: StanGry): LicznikPrzygotowania | undefined {
  const o = okresGen(s); if (!o?.gen) return undefined;
  return (o.gen.przyg ??= { den: 0, num: {}, ob: {}, pelny: o.dzien <= o.dniUrlopu });
}
/** Dzień przygotowań: obciążenie planu zrównoważonego do mianownika, obciążenie z planem — zdrowym obecnym zawodnikom. */
export function zaliczDzienPrzygotowan(s: StanGry, obecni: Zawodnik[], obcBazowe: number, planKondycja: number): void {
  const L = licznikPrzygotowania(s); if (!L || obcBazowe <= 0) return;
  L.den = r3(L.den + obcBazowe);
  for (const z of obecni) if (z.kontuzja === 0) L.num[z.id] = r3((L.num[z.id] ?? 0) + obcBazowe * planKondycja);
}
/** Dzień obozu: premia kondycji obozu (efekty.kondycja × mnożnik dnia) zawodnikowi na obozie. */
export function zaliczDzienObozu(s: StanGry, z: Zawodnik, premia: number): void {
  const L = licznikPrzygotowania(s); if (!L || premia <= 0 || z.kontuzja > 0) return;
  L.ob[z.id] = r3((L.ob[z.id] ?? 0) + premia);
}
function pZLicznika(L: LicznikPrzygotowania, id: string): number {
  const u = L.den > 0 ? (L.num[id] ?? 0) / L.den : 1;
  return stopienPrzygotowania(u, (L.ob[id] ?? 0) / PRZYGOTOWANIE.celObozu);
}
/** L1: sufit kondycji w dniu przygotowań (100 bez licznika — stary zapis / okres w toku sprzed zmiany). */
export function sufitKondycjiOkresu(s: StanGry, z: Zawodnik): number {
  const L = okresGen(s)?.gen?.przyg; if (!L?.pelny) return 100;
  return sufitZPrzygotowania(pZLicznika(L, z.id));
}
/** Nowa kondycja w przygotowaniach: przyrost ucięty sufitem; spadek i wartość już ponad sufitem bez zmian (nie obniżamy). */
export function kondycjaWOkresie(s: StanGry, z: Zawodnik, nowa: number): number {
  const v = Math.min(100, nowa);
  return v <= z.kondycja ? v : Math.min(v, Math.max(z.kondycja, sufitKondycjiOkresu(s, z)));
}
/** Koniec okresu klubu gracza: zapis przygotowania kadry na rundę (bez pełnego licznika — usunięcie, czyli stan sprzed zmiany). */
export function zapiszPrzygotowanieKlubu(s: StanGry, kadra: Zawodnik[]): void {
  const L = okresGen(s)?.gen?.przyg;
  for (const z of kadra) {
    if (L?.pelny) z.przygotowanie = { p: r3(pZLicznika(L, z.id)), k0: s.kolejka, sez: s.sezon };
    else delete z.przygotowanie;
  }
}

/** Codzienny przyrost kondycji spoza planu dnia (np. dieta — smaczki/dieta.ts): w przygotowaniach sufit okresu, w rundzie
 *  sufit rundy, na urlopie bez zmian (min 100). */
export function kondycjaZSufitem(s: StanGry, z: Zawodnik, nowa: number): number {
  const o = s.okres as { faza?: string } | undefined;
  if (o) return o.faza === "przygotowania" ? kondycjaWOkresie(s, z, nowa) : Math.min(100, nowa);
  return kondycjaPoRegeneracji(s, z, nowa);
}

// ——— runda (wspólne dla wszystkich klubów) ———
/** Kolejek rozegranych w rundzie od końca okresu (0 = przed / w trakcie 1. kolejki); null — brak przygotowania tej rundy. */
export function kolejekRundy(s: StanGry, z: Zawodnik): number | null {
  const p = z.przygotowanie; if (!p || p.sez !== s.sezon || s.okres) return null;
  const n = s.kolejka - p.k0; return n >= 0 ? n : null;
}
/** L1: sufit regeneracji w rundzie (sezon.ts: tydzien — po meczu kolejki, przed s.kolejka++) — sufitZPrzygotowania(P) przed 1. i po
 *  1. kolejce, potem liniowo do 100 po 5. kolejce (6. mecz rundy bez różnicy). */
export function sufitKondycjiSezonu(s: StanGry, z: Zawodnik): number {
  const n = kolejekRundy(s, z); if (n == null) return 100;
  const c0 = sufitZPrzygotowania(z.przygotowanie!.p);
  return Math.min(100, c0 + (100 - c0) * Math.min(1, n / PRZYGOTOWANIE.kolejekWyrownania));
}
/** Kondycja po regeneracji tygodnia: jak dotąd min(100, nowa), przyrost ucięty sufitem rundy (spadek bez zmian). */
export function kondycjaPoRegeneracji(s: StanGry, z: Zawodnik, nowa: number): number {
  const v = Math.min(100, nowa);
  if (v <= z.kondycja || !z.przygotowanie) return v;
  return Math.min(v, Math.max(z.kondycja, sufitKondycjiSezonu(s, z)));
}
/** L2: ochrona przed urazem mięśniowym w meczu (0–0,18): pełna przez 6 kolejek rundy, potem liniowo do 0. */
export function ochronaMiesniowa(s: StanGry, z: Zawodnik): number {
  const n = kolejekRundy(s, z); if (n == null) return 0;
  const { ochronaMaks, ochronaPelnaKolejek: a, ochronaKoniecKolejek: b } = PRZYGOTOWANIE;
  const w = n < a ? 1 : n >= b ? 0 : (b - n) / (b - a);
  return ochronaMaks * z.przygotowanie!.p * w;
}
/** Średnia ochrona kadry klubu (szansa urazu drużyny w meczu). */
export function ochronaMiesniowaKlubu(s: StanGry, klubId: string): number {
  const ids = s.kluby[klubId]?.zawodnicy ?? []; if (!ids.length) return 0;
  let suma = 0, n = 0;
  for (const id of ids) { const z = s.zawodnicy[id]; if (!z) continue; n++; if (z.przygotowanie) suma += ochronaMiesniowa(s, z); }
  return n ? suma / n : 0;
}

// ——— urazy treningowe w okresie (L3: ta sama baza dla klubu gracza i klubów AI) ———
/** Szansa urazu przeciążeniowego zawodnika w dniu przygotowań (MODEL GRY, gra.ts i ai.ts): 0,0016 × obciążenie dnia
 *  × plan (uraz) × 1,35 w pierwszych 6 dniach × (1 + 0,2 × nadwyżka zmęczenia ponad 6) × podatność × upał 1,15
 *  × śnieg 1,2 (od IV ligi) × wiek ≥ 31 1,2. */
export function szansaUrazuPrzygotowan(z: Zawodnik, o: { obc: number; planUraz: number; dzienPrzyg: number; zmeczenie: number; upal?: boolean; snieg?: boolean }): number {
  return 0.0016 * o.obc * o.planUraz * (o.dzienPrzyg < 6 ? 1.35 : 1) * (1 + Math.max(0, o.zmeczenie - 6) * 0.2) * (z.podatnosc ?? 1)
    * (o.upal ? 1.15 : 1) * (o.snieg ? 1.2 : 1) * (z.wiek >= 31 ? 1.2 : 1);
}
