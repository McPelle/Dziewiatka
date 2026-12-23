// MODEL WYNIKU MECZU — jedno źródło prawdy dla szybkiej symulacji kolejki (mecz.ts → zagrajMecz) i meczu na żywo / 3D
// (meczNaZywo.ts → tempoGoli, minuta po minucie; mecze tła w trybie „liga”/„wszystko” idą tą samą drogą).
//
// Model: oczekiwane gole (xG) z siły ataku vs obrony rywala, z MALEJĄCYMI przychodami z przewagi (miękkie nasycenie
// tanh + słaby ogon liniowy: dominator szczebla strzela ~3 gole na mecz zamiast 5–8, a w pucharze Ekstraklasa – klasa C
// różnica nadal może być dwucyfrowa), Poisson minuta po minucie i STAN GRY (prowadzący zwalnia, rotuje i „szanuje
// rywala”, przegrywający jednym golem ryzykuje, a przegrywający wysoko się poddaje), dzień konia / słabszy dzień
// (los drużyny na dany mecz), motywacja z tabeli (walka o awans / utrzymanie, „wakacje” w środku tabeli, mobilizacja na
// lidera), „autobus” słabszego przy dużej różnicy klas, atut własnego boiska per szczebel (~0,3 gola), rzadkie zdarzenia
// regulaminowe (mecz przerwany → weryfikacja PZPN). Forma, morale, kondycja, zmęczenie i rotacja wchodzą przez siłę
// składu (mecz.efektywna, autoSklad), pogoda i murawa — przez istniejące mnożniki (generatorPogody, realizmMeczu, murawa).
//
// Kalibracja: scripts/model-wyniku/symulator.ts (N sezonów wszystkich szczebli, oba silniki) vs realne normy
// (scripts/model-wyniku/normy.ts). Parametry niżej są wynikiem tej kalibracji.
import { rnd } from "../losuj"; // P43: losowanie z ziarna meczu (w trakcie meczu)
import type { StanGry, Liga } from "../types";

export interface ParametrySzczebla {
  /** Oczekiwane gole drużyny przy równych siłach, przed atutem boiska i taktyką. */
  baza: number;
  /** Nachylenie (na punkt różnicy siły atak − obrona) przy małych różnicach. */
  nachylenie: number;
  /** Punkt nasycenia przewagi (pkt OVR): powyżej niego każda kolejna przewaga daje już tylko `ogon` efektu. */
  nasycenie: number;
  /** Ułamek efektu przewagi ponad nasyceniem (puchary z dużą różnicą klas). */
  ogon: number;
  /** Atut własnego boiska szczebla (mnożnik gospodarza; gość ma stałe 0,92 z silnika). */
  atut: number;
  /** Odchylenie „dnia konia” (log-normalne, na drużynę i mecz) — amatorzy są mniej powtarzalni. */
  dzienKonia: number;
  /** Ile goli „zjada” autobus słabszego przy dużej różnicy sił (0..1). */
  autobus: number;
  /** 2.1.25: rozrzut wspólny meczu (log-normalny, ten sam dla obu drużyn: murawa, pogoda, sędzia, „otwarty” mecz) — kształt
   *  rozkładu liczby goli (wariancja/średnia) wg wyników 2024/25 (90minut.pl); 0 = bez dodatkowego rozrzutu. */
  rozrzut?: number;
}

