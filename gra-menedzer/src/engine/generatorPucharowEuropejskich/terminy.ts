// Terminy pucharów europejskich: prawdziwy kalendarz 2026/27 (LM, LE, LK) + przesunięcie na kolejne sezony z zachowaniem
// dni tygodnia (LM: wtorek/środa, LE/LK: czwartek), godziny rozpoczęcia, finały 2027–2029.
// ŹRÓDŁA: REG_LM (Regulamin LM 2026/27 — kalendarz meczowy, art. 25 godziny 18:45/21:00), DOSTEP_LE_2627 / DOSTEP_LK_2627
// (kalendarz LE/LK 2026/27), FINALY (gospodarze finałów 2027–2029). Patrz zrodla.ts.
import type { Etap, Rozg, SezonUefa } from "./typy";
import type { StanGry } from "../types";
import { gospodarze } from "../gospodarzeTurniejow/stan";
import { dodajDni, iso, zIso } from "./los";
import { oknaFifa } from "../kalendarz";

type Daty = Partial<Record<Etap, string[]>>; // dwumecz: [1. mecz, rewanż]; faza ligowa: kolejki 1..8; finał: [data]
const LM_2026: Daty = {
  Q1: ["2026-07-07", "2026-07-14"], Q2M: ["2026-07-21", "2026-07-28"], Q2L: ["2026-07-21", "2026-07-28"],
  Q3M: ["2026-08-04", "2026-08-11"], Q3L: ["2026-08-04", "2026-08-11"], POM: ["2026-08-18", "2026-08-25"], POL: ["2026-08-18", "2026-08-25"],
  // MD1 8–10 IX (wtorek–czwartek), dalej wtorek+środa; MD8 — wszystkie mecze w środę 27 I o 21:00
  LP: ["2026-09-08", "2026-10-13", "2026-10-20", "2026-11-03", "2026-11-24", "2026-12-08", "2027-01-19", "2027-01-27"],
  KPO: ["2027-02-16", "2027-02-23"], R16: ["2027-03-09", "2027-03-16"], QF: ["2027-04-06", "2027-04-13"], SF: ["2027-04-27", "2027-05-04"], F: ["2027-06-05"],
};
const LE_2026: Daty = {
  Q1: ["2026-07-09", "2026-07-16"], Q2M: ["2026-07-23", "2026-07-30"], Q3M: ["2026-08-06", "2026-08-13"], Q3L: ["2026-08-06", "2026-08-13"],
  POM: ["2026-08-20", "2026-08-27"],
  LP: ["2026-09-17", "2026-10-15", "2026-10-22", "2026-11-05", "2026-11-26", "2026-12-10", "2027-01-21", "2027-01-28"],
  KPO: ["2027-02-18", "2027-02-25"], R16: ["2027-03-11", "2027-03-18"], QF: ["2027-04-08", "2027-04-15"], SF: ["2027-04-29", "2027-05-06"], F: ["2027-05-26"],
};
const LK_2026: Daty = {
  Q1: ["2026-07-09", "2026-07-16"], Q2M: ["2026-07-23", "2026-07-30"], Q2L: ["2026-07-23", "2026-07-30"],
  Q3M: ["2026-08-06", "2026-08-13"], Q3L: ["2026-08-06", "2026-08-13"], POM: ["2026-08-20", "2026-08-27"], POL: ["2026-08-20", "2026-08-27"],
  LP: ["2026-10-15", "2026-10-22", "2026-11-05", "2026-11-26", "2026-12-10", "2026-12-17"],
  KPO: ["2027-02-18", "2027-02-25"], R16: ["2027-03-11", "2027-03-18"], QF: ["2027-04-08", "2027-04-15"], SF: ["2027-04-29", "2027-05-06"], F: ["2027-06-02"],
};
const BAZA: Record<Rozg, Daty> = { LM: LM_2026, LE: LE_2026, LK: LK_2026 };

/** Przesunięcie daty z sezonu 2026/27 na sezon `rok` z zachowaniem dnia tygodnia (najbliższy ten sam dzień tygodnia). */
export function przesunDate(d2026: string, rok: number): string {
  if (rok === 2026) return d2026;
  const d = zIso(d2026); const cel = new Date(d.getFullYear() + (rok - 2026), d.getMonth(), d.getDate());
  let roz = (d.getDay() - cel.getDay() + 7) % 7; if (roz > 3) roz -= 7;
  cel.setDate(cel.getDate() + roz); return iso(cel);
}

