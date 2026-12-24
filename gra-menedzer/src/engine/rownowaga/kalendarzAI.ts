// ŁATKA 1.10 (równowaga): kalendarz klubu AI — te same automatyczne bodźce morale, które klub gracza dostaje bez żadnej decyzji.
//
// Pomiar (scripts/asystent-auto/zrodlaMorale.ts — przechwycenie każdej zmiany morale/formy zawodników ligi gracza, Ekstraklasa,
// Górnik, ziarna 2026 i 42): po łatce 1.5 kluby AI miały już mecz, trening i szatnię jak gracz, ale klub gracza (bot AUTO)
// dostawał jeszcze na zawodnika w sezonie: okres przygotowawczy +8…+11 (urlop +0,3/dzień, dni wolne +0,2, dzień medialny +1,
// prezentacja +1,5 — okres.ts, generatorOkresuPrzygotowawczego/gra.ts), chemię sztabu +11…+12 (generatorSztabu/zycieRozbudowa.ts:
// do +0,6 tygodniowo, rośnie ze stażem sztabu przy trenerze), atmosferę meczów +4…+6 (derby u siebie +2 XI, zgoda kibiców +2
// kadrze, wieczorna transmisja +1 XI — sezon.ts) i opłatek +2,5…+2,7 (wydarzeniaKlubu.ts: +4 kadrze). Efekt: drużyna gracza
// wchodziła w 1. kolejkę z morale 75 przy 69 u AI i trzymała tę przewagę pod sufitem 100 (morale 86,5 vs 83,6 średnio,
// przewaga efektywnej siły 1,37%).
// Teraz klub AI przeżywa ten sam kalendarz: przygotowania wg własnego planu (ai.ts: urlop, rytm tygodnia szczebla, obóz),
// chemię własnego sztabu (rośnie ze stażem jak u gracza, mocniej w klubach zawodowych z pełnym sztabem), atmosferę meczów
// (derby, zgody, wieczorne transmisje u siebie — te same progi i szanse) i opłatek na koniec rundy jesiennej.
// Bez wiadomości i kosztów (tło). Decyzje gracza (rozmowy, konferencje, obozy, premie, wydarzenia) nadal dają przewagę.
// Po (n33, 4 ziarna): przewaga efektywnej siły 1,37% → 0,27% (vs kadry o podobnej sile −0,19%), morale 86,2 vs 88,8 u AI,
// gole lig w ±5% (scripts/lowca-bledow/README.md, łatka 1.10).
import { polowaLigi } from "../kalendarz";
import { dzienTygodnia, faza } from "../generatorOkresuPrzygotowawczego/fazy";
import { iso, plusDni, zIso } from "../generatorOkresuPrzygotowawczego/los";
import type { PlanAI } from "../generatorOkresuPrzygotowawczego/typy";
import type { Klub, StanGry, Zawodnik } from "../types";

const kadraKlubu = (s: StanGry, k: Klub): Zawodnik[] => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z);
const dodaj = (z: Zawodnik, d: number) => { z.morale = Math.max(0, Math.min(100, (z.morale ?? 68) + d)); };
const hasz = (t: string) => { let h = 0; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h; };

/** Chemia sztabu klubu AI (0–100) — odpowiednik chemiaSztabu gracza (relacje sztab–trener rosną ze stażem; kluby zawodowe
 *  z pełnym sztabem zgrywają się mocniej). Zmierzone u gracza bez decyzji: Ekstraklasa 69 → 89 w ciągu sezonu, II liga ~57,
 *  okręgówka 62 → 50. Każdy klub AI ma własny odchył (±6) — lepiej i gorzej zgrane sztaby. */
export function chemiaSztabuAI(s: StanGry, k: Klub): number {
  const n = Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30);
  const postep = Math.min(1, Math.max(0, s.kolejka) / n);
  const baza = k.poziom <= 2 ? 68 + 20 * postep : k.poziom <= 4 ? 58 + 4 * postep : 58 - 6 * postep;
  const odchyl = ((hasz(`${k.id}|${s.sezon}`) % 1300) / 100) - 6.5;
  return Math.max(0, Math.min(100, baza + odchyl));
}
/** Tygodniowa zmiana morale szatni z chemii sztabu (wzór generatorSztabu/wplyw.ts: (chemia − 50) / 50 × 0,6). */
export const moraleChemiiAI = (s: StanGry, k: Klub) => Math.max(-1, Math.min(1, (chemiaSztabuAI(s, k) - 50) / 50)) * 0.6;

