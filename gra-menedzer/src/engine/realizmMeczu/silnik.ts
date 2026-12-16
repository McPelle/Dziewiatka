// Haki silnika meczu na żywo (meczNaZywo.ts) — JEDYNY plik modułu importowany przez silnik (brak cykli importów:
// moduły tutaj importują z meczNaZywo wyłącznie typy). Wszystko opcjonalne: brak m.realizm (stary zapis meczu w trakcie)
// → stan tworzony leniwie przy pierwszej minucie.
import type { Komentarz, MeczLive, PunktAkcji } from "../meczNaZywo";
import type { StanGry } from "../types";
import { mnoznikPogody, pogodaLive, wpisyPogody } from "./pogodaLive";
import { wpisyLawki } from "./lawkaLive";
import { wpisySedziow } from "./sedziowieLive";
import { ruchZawodnikow as ruch, sledzStrzaly } from "./analiza";
import { oprawaSzczebla } from "./szczebel";
import type { OprawaSzczebla, StanRealizmu } from "./typy";

let WLACZONY = true;
/** Laboratorium: wyłączenie modułu (porównanie „przed/po”). */
export const ustawRealizmMeczu = (on: boolean) => { WLACZONY = on; };
export const realizmWlaczony = () => WLACZONY;

/** Stan modułu w meczu (leniwie). */
export function stanRealizmu(m: MeczLive): StanRealizmu {
  if (m.realizm) return m.realizm;
  const R: StanRealizmu = { wersja: 1, uzyte: ["init"], kartkiSztabu: [], strzalyMin: [], strzalyKto: [], wid: { spalone: [...m.staty.spalone] as [number, number], zmiany: m.zmianyLog.length, kartki: m.kartki.length, gole: m.gole.length }, ilePogody: 0, ileLawki: 0, ileSedziow: 0 };
  // wznowiony stary zapis (mecz w trakcie sprzed modułu): strzały bez minut — zera (nie zgadujemy); gole już sprawdzone
  for (let i = 0; i < m.staty.strzaly.length; i++) { R.strzalyMin.push(0); R.strzalyKto.push(null); }
  for (let i = 0; i < m.gole.length; i++) R.uzyte.push(`var:check:${i}`);
  m.realizm = R;
  return R;
}

const OPRAWY = new WeakMap<MeczLive, OprawaSzczebla>();
/** Oprawa meczu (pamięć na czas meczu — nie zapisywana). */
export function oprawaMeczuLive(s: StanGry, m: MeczLive): OprawaSzczebla | undefined {
  let o = OPRAWY.get(m);
  if (!o) {
    try { o = oprawaSzczebla(s, { domId: m.dom.klubId, goscId: m.gosc.klubId, poziom: m.poziom, puchar: m.puchar?.nazwa, widzowie: m.bezp?.widzowie, medium: m.transmisja?.ekipa.medium }); } catch { return undefined; }
    OPRAWY.set(m, o);
  }
  return o;
}

/** Hak w tempoGoli: mnożniki [gospodarz, gość] (pogoda: gole, atut, wiatr wg połowy). */
export function mnoznikRealizmu(s: StanGry, m: MeczLive): [number, number] {
  if (!WLACZONY) return [1, 1];
  const R = stanRealizmu(m);
  return mnoznikPogody(m, pogodaLive(s, m, R));
}

/** Piłka zimowa w meczu na żywo (łatka 1.11.3): decyzja sędziego z warunków meczu (pilkaRozgrywek/zima), liczona RAZ i zapisana
 *  w m.realizm.pogoda — scena 3D, podgląd piłki i relacja czytają tę samą wartość w obu karierach. Stary zapis (pogoda bez
 *  decyzji) → wg nazwy piłki zimowej ogłoszonej w relacji. undefined — brak danych pogody (np. mecz bez gospodarza w świecie). */
export function pilkaZimowaMeczu(s: StanGry, m: MeczLive): boolean | undefined {
  try { const pw = pogodaLive(s, m, stanRealizmu(m)); return pw ? (pw.zimowa ?? !!pw.pilkaZimowa) : undefined; } catch { return undefined; }
}

/** Hak po zbudowaniu sekwencji minuty: heatmapy zawodników. */
export function ruchZawodnikow(m: MeczLive, sek: PunktAkcji[]) { if (WLACZONY) ruch(m, sek); }

/** Hak na końcu krokMinuty: wpisy pogody, ławki i sędziów + śledzenie strzałów (kolejność: najstarsze pierwsze). */
export function realizmMinuty(s: StanGry, m: MeczLive, minTxt: string): Komentarz[] {
  if (!WLACZONY) return [];
  try {
    const R = stanRealizmu(m); pogodaLive(s, m, R);
    const op = oprawaMeczuLive(s, m);
    sledzStrzaly(m, R);
    const out: Komentarz[] = [];
    if (m.polowa === 1 && m.min === 1 && !R.uzyte.includes("oprawa") && op) { R.uzyte.push("oprawa"); for (const t of op.linie) out.push({ min: "0'", typ: "info", tekst: t }); }
    out.push(...wpisyPogody(s, m, R, minTxt, op), ...wpisySedziow(s, m, R, op, minTxt), ...wpisyLawki(s, m, R, op, minTxt));
    return out;
  } catch { return []; }
}

/** Czy trener gracza nie może krzyczeć z linii (czerwona kartka / zakaz ławki) — hak w okrzyk(). */
export function trenerPozaLawka(m: MeczLive): string | null {
  const t = m.realizm?.trenerNaTrybunach;
  return t ? (t === "kara" ? "Odbywasz karę zakazu ławki — mecz oglądasz z trybuny. Polecenia przekaże asystent w przerwie lub przy zmianie." : "Po czerwonej kartce jesteś na trybunach — z linii instruuje asystent.") : null;
}

/** Dla sceny 3D (hak Mecz3D): kto TERAZ gra z wiatrem (zmiana po przerwie i w dogrywce) i siła 0..1; null — bez wiatru.
 *  Wiatr wieje w stronę bramki atakowanej przez drużynę „zWiatrem” (flagi, siatki, opady — pogodaSwiatlo/wiatr.ts). */
export function wiatrNaBoisku(m: MeczLive): { zWiatrem: "dom" | "gosc"; sila: number } | null {
  const w = m.realizm?.pogoda?.wiatr; if (!w) return null;
  const druga = m.polowa === 2 || m.polowa === 4;
  return { zWiatrem: druga ? (w.zWiatrem1 === "dom" ? "gosc" : "dom") : w.zWiatrem1, sila: w.sila };
}

/** Dla sceny 3D (hak Mecz3D): kartki sztabu pokazane w tej minucie (sędzia podchodzi do ławki, gest kartki; przy czerwonej
 *  osoba odchodzi ze strefy technicznej na trybunę). */
export const kartkiSztabuTeraz = (m: MeczLive) => (m.realizm?.kartkiSztabu ?? []).filter((k) => k.min === m.min && k.typ !== "upomnienie");