/** Daty etapu (lub undefined, gdy etap nie istnieje w rozgrywkach). */
export function datyEtapu(r: Rozg, e: Etap, rok: number): string[] | undefined {
  const d = BAZA[r][e]; if (!d || rok === 2026 || e === "F") return d?.map((x) => przesunDate(x, rok));
  // kolejne sezony: termin nie może wypaść w oknie reprezentacji FIFA (kalendarz.ts: oknaFifa — ten sam model co ligi gry);
  // wtedy kolejka/mecz przechodzi o tydzień, a następne terminy etapu zachowują odstęp ≥ 6 dni
  const okna = oknaFifa(rok).map(([a, b]) => [iso(a), iso(b)]);
  const wOknie = (x: string) => okna.some(([a, b]) => x >= a && x <= b);
  const out: string[] = [];
  for (const x of d) {
    let y = przesunDate(x, rok);
    const prev = out[out.length - 1]; if (prev && y < dodajDni(prev, 6)) y = dodajDni(prev, 7);
    while (wOknie(y)) y = dodajDni(y, 7);
    out.push(y);
  }
  return out;
}
/** Etapy rozgrywek w kolejności (eliminacje → faza ligowa → puchar). */
export function etapyRozgrywek(r: Rozg): Etap[] {
  return (["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL", "LP", "KPO", "R16", "QF", "SF", "F"] as Etap[]).filter((e) => BAZA[r][e]);
}
/** Data meczu kolejki fazy ligowej: LM — wtorek lub środa (MD1 także czwartek), LE/LK — czwartek. `slot` 0..17 — numer meczu w kolejce. */
export function dataKolejkiLP(r: Rozg, md: number, rok: number, slot: number): { data: string; godz: string } {
  const pocz = datyEtapu(r, "LP", rok)![md - 1];
  if (r !== "LM") return { data: pocz, godz: slot % 9 < 2 ? "18:45" : "21:00" };
  // art. 25: 21:00, po dwa mecze we wtorek i w środę o 18:45 (MD1: wtorek–czwartek po 6 meczów, w tym 2 o 18:45); MD8 — wszyscy w środę o 21:00
  if (md === 8) return { data: pocz, godz: "21:00" };
  if (md === 1) { const dz = Math.floor(slot / 6); return { data: dodajDni(pocz, dz), godz: slot % 6 < 2 ? "18:45" : "21:00" }; }
  const dz = slot < 9 ? 0 : 1; return { data: dodajDni(pocz, dz), godz: slot % 9 < 2 ? "18:45" : "21:00" };
}
/** Godzina meczu eliminacji (ustala gospodarz w oknie 17:00–21:00 CET; art. 25) — deterministycznie z hasza. */
export function godzinaEliminacji(h: number): string { return ["18:00", "18:45", "19:00", "20:00", "20:30", "21:00"][h % 6]; }
/** Godzina meczu fazy pucharowej: 21:00 (play-off i 1/8 — po jednym meczu dnia o 18:45 w LM; LE/LK 18:45 lub 21:00). */
export function godzinaPucharowa(r: Rozg, e: Etap, idx: number): string {
  if (e === "F") return "21:00";
  if (r === "LM") return (e === "KPO" || e === "R16") && idx % 4 === 0 ? "18:45" : "21:00";
  return idx % 2 === 0 ? "18:45" : "21:00";
}
/** Dzień tygodnia rewanżu dwumeczu LM: druga połowa par — środa (mecze rozkładane na wtorek i środę). */
export function dzienDwumeczu(r: Rozg, e: Etap, data: string, idx: number): string {
  if (r !== "LM" || ["Q1", "Q2M", "Q2L", "Q3M", "Q3L", "POM", "POL", "F"].includes(e)) return data;
  return idx % 2 === 1 ? dodajDni(data, 1) : data;
}

/** Oficjalne terminy losowań (informacyjnie — w grze losowanie odbywa się, gdy znani są wszyscy uczestnicy etapu). */
export const LOSOWANIA_2026: Partial<Record<Etap, string>> = {
  Q1: "2026-06-16", Q2M: "2026-06-17", Q2L: "2026-06-17", Q3M: "2026-07-20", Q3L: "2026-07-20", POM: "2026-08-03", POL: "2026-08-03",
  LP: "2026-08-27", KPO: "2027-01-29", R16: "2027-02-26", QF: "2027-02-26", SF: "2027-02-26",
};
/** [rozgrywki] Losowania LE i LK różne od LM (uefa.com, „2026/27 … teams, dates, draws, format, final”): faza ligowa LE i LK
 *  28.08.2026 (LM 27.08), play-off fazy pucharowej LK 15.01.2027 (LM i LE 29.01). Pozostałe etapy — jak LOSOWANIA_2026. */
export const LOSOWANIA_2026_ROZG: Record<Rozg, Partial<Record<Etap, string>>> = {
  LM: LOSOWANIA_2026,
  LE: { ...LOSOWANIA_2026, LP: "2026-08-28" },
  LK: { ...LOSOWANIA_2026, LP: "2026-08-28", KPO: "2027-01-15" },
};

