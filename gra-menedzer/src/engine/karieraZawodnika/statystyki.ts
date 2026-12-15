// Statystyki kariery zawodnika: własny rejestr meczów (niezależny od liczników silnika, które zerują się co sezon i przy
// zmianie drużyny), agregaty sezonu i kariery.
import type { StanGry } from "../types";
import type { Druzyna, MeczZawodnika, StatySezonu } from "./typy";
import { kzStan } from "./wspolne";

const pusty = (sezon: number, klubId: string, klub: string, druzyna: Druzyna): StatySezonu =>
  ({ sezon, klubId, klub, druzyna, mecze: 0, wXI: 0, zLawki: 0, naLawce: 0, minuty: 0, gole: 0, asysty: 0, kartki: 0, sumaNot: 0, ileNot: 0 });

/** Wpis bieżącego sezonu dla klubu × drużyny (tworzy, gdy brak). */
export function wpisSezonu(s: StanGry, klubId: string, druzyna: Druzyna): StatySezonu {
  const kz = kzStan(s);
  let w = kz.biezace.find((x) => x.sezon === s.sezon && x.klubId === klubId && x.druzyna === druzyna);
  if (!w) { w = pusty(s.sezon, klubId, s.kluby[klubId]?.nazwa ?? "klub", druzyna); kz.biezace.push(w); }
  return w;
}

/** Zapisuje mecz w rejestrze i agregatach. */
export function zapiszMecz(s: StanGry, m: MeczZawodnika) {
  const kz = kzStan(s);
  kz.mecze.unshift(m); if (kz.mecze.length > 60) kz.mecze.length = 60;
  const w = wpisSezonu(s, m.klubId, m.druzyna);
  if (m.minuty > 0) { w.mecze++; w.minuty += m.minuty; if (m.rola === "XI") w.wXI++; else w.zLawki++; }
  else if (m.rola === "lawka") w.naLawce++;
  w.gole += m.gole; w.asysty += m.asysty; w.kartki += m.kartki;
  if (m.nota != null) { w.sumaNot += m.nota; w.ileNot++; }
}

/** Zamknięcie sezonu: bieżące wpisy → historia. */
export function zamknijSezonStatystyk(s: StanGry) {
  const kz = kzStan(s);
  for (const w of kz.biezace) if (w.mecze || w.naLawce || w.minuty) kz.historia.push(w);
  kz.biezace = kz.biezace.filter((w) => w.sezon > s.sezon);
}

export interface Suma { mecze: number; wXI: number; minuty: number; gole: number; asysty: number; kartki: number; srNota: number | null }
export function suma(ws: StatySezonu[]): Suma {
  const t = ws.reduce((a, w) => ({ mecze: a.mecze + w.mecze, wXI: a.wXI + w.wXI, minuty: a.minuty + w.minuty, gole: a.gole + w.gole, asysty: a.asysty + w.asysty, kartki: a.kartki + w.kartki, sn: a.sn + w.sumaNot, in: a.in + w.ileNot }), { mecze: 0, wXI: 0, minuty: 0, gole: 0, asysty: 0, kartki: 0, sn: 0, in: 0 });
  return { mecze: t.mecze, wXI: t.wXI, minuty: t.minuty, gole: t.gole, asysty: t.asysty, kartki: t.kartki, srNota: t.in ? Math.round((t.sn / t.in) * 100) / 100 : null };
}

/** Słowny opis noty (1–10). */
export function opisNoty(n: number): string {
  return n >= 9 ? "występ wybitny" : n >= 8 ? "bardzo dobry mecz" : n >= 7 ? "dobry mecz" : n >= 6 ? "poprawnie" : n >= 5 ? "słabszy dzień" : "nieudany występ";
}
