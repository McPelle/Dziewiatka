// Model meczu asystenta = ten sam model wyniku, którym gra silnik (mecz.ts → zagrajMecz, modelWyniku).
// Asystent nie ocenia ustawień „na oko”: dla kandydata (XI, formacja, nastawienie, instrukcje) liczy oczekiwane gole
// obu drużyn tymi samymi składnikami co silnik — siła składu (silaSkladu: dopasowanie slotów, linie, kształt formacji),
// xG z przewagi (xgSil: nachylenie i nasycenie szczebla), atut boiska, nastawienie (NAST_MN), starcie kształtów
// (starcieKsztaltow), instrukcje zespołowe (efektTaktyki: jakość wykonania wg licencji, sztabu i zgrania) oraz zgranie
// z ustawieniem — i z rozkładu Poissona oczekiwane punkty. Tym porównuje formacje, nastawienia i instrukcje.
import type { Nastawienie, StanGry, Taktyka, Zawodnik } from "../types";
import { silaSkladu } from "../mecz";
import { efektTaktyki, NAST_MN, starcieKsztaltow, kluczZnajomosci } from "../taktyka";
import { atutSzczebla, xgSil } from "../modelWyniku";

export interface RywalModelu { klubId: string; uSiebie: boolean; puchar?: boolean; xi: Zawodnik[]; formacja: string }
export interface KandydatModelu { sklad: string[]; formacja: string; nastawienie: Nastawienie; t?: Partial<Taktyka> }
export interface WynikModelu { my: number; oni: number; pkt: number; wygrana: number; remis: number }

/** Instrukcje neutralne (domyślne silnika) — punkt odniesienia dla „czy ta instrukcja się opłaca”. */
export const INSTRUKCJE_NEUTRALNE: Partial<Taktyka> = {
  liniaObrony: "normalna", pressing: "sredni", liniaPressingu: "srednia", szerokosc: "normalna", tempo: "normalne",
  rozegranie: "mieszane", kanal: "mieszany", kontry: false, przejscie: "mieszane", wznowienie: "mieszane", pulapka: false, krycie: "strefowe",
};

const pois = (l: number, k: number) => { let p = Math.exp(-l); for (let i = 1; i <= k; i++) p *= l / i; return p; };
/** Oczekiwane punkty z λ obu drużyn (Poisson, do 10 goli). */
export function punktyPoissona(my: number, oni: number): { pkt: number; wygrana: number; remis: number } {
  const a = Array.from({ length: 11 }, (_, k) => pois(my, k)), b = Array.from({ length: 11 }, (_, k) => pois(oni, k));
  let w = 0, r = 0;
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) { const p = a[i] * b[j]; if (i > j) w += p; else if (i === j) r += p; }
  return { pkt: 3 * w + r, wygrana: w, remis: r };
}

/** Zgranie z ustawieniem jak w silniku (chemiaMod): zgranie zawodników i znajomość formacji (< 8 meczów = minus). */
function chemia(s: StanGry, xi: Zawodnik[], formacja: string): number {
  if (!xi.length) return 1;
  const mean = xi.reduce((a, z) => a + (z.zgranie ?? 80), 0) / xi.length;
  const fam = s.kluby[s.mojKlub]?.znajomoscFormacji?.[kluczZnajomosci(s, formacja)] ?? 12;
  const famPen = fam >= 8 ? 0 : (8 - fam) * 0.004;
  return Math.max(0.93, Math.min(1.015, 1 + (mean - 80) * 0.0006 - famPen));
}

/** Siła rywala (jego przewidywana XI w jego formacji) — liczona raz na plan. */
export function silaRywala(s: StanGry, r: RywalModelu): { atak: number; obrona: number } {
  return silaSkladu(s, r.xi.map((z) => z.id), r.formacja, true);
}

/** Oczekiwane gole i punkty kandydata na tle rywala — składniki silnika (bez losowych: dzień konia, motywacja z tabeli). */
export function ocenaModelem(s: StanGry, c: KandydatModelu, r: RywalModelu, silaR = silaRywala(s, r)): WynikModelu {
  const xi = c.sklad.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const poziom = r.puchar ? (s.kluby[s.mojKlub].poziom + (s.kluby[r.klubId]?.poziom ?? s.kluby[s.mojKlub].poziom)) / 2 : s.kluby[s.mojKlub].poziom;
  const ch = chemia(s, xi, c.formacja);
  const sm = silaSkladu(s, c.sklad, c.formacja, c.sklad.length === 11);
  const t = { ...s.taktyka, ...INSTRUKCJE_NEUTRALNE, ...(c.t ?? {}), formacja: c.formacja } as Taktyka;
  const ef = efektTaktyki(s, s.mojKlub, xi, { t });
  const kM = starcieKsztaltow(c.formacja, r.formacja), kR = starcieKsztaltow(r.formacja, c.formacja);
  const n = NAST_MN[c.nastawienie] ?? NAST_MN.zrownowazone;
  const atut = atutSzczebla(poziom) * 1.12; // gospodarz: domAtut silnika × atut szczebla; gość: 0,92
  const [mojeBoisko, ich] = r.uSiebie ? [atut, 0.92] : [0.92, atut];
  const my = xgSil(sm.atak * ch, silaR.obrona, poziom) * mojeBoisko * n.swoje * ef.atak * kM.atak * kR.przeciek;
  const oni = xgSil(silaR.atak, sm.obrona * ch, poziom) * ich * n.rywala * ef.przeciek * kR.atak * kM.przeciek;
  return { my, oni, ...punktyPoissona(my, oni) };
}