export interface Final { miasto: string; kraj: string; stadion: string; pojemnosc: number }
/** Gospodarze finałów (ŹRÓDŁO: FINALY). Nazwy stadionów bez nazw sponsorów. Po 2029 r. — wybór z puli kandydatów (model). */
const FINALY: Record<number, Record<Rozg, Final>> = {
  2026: { LM: { miasto: "Madryt", kraj: "ESP", stadion: "Estadio Metropolitano", pojemnosc: 70460 }, LE: { miasto: "Frankfurt nad Menem", kraj: "GER", stadion: "Waldstadion", pojemnosc: 48000 }, LK: { miasto: "Stambuł", kraj: "TUR", stadion: "Stadion Beşiktaşu", pojemnosc: 42590 } },
  2027: { LM: { miasto: "Monachium", kraj: "GER", stadion: "Fußball Arena München", pojemnosc: 66000 }, LE: { miasto: "Bukareszt", kraj: "ROU", stadion: "Arena Națională", pojemnosc: 55600 }, LK: { miasto: "Turyn", kraj: "ITA", stadion: "Stadion Juventusu", pojemnosc: 41500 } },
  2028: { LM: { miasto: "Barcelona", kraj: "ESP", stadion: "Camp Nou", pojemnosc: 105000 }, LE: { miasto: "Belgrad", kraj: "SRB", stadion: "Stadion Rajko Mitić", pojemnosc: 51000 }, LK: { miasto: "Budapeszt", kraj: "HUN", stadion: "Puskás Aréna", pojemnosc: 67200 } },
};
const PULA_FINALOW: Final[] = [
  { miasto: "Londyn", kraj: "ENG", stadion: "Stadion Wembley", pojemnosc: 90000 }, { miasto: "Rzym", kraj: "ITA", stadion: "Stadio Olimpico", pojemnosc: 70600 },
  { miasto: "Lizbona", kraj: "POR", stadion: "Estádio da Luz", pojemnosc: 65000 }, { miasto: "Amsterdam", kraj: "NED", stadion: "Johan Cruijff ArenA", pojemnosc: 55000 },
  { miasto: "Warszawa", kraj: "POL", stadion: "Stadion Narodowy", pojemnosc: 58000 }, { miasto: "Glasgow", kraj: "SCO", stadion: "Hampden Park", pojemnosc: 51800 },
  { miasto: "Sewilla", kraj: "ESP", stadion: "Estadio de La Cartuja", pojemnosc: 57600 }, { miasto: "Wiedeń", kraj: "AUT", stadion: "Ernst-Happel-Stadion", pojemnosc: 50800 },
  { miasto: "Gdańsk", kraj: "POL", stadion: "Stadion Gdańsk", pojemnosc: 41600 }, { miasto: "Praga", kraj: "CZE", stadion: "Stadion Eden", pojemnosc: 19370 },
  { miasto: "Tirana", kraj: "ALB", stadion: "Arena Kombëtare", pojemnosc: 22500 }, { miasto: "Ateny", kraj: "GRE", stadion: "Stadion Olimpijski", pojemnosc: 69600 },
];
/** Finał rozgrywek sezonu `rok` (rok jesieni). */
export function finalSezonu(r: Rozg, rok: number, wybrane?: SezonUefa["finaly"]): Final & { pewny: boolean } {
  const f = FINALY[rok]?.[r]; if (f) return { ...f, pewny: true };
  const g = wybrane?.[r]; if (g) return { ...g, pewny: false };
  const i = (rok * 7 + (r === "LM" ? 0 : r === "LE" ? 4 : 8)) % PULA_FINALOW.length; return { ...PULA_FINALOW[i], pewny: false };
}

/** Gospodarze finałów sezonu `rok` (rok jesieni) z generatora gospodarzy (UEFA wybiera ~2 lata wcześniej; LM, LE i LK
 *  w różnych krajach) — zapisywane w sezonie (s.uefa.finaly); sezony z tabeli FINALY mają gospodarzy prawdziwych. */
export function finalyGeneratora(s: StanGry, rok: number): SezonUefa["finaly"] {
  if (FINALY[rok]) return {};
  const out: NonNullable<SezonUefa["finaly"]> = {};
  for (const [r, k] of [["LM", "flm"], ["LE", "fle"], ["LK", "flk"]] as const) {
    const d = gospodarze(s, k, rok + 1); const st = d?.st[0];
    if (d && st) out[r] = { miasto: d.miasto ?? st[1], kraj: d.kraje[0], stadion: st[0], pojemnosc: st[2] };
  }
  return out;
}
