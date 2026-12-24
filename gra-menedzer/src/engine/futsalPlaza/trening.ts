// H41 (sesja 3) — trening w drużynie futsalu i piłki plażowej (ten sam kod w 4 karierach). Los: losFP "treningFP".
// MODEL GRY (README): brak regulacji — model oparty na tej samej literaturze co rozwój z meczów (Travassos i in. 2018 — futsal w szkoleniu
// piłkarzy: przyjęcie, decyzje, gra na małej przestrzeni; Lejeune i in. 1998 — koszt biegu w piasku: siła, wytrzymałość, równowaga).
// Futsal: 2 treningi tygodniowo (wtorek, czwartek) w trakcie rozgrywek ligi drużyny; plaża: 3 (poniedziałek, środa, piątek) od czerwca do
// sierpnia. Program wybiera gracz (w karierze zawodnika — postać, u menedżera — zawodnik sam) albo AI (najsłabsza cecha programu).
// Przyrost — wspólny limit sezonu z meczami (LIMIT_SEZON), ¼ przyrostu meczu; zmęczenie niewielkie; przed meczem 11-osobowym trening odpuszczany.
import type { StanGry, Zawodnik } from "../types";
import { um, type KluczUm } from "../umiejetnosci";
import { fokusDotyczy, rozwinCel } from "../generatorTreningu/katalogUm";
import { dataB, decydujeGracz } from "../smaczkiB/stan";
import { losFP, osobaFP } from "./stan";
import { LIMIT_SEZON } from "./rozwoj";
import { sezonDaty } from "./zgoda";
import type { Dyscyplina, OsobaFP } from "./typy";

export const PROGRAMY: Record<Dyscyplina, { kod: string; nazwa: string; cechy: KluczUm[] }[]> = {
  futsal: [
    { kod: "mala", nazwa: "gra na małej przestrzeni", cechy: ["przyj", "opan", "dec"] },
    { kod: "technika", nazwa: "technika podeszwą i drybling", cechy: ["tech", "dryb", "przyj"] },
    { kod: "przewaga", nazwa: "gra w przewadze i osłabieniu (lotny bramkarz)", cechy: ["dec", "podK", "opan"] },
    { kod: "szybkosc", nazwa: "zwinność i szybkość na parkiecie", cechy: ["zwin", "przysp"] },
  ],
  plaza: [
    { kod: "powietrze", nazwa: "gra w powietrzu i przewrotki", cechy: ["tech", "wyk"] },
    { kod: "sila", nazwa: "siła i równowaga w piasku", cechy: ["sila", "rown"] },
    { kod: "skok", nazwa: "skoczność i gra głową", cechy: ["skocz", "glow"] },
    { kod: "wytrz", nazwa: "wytrzymałość na piasku", cechy: ["wytrz"] },
  ],
};
export const DNI_TRENINGU: Record<Dyscyplina, number[]> = { futsal: [2, 4], plaza: [1, 3, 5] };
const programOsoby = (o: OsobaFP) => (o as OsobaFP & { program?: Partial<Record<Dyscyplina, string>> }).program;
export function wybierzProgram(s: StanGry, zid: string, d: Dyscyplina, kod: string): string {
  const p = PROGRAMY[d].find((x) => x.kod === kod); if (!p) return "Nie ma takiego programu.";
  const o = osobaFP(s, zid) as OsobaFP & { program?: Partial<Record<Dyscyplina, string>> }; (o.program ??= {})[d] = kod; return `Program treningowy: ${p.nazwa}.`;
}
/** Trening dnia (wołany z dnia gry dla osób grających w drużynie). Zwraca zmienione cechy. */
export function treningDnia(s: StanGry, z: Zawodnik, o: OsobaFP, d: Dyscyplina, mecz11Jutro: boolean): KluczUm[] {
  const u = o.udzial[d]; if (!u || z.uraz) return [];
  const dt = dataB(s); if (!DNI_TRENINGU[d].includes(dt.getDay())) return [];
  if (d === "plaza" && (dt.getMonth() < 5 || dt.getMonth() > 7)) return [];
  if (mecz11Jutro || (z.kondycja ?? 100) < 45) return [];
  const sez = sezonDaty(dt); if (o.boostSezon !== sez) { o.boostSezon = sez; o.boost = {}; }
  const suma = Object.values(o.boost).reduce((a, b) => a + b, 0); if (suma >= LIMIT_SEZON) return [];
  const wyb = programOsoby(o)?.[d];
  const P = PROGRAMY[d].find((x) => x.kod === wyb) ?? (decydujeGracz(s, z.id) ? PROGRAMY[d][0] : [...PROGRAMY[d]].sort((a, b) => Math.min(...a.cechy.map((k) => um(z, k))) - Math.min(...b.cechy.map((k) => um(z, k))))[0]);
  const r = losFP(s, "treningFP", z.id, d, dt.toISOString().slice(0, 10));
  const wiekF = z.wiek <= 21 ? 1.4 : z.wiek <= 26 ? 1 : z.wiek <= 31 ? 0.7 : 0.45;
  // 2.1.20 (wspólny kod 11 × 11, audyt sesji 5): cel z programu tylko, gdy dotyczy zawodnika (fokusDotyczy — bramkarz bez celów technicznych
  // z pola), rozwój przez rozwinCel (wagi pozycji, cechy ukryte, pułap potencjału) — ta sama jednostka co trening w piłce 11-osobowej
  const cele = P.cechy.filter((c) => fokusDotyczy(z, c)); const k = r.wybierz(cele.length ? cele : P.cechy); const dd = Math.min(LIMIT_SEZON - suma, 0.0225 * wiekF);
  const zm = rozwinCel(z, k, dd); o.boost[k] = Math.round(((o.boost[k] ?? 0) + Math.max(0, zm || dd)) * 100) / 100;
  z.kondycja = Math.max(0, (z.kondycja ?? 100) - (d === "plaza" ? 3 : 2));
  return [k];
}
export const programDoUI = (o: OsobaFP | undefined, d: Dyscyplina) => ({ wybrany: (o ? programOsoby(o)?.[d] : undefined), programy: PROGRAMY[d], dni: DNI_TRENINGU[d] });