// Indeks = poziom − 1 (0 Ekstraklasa … 8 klasa C).
export const SZCZEBLE: ParametrySzczebla[] = [
  { baza: 1.205, nachylenie: 0.06, nasycenie: 6, ogon: 0.12, atut: 0.96, dzienKonia: 0.1, autobus: 0.08 },   // Ekstraklasa
  { baza: 1.251, nachylenie: 0.065, nasycenie: 6, ogon: 0.12, atut: 0.96, dzienKonia: 0.1, autobus: 0.08 },  // 1. Liga
  { baza: 1.312, nachylenie: 0.075, nasycenie: 6, ogon: 0.12, atut: 0.96, dzienKonia: 0.11, autobus: 0.09 }, // 2. Liga
  { baza: 1.426, nachylenie: 0.1, nasycenie: 6.5, ogon: 0.12, atut: 0.984, dzienKonia: 0.12, autobus: 0.1 },  // III liga
  { baza: 1.528, nachylenie: 0.13, nasycenie: 7.5, ogon: 0.12, atut: 1.004, dzienKonia: 0.13, autobus: 0.1 }, // IV liga
  { baza: 1.58, nachylenie: 0.13, nasycenie: 7.5, ogon: 0.12, atut: 1.013, dzienKonia: 0.14, rozrzut: 0.2, autobus: 0.1 }, // okręgówka
  { baza: 1.62, nachylenie: 0.135, nasycenie: 7.5, ogon: 0.12, atut: 1.05, dzienKonia: 0.15, rozrzut: 0.22, autobus: 0.1 }, // klasa A
  { baza: 1.68, nachylenie: 0.14, nasycenie: 7.5, ogon: 0.12, atut: 1.06, dzienKonia: 0.16, rozrzut: 0.31, autobus: 0.1 }, // klasa B
  { baza: 1.74, nachylenie: 0.145, nasycenie: 7.5, ogon: 0.12, atut: 1.06, dzienKonia: 0.17, rozrzut: 0.31, autobus: 0.1 }, // klasa C
];
export const szczebel = (poziom: number): ParametrySzczebla => SZCZEBLE[Math.max(0, Math.min(SZCZEBLE.length - 1, Math.round(poziom) - 1))];

/** Przewaga z malejącymi przychodami: S·tanh(d/S) + ogon·(d − S·tanh(d/S)). */
export function przewagaEfektywna(d: number, p: ParametrySzczebla): number {
  const nas = p.nasycenie * Math.tanh(d / p.nasycenie);
  return nas + p.ogon * (d - nas);
}

/** Oczekiwane gole drużyny z siły ataku vs obrony rywala (bez atutu boiska, taktyki, pogody).
 *  `skalaNachylenia` < 1 w meczu na żywo: tam przewaga działa dodatkowo w samej akcji (wykończenie vs bramkarz,
 *  pewność strzelca, przewaga liczebna), więc wejście modelu jest łagodniejsze — wynik końcowy ten sam co w szybkim. */
export function xgSil(atak: number, obronaRywala: number, poziom: number, skalaNachylenia = 1): number {
  const p = szczebel(poziom);
  return p.baza * Math.exp(p.nachylenie * skalaNachylenia * przewagaEfektywna(atak - obronaRywala, p));
}

/** Mecz na żywo / 3D (krokMinuty): skala nachylenia i korekta średniej goli per szczebel — zmierzone symulatorem
 *  (scripts/model-wyniku/symulator.ts --model oba) tak, by oba silniki dawały te same rozkłady wyników. */
// P114/P52: trener AI na żywo robi tyle zmian co w meczu symulowanym (silnikSymulacja/planZmian) — świeże nogi dawały ~+4,5% goli;
// korekta ×0,958 (pomiar A/B na 400 meczów, szczeble 1, 2 i 5), by rozkład goli meczu na żywo został bez zmian.
// 2.1.19: III liga ×1,065, V liga ×1,085, klasa A ×0,975 — gole na żywo = szybki model tła na tym szczeblu (symulator sezonów).
export const NA_ZYWO = { nachylenie: 0.75, korekta: [0.824, 0.776, 0.83, 0.795, 0.79, 0.79, 0.766, 0.71, 0.757] as number[] };
export const korektaNaZywo = (poziom: number) => NA_ZYWO.korekta[Math.max(0, Math.min(8, Math.round(poziom) - 1))];

/** Atut własnego boiska szczebla (neutralny teren = 1). */
export const atutSzczebla = (poziom: number, neutralny = false) => (neutralny ? 1 : szczebel(poziom).atut);

