// Łatka 2.0.3 — mecz „z oczu zawodnika”: decyzje w kluczowych momentach, nota na żywo, minuty i kondycja.
// JEDEN SILNIK: te same funkcje liczą decyzje i notę w karierze zawodnika (gracz gra jednym piłkarzem) i w karierze menedżera
// („śledź zawodnika” w meczu 3D). Tu są tylko czyste reguły (szanse z atrybutów, formy, zmęczenia i sytuacji, wykrycie momentu,
// wybór AI). Skutki akcji rozlicza istniejący silnik meczu (`meczNaZywo.krokMinuty` — gol, kartka, staty, oceny, protokół),
// więc wynik, statystyki i kartki trafiają do protokołu i statystykiLigowe tą samą drogą co każda inna akcja meczu.
import type { PozycjaSzczegolowa, StanGry, Zawodnik, Zdarzenie } from "../types";
import { detale, IDX, pozSZaw, type KluczUm } from "../umiejetnosci";
import { minutyDruzyny } from "../statystykiLigowe/rejestr";

export type RodzajDecyzji = "podanie" | "strzal" | "drybling" | "dosrodkowanie" | "odbior" | "pressing"
  // P109 (Przepis 12 — zachowanie wobec sędziego): symulowanie faulu, reakcja na decyzję (spokój / rozmowa / protest)
  | "symulacja" | "spokoj" | "rozmowa" | "protest";
export type WyborKarnego = "lewo" | "prawo" | "srodek" | "panenka" | "mocno";
export type Decyzja = RodzajDecyzji | WyborKarnego;

export const NAZWA_DECYZJI: Record<Decyzja, string> = {
  podanie: "Podanie", strzal: "Strzał", drybling: "Drybling", dosrodkowanie: "Dośrodkowanie", odbior: "Odbiór", pressing: "Pressing",
  symulacja: "Padnij w polu karnym", spokoj: "Spokojnie przyjmij decyzję", rozmowa: "Porozmawiaj z sędzią", protest: "Protestuj",
  lewo: "W lewy róg", prawo: "W prawy róg", srodek: "Środek", panenka: "Panenka", mocno: "Mocno pod poprzeczkę",
};
export const IKONA_DECYZJI: Record<Decyzja, string> = {
  podanie: "🎯", strzal: "⚽", drybling: "🕺", dosrodkowanie: "↗️", odbior: "🦵", pressing: "🔥", symulacja: "🎭", spokoj: "🤐", rozmowa: "🗣️", protest: "😤", lewo: "↖️", prawo: "↗️", srodek: "⬆️", panenka: "🥄", mocno: "💥",
};
export const czyKarny = (d: Decyzja): d is WyborKarnego => d === "lewo" || d === "prawo" || d === "srodek" || d === "panenka" || d === "mocno";

export interface OpcjaDecyzji { rodzaj: Decyzja; nazwa: string; szansa: number; opis: string }
/** Kluczowy moment: piłka trafia do zawodnika (atak) albo jest blisko, gdy ma ją rywal (obrona); karny — strzał pod presją. */
export interface MomentDecyzji {
  min: number; minTxt: string; typ: "atak" | "obrona" | "karny" | "sedzia";
  /** miejsce akcji na osi boiska (0–100, jak PunktAkcji) i postęp w kierunku bramki rywala zawodnika (0 = własna bramka) */
  x: number; y: number; v: number;
  /** najbliższy rywal (krycie / dryblowany / bramkarz przy karnym) i kolega, od którego przyszła piłka */
  rywal?: string; kolega?: string;
  opcje: OpcjaDecyzji[]; opis: string;
  /** karny w serii (po dogrywce) albo w trakcie meczu */ seria?: boolean;
}
export interface WpisDecyzji { min: number; minTxt: string; rodzaj: Decyzja; szansa: number; sukces: boolean; efekt: string; nota: [number, number]; auto?: boolean }
export interface WyborOczu { rodzaj: Decyzja; moment: MomentDecyzji; auto?: boolean }
/** Stan „oczu zawodnika” w meczu (MeczLive.oczy) — w zapisie meczu (wznowienie po zamknięciu przeglądarki). */
export interface StanOczu {
  id: string;
  /** kto gra: kariera zawodnika („zawodnik”) albo menedżer śledzący piłkarza („menedzer”) */
  tryb: "zawodnik" | "menedzer";
  /** czy silnik zatrzymuje mecz w kluczowych momentach (menedżer może tylko śledzić) */
  decyzje: boolean;
  moment?: MomentDecyzji; wybor?: WyborOczu;
  historia: WpisDecyzji[];
  /** nota na żywo: [minuta, nota] przy każdej zmianie */
  noty: [number, number][];
  ostMoment: number;
  /** rzut karny w trakcie meczu czeka na decyzję zawodnika (wykonawca) */
  karnyCzeka?: { strona: "dom" | "gosc"; gk?: string; min: number };
}

