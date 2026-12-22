// P103 (2.1.20): przerwa zimowa w niższych ligach (od klasy okręgowej w dół, poziom ≥ 5) — lokalny turniej halowy w styczniu
// (organizator lokalny: gmina / ośrodek sportu; format i regulamin — organizatora, gra go nie wymyśla). Uczestnicy: najbliższe
// kluby z gry (ta sama pula co sparingi: `pulaRywali`, bez zagranicznych i juniorów), wyniki — ten sam model co sparingi
// (`wynikSparingu`), tabela 3/1/0. Mecze POZA oficjalnymi statystykami, bez wpływu na kondycję/formę (brak źródła na skalę).
// Kariera zawodnika: ten sam turniej; zawodnik widzi, czy jest w składzie (skład ustala trener).
import type { Klub, StanGry, Zawodnik } from "../types";
import { pulaRywali, wynikSparingu } from "./sparingi";
import { iso, plusDni, rng, ziarnoKariery } from "./los";
import type { Rodzaj } from "./szczeble";

export const TURNIEJ_HALOWY = { minPoziom: 5, rywali: 3, sklad: 10 } as const;
export interface MeczHalowy { a: string; b: string; ga: number; gb: number }
export interface TurniejHalowy {
  dzien: number; data: string; miejsce: string; rywale: { nazwa: string; poziom: number }[]; sklad: string[];
  rezygnacja?: boolean; mecze?: MeczHalowy[]; tabela?: { nazwa: string; pkt: number; bz: number; bs: number }[]; miejsceKlubu?: number;
}

/** Plan turnieju na pierwszy weekend stycznia w czasie urlopu (null — nie dotyczy szczebla / brak terminu). */
export function planTurniejuHalowego(s: StanGry, k: Klub, rodzaj: Rodzaj, start: Date, dniUrlopu: number, kadra: Zawodnik[]): TurniejHalowy | null {
  if (rodzaj !== "zima" || k.poziom < TURNIEJ_HALOWY.minPoziom) return null;
  let dzien = -1;
  for (let d = 0; d < dniUrlopu; d++) { const x = plusDni(start, d); if (x.getMonth() === 0 && x.getDate() >= 3 && x.getDay() === 6) { dzien = d; break; } }
  if (dzien < 0) return null;
  const r = rng(ziarnoKariery(s), "halowy", s.sezon, k.id);
  const rywale = pulaRywali(s, k, rodzaj, r).filter((c) => c.typ === "klub" || c.typ === "rezerwy").slice(0, TURNIEJ_HALOWY.rywali).map((c) => ({ nazwa: c.nazwa, poziom: c.poziom }));
  if (rywale.length < 2) return null;
  const sklad = kadra.filter((z) => !(z.kontuzja > 0)).sort((a, b) => (b.umiej ?? 0) - (a.umiej ?? 0) || a.id.localeCompare(b.id)).slice(0, TURNIEJ_HALOWY.sklad).map((z) => z.id);
  return { dzien, data: iso(plusDni(start, dzien)), miejsce: `hala sportowa w ${k.miasto}`, rywale, sklad };
}

/** Rozegranie: każdy z każdym, 3/1/0, kolejność: punkty, różnica bramek, bramki zdobyte. */
export function rozegrajTurniejHalowy(s: StanGry, k: Klub, t: TurniejHalowy): TurniejHalowy {
  const r = rng(ziarnoKariery(s), "halowy-mecze", s.sezon, k.id);
  const druz = [{ nazwa: k.nazwa, poziom: k.poziom }, ...t.rywale];
  const tab = druz.map((d) => ({ nazwa: d.nazwa, pkt: 0, bz: 0, bs: 0 })); const mecze: MeczHalowy[] = [];
  for (let i = 0; i < druz.length; i++) for (let j = i + 1; j < druz.length; j++) {
    const [ga, gb] = wynikSparingu(r, druz[i].poziom, druz[j].poziom); mecze.push({ a: druz[i].nazwa, b: druz[j].nazwa, ga, gb });
    tab[i].bz += ga; tab[i].bs += gb; tab[j].bz += gb; tab[j].bs += ga;
    if (ga > gb) tab[i].pkt += 3; else if (gb > ga) tab[j].pkt += 3; else { tab[i].pkt++; tab[j].pkt++; }
  }
  tab.sort((a, b) => b.pkt - a.pkt || (b.bz - b.bs) - (a.bz - a.bs) || b.bz - a.bz || a.nazwa.localeCompare(b.nazwa));
  return { ...t, mecze, tabela: tab, miejsceKlubu: tab.findIndex((x) => x.nazwa === k.nazwa) + 1 };
}