// ——— Kontekst meczu (losowany raz na mecz) ———
export interface KontekstMeczu {
  /** mnożniki goli gospodarza i gościa: dzień konia × motywacja × autobus */
  mn: [number, number];
  /** opis dla relacji (tylko gdy coś wyraźnego) */
  opis: string[];
  /** dzień konia [gosp., gość] (1 = przeciętny), motywacja z tabeli, kto parkuje autobus — dla relacji na żywo */
  dzien?: [number, number]; mot?: [string | undefined, string | undefined]; autobus?: "dom" | "gosc";
  /** relacja: już powiedziane (bity: 1 motywacja, 2 autobus, 4 dzień konia) */
  pow?: number;
}

/** Log-normalny los dnia drużyny (średnia 1). */
function dzienDruzyny(sigma: number): number {
  // Box–Muller
  const u = Math.max(1e-9, rnd()), v = rnd();
  const n = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.exp(sigma * Math.max(-2.5, Math.min(2.5, n)) - (sigma * sigma) / 2);
}

interface WierszM { pkt: number; m: number }
const CACHE = new WeakMap<Liga, { n: number; t: Map<string, WierszM> }>();
function tabelaProsta(l: Liga): Map<string, WierszM> {
  let n = 0; for (const k of l.wyniki) n += k?.length ?? 0;
  const c = CACHE.get(l); if (c && c.n === n) return c.t;
  const t = new Map<string, WierszM>(); for (const id of l.kluby) t.set(id, { pkt: 0, m: 0 });
  for (const k of l.wyniki) for (const w of k ?? []) {
    if (!w || w.anulowany) continue; const d = t.get(w.dom), g = t.get(w.gosc); if (!d || !g) continue;
    d.m++; g.m++; if (w.gd > w.gg) d.pkt += 3; else if (w.gd < w.gg) g.pkt += 3; else { d.pkt++; g.pkt++; }
  }
  CACHE.set(l, { n, t }); return t;
}

/** Motywacja z sytuacji w tabeli (tylko liga, od ~60% sezonu). */
export function motywacjaTabeli(s: StanGry, klubId: string, rywalId: string): { mn: number; opis?: string } {
  const l = s.ligi?.find((x) => x.kluby.includes(klubId) && x.kluby.includes(rywalId));
  if (!l || !l.terminarz?.length) return { mn: 1 };
  const t = tabelaProsta(l), ja = t.get(klubId), on = t.get(rywalId); if (!ja || !on) return { mn: 1 };
  const rozegrane = ja.m, wszystkie = (l.kluby.length - 1) * 2;
  const pozostalo = Math.max(0, wszystkie - rozegrane);
  const lista = [...t.entries()].sort((a, b) => b[1].pkt - a[1].pkt);
  const miejsce = lista.findIndex(([id]) => id === klubId);
  let mn = 1, opis: string | undefined;
  // mecz z liderem / z faworytem: mobilizacja (od 1/3 sezonu)
  if (rozegrane >= wszystkie / 3 && lista[0]?.[0] === rywalId && miejsce > 2) { mn *= 1.04; opis = "mecz z liderem — mobilizacja"; }
  if (rozegrane < wszystkie * 0.6 || l.kluby.length < 6) return { mn, opis };
  const doGory = (lista[1]?.[1].pkt ?? 0) - ja.pkt; // strata do miejsca premiowanego (2.)
  const spadek = lista[Math.max(0, lista.length - 3)]?.[1].pkt ?? 0; // pierwsze miejsce spadkowe (~3 od końca)
  const maxDoZdobycia = pozostalo * 3;
  if (miejsce <= 1 || (doGory > 0 && doGory <= Math.min(6, maxDoZdobycia))) { mn *= 1.05; opis ??= "walka o awans"; }
  else if (ja.pkt - spadek <= Math.min(5, maxDoZdobycia)) { mn *= 1.05; opis ??= "walka o utrzymanie"; }
  else if (doGory > maxDoZdobycia || (doGory > 9 && ja.pkt - spadek > 9)) { mn *= pozostalo <= 3 ? 0.9 : 0.94; opis ??= "środek tabeli, o nic — „wakacje”"; }
  return { mn, opis };
}