/** Nowy stan śledzenia zawodnika w meczu (oba tryby). */
export function nowyStanOczu(id: string, tryb: StanOczu["tryb"], decyzje = true): StanOczu { return { id, tryb, decyzje, historia: [], noty: [], ostMoment: -9 }; }

// ——— atrybuty (te same umiejętności szczegółowe co w silniku meczu) ———
const u = (z: Zawodnik | undefined, k: KluczUm) => (z ? detale(z)[IDX[k]] : 45);
const mix = (z: Zawodnik | undefined, w: [KluczUm, number][]) => w.reduce((a, [k, x]) => a + u(z, k) * x, 0);
const kl = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Kontekst decyzji: sytuacja na boisku i stan zawodnika. */
export interface KontekstDecyzji {
  v: number; y: number; rywal?: Zawodnik; kolega?: Zawodnik; bramkarz?: Zawodnik;
  /** 0–100 */ kondycja: number; /** −5…+5 */ forma: number; /** pewność siebie w tym meczu −1…1 */ pewnosc: number;
  /** presja chwili 0–1 (końcówka, wynik na styk, seria karnych) */ presja: number;
  /** P109: surowość sędziego tego meczu (profil z generatorSedziow, średnio 1), VAR w meczu, czy zawodnik może rozmawiać
   *  z sędzią (kapitan / wyznaczony zawodnik — „tylko kapitan rozmawia z sędzią”, przepisyGry2026) */
  sedzia?: number; varMecz?: boolean; mowiZSedzia?: boolean;
}

/** Mnożnik stanu zawodnika: zmęczenie, forma, pewność siebie (jak `at`/`u` w silniku: ×(1 + 0,06·pewność)). */
export function stanZawodnikaMn(k: Pick<KontekstDecyzji, "kondycja" | "forma" | "pewnosc">): number {
  return kl(0.72 + 0.28 * kl(k.kondycja, 20, 100) / 100, 0.75, 1) * (1 + kl(k.forma, -5, 5) * 0.02) * (1 + 0.06 * kl(k.pewnosc, -1, 1));
}
/** Odporność na presję (ukryte: presja, opanowanie, ważne mecze) → kara do szansy w chwilach pod presją. */
export function karaPresji(z: Zawodnik, presja: number): number { return presja * (62 - mix(z, [["presja", 0.5], ["opan", 0.3], ["wazne", 0.2]])) / 260; }

/** xG strzału z miejsca (postęp v, pozycja boczna y) — skala jak SYTUACJE silnika (dalekie 0,035 … sam na sam 0,38). */
export function xgMiejsca(v: number, y: number): number {
  const bok = Math.abs(y - 50) / 50; // 0 środek, 1 linia boczna
  const baza = v >= 92 ? 0.34 : v >= 86 ? 0.2 : v >= 80 ? 0.11 : v >= 72 ? 0.055 : v >= 62 ? 0.03 : 0.012;
  return kl(baza * (1 - bok * 0.65), 0.008, 0.45);
}

