// Smaczki B (2.0.6) — dzień: JEDNA funkcja wołana z silnika dnia (engine/dzien.ts) w obu trybach. Dla każdej śledzonej
// osoby (postać gracza / kadra i akademia klubu gracza) te same reguły punktów 16–30 w stałej kolejności.
import type { StanGry, Zawodnik } from "../types";
import { dataB, isoB, osobaB, osobyB, stanB } from "./stan";
import { kalendarzDnia } from "./kalendarz";
import { obozDnia } from "./oboz";
import { testyDnia } from "./testy";
import { trenerDnia } from "./trener";
import { kursDnia } from "./kursy";
import { podatkiDnia } from "./podatki";
import { kadryWojDnia } from "./kadryWoj";
import { dyscyplinaDnia } from "./dyscyplina";
import { wyjazdyDnia } from "./wyjazdy";
import { boiskoDnia } from "./boisko";
import { sponsorzyLokalniDnia } from "./sponsorzy";
import { szatniaDnia, kasaDnia } from "./szatnia";
import { po35Dnia } from "./po35";
import { rytualyPoMeczu } from "./rytualy";
import type { OsobaB } from "./typy";

type Krok = (s: StanGry, z: Zawodnik, o: OsobaB) => void;
export const KROKI_B: [string, Krok][] = [
  ["kalendarz", kalendarzDnia], ["oboz", obozDnia], ["testy", testyDnia], ["trener", trenerDnia], ["kurs", kursDnia],
  ["podatki", podatkiDnia], ["kadryWoj", kadryWojDnia], ["dyscyplina", dyscyplinaDnia], ["wyjazdy", wyjazdyDnia],
  ["boisko", boiskoDnia], ["sponsorzy", sponsorzyLokalniDnia], ["szatnia", szatniaDnia], ["po35", po35Dnia], ["rytualy", rytualyDnia],
];

/** Ostatni wynik klubu w lidze (z perspektywy klubu). */
function ostatniWynik(s: StanGry, klubId: string): "W" | "R" | "P" | null {
  const k = s.kluby[klubId]; const liga = k ? s.ligi[k.poziom - 1] : undefined; if (!liga) return null;
  for (let r = Math.min(s.kolejka, liga.wyniki.length - 1); r >= 0; r--) {
    const w = liga.wyniki[r]?.find((x) => x.dom === klubId || x.gosc === klubId);
    if (w) { const [a, b] = w.dom === klubId ? [w.gd, w.gg] : [w.gg, w.gd]; return a > b ? "W" : a < b ? "P" : "R"; }
  }
  return null;
}
function rytualyDnia(s: StanGry, z: Zawodnik, o: OsobaB) {
  const mk = z.meczeKariera ?? z.mecze ?? 0;
  if (o.mk == null) { o.mk = mk; return; }
  if (mk <= o.mk) { if (mk < o.mk) o.mk = mk; return; }
  o.mk = mk;
  const w = z.klubId ? ostatniWynik(s, z.klubId) : null;
  const nocleg = !!o.wyjazdy[0]?.nocleg; // ostatni wyjazd z noclegiem w hotelu
  rytualyPoMeczu(s, z, o, w ?? "R", 0, nocleg);
}

/** Tryb ścisły (testery): błąd kroku przerywa dzień zamiast być połykanym. */
const scisly = () => !!(globalThis as { __smaczkiScisle?: boolean }).__smaczkiScisle;

export function smaczkiBDnia(s: StanGry): void {
  const ids = osobyB(s); if (!ids.length) return;
  const st = stanB(s); const dzis = isoB(dataB(s));
  if (st.ostatniDzien === dzis) return; // ten sam dzień kalendarza (koniec sezonu: data stoi) — bez powtórek
  st.ostatniDzien = dzis;
  // 5.2 (sesja 2): porządek w zapisie — wpisy osób, których nie ma już w świecie gry (koniec kariery, odejście ze świata), rosły
  // bez końca (dziennik, wyjazdy, testy…). Zostaje zawodnik kariery (licencje i wybory po karierze — koniecKariery/poKarierze)
  // i każdy, kto jest w świecie (powrót do klubu gracza — ta sama historia). Ta sama reguła w obu trybach, co dzień gry.
  { const kz = (s as StanGry & { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika?.zawodnikId;
    for (const id of Object.keys(st.osoby)) if (!s.zawodnicy[id] && id !== kz) delete st.osoby[id]; }
  const kluby = new Map<string, OsobaB[]>();
  for (const id of ids) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const o = osobaB(s, id);
    for (const [, f] of KROKI_B) { try { f(s, z, o); } catch (e) { if (scisly()) throw e; } }
    if (z.klubId) { const l = kluby.get(z.klubId) ?? []; l.push(o); kluby.set(z.klubId, l); }
  }
  for (const [k, os] of kluby) { try { kasaDnia(s, k, os); } catch (e) { if (scisly()) throw e; } }
}