/** Kontekst meczu: dzień konia obu drużyn, motywacja (tabela, derby), autobus słabszego. Losowany raz na mecz. */
export function kontekstMeczu(s: StanGry, domId: string, goscId: string, o: { poziom: number; silaD: { atak: number; obrona: number }; silaG: { atak: number; obrona: number }; derby?: boolean; puchar?: boolean }): KontekstMeczu {
  const p = szczebel(o.poziom), opis: string[] = [];
  const kD = dzienDruzyny(p.dzienKonia), kG = dzienDruzyny(p.dzienKonia);
  const wsp = p.rozrzut ? dzienDruzyny(p.rozrzut) : 1; // 2.1.25: wspólny rozrzut meczu (oba silniki — kontekst losowany raz na mecz)
  if (kD > 1.3) opis.push("gospodarze mają dzień konia"); if (kG > 1.3) opis.push("goście mają dzień konia");
  if (kD < 0.72) opis.push("gospodarze mają słabszy dzień"); if (kG < 0.72) opis.push("goście mają słabszy dzień");
  const mD = o.puchar ? { mn: 1 } : motywacjaTabeli(s, domId, goscId), mG = o.puchar ? { mn: 1 } : motywacjaTabeli(s, goscId, domId);
  if (mD.opis) opis.push(`gospodarze: ${mD.opis}`); if (mG.opis) opis.push(`goście: ${mG.opis}`);
  const derby = o.derby ? 1.04 : 1; // derby: więcej walki, więcej sytuacji z obu stron
  // autobus: słabszy przy dużej różnicy cofa się całą drużyną — mniej goli w obu kierunkach
  const roz = ((o.silaD.atak - o.silaG.obrona) - (o.silaG.atak - o.silaD.obrona)) / 2;
  const bus = 1 - p.autobus * Math.tanh(Math.max(0, Math.abs(roz) - 2) / 6);
  if (bus < 0.95) opis.push(`${roz > 0 ? "goście" : "gospodarze"} parkują autobus`);
  // puchar: słabszy gospodarz „gra mecz życia”
  const pucharMn = o.puchar && roz < -3 ? 1.06 : 1;
  return { mn: [kD * mD.mn * derby * bus * pucharMn * wsp, kG * mG.mn * derby * bus * wsp], opis, dzien: [kD, kG], mot: [mD.opis, mG.opis], autobus: bus < 0.95 ? (roz > 0 ? "gosc" : "dom") : undefined };
}

// ——— Stan gry (wynik na boisku) ———
/** Mnożnik tempa goli drużyny przy danym prowadzeniu (`roz` > 0 prowadzi, < 0 przegrywa).
 *  AI: prowadzący jedną bramką gra ostrożniej, wyżej — rotuje, oszczędza siły, „szanuje rywala”; przegrywający jedną
 *  bramką ryzykuje (szczególnie po godzinie gry), przegrywający 3+ spuszcza głowy. Drużyna gracza: taktykę wybiera gracz
 *  (planNaWynik), działa tylko rozluźnienie przy wysokim prowadzeniu (zawodnicy sami zwalniają). */