/** Szansa powodzenia decyzji (0,03–0,95). Strzał: szansa gola. Podanie / drybling / dośrodkowanie / odbiór / pressing:
 *  szansa, że zagranie się uda. Zależy od atrybutów zawodnika i rywala, formy, zmęczenia, pewności siebie i sytuacji. */
export function szansaDecyzji(z: Zawodnik, r: RodzajDecyzji, k: KontekstDecyzji): number {
  const mn = stanZawodnikaMn(k), pr = karaPresji(z, k.presja);
  const ryw = k.rywal;
  const sur = kl(k.sedzia ?? 1, 0.5, 1.6);
  switch (r) {
    // P109 — szansa: symulacja = sędzia daje rzut karny (VAR może to wychwycić); reakcje = obejście się bez kartki
    case "symulacja": return kl((0.12 + (u(z, "zwin") - 50) / 500 + (u(z, "opan") - 50) / 700) * (1.35 - 0.45 * sur) * (k.varMecz ? 0.6 : 1), 0.02, 0.25);
    case "spokoj": return 1;
    case "rozmowa": return k.mowiZSedzia ? 0.97 : kl(1 - kartkaReakcji(z, "rozmowa", k), 0, 1);
    case "protest": return kl(1 - kartkaReakcji(z, "protest", k), 0, 1);
    case "strzal": {
      const atS = k.v >= 80 ? mix(z, [["wyk", 0.55], ["opan", 0.25], ["tech", 0.1], ["bezP", 0.1]]) : mix(z, [["dyst", 0.65], ["tech", 0.2], ["wyk", 0.15]]);
      const obG = mix(k.bramkarz, k.v >= 88 ? [["jeden", 0.55], ["ref", 0.45]] : [["ref", 0.65], ["reka", 0.35]]);
      return kl(xgMiejsca(k.v, k.y) * kl(1 + (atS - obG) / 75, 0.45, 1.75) * mn - pr * 0.25, 0.005, 0.7);
    }
    case "podanie": {
      const a = mix(z, [["podK", 0.4], ["wizja", 0.25], ["dec", 0.2], ["tech", 0.15]]), o = mix(ryw, [["kryc", 0.4], ["odb", 0.3], ["przew", 0.3]]);
      const trud = k.v >= 78 ? -0.14 : k.v >= 60 ? -0.05 : k.v < 35 ? 0.12 : 0.04;
      return kl((0.6 + (a - o) / 110 + trud) * mn - pr, 0.05, 0.95);
    }
    case "drybling": {
      const a = mix(z, [["dryb", 0.5], ["zwin", 0.2], ["przysp", 0.15], ["tech", 0.15]]), o = mix(ryw, [["odb", 0.45], ["ust", 0.25], ["szyb", 0.3]]);
      return kl((0.43 + (a - o) / 95) * mn - pr, 0.04, 0.92);
    }
    case "dosrodkowanie": {
      const a = mix(z, [["dosr", 0.7], ["wizja", 0.15], ["tech", 0.15]]), o = mix(ryw, [["kryc", 0.5], ["skocz", 0.25], ["ust", 0.25]]);
      const bok = Math.abs(k.y - 50) > 28 ? 0.06 : -0.1;
      return kl((0.45 + (a - o) / 110 + bok) * mn - pr, 0.05, 0.9);
    }
    case "odbior": {
      const a = mix(z, [["odb", 0.45], ["kryc", 0.2], ["ust", 0.2], ["sila", 0.15]]), o = mix(ryw, [["dryb", 0.45], ["zwin", 0.25], ["sila", 0.15], ["opan", 0.15]]);
      return kl((0.42 + (a - o) / 95) * mn - pr * 0.5, 0.05, 0.92);
    }
    case "pressing": {
      const a = mix(z, [["prac", 0.3], ["przysp", 0.25], ["wytrz", 0.2], ["odb", 0.15], ["agr", 0.1]]), o = mix(ryw, [["opan", 0.4], ["przyj", 0.3], ["dec", 0.3]]);
      return kl((0.3 + (a - o) / 105) * mn, 0.04, 0.85);
    }
  }
}

