// P63 (2.1.20): choroby i infekcje sezonowe — wpływ na kondycję (zmęczenie) i formę. Wspólne dla obu karier (dzień osoby
// smaczków: zawodnik gracza i kadra klubu gracza). Źródła (README smaczków): CDC — dorośli przechodzą średnio 2–3 przeziębienia
// rocznie (przyjęte 2,5), grypa sezonowa obejmuje 3–11% dorosłych w sezonie (przyjęte 7%). Rozkład w roku = wagi przeziębienia
// z generatorTreningu/frekwencja.ts (sezon infekcji: styczeń–luty i październik–grudzień ×1,2, reszta roku ×0,4), tak aby
// średnio wyszło 2,5 przeziębienia rocznie. Skutki = istniejące opcje decyzji „Choroba i lek” (smaczki/badania.ts):
// przeziębienie — kondycja −6; grypa — kondycja −12 i forma −0,2. Pozostałe obciążenia życia (praca, dojazdy, nauka) działają
// przez sen i nawyki (smaczki/dieta.ts — od P64 także ankieta wellness) — tu bez dubli.
import type { StanGry, Zawodnik } from "../types";
import { cl, decydujeGracz, dzienS, logS, losS } from "./stan";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import type { OsobaS } from "./typy";

export const CHOROBY = { przezieRocznie: 2.5, grypaSezon: 0.07, wagaSezon: 1.2, wagaPoza: 0.4, miesSezonu: [1, 2, 10, 11, 12], przeziKondycja: -6, grypaKondycja: -12, grypaForma: -0.2 } as const;
const sezonInfekcji = (mies: number) => (CHOROBY.miesSezonu as readonly number[]).includes(mies);
/** Tygodniowa szansa przeziębienia (rozkład wg wag frekwencji, średnio 2,5 rocznie). */
export function szansaPrzezieTydz(mies: number): number {
  const ulamekSezonu = CHOROBY.miesSezonu.length / 12;
  const b = CHOROBY.przezieRocznie / 52 / (CHOROBY.wagaSezon * ulamekSezonu + CHOROBY.wagaPoza * (1 - ulamekSezonu));
  return b * (sezonInfekcji(mies) ? CHOROBY.wagaSezon : CHOROBY.wagaPoza);
}
/** Tygodniowa szansa grypy (tylko w sezonie infekcji). */
export const szansaGrypyTydz = (mies: number) => (sezonInfekcji(mies) ? CHOROBY.grypaSezon / (CHOROBY.miesSezonu.length * 52 / 12) : 0);

function dzienChorob(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia) {
  if (!c.tydzien) return;
  const r = losS(s, "choroby", z.id, c.d);
  const grypa = r.f() < szansaGrypyTydz(c.mies), przezi = !grypa && r.f() < szansaPrzezieTydz(c.mies);
  if (!grypa && !przezi) return;
  z.kondycja = cl(z.kondycja + (grypa ? CHOROBY.grypaKondycja : CHOROBY.przeziKondycja), 0, 100);
  if (grypa) z.forma = Math.max(-5, z.forma + CHOROBY.grypaForma);
  const ext = (o.ext ??= {}) as Record<string, unknown>;
  const pop = ext.choroba as { d: number; rodzaj: string } | undefined; // poprzednia infekcja osoby — kolejny wpis jej nie powtarza
  ext.choroba = { d: dzienS(s), rodzaj: grypa ? "grypa" : "przeziębienie" };
  // dopisek tylko w dzienniku postaci gracza (dziennik jednej osoby bez powtórek); skutki choroby te same dla każdego
  const zn = pop && decydujeGracz(s, z.id) ? (() => { const d = new Date(pop.d * 86400000); return ` Poprzednio: ${pop.rodzaj} ${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}.`; })() : "";
  logS(s, o, "zdrowie", grypa ? "🤒" : "🤧", (grypa ? "Grypa — kilka dni w łóżku, kondycja wyraźnie w dół. Lekarz klubu dobiera leki dozwolone." : "Przeziębienie — katar i słabsze treningi, kondycja trochę w dół. Leki tylko przez lekarza klubu (antydoping).") + zn, 2);
}

zarejestrujSmaczek({ kod: "choroby", nazwa: "Choroby i infekcje", ikona: "🤧", punkt: 16, init: () => {}, dzien: (s, z, o, c) => dzienChorob(s, z, o, c) });
