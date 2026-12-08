// Motyw kraju-gospodarza w logo edycji turnieju: barwy flagi (barwyFlag.ts, wygenerowane z flag gry) i symbol kojarzony z flagą
// albo krajobrazem (słońce, gwiazda, półksiężyc, krzyż skandynawski, liść, orzeł, góry, fala, dysk). Kraj spoza list — symbol
// wg konfederacji. Wszystko deterministyczne (bez losowania).
import { BARWY_FLAG } from "./barwyFlag";

export type Motyw = "slonce" | "gwiazda" | "ksiezyc" | "krzyz" | "lisc" | "orzel" | "gory" | "fala" | "dysk" | "korona";
const L = (s: string) => s.split(" ");
const MOTYWY: [Motyw, string[]][] = [
  ["slonce", L("ARG URU KAZ KGZ NAM PHI RWA MWI KIR ECU MKD TJK TPE NIG ATG")],
  ["ksiezyc", L("TUR TUN ALG LBY PAK MAS SIN AZE MDV UZB TKM MTN COM BRU")],
  ["krzyz", L("DEN NOR SWE FIN ISL FRO SUI ENG GEO TGA DOM GRE NIR")],
  ["lisc", L("CAN LIB")],
  ["dysk", L("JPN BAN PLW KOR LAO")],
  ["orzel", L("POL GER ALB AUT SRB MEX EGY MNE IRQ SYR PLE ZAM ZIM ECU")],
  ["gory", L("AND NEP BOL PER BHU LES ARM KOS SVK SVN AFG")],
  ["korona", L("ESP BEL NED LUX LIE MON KSA QAT UAE BHR KUW OMA JOR MAR ESW SWZ THA CAM")],
  ["fala", L("JAM BAH TRI BRB CUW ARU CAY BER VGB VIR LCA VIN GRN SKN DMA MTQ GLP SMA SMN BOE AIA MSR TCA HAI PUR CPV STP MRI SEY FIJ SAM ASA COK TAH SOL VAN NCL PNG NZL AUS MLT CYP IRL SCO WAL")],
];
const MAPA: Record<string, Motyw> = {};
for (const [m, kody] of MOTYWY) for (const k of kody) MAPA[k] ??= m;

export function motywKraju(kod: string, konf?: string): Motyw {
  return MAPA[kod] ?? (konf === "OFC" ? "fala" : konf === "CAF" || konf === "CONMEBOL" ? "slonce" : "gwiazda");
}

const hex = (c: string) => { const x = c.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((z) => z + z).join("") : x.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function jasnosc(c: string): number { const [r, g, b] = hex(c); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
export function kontrast(a: string, b: string): number { const x = jasnosc(a), y = jasnosc(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
const odleglosc = (a: string, b: string) => { const p = hex(a), q = hex(b); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };

/** Barwy gospodarzy: kolory flag (bez prawie identycznych), najwyżej `max`; brak danych — barwy zapasowe. */
export function barwyGospodarzy(gosp: string[] | undefined, zapas: string[], max = 5): string[] {
  const out: string[] = [];
  for (const k of gosp ?? []) for (const c of BARWY_FLAG[k] ?? []) if (!out.some((o) => odleglosc(o, c) < 70)) out.push(c);
  const w = out.length ? out : [...zapas];
  // co najmniej dwie barwy (flaga jednobarwna z godłem — dodaj biel albo czerń, zależnie od jasności)
  if (w.length === 1) w.push(jasnosc(w[0]) > 0.4 ? "#111111" : "#ffffff");
  return w.slice(0, max);
}
/** Barwa z listy najlepiej kontrastująca z tłem. */
export function najkontrastowsza(lista: string[], tlo: string): string {
  return lista.reduce((a, b) => (kontrast(b, tlo) > kontrast(a, tlo) ? b : a), lista[0] ?? "#ffffff");
}
