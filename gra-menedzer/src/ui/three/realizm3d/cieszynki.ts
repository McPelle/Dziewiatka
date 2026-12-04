// GENERATOR CIESZYNEK — plan radości po golu z DNA strzelca (firmowa cieszynka ze stylu postaci) i z sytuacji meczu.
// Czysty moduł: Mecz3D (celebracja) i tester CLI (tester.ts cieszynki — rozkład na tysiącach goli).
// Realia: gol kontaktowy przy wysokiej przegranej — bez cieszynki, strzelec zabiera piłkę z siatki i biegnie na środek;
// zwycięski gol w końcówce — sprint do narożnika albo ślizg na kolanach; gol na wyjeździe (częściej w derbach) — palec na
// ustach do trybun gospodarzy; wysokie prowadzenie — skromnie (uniesiona ręka, w miejscu).

/** Typ: 0 radość w miejscu, 1 narożnik, 2 do ławki, 3 ślizg na kolanach, 4 herb, 5 ręce do trybun, 6 piłka z siatki na środek. */
export type TypCieszynki = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type WariantCieszynki = "brak" | "samolot" | "cisza" | "nazwisko" | "skromnie";
export interface KontekstCieszynki {
  /** id strzelca (DNA wariantu) */ klucz: string; /** firmowa cieszynka z DNA postaci (pilkarzModel.styl.cieszynka 0..5) */ firmowa?: number;
  wyjazd: boolean; derby: boolean; minuta: number; /** bilans strzelców PO golu (>0 prowadzą) */ bilans: number; karne?: boolean;
}
export interface PlanCieszynki { typ: TypCieszynki; wariant: WariantCieszynki; /** koledzy dobiegają (false — wracają na pozycje) */ koledzy: boolean }

const hasz = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function planCieszynki(k: KontekstCieszynki): PlanCieszynki {
  const h = hasz(k.klucz), war = hasz(k.klucz + "#w") % 3, los = (hasz(k.klucz + "|" + k.minuta) % 100) / 100;
  const firm = (k.firmowa ?? h % 6) as TypCieszynki;
  if (k.karne) return { typ: 0, wariant: "brak", koledzy: true };
  if (k.bilans < 0) return { typ: 6, wariant: "brak", koledzy: false }; // kontaktowy: piłka z siatki, szybko na środek
  if (k.bilans >= 3) return { typ: 0, wariant: "skromnie", koledzy: true };
  if (k.minuta >= 85 && k.bilans === 1) return { typ: los < 0.55 ? 1 : 3, wariant: los < 0.3 ? "samolot" : "brak", koledzy: true }; // zwycięski w końcówce
  if (k.wyjazd && (k.derby ? los < 0.5 : los < 0.15)) return { typ: 0, wariant: "cisza", koledzy: true };
  const wariant: WariantCieszynki = (firm === 1 || firm === 2) && war === 0 ? "samolot" : firm === 0 && war === 2 ? "nazwisko" : "brak";
  return { typ: firm, wariant, koledzy: true };
}
