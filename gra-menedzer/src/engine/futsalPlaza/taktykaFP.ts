// Sesja 6 (2.1.20) — podstawowa taktyka hali i plaży: ten sam układ co w piłce 11-osobowej (asystent AUTO albo wybór ręczny),
// inne dane. Wybór czyta silnik ligi hali (futsalPlaza/dzien.ts → symulujMecz, istniejący hak bonusA/bonusB) i mecz 3D
// (aiZawodnika3d/hala.ts SYSTEMY_HALI — te same nazwy systemów).
// Źródła opcji: FIFA Futsal Coaching Manual (rozdz. 11.3.1: systemy 3-1, 4-0, 2-2, 1-3; diament 1-2-1 = 3-1 z pivotem),
// Futsal Laws of the Game 2025/26 (Przepis 3: 5 zawodników, do 9 rezerwowych, zmiany lotne bez limitu; bramkarz może grać
// w polu — „lotny bramkarz”), Beach Soccer Laws of the Game 2024/25 (BSWW/FIFA, Przepis 3: 5 zawodników, do 7 rezerwowych,
// zmiany lotne bez limitu). Dane o lotnym bramkarzu: FIFA TSG Futsal World Cup 2024 (4,2% akcji 5 na 4 kończy się golem,
// 6,5% golem straconym — aiZawodnika3d/hala.ts uzyjLotnegoBramkarza).
// MODEL GRY: skutki wyborów (punkty siły w symulacji), reguła wyboru asystenta. Wybór asystenta daje 0 — wyniki bez zmian;
// wybór ręczny dobrze dopasowany do rywala daje do +1,5 pkt, źle — do −3 pkt (exp(Δ/45) w symulujMecz ≈ 2% goli na punkt).
import type { StanGry } from "../types";
import { stanFP } from "./stan";

export type DyscFP = "futsal" | "plaza";
export type NastawienieFP = "obronne" | "zrownowazone" | "ofensywne";
export type PressingFP = "niski" | "sredni" | "wysoki";
export type LotnyFP = "nie" | "auto" | "czesto";
export interface TaktykaFP { auto: boolean; system: string; nastawienie: NastawienieFP; pressing: PressingFP; lotny: LotnyFP }

export const SYSTEMY_FP: Record<DyscFP, [string, string][]> = {
  futsal: [["3-1", "3-1 (z pivotem)"], ["4-0", "4-0 (bez pivota)"], ["2-2", "2-2 (kwadrat)"], ["1-2-1", "1-2-1 (diament)"]],
  plaza: [["1-2-1", "1-2-1"], ["2-1-1", "2-1-1"], ["1-1-2", "1-1-2"]],
};
/** Krótki opis systemu do ekranu (FIFA Futsal Coaching Manual 11.3.1; plaża — opis ustawienia, MODEL). */
export const OPIS_SYSTEMU: Record<string, string> = {
  "3-1": "trzech z tyłu i pivot pod bramką rywala — gra tyłem do bramki, zgrania",
  "4-0": "czterech w jednej linii, rotacje i wolne miejsce za obroną — dla ruchliwych, technicznych",
  "2-2": "dwóch z tyłu, dwóch z przodu — prosty, ale łatwy do rozbicia (rzadko w czołówce)",
  "1-2-1": "obrońca, dwóch skrzydłowych, napastnik — podstawowy układ",
  "2-1-1": "dwóch z tyłu, jeden w środku, napastnik — bezpieczniej przy silniejszym rywalu",
  "1-1-2": "jeden z tyłu, dwóch napastników — więcej strzałów, mniej asekuracji",
};

const domyslna = (d: DyscFP): TaktykaFP => ({ auto: true, system: d === "futsal" ? "3-1" : "1-2-1", nastawienie: "zrownowazone", pressing: "sredni", lotny: "auto" });
const magazyn = (s: StanGry): Record<string, TaktykaFP> => ((stanFP(s) as { taktyki?: Record<string, TaktykaFP> }).taktyki ??= {});
const klucz = (d: DyscFP, druzyna: string) => `${d}|${druzyna}`;

/** Taktyka drużyny (odczyt bez zapisu do stanu). */
export function taktykaFP(s: StanGry, d: DyscFP, druzyna: string): TaktykaFP {
  return (stanFP(s) as { taktyki?: Record<string, TaktykaFP> }).taktyki?.[klucz(d, druzyna)] ?? domyslna(d);
}
export function ustawTaktykeFP(s: StanGry, d: DyscFP, druzyna: string, zmiana: Partial<TaktykaFP>): TaktykaFP {
  const m = magazyn(s); const t = { ...taktykaFP(s, d, druzyna), ...zmiana }; m[klucz(d, druzyna)] = t; return t;
}

