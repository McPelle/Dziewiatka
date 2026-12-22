// P149 (sesja 3) — wpływ hali i plaży na wycenę i profil zawodnika. Wycena rynkowa należy do modułu transferów / finansów (poza obszarem
// sesji) — tu szacunek do odczytu; ta sama premia trafia hakiem do wycenaTransferowa (rynekTransferowy/wycena.ts, premiaWyceny.ts): wartość bazowa z silnika (`wartosc` — swiat.ts) i premia
// z hali i plaży. MODEL GRY (README): premia = 1% za każde trofeum (miejsca 1–3), 1% za nagrodę indywidualną, 0,2% za mecz w reprezentacji
// futsalu / plaży, 0,1% za punkt rozpoznawalności w prasie — razem najwyżej 10%; przyrost umiejętności z hali i plaży jest już w OVR (H42) —
// nie liczy się podwójnie.
import type { Zawodnik } from "../types";
import { wartosc } from "../swiat";
import type { OsobaFP } from "./typy";
import { PREMIA_WYCENY, skladnikiPremii } from "./premiaWyceny";

export { PREMIA_WYCENY };
export function wplywNaWycene(z: Zawodnik, o: OsobaFP | undefined) {
  const baza = wartosc(z); if (!o) return { baza, premiaProc: 0, szacunek: baza, skladniki: [] as { co: string; proc: number }[] };
  const skladniki = skladnikiPremii(o);
  const premiaProc = Math.min(PREMIA_WYCENY.max, skladniki.reduce((a, x) => a + x.proc, 0));
  return { baza, premiaProc: Math.round(premiaProc * 1000) / 10, szacunek: Math.round(baza * (1 + premiaProc)), skladniki };
}
