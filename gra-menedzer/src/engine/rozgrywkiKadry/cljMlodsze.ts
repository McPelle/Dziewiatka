// P107 (2.1.23) — Centralna Liga Juniorów U-17 i U-15 dla całej Polski. Źródło (KROK 0, README): Regulamin rozgrywek
// o Mistrzostwo CLJ U-19, U-17 i U-15 (PZPN, sezon 2024/25 i następne), pkt 3 i 4.
// CLJ U-17 (pkt 3): 32 drużyny w 2 grupach po 16 wg podziału terytorialnego (grupa I: Lubelski, Łódzki, Małopolski,
//   Mazowiecki, Podkarpacki, Podlaski, Świętokrzyski, Warmińsko-Mazurski ZPN; grupa II: Dolnośląski, Kujawsko-Pomorski,
//   Lubuski, Opolski, Pomorski, Śląski, Wielkopolski, Zachodniopomorski ZPN); system dwurundowy (3.2); miejsca 1–12 zostają,
//   4 wchodzą z baraży mistrzów lig wojewódzkich; po sezonie dwumecz o Mistrzostwo Polski U-17 mistrzów grup i dwumecz
//   o 3. miejsce wicemistrzów, gospodarzy pierwszych meczów wyłania losowanie (3.3).
// CLJ U-15 (pkt 4): 56 drużyn w 4 grupach po 14 (A: Łódzki, Mazowiecki, Podlaski, Warmińsko-Mazurski; B: Kujawsko-Pomorski,
//   Pomorski, Wielkopolski, Zachodniopomorski; C: Dolnośląski, Lubuski, Opolski, Śląski; D: Lubelski, Małopolski,
//   Podkarpacki, Świętokrzyski), system dwurundowy (4.1.1), runda finałowa 1/2 i finał mistrzów grup, pary i gospodarze
//   z losowania (4.1.2), miejsca 11–14 spadają (4.1.4), awansują 4 mistrzowie lig wojewódzkich U-14 (4.1.5).
// Model gry (nie z regulaminu): skład startowy — najsilniejsze drużyny juniorskie klubów szczebli 1–4 z województw grupy
// (bez listy z danych; grupa liczy tyle drużyn, ile świat gry ma klubów szczebli 1–4 z jej województw, najwyżej 16/14);
// ligi wojewódzkie spoza regionu gracza nie są rozgrywane, więc za ich mistrzów wchodzą najsilniejsze
// drużyny spoza CLJ z województw grupy; gra nie prowadzi drużyn U-15 — siłę drużyny U-15 liczy się z rocznika U-17 klubu,
// a CLJ U-15 rozgrywa się w tle (tabela i runda finałowa po sezonie). Losowania z ziarna świata — te same w 4 karierach.
import type { StanGry } from "../types";
import { wojKlubu, type Woj } from "../regiony";

export const CLJ_U17 = { nazwa: "Centralna Liga Juniorów U-17", druzyn: 16, utrzymanie: 12, awansuje: 4 } as const;
export const CLJ_U15 = { nazwa: "Centralna Liga Juniorów U-15", druzyn: 14, utrzymanie: 10, awansuje: 4 } as const;
export const GRUPY_U17: { nazwa: string; woj: Woj[] }[] = [
  { nazwa: "grupa I", woj: ["lubelskie", "łódzkie", "małopolskie", "mazowieckie", "podkarpackie", "podlaskie", "świętokrzyskie", "warmińsko-mazurskie"] },
  { nazwa: "grupa II", woj: ["dolnośląskie", "kujawsko-pomorskie", "lubuskie", "opolskie", "pomorskie", "śląskie", "wielkopolskie", "zachodniopomorskie"] },
];
export const GRUPY_U15: { nazwa: string; woj: Woj[] }[] = [
  { nazwa: "grupa A", woj: ["łódzkie", "mazowieckie", "podlaskie", "warmińsko-mazurskie"] },
  { nazwa: "grupa B", woj: ["kujawsko-pomorskie", "pomorskie", "wielkopolskie", "zachodniopomorskie"] },
  { nazwa: "grupa C", woj: ["dolnośląskie", "lubuskie", "opolskie", "śląskie"] },
  { nazwa: "grupa D", woj: ["lubelskie", "małopolskie", "podkarpackie", "świętokrzyskie"] },
];
export const nazwaGrupyU17 = (i: number) => `${CLJ_U17.nazwa} — ${GRUPY_U17[i].nazwa}`;
export const nazwaGrupyU15 = (i: number) => `${CLJ_U15.nazwa} — ${GRUPY_U15[i].nazwa}`;