export function mnoznikStanu(roz: number, minuta: number, ai: boolean): number {
  const pozno = minuta >= 60 ? 1 : 0.6; // reakcja na wynik narasta w drugiej połowie
  if (roz >= 1) {
    const rel = roz === 1 ? 0.93 : roz === 2 ? 0.8 : roz === 3 ? 0.64 : roz === 4 ? 0.52 : 0.42;
    const m = ai ? rel : roz >= 3 ? (roz === 3 ? 0.78 : 0.68) : 1;
    return 1 - (1 - m) * (roz >= 3 ? 1 : pozno);
  }
  if (roz <= -1) {
    if (!ai) return roz <= -4 ? 0.85 : 1;
    const ryz = roz === -1 ? 1.16 : roz === -2 ? 1.02 : roz === -3 ? 0.94 : 0.88;
    return ryz >= 1 ? 1 + (ryz - 1) * pozno : ryz;
  }
  return 1;
}
/** Kontry: gdy rywal ryzykuje (przegrywa 1–2 bramkami), prowadzący ma więcej miejsca w końcówce. */
export const kontryProwadzacego = (roz: number, minuta: number) => (roz >= 1 && roz <= 2 && minuta >= 70 ? 1.1 : 1);

/** Pełny mnożnik stanu dla drużyny (własny stan × kontry). */
export const stanGry = (roz: number, minuta: number, ai: boolean, aiRywala: boolean) =>
  mnoznikStanu(roz, minuta, ai) * (aiRywala ? kontryProwadzacego(roz, minuta) : 1);

/** Przebieg goli minuta po minucie (szybki model): Poisson z gęstością tempa w minucie i stanem gry.
 *  `gestosc(min)` — względne tempo w minucie (średnio 1); lam* — oczekiwane gole w CAŁYM meczu przy bieżących mnożnikach. */
export function przebiegGoli(lamD: number, lamG: number, od: number, doMin: number, gd0: number, gg0: number,
  o: { aiD: boolean; aiG: boolean; gestosc: (min: number) => number; maks?: number }): { gd: number; gg: number; minD: number[]; minG: number[] } {
  let gd = gd0, gg = gg0; const minD: number[] = [], minG: number[] = [], maks = o.maks ?? 12;
  for (let t = od; t <= doMin; t++) {
    const g = o.gestosc(t) / 90;
    const pD = lamD * g * stanGry(gd - gg, t, o.aiD, o.aiG), pG = lamG * g * stanGry(gg - gd, t, o.aiG, o.aiD);
    if (gd < maks && rnd() < 1 - Math.exp(-pD)) { gd++; minD.push(t); }
    if (gg < maks && rnd() < 1 - Math.exp(-pG)) { gg++; minG.push(t); }
  }
  return { gd, gg, minD, minG };
}

// ——— Rzadkie rozstrzygnięcia regulaminowe (mecze tła) ———
/** Mecz przerwany z winy drużyny (zejście z boiska, mniej niż 7 zawodników, zachowanie kibiców) — Regulamin Dyscyplinarny
 *  PZPN: weryfikacja jako walkower 3:0 dla drużyny niewinnej, chyba że wynik z boiska jest dla niej korzystniejszy.
 *  Niżej w piramidzie częściej (składy na styk, brak ochrony). Zwraca zweryfikowany wynik albo null. */
export function przerwanieMeczu(poziom: number, gd: number, gg: number): { gd: number; gg: number; powod: string } | null {
  const p = [0.0004, 0.0005, 0.0008, 0.001, 0.0015, 0.002, 0.003, 0.004, 0.005][Math.max(0, Math.min(8, Math.round(poziom) - 1))];
  if (rnd() >= p) return null;
  // winny: częściej przegrywający (schodzi przy wysokiej porażce, kończą mu się zawodnicy)
  const winnyDom = gd < gg ? rnd() < 0.8 : gd > gg ? rnd() < 0.2 : rnd() < 0.5;
  const powod = poziom >= 6 ? (rnd() < 0.6 ? "drużyna została z mniej niż 7 zawodnikami" : "drużyna zeszła z boiska") : (rnd() < 0.5 ? "zachowanie kibiców" : "drużyna zeszła z boiska");
  if (winnyDom) return gg - gd >= 3 ? { gd, gg, powod } : { gd: 0, gg: 3, powod };
  return gd - gg >= 3 ? { gd, gg, powod } : { gd: 3, gg: 0, powod };
}
