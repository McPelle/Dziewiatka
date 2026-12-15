// Statystyki kariery zawodnika — JEDNO źródło liczb, wspólne z karierą menedżera:
//  • seniorzy: statystykiLigowe (z.stL / z.stLH — segmenty sezon × klub, wszystkie rozgrywki: liga, Puchar Polski, puchar ZPN,
//    puchary UEFA, inny zespół klubu / rezerwy) — te same liczniki, które widzi menedżer w profilu zawodnika,
//  • akademia: liczniki ligi juniorów z ligaJuniorow (z.jun + archiwum z.junKariera; juniorzy grają w symulacji pełne mecze
//    w XI → minuty = mecze × 90).
// kz.mecze to tylko dziennik meczów do raportów (rola, nota, rywal) — nie jest źródłem sum.
import type { StanGry } from "../types";
import type { Druzyna, MeczZawodnika, StatySezonu } from "./typy";
import { kzStan, mojZawodnik } from "./wspolne";
import { segmentySezonu, sumuj, wierszeKariery } from "../statystykiLigowe/odczyt";
import { KODY_ROZGRYWEK, LZ, type Licznik } from "../statystykiLigowe/typy";

const zLicznika = (s: StanGry, sezon: number, klubId: string, L: Licznik, naLawce: number): StatySezonu => ({
  sezon, klubId, klub: s.kluby[klubId]?.nazwa ?? klubId, druzyna: "seniorzy",
  mecze: L[LZ.mecze], wXI: Math.max(0, L[LZ.mecze] - L[LZ.wszedl]), zLawki: L[LZ.wszedl], naLawce, minuty: L[LZ.min],
  gole: L[LZ.gole], asysty: L[LZ.asysty], kartki: L[LZ.zolte] + L[LZ.czerwone] + L[LZ.zoltoCzerwone],
  sumaNot: L[LZ.sumaOcen] / 10, ileNot: L[LZ.ileOcen],
});
const lawkaWSezonie = (s: StanGry, sezon: number, klubId: string) => kzStan(s).mecze.filter((m) => m.sezon === sezon && m.klubId === klubId && m.rola === "lawka").length;

/** Wiersze juniorskie z liczników ligi juniorów (ligaJuniorow: z.jun bieżący + z.junKariera — archiwum silnika przy zmianie
 *  kategorii i sezonu). `sezon` — tylko ten sezon; brak — cała kariera. */
function wierszeJuniora(s: StanGry, sezon?: number): StatySezonu[] {
  const z = mojZawodnik(s); const klubId = z.klubId ?? s.mojKlub;
  const w = (sez: number, kat: string, m: number, g: number, a: number, sumaOc: number): StatySezonu =>
    ({ sezon: sez, klubId, klub: s.kluby[klubId]?.nazwa ?? "klub", druzyna: kat as Druzyna, mecze: m, wXI: m, zLawki: 0, naLawce: 0, minuty: m * 90, gole: g, asysty: a, kartki: 0, sumaNot: sumaOc, ileNot: m });
  // jeden wiersz na sezon i kategorię (zapisy sprzed 2.0.0 mogły mieć archiwum pocięte na kawałki przy zmianach U-17 ↔ U-19)
  const suma = new Map<string, StatySezonu>();
  const dodaj = (sez: number, kat: string, m: number, g: number, a: number, oc: number) => {
    const k = `${sez}|${kat}`, x = suma.get(k);
    if (!x) suma.set(k, w(sez, kat, m, g, a, oc));
    else { x.mecze += m; x.wXI += m; x.minuty += m * 90; x.gole += g; x.asysty += a; x.sumaNot += oc; x.ileNot += m; }
  };
  for (const x of z.junKariera ?? []) if (x.m > 0 && (sezon == null || x.sezon === sezon)) dodaj(x.sezon, x.kat, x.m, x.g, x.a, x.oc ?? x.sr * x.m);
  const j = z.jun; if (j && j.m > 0 && (sezon == null || j.sezon === sezon)) dodaj(j.sezon, j.kat, j.m, j.g, j.a, j.oc);
  return [...suma.values()];
}

/** Wiersze sezonu (klub × drużyna) ze wspólnych liczników. */
export function wierszeSezonu(s: StanGry, sezon = s.sezon): StatySezonu[] {
  const z = mojZawodnik(s);
  const sen = segmentySezonu(s, z, sezon).map((w) => zLicznika(s, sezon, w.k, sumuj(...KODY_ROZGRYWEK.map((k) => w.r[k])), lawkaWSezonie(s, sezon, w.k)))
    .filter((w) => w.mecze || w.naLawce || w.kartki);
  return [...sen, ...wierszeJuniora(s, sezon)];
}
/** Wiersze całej kariery: seniorzy z historii statystykiLigowe, juniorzy z migawek licznika ligi juniorów. */
export function wierszeKarieryZawodnika(s: StanGry): StatySezonu[] {
  const kz = kzStan(s); const z = mojZawodnik(s);
  const sen = wierszeKariery(z).map((w) => zLicznika(s, w.s, w.k, w.razem, lawkaWSezonie(s, w.s, w.k))).reverse();
  void kz;
  return [...sen, ...wierszeJuniora(s)].sort((a, b) => a.sezon - b.sezon);
}

/** Dziennik meczów (raporty). Liczby sumuje silnik — tu tylko wpis. */
export function zapiszMecz(s: StanGry, m: MeczZawodnika) {
  const kz = kzStan(s);
  kz.mecze.unshift(m); if (kz.mecze.length > 120) kz.mecze.length = 120;
}

/** Zamknięcie sezonu: historię prowadzi silnik (statystykiLigowe: z.stLH, ligaJuniorow: z.junKariera) — tu tylko porządek. */
export function zamknijSezonStatystyk(s: StanGry) {
  const kz = kzStan(s); kz.biezace = [];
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