export interface WierszTla { klubId: string; m: number; pkt: number; bz: number; bs: number }
interface StanGrup { sezon: number; grupy: string[][]; spadli?: string[]; awansowali?: string[];
  tabele?: WierszTla[][]; final?: { mistrz: string; wicemistrz: string; trzeci?: string; opis: string[] } }
const st = (s: StanGry) => s as unknown as { cljU17?: StanGrup; cljU15?: StanGrup };
export const stanCljU17 = (s: StanGry): StanGrup | undefined => st(s).cljU17;
export const stanCljU15 = (s: StanGry): StanGrup | undefined => st(s).cljU15;

const mozeGrac = (s: StanGry, id: string) => { const k = s.kluby[id]; return !!k && !k.rezerwaDla && !k.pozaLiga && !k.wycofany && !k.pozaPiramida; };
const POZIOMY_PULI = 4;
/** Pula grupy: drużyny klubów szczebli 1–4 z województw grupy, od najsilniejszej (remis — id, deterministycznie). */
function pula(s: StanGry, woj: Woj[], sila: (id: string) => number, bez: Set<string>): string[] {
  const W = new Set<string>(woj);
  return s.ligi.slice(0, POZIOMY_PULI).flatMap((l) => l.kluby)
    .filter((id) => !bez.has(id) && mozeGrac(s, id) && W.has(wojKlubu(s.kluby[id]) ?? ""))
    .sort((a, b) => sila(b) - sila(a) || a.localeCompare(b));
}
function zbuduj(s: StanGry, grupyDef: { woj: Woj[] }[], druzyn: number, sila: (id: string) => number, start?: string[][], pierwsze: string[] = [], wyklucz: string[] = []): string[][] {
  const zajete = new Set<string>([...(start ?? []).flat(), ...wyklucz]);
  return grupyDef.map((g, i) => {
    const lista = (start?.[i] ?? []).filter((id) => mozeGrac(s, id));
    const W = new Set<string>(g.woj);
    for (const id of pierwsze) if (lista.length < druzyn && !zajete.has(id) && mozeGrac(s, id) && W.has(wojKlubu(s.kluby[id]) ?? "")) { lista.push(id); zajete.add(id); }
    for (const id of pula(s, g.woj, sila, zajete)) { if (lista.length >= druzyn) break; lista.push(id); zajete.add(id); }
    // świat gry nie ma więcej drużyn z województw grupy: miejsce spadkowicza zajmuje znów spadkowicz (najsilniejsza drużyna
    // ligi wojewódzkiej, której gra nie rozgrywa) — grupa się nie kurczy (nic nie wymyślamy: nowych klubów nie tworzymy)
    for (const id of [...wyklucz].sort((a, b) => sila(b) - sila(a) || a.localeCompare(b))) {
      if (lista.length >= druzyn || lista.includes(id) || !mozeGrac(s, id) || !W.has(wojKlubu(s.kluby[id]) ?? "")) continue;
      if (grupyDef.some((_, j) => j !== i && (start?.[j] ?? []).includes(id))) continue;
      lista.push(id);
    }
    return lista;
  });
}
/** Grupy CLJ U-17 w bieżącym sezonie (ustalane raz na sezon; ta sama lista w każdej karierze). */
export function grupyCljU17(s: StanGry, sila: (id: string) => number): string[][] {
  const x = st(s).cljU17;
  if (x && x.sezon === s.sezon && x.grupy.length) return (x.grupy = zbuduj(s, GRUPY_U17, CLJ_U17.druzyn, sila, x.grupy));
  const grupy = zbuduj(s, GRUPY_U17, CLJ_U17.druzyn, sila);
  st(s).cljU17 = { sezon: s.sezon, grupy };
  return grupy;
}
/** Grupy CLJ U-15 w bieżącym sezonie. */
export function grupyCljU15(s: StanGry, sila: (id: string) => number): string[][] {
  const x = st(s).cljU15;
  if (x && x.sezon === s.sezon && x.grupy.length) return (x.grupy = zbuduj(s, GRUPY_U15, CLJ_U15.druzyn, sila, x.grupy));
  const grupy = zbuduj(s, GRUPY_U15, CLJ_U15.druzyn, sila);
  st(s).cljU15 = { sezon: s.sezon, grupy };
  return grupy;
}
/** Po sezonie: w każdej grupie miejsca do `utrzymanie` zostają, reszta spada; wchodzą zwycięzcy baraży regionu gracza
 *  (`pierwsze`), dalej najsilniejsze drużyny spoza CLJ z województw grupy. `tabele` — kolejność końcowa grup. */
