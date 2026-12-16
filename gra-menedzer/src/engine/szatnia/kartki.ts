// Szatnia (2.0.1) — kartki i pauzy jednego zawodnika wg przepisów PZPN 2026/27. Liczb NIE liczymy od nowa: ewidencja silnika
// (z.kartki, z.zawieszenie, puchary) i zestawienie drużyny (statystykiLigowe/kartki.ts: progi Regulaminu Dyscyplinarnego,
// odstępstwa wojewódzkich ZPN, plan pauzy na konkretne mecze). Tu tylko wiersz zawodnika i teksty. Oba tryby.
import type { StanGry } from "../types";
import { zestawienieKartek, type WierszKartek } from "../statystykiLigowe/kartki";
import { PAUZA_ZA_NAPOMNIENIA } from "../generatorDyscypliny/przepisy";
import { odm } from "../losuj";

export interface KartkiZawodnika {
  zolte: number; czerwone: number; pauza: number;
  doProgu: number | null; zagrozony: boolean; bezPauz: boolean;
  regula: string; wpisy: string[];
}

const rywal = (s: StanGry, id: string) => s.kluby[id]?.nazwa ?? "rywal";

/** Pauza (mecze) za n-te napomnienie w lidze wg Regulaminu Dyscyplinarnego PZPN (4./8. — 1, 12./16./… — 2). */
export const pauzaZaNapomnienie = (n: number) => PAUZA_ZA_NAPOMNIENIA.pauza(n);

/** Kartki i pauzy zawodnika klubu prowadzonego w grze (selektor). Zawodnik spoza kadry seniorów — sama ewidencja silnika. */
export function kartkiZawodnika(s: StanGry, zid: string): KartkiZawodnika {
  const z = s.zawodnicy[zid];
  const zest = zestawienieKartek(s);
  const w: WierszKartek | undefined = zest.wiersze.find((x) => x.z.id === zid);
  const wpisy: string[] = [];
  if (!w) {
    if (z.zawieszenie > 0) wpisy.push(`Pauza: ${odm(z.zawieszenie, "mecz", "mecze", "meczów")}.`);
    return { zolte: z.kartki ?? 0, czerwone: 0, pauza: z.zawieszenie ?? 0, doProgu: null, zagrozony: false, bezPauz: zest.bezPauz, regula: zest.regula, wpisy };
  }
  if (w.pauza > 0) wpisy.push(`Pauza: ${odm(w.pauza, "mecz", "mecze", "meczów")}${w.pauzaNa?.length ? ` — opuści: ${w.pauzaNa.map((m) => `${m.dom ? "" : "@ "}${rywal(s, m.rywal)} (${m.kolejka + 1}. kol.)`).join(", ")}` : ""}.`);
  if (w.zagrozony) wpisy.push(`Jedna żółta od pauzy — kartka w meczu z ${w.nastepnyMecz ? rywal(s, w.nastepnyMecz.rywal) : "najbliższym rywalem"} oznacza ${odm(w.pauzaProgu || 1, "mecz", "mecze", "meczów")} przerwy${w.stracony ? ` (wypadnie mecz z ${rywal(s, w.stracony.rywal)})` : ""}.`);
  else if (w.doProgu != null && w.zolte > 0) wpisy.push(`Do pauzy: ${odm(w.doProgu, "żółta kartka", "żółte kartki", "żółtych kartek")} (próg ${w.zolte + w.doProgu}. napomnienia — ${odm(w.pauzaProgu, "mecz", "mecze", "meczów")}).`);
  if (zest.bezPauz && w.kara) wpisy.push(`Przy najbliższym progu kara pieniężna dla klubu: ${w.kara} zł.`);
  if (w.pp) wpisy.push(`Puchar Polski: ${odm(w.pp.zolte, "żółta", "żółte", "żółtych")}${w.pp.pauza ? `, pauza ${odm(w.pp.pauza, "mecz", "mecze", "meczów")}` : ""} (osobna ewidencja).`);
  if (w.ue) wpisy.push(`Puchary europejskie: ${odm(w.ue.zolte, "żółta", "żółte", "żółtych")}${w.ue.pauza ? `, pauza ${odm(w.ue.pauza, "mecz", "mecze", "meczów")}` : ""}.`);
  return { zolte: w.zolte, czerwone: w.czerwone + w.zoltoCzerwone, pauza: w.pauza, doProgu: w.doProgu, zagrozony: w.zagrozony, bezPauz: zest.bezPauz, regula: zest.regula, wpisy };
}
