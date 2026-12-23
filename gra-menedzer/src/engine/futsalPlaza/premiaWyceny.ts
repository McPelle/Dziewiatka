// P149 (sesja 3) — premia z hali i plaży do wyceny transferowej. Plik bez importów silnika (tylko typy), żeby hak w
// rynekTransferowy/wycena.ts nie tworzył cyklu importów (swiat.ts ↔ wycena transferowa). MODEL GRY opisany w README (P149):
// 1% za trofeum (miejsca 1–3), 1% za nagrodę indywidualną, 0,2% za mecz w reprezentacji futsalu / plaży, 0,1% za punkt
// rozpoznawalności w prasie — razem najwyżej 10%. Odczyt czysty: nie tworzy stanu futsalu (gra bez hali → premia 0).
import type { StanGry } from "../types";
import type { OsobaFP } from "./typy";

export const PREMIA_WYCENY = { trofeum: 0.01, nagroda: 0.01, meczKadry: 0.002, rozglos: 0.001, max: 0.1 };

export function skladnikiPremii(o: OsobaFP) {
  const tro = (o.turnieje ?? []).filter((t) => t.miejsce >= 1 && t.miejsce <= 3).length, nag = (o.nagrody ?? []).length, kad = (o.kadry ?? []).filter((k) => k.zagral).length;
  const roz = (o as OsobaFP & { prasa?: { rozglos: number } }).prasa?.rozglos ?? 0;
  return [{ co: `trofea w hali i na plaży (${tro})`, proc: tro * PREMIA_WYCENY.trofeum }, { co: `nagrody indywidualne (${nag})`, proc: nag * PREMIA_WYCENY.nagroda }, { co: `mecze w reprezentacji futsalu / plaży (${kad})`, proc: kad * PREMIA_WYCENY.meczKadry }, { co: `rozpoznawalność w prasie (${roz})`, proc: roz * PREMIA_WYCENY.rozglos }].filter((x) => x.proc > 0);
}

/** Ułamek premii (0–0,1) dla zawodnika — czysty odczyt `s.futsalPlaza.osoby[id]`, bez tworzenia stanu. */
export function premiaWycenyFP(s: StanGry, zid: string): number {
  const o = (s as StanGry & { futsalPlaza?: { osoby?: Record<string, OsobaFP> } }).futsalPlaza?.osoby?.[zid];
  if (!o) return 0;
  return Math.min(PREMIA_WYCENY.max, skladnikiPremii(o).reduce((a, x) => a + x.proc, 0));
}