/** Wybór asystenta przed meczem: nastawienie i pressing z różnicy sił (punkty siły drużyn ligi), system podstawowy
 *  (bez danych o pivocie w składzie drużyny — systemHaliAuto w 3D dobiera go po zawodnikach), lotny bramkarz wg reguły trenera. MODEL. */
export function autoTaktykaFP(d: DyscFP, roznica: number): Omit<TaktykaFP, "auto"> {
  const nastawienie: NastawienieFP = roznica <= -6 ? "obronne" : roznica >= 6 ? "ofensywne" : "zrownowazone";
  const pressing: PressingFP = roznica <= -6 ? "niski" : roznica >= 6 ? "wysoki" : "sredni";
  return { system: domyslna(d).system, nastawienie, pressing, lotny: "auto" };
}

const KROK_N: Record<NastawienieFP, number> = { obronne: 0, zrownowazone: 1, ofensywne: 2 };
const KROK_P: Record<PressingFP, number> = { niski: 0, sredni: 1, wysoki: 2 };
/** Skutek wyboru w punktach siły (dodatek do bonusu drużyny w symulujMecz). Asystent = 0 (wszystkie drużyny AI i gracz w AUTO —
 *  wyniki lig bez zmian). Ręcznie, symetrycznie jak dopasowanie do rywala w 11-osobowej: nastawienie trafione w siłę rywala +1,
 *  każdy krok obok −1; pressing (futsal) +0,5 / −0,5 za krok; system spoza podstawowego −0,5 (2-2: −1) — drużyna gra nim rzadziej;
 *  lotny bramkarz „często” −0,5 (w 5 na 4 więcej goli traconych niż strzelonych, FIFA TSG 2024). Wynik w granicach −3…+1,5. MODEL. */
export function efektTaktykiFP(t: TaktykaFP, d: DyscFP, roznica: number): number {
  if (t.auto) return 0;
  const a = autoTaktykaFP(d, roznica);
  const kn = Math.abs(KROK_N[t.nastawienie] - KROK_N[a.nastawienie]);
  let e = kn === 0 ? 1 : -kn;
  if (d === "futsal") { const kp = Math.abs(KROK_P[t.pressing] - KROK_P[a.pressing]); e += kp === 0 ? 0.5 : -0.5 * kp; }
  if (t.system !== a.system && t.system !== (d === "futsal" ? "1-2-1" : "")) e -= t.system === "2-2" ? 1 : 0.5; // futsal: diament 1-2-1 = 3-1
  if (d === "futsal" && t.lotny === "czesto") e -= 0.5;
  return Math.max(-3, Math.min(1.5, e));
}

/** Przepisy do ekranu: skład i zmiany (Futsal LotG 2025/26 P3, Beach Soccer LotG 2024/25 P3). */
export function przepisyTaktykiFP(d: DyscFP, protokol: { naBoisku: number; rezerwowiMax: number }): string {
  return `${protokol.naBoisku} zawodników na boisku (z bramkarzem), do ${protokol.rezerwowiMax} rezerwowych; zmiany lotne bez limitu, w strefie zmian — ${d === "futsal" ? "Przepisy gry w futsal FIFA 2025/26, Przepis 3" : "Przepisy gry w beach soccer FIFA/BSWW 2024/25, Przepis 3"}.`;
}

/** Najbliższy mecz drużyny w lidze tej dyscypliny: rywal i różnica sił (do pokazania wyboru asystenta na ekranie). */
export function najblizszyRywalFP(s: StanGry, d: DyscFP, druzyna: string): { rywal: string; roznica: number } | null {
  const ligi = Object.values(stanFP(s).ligi).filter((L) => L.dysc === d).sort((a, b) => b.sezon - a.sezon);
  for (const L of ligi) {
    const i = L.druzyny.findIndex((x) => x.nazwa === druzyna); if (i < 0) continue;
    for (let k = 0; k < L.terminarz.length; k++) {
      if (L.wyniki[k]) continue;
      const p = L.terminarz[k].find(([a, b]) => a === i || b === i); if (!p) continue;
      const r = p[0] === i ? p[1] : p[0];
      return { rywal: L.druzyny[r].nazwa, roznica: L.druzyny[i].sila - L.druzyny[r].sila };
    }
  }
  return null;
}