/** Tydzień klubu AI (raz na kolejkę ligową): chemia sztabu + opłatek klubowy po ostatniej kolejce jesieni. */
export function kalendarzTygodniaAI(s: StanGry, k: Klub): void {
  const kadra = kadraKlubu(s, k);
  const m = moraleChemiiAI(s, k);
  if (m) for (const z of kadra) dodaj(z, m);
  const n = s.ligi[k.poziom - 1]?.terminarz.length ?? 0;
  const pol = polowaLigi(s, k.poziom, n);
  // opłatek (wydarzeniaKlubu.ts: ostatnia kolejka jesieni, +4 całej kadrze) — kolejka liczona od 0, jak w sezon.ts
  if (n && s.kolejka === pol - 1) for (const z of kadra) dodaj(z, 4);
}

/** Atmosfera meczu klubów AI — te same progi co u gracza (sezon.ts): derby u siebie +2 jedenastce, zgoda kibiców +2 całej
 *  kadrze, wieczorna transmisja (klub z oświetleniem do IV ligi, 22% meczów, derby 60%) +1 jedenastce gospodarzy. */
export function atmosferaMeczuAI(s: StanGry, dom: string, gosc: string, skladDom: readonly string[], o: { derby: boolean; przyjazn: boolean; widzowie: number; los: () => number }): void {
  const kd = s.kluby[dom], kg = s.kluby[gosc];
  if (!kd || !kg) return;
  const ai = (id: string) => id !== s.mojKlub;
  const xi = (ids: readonly string[], d: number) => { for (const id of ids) { const z = s.zawodnicy[id]; if (z) dodaj(z, d); } };
  if (o.widzowie > 0 && ai(dom)) {
    const swiatla = (kd.oswietlenie ?? kd.poziom <= 3) && kd.poziom <= 4;
    if (swiatla && o.los() < (o.derby ? 0.6 : 0.22)) xi(skladDom, 1);
    if (o.derby) xi(skladDom, 2);
  }
  if (o.przyjazn) for (const k of [kd, kg]) if (ai(k.id)) for (const z of kadraKlubu(s, k)) dodaj(z, 2);
}

/** Okres przygotowawczy klubu AI wg jego planu (ai.ts) — jak u gracza: urlop +0,3/dzień, dzień wolny lub regeneracja poza
 *  obozem +0,2, dzień medialny +1 (do II ligi), prezentacja drużyny latem +1,5 (do III ligi); chemia sztabu za tygodnie
 *  przygotowań. Wołane raz, na start rundy (efektPrzygotowanAI). */
export function moralePrzygotowanAI(s: StanGry, k: Klub, p: PlanAI): void {
  // urlop liczy się tylko, jeśli był w grze: w pierwszym sezonie kariera startuje po urlopie (okres gracza ma 0 dni urlopu)
  const urlop = (s.okres?.dniUrlopu ?? p.urlop) > 0 ? p.urlop : 0;
  let d = urlop * 0.3;
  const prz0 = plusDni(zIso(p.start), p.urlop);
  const oboz = p.oboz ? { od: p.oboz.od, do: iso(plusDni(zIso(p.oboz.od), p.oboz.dni)) } : undefined;
  const sparingi = new Set(p.sparingi.map((x) => x.data));
  for (let i = 0; i < p.przygotowania; i++) {
    const data = plusDni(prz0, i); const t = iso(data);
    if (sparingi.has(t)) continue;
    const naObozie = !!oboz && t >= oboz.od && t < oboz.do;
    if (naObozie) continue; // u gracza dni obozu idą torem obozu (bez +0,2)
    const typ = dzienTygodnia(k.poziom, (data.getDay() + 6) % 7, false, faza(i, p.przygotowania));
    if (typ === "wolne" || typ === "regeneracja") d += 0.2;
  }
  if (k.poziom <= 3) d += 1;
  if (p.rodzaj === "lato" && k.poziom <= 4) d += 1.5;
  d += moraleChemiiAI(s, k) * (p.przygotowania / 7);
  for (const z of kadraKlubu(s, k)) if (z.kontuzja === 0) dodaj(z, d);
}