/** P109 (Przepis 12): szansa żółtej kartki za reakcję na decyzję sędziego. Protest słowem lub gestem = napomnienie za
 *  niesportowe zachowanie (okazywanie dezaprobaty); podejście do sędziego zawodnika, który nie jest kapitanem — tak samo,
 *  ale rzadziej; kapitan (lub wyznaczony zawodnik, gdy kapitanem jest bramkarz) może rozmawiać. Surowość sędziego i temperament. */
export function kartkaReakcji(z: Zawodnik, r: "rozmowa" | "protest", k: Pick<KontekstDecyzji, "sedzia" | "mowiZSedzia">): number {
  if (r === "rozmowa" && k.mowiZSedzia) return 0.03;
  const sur = kl(k.sedzia ?? 1, 0.5, 1.6), temp = (50 - u(z, "temper")) / 250 + (u(z, "agr") - 50) / 400;
  return kl((r === "protest" ? 0.55 : 0.3) * sur + temp, 0.05, 0.92);
}
/** P109: szansa żółtej kartki za nieudaną symulację (próba wprowadzenia sędziego w błąd — napomnienie, Przepis 12). */
export function kartkaSymulacji(k: Pick<KontekstDecyzji, "sedzia">): number { return kl(0.5 * kl(k.sedzia ?? 1, 0.5, 1.6), 0.2, 0.8); }

/** Ryzyko faulu (i kartki) przy nieudanym odbiorze / pressingu: agresja w górę, temperament i sportowa postawa w dół. */
export function ryzykoFaulu(z: Zawodnik, r: "odbior" | "pressing"): number {
  return kl((r === "odbior" ? 0.24 : 0.14) + (u(z, "agr") - 50) / 260 - (u(z, "temper") - 50) / 320 - (u(z, "sport") - 50) / 420, 0.04, 0.5);
}

/** Rzut karny: szansa gola i obrony bramkarza dla wyboru zawodnika (bazowa szansa liczona tak samo jak w silniku). */
export function szansaKarnego(pBaza: number, w: WyborKarnego, z: Zawodnik, gk: Zawodnik | undefined, presja: number): { gol: number; obrona: number } {
  const opan = u(z, "opan"), ref = u(gk, "ref"), ekscen = u(gk, "ekscen"), tech = u(z, "tech"), kara = karaPresji(z, presja);
  let gol = pBaza, obr = (1 - pBaza) * 0.6;
  if (w === "srodek") { gol = pBaza + (ekscen - 50) / 400 - 0.01; obr = (1 - gol) * 0.75; }
  else if (w === "panenka") { gol = pBaza + (opan + tech - 125) / 260 - kara * 1.6; obr = (1 - gol) * 0.85; }
  else if (w === "mocno") { gol = pBaza - 0.02 + (u(z, "sila") - ref) / 500; obr = (1 - gol) * 0.3; }
  else { gol = pBaza + (opan - 55) / 500; obr = (1 - gol) * 0.62; }
  gol = kl(gol - kara, 0.3, 0.95);
  return { gol, obrona: kl(obr, 0, 1 - gol) };
}

// ——— położenie zawodnika (strefa) ———
const STREFA: Record<PozycjaSzczegolowa, [number, number]> = {
  BR: [4, 50], LO: [24, 14], SO: [20, 50], PO: [24, 86], LWA: [32, 10], PWA: [32, 90],
  DP: [36, 50], SP: [48, 50], LP: [52, 15], PP: [52, 85], OP: [62, 50], LS: [70, 14], PS: [70, 86], NAP: [80, 50], DN: [70, 50],
};
/** Przybliżona strefa zawodnika (postęp v, bok y w kierunku ataku jego drużyny) — blok przesuwa się z piłką. */
export function strefaZawodnika(z: Zawodnik, vPilki: number): { v: number; y: number } {
  const [v0, y0] = STREFA[pozSZaw(z)] ?? [50, 50];
  return { v: kl(v0 + (vPilki - 50) * 0.35, 2, 96), y: y0 };
}

