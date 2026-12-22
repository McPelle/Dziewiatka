// P149 (sesja 3) — wpływ hali i plaży na wycenę i profil zawodnika. Wycena rynkowa należy do modułu transferów / finansów (poza obszarem
// sesji) — tu tylko szacunek do odczytu (bez zmiany wartości w silniku transferów): wartość bazowa z silnika (`wartosc` — swiat.ts) i premia
// z hali i plaży. MODEL GRY (README): premia = 1% za każde trofeum (miejsca 1–3), 1% za nagrodę indywidualną, 0,2% za mecz w reprezentacji
// futsalu / plaży, 0,1% za punkt rozpoznawalności w prasie — razem najwyżej 10%; przyrost umiejętności z hali i plaży jest już w OVR (H42) —
// nie liczy się podwójnie.
import type { Zawodnik } from "../types";
import { wartosc } from "../swiat";
import type { OsobaFP } from "./typy";

export const PREMIA_WYCENY = { trofeum: 0.01, nagroda: 0.01, meczKadry: 0.002, rozglos: 0.001, max: 0.1 };
export function wplywNaWycene(z: Zawodnik, o: OsobaFP | undefined) {
  const baza = wartosc(z); if (!o) return { baza, premiaProc: 0, szacunek: baza, skladniki: [] as { co: string; proc: number }[] };
  const tro = o.turnieje.filter((t) => t.miejsce >= 1 && t.miejsce <= 3).length, nag = (o.nagrody ?? []).length, kad = o.kadry.filter((k) => k.zagral).length;
  const roz = (o as OsobaFP & { prasa?: { rozglos: number } }).prasa?.rozglos ?? 0;
  const skladniki = [{ co: `trofea w hali i na plaży (${tro})`, proc: tro * PREMIA_WYCENY.trofeum }, { co: `nagrody indywidualne (${nag})`, proc: nag * PREMIA_WYCENY.nagroda }, { co: `mecze w reprezentacji futsalu / plaży (${kad})`, proc: kad * PREMIA_WYCENY.meczKadry }, { co: `rozpoznawalność w prasie (${roz})`, proc: roz * PREMIA_WYCENY.rozglos }].filter((x) => x.proc > 0);
  const premiaProc = Math.min(PREMIA_WYCENY.max, skladniki.reduce((a, x) => a + x.proc, 0));
  return { baza, premiaProc: Math.round(premiaProc * 1000) / 10, szacunek: Math.round(baza * (1 + premiaProc)), skladniki };
}