export function nastepneGrupy(s: StanGry, kat: "U17" | "U15", tabele: string[][], pierwsze: string[], sila: (id: string) => number) {
  const def = kat === "U17" ? GRUPY_U17 : GRUPY_U15, f = kat === "U17" ? CLJ_U17 : CLJ_U15;
  const zostaja = tabele.map((t) => t.slice(0, f.utrzymanie).filter((id) => mozeGrac(s, id)));
  const spadli = tabele.flatMap((t) => t.slice(f.utrzymanie));
  const sp = new Set(spadli);
  const grupy = zbuduj(s, def, f.druzyn, sila, zostaja, pierwsze.filter((id) => !sp.has(id)), spadli);
  const z = new Set(zostaja.flat());
  const awansowali = grupy.flat().filter((id) => !z.has(id));
  const stary = kat === "U17" ? st(s).cljU17 : st(s).cljU15;
  const nowy: StanGrup = { sezon: s.sezon, grupy, spadli, awansowali, ...(stary?.tabele ? { tabele: stary.tabele } : {}), ...(stary?.final ? { final: stary.final } : {}) };
  if (kat === "U17") st(s).cljU17 = nowy; else st(s).cljU15 = nowy;
  return { grupy, spadli, awansowali };
}
/** Dwumecz (pkt 3.3, art. 9 ust. 4–5): gospodarz pierwszego meczu z losowania; o zwycięstwie decydują punkty, dalej różnica
 *  bramek w dwumeczu (w dwóch meczach to to samo co suma bramek), dalej dogrywka i rzuty karne (rozstrzygnięcie losem).
 *  `mecz(dom, gosc)` liczy wynik jednego meczu (silnik juniorów). */
export function dwumecz(a: string, b: string, mecz: (d: string, g: string) => { gd: number; gg: number }, los: () => number): { zwyc: string; przeg: string; opis: string } {
  const [g1, g2] = los() < 0.5 ? [a, b] : [b, a];
  const m1 = mecz(g1, g2), m2 = mecz(g2, g1);
  const z1 = m1.gd + m2.gg, z2 = m1.gg + m2.gd;
  const karne = z1 === z2;
  const w1 = karne ? los() < 0.5 : z1 > z2;
  return { zwyc: w1 ? g1 : g2, przeg: w1 ? g2 : g1, opis: `${m1.gd}:${m1.gg}, ${m2.gg}:${m2.gd}${karne ? " (po dogrywce/karnych)" : ""}` };
}
/** Tabela meczów rozegranych w tle (dwie rundy, każdy z każdym). Kolejność: punkty, różnica, bramki, id. */
export function sezonWTle(kluby: string[], mecz: (d: string, g: string) => { gd: number; gg: number }): WierszTla[] {
  const t = new Map(kluby.map((id) => [id, { klubId: id, m: 0, pkt: 0, bz: 0, bs: 0 }]));
  for (const d of kluby) for (const g of kluby) {
    if (d === g) continue;
    const w = mecz(d, g); const A = t.get(d)!, B = t.get(g)!;
    A.m++; B.m++; A.bz += w.gd; A.bs += w.gg; B.bz += w.gg; B.bs += w.gd;
    if (w.gd > w.gg) A.pkt += 3; else if (w.gd < w.gg) B.pkt += 3; else { A.pkt++; B.pkt++; }
  }
  return [...t.values()].sort((x, y) => y.pkt - x.pkt || (y.bz - y.bs) - (x.bz - x.bs) || y.bz - x.bz || x.klubId.localeCompare(y.klubId));
}
/** Zapis tabel i rozstrzygnięć finałowych minionego sezonu (do pokazania w UI i kronice). */
export function zapiszFinal(s: StanGry, kat: "U17" | "U15", tabele: WierszTla[][] | undefined, final: StanGrup["final"]) {
  const x = kat === "U17" ? st(s).cljU17 : st(s).cljU15; if (!x) return;
  if (tabele) x.tabele = tabele;
  x.final = final;
}
/** Finał CLJ U-15 (art. 9 ust. 5.1): jeden mecz, przy remisie dogrywka 2×10 min i rzuty karne (rozstrzygnięcie losem). */
export function jedenMecz(a: string, b: string, mecz: (d: string, g: string) => { gd: number; gg: number }, los: () => number): { zwyc: string; przeg: string; opis: string } {
  const [d, g] = los() < 0.5 ? [a, b] : [b, a];
  const m = mecz(d, g); const remis = m.gd === m.gg; const wd = remis ? los() < 0.5 : m.gd > m.gg;
  return { zwyc: wd ? d : g, przeg: wd ? g : d, opis: `${m.gd}:${m.gg}${remis ? " (po dogrywce/karnych)" : ""}` };
}
