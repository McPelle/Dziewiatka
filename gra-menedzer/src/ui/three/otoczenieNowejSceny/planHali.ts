// Plan obsługi hali i plaży (G137) — bez sceny i bez React Native, żeby test mógł go liczyć osobno. Liczby: MODEL.
export interface PlanObslugiHali { stewardzi: number; foto: number; operator: boolean }
/** Ilu ludzi przy boisku: pusta hala osiedlowa bez mediów, przy większej widowni stewardzi w każdym narożniku i media za obiema bramkami. */
export function planObslugiHali(widzow: number, lekka: boolean): PlanObslugiHali {
  const p = widzow >= 300 ? { stewardzi: 4, foto: 2, operator: true } : widzow >= 100 ? { stewardzi: 2, foto: 1, operator: true } : widzow >= 40 ? { stewardzi: 1, foto: 1, operator: false } : { stewardzi: 0, foto: 0, operator: false };
  return lekka ? { stewardzi: Math.min(2, p.stewardzi), foto: Math.min(1, p.foto), operator: false } : p;
}
