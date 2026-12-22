// P102 (2.1.22) — Centralna Liga Juniorów U-19 dla całej Polski. Regulamin rozgrywek o Mistrzostwo CLJ U-19, U-17 i U-15
// (PZPN, sezon 2024/25 i następne) pkt 2: 16 drużyn w jednej grupie, system dwurundowy (pkt 2.4); w CLJ zostają drużyny
// z miejsc 1–12 (pkt 2 a), miejsca 13–16 spadają (pkt 2.1), awansują 4 mistrzowie grup Ligi Makroregionalnej U-19 (pkt 2 b);
// za mistrza, którego klub już gra w CLJ albo rezygnuje, wchodzi kolejna drużyna tabeli tej grupy (pkt 2.2–2.3).
// W grze: liga jest jedną z lig juniorów (s.juniorRozgrywki.ligi) — gra w niej każdy klub, także klub gracza, gdy się
// zakwalifikuje; mecze liczy ten sam silnik juniorów co pozostałe ligi (ligaJuniorow.ts → grajMeczJun). Ligi
// makroregionalne poza regionem gracza nie są rozgrywane, więc ich mistrzów zastępuje najsilniejsza drużyna U-19 spoza CLJ
// (model gry). Skład startowy: 16 najsilniejszych drużyn U-19 klubów Ekstraklasy i 1. Ligi (model gry — bez listy z danych).
import type { StanGry } from "../types";

export const CLJ_U19 = { nazwa: "Centralna Liga Juniorów U-19", druzyn: 16, utrzymanie: 12, awansuje: 4 } as const;
interface StanClj { sezon: number; kluby: string[]; spadli?: string[]; awansowali?: string[] }
const st = (s: StanGry) => s as unknown as { cljKrajowa?: StanClj };
export const stanCljKrajowej = (s: StanGry): StanClj | undefined => st(s).cljKrajowa;

const mozeGrac = (s: StanGry, id: string) => { const k = s.kluby[id]; return !!k && !k.rezerwaDla && !k.pozaLiga && !k.wycofany && !k.pozaPiramida; };

/** Uczestnicy CLJ U-19 w bieżącym sezonie (ustalani raz na sezon; ta sama lista w każdej karierze). */
export function uczestnicyCljKrajowej(s: StanGry, sila: (id: string) => number): string[] {
  const x = st(s).cljKrajowa;
  if (x && x.sezon === s.sezon && x.kluby.length) { x.kluby = x.kluby.filter((id) => mozeGrac(s, id)); uzupelnij(s, x.kluby, sila); return x.kluby; }
  const kluby: string[] = []; uzupelnij(s, kluby, sila, 2);
  st(s).cljKrajowa = { sezon: s.sezon, kluby };
  return kluby;
}
/** Dopełnia listę do 16 najsilniejszymi drużynami U-19 spoza CLJ (start: kluby szczebla ≤ 2; awanse: ≤ 3). */
function uzupelnij(s: StanGry, kluby: string[], sila: (id: string) => number, maxPoziom = 3) {
  if (kluby.length >= CLJ_U19.druzyn) return;
  const jest = new Set(kluby);
  const kand = s.ligi.slice(0, maxPoziom).flatMap((l) => l.kluby).filter((id) => !jest.has(id) && mozeGrac(s, id))
    .sort((a, b) => sila(b) - sila(a) || a.localeCompare(b));
  for (const id of kand) { if (kluby.length >= CLJ_U19.druzyn) break; kluby.push(id); }
}
/** Po sezonie (tabela końcowa, od 1. miejsca): 1–12 zostają, 13–16 spadają, wchodzą 4 drużyny z awansu.
 *  `pierwszenstwo` — kluby regionu gracza z prawem gry w CLJ (wygrany baraż mistrza ligi makroregionalnej). */
export function nastepnySkladClj(s: StanGry, tabela: string[], pierwszenstwo: string[], sila: (id: string) => number): { zostaja: string[]; spadli: string[]; awansowali: string[] } {
  const zostaja = tabela.slice(0, CLJ_U19.utrzymanie).filter((id) => mozeGrac(s, id));
  const spadli = tabela.slice(CLJ_U19.utrzymanie);
  const lista = [...zostaja];
  for (const id of pierwszenstwo) if (lista.length < CLJ_U19.druzyn && !lista.includes(id) && !spadli.includes(id) && mozeGrac(s, id)) lista.push(id);
  const bezSpadlych = (x: string) => !spadli.includes(x);
  const kand = s.ligi.slice(0, 3).flatMap((l) => l.kluby).filter((id) => !lista.includes(id) && bezSpadlych(id) && mozeGrac(s, id)).sort((a, b) => sila(b) - sila(a) || a.localeCompare(b));
  for (const id of kand) { if (lista.length >= CLJ_U19.druzyn) break; lista.push(id); }
  st(s).cljKrajowa = { sezon: s.sezon, kluby: lista, spadli, awansowali: lista.slice(zostaja.length) };
  return { zostaja, spadli, awansowali: lista.slice(zostaja.length) };
}