/** Opcje dla momentu (kolejność: najczęściej sensowne pierwsze). */
export function opcjeMomentu(typ: MomentDecyzji["typ"], v: number, y: number): Decyzja[] {
  if (typ === "karny") return ["lewo", "prawo", "srodek", "mocno", "panenka"];
  if (typ === "obrona") return ["odbior", "pressing"];
  if (typ === "sedzia") return ["spokoj", "rozmowa", "protest"];
  const skrzydlo = Math.abs(y - 50) > 26;
  if (v >= 84) return skrzydlo ? ["strzal", "dosrodkowanie", "podanie", "drybling", "symulacja"] : ["strzal", "podanie", "drybling", "dosrodkowanie", "symulacja"];
  if (v >= 72) return skrzydlo ? ["strzal", "dosrodkowanie", "podanie", "drybling"] : ["strzal", "podanie", "drybling", "dosrodkowanie"];
  if (v >= 50) return skrzydlo ? ["dosrodkowanie", "podanie", "drybling", "strzal"] : ["podanie", "drybling", "strzal", "dosrodkowanie"];
  return ["podanie", "drybling"];
}

const OPIS_RYZYKA: Record<Decyzja, string> = {
  podanie: "bezpiecznie — kolega dostaje piłkę w lepszym miejscu", strzal: "gol albo strata — liczy się wykończenie i miejsce", drybling: "minięcie rywala — strata pod presją kosztuje",
  dosrodkowanie: "główka kolegi — z boku boiska", odbior: "czysty odbiór albo faul i kartka", pressing: "wysoki odbiór — kosztuje siły",
  symulacja: "rzut karny, jeśli sędzia się nabierze — inaczej żółta kartka za symulowanie (VAR też patrzy)", spokoj: "bez ryzyka — gra toczy się dalej",
  rozmowa: "kapitan może rozmawiać z sędzią; inny zawodnik ryzykuje kartkę", protest: "protest słowem lub gestem — żółta kartka za dezaprobatę",
  lewo: "klasycznie, wybór bramkarza", prawo: "klasycznie, wybór bramkarza", srodek: "gdy bramkarz rzuca się wcześnie", panenka: "zimna krew — albo bohater, albo pośmiewisko", mocno: "mniej obron, więcej pudeł",
};

/** Wartość oczekiwana wyboru dla AI (ten sam wybór, gdy gracz nie zdąży albo dogrywa mecz). */
function wartosc(r: Decyzja, p: number, v: number): number {
  switch (r) {
    case "strzal": return p * 3.2;
    case "podanie": return p * (0.3 + Math.max(0, v - 40) / 160);
    case "drybling": return p * (0.35 + Math.max(0, v - 50) / 120) - (1 - p) * (v < 45 ? 0.25 : 0.08);
    case "dosrodkowanie": return p * 0.42 - (1 - p) * 0.05;
    case "odbior": return p * 0.75 - (1 - p) * 0.22;
    case "pressing": return p * 0.68 - (1 - p) * 0.2;
    case "symulacja": return p * 2.2 - (1 - p) * 0.9; // AI (i kariera symulowana) nie oszukuje, gdy to się nie opłaca
    case "spokoj": return 0;
    case "rozmowa": return p >= 0.95 ? 0.02 : -(1 - p) * 0.6;
    case "protest": return -(1 - p) * 0.8 - 0.05;
    default: return p;
  }
}
/** Wybór AI: najwyższa wartość oczekiwana (karny — najlepsza szansa gola). */
export function wyborAI(mom: MomentDecyzji): Decyzja {
  let best = mom.opcje[0]?.rodzaj ?? "podanie", bw = -9;
  for (const o of mom.opcje) { const w = mom.typ === "karny" ? o.szansa : wartosc(o.rodzaj, o.szansa, mom.v); if (w > bw + 1e-9) { bw = w; best = o.rodzaj; } }
  return best;
}

/** Zbuduj moment z opcjami i szansami (szanse liczone tymi samymi funkcjami, którymi silnik rozlicza decyzję). */
export function zbudujMoment(z: Zawodnik, typ: MomentDecyzji["typ"], k: KontekstDecyzji, baza: Omit<MomentDecyzji, "opcje" | "opis" | "typ" | "v" | "y">, pKarny?: (w: WyborKarnego) => number): MomentDecyzji {
  const opcje = opcjeMomentu(typ, k.v, k.y).map((r): OpcjaDecyzji => ({
    rodzaj: r, nazwa: NAZWA_DECYZJI[r], opis: OPIS_RYZYKA[r],
    szansa: Math.round((czyKarny(r) ? (pKarny ? pKarny(r) : 0.75) : szansaDecyzji(z, r, k)) * 1000) / 1000,
  }));
  const opis = typ === "sedzia" ? "Sędzia odgwizdał przeciwko Tobie — jak reagujesz?" : typ === "karny" ? (baza.seria ? "Seria rzutów karnych — Twoja kolej" : "Rzut karny — podchodzisz do piłki")
    : typ === "obrona" ? (k.v < 30 ? "Rywal z piłką przed Twoim polem karnym" : "Rywal z piłką w Twojej strefie")
    : k.v >= 80 ? "Piłka u Ciebie w polu karnym" : k.v >= 62 ? "Piłka u Ciebie przed polem karnym" : k.v >= 40 ? "Piłka u Ciebie w środku pola" : "Piłka u Ciebie na własnej połowie";
  return { ...baza, typ, v: Math.round(k.v * 10) / 10, y: Math.round(k.y * 10) / 10, opcje, opis };
}

// ——— nota, minuty, kondycja (oba tryby, te same funkcje) ———
/** Nota na żywo (1–10, z dokładnością do 0,1) — ta sama wartość, która po meczu trafia do protokołu i statystyk. */
export function notaNaZywo(m: { oceny: Record<string, number> }, id: string): number | null {
  const o = m.oceny[id]; return o == null ? null : Math.round(o * 10) / 10;
}
interface ZespolMin { klubId: string; start: string[]; naBoisku: string[]; zagrali: string[] }
/** Minuty zawodnika w meczu na żywo — ta sama funkcja co w statystykach ligowych (statystykiLigowe/rejestr.minutyDruzyny). */
export function minutyNaZywo(m: { dom: ZespolMin; gosc: ZespolMin; min: number; polowa: number; koniec: boolean; zmianyLog: { min: number; klubId: string; wchodzi: string; schodzi: string }[]; kartki: { min: number; klubId: string; id: string; typ: string }[]; urazy: { min: number; klubId: string; id: string }[] }, id: string): number {
  const d = m.dom.zagrali.includes(id) ? m.dom : m.gosc.zagrali.includes(id) ? m.gosc : null;
  if (!d) return 0;
  const dl = m.koniec ? (m.polowa >= 3 ? 120 : 90) : Math.max(0, Math.min(m.polowa >= 3 ? 120 : 90, m.polowa === 1 ? Math.min(45, m.min) : m.min));
  const zd: Zdarzenie[] = [
    ...m.kartki.filter((k) => k.klubId === d.klubId && k.typ === "czerwona").map((k) => ({ min: k.min, klubId: k.klubId, typ: "czerwona" as const, zawodnikId: k.id })),
    ...m.urazy.filter((k) => k.klubId === d.klubId).map((k) => ({ min: k.min, klubId: k.klubId, typ: "kontuzja" as const, zawodnikId: k.id })),
  ] as Zdarzenie[];
  if (dl <= 0) return 0;
  const w = minutyDruzyny({ klubId: d.klubId, start: d.start, koniec: d.naBoisku, zagrali: d.zagrali }, m.zmianyLog.filter((x) => x.klubId === d.klubId), zd, dl);
  return w.get(id)?.min ?? 0;
}
/** Kondycja zawodnika w meczu (0–100) — silnik zmienia `kondycja` co minutę. */
export const kondycjaNaZywo = (s: StanGry, id: string) => Math.round(s.zawodnicy[id]?.kondycja ?? 0);
