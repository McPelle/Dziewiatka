// P69 — wymiana zawodnik + gotówka (2.1.19): jedna wycena i jedno wykonanie dla menedżera (rynekTransferowy/operacje →
// wykonajWymiane), klubów AI (wymianyAI) i zawodnika kariery (oferta z `wym` w kontrakty/oferty.ts). Przepisy nie regulują
// wymian osobno — to dwa transfery definitywne w jednej umowie: badania obu zawodników przed podpisem (RSTP art. 18 ust. 4),
// rejestracja w oknie, klauzule sell-on obu zawodników liczone od wartości przyjętej w umowie (model gry: kwotaAI).
import type { Klub, StanGry, Zawodnik } from "../types";
import { kwotaAI } from "../generatorRynku/umowy";
import { jestAmatorem } from "../generatorRynku/amatorzy";
import { oknoSzczebla } from "../generatorRynku/okna";
import { wyplacOdsprzedaz, wiadomosc } from "../sezon";
import { chronieniZawodnicy, dlugoscKontraktu, kontraktTyp, koniecUmowy, nadajNumerNowemu, pensjaDla, przejscieDoKlubu } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { imieINazwisko } from "../odmiana";
import { zl } from "../losuj";
import { badaniaTransferuAI } from "./badania";
import { losPT } from "./los";

const r100 = (x: number) => Math.round(x / 100) * 100;
/** Wartość zawodnika `z` z klubu `od` w oczach klubu `dla` (ta sama wycena co transfer AI; amator — bez wartości). */
export const wartoscWWymianie = (s: StanGry, z: Zawodnik, od: Klub, dla: Klub) => (jestAmatorem(z) ? 0 : r100(kwotaAI(s, z, od, dla)));

/** Dopłata, której klub `b` oczekuje od `a` za wymianę za ↔ zb (ujemna — dopłaca `b`). */
export function doplataWymiany(s: StanGry, a: Klub, za: Zawodnik, b: Klub, zb: Zawodnik): number {
  return r100(wartoscWWymianie(s, zb, b, a) - wartoscWWymianie(s, za, a, b));
}

/** Wykonanie wymiany: `za` (z klubu a) ↔ `zb` (z klubu b), `doplata` płaci a (ujemna — b). Badania obu, kasa z księgowaniem,
 *  sell-on obu, rejestr „wymiana”, kontrakty na szczebel nowego klubu. Zwraca powód odmowy albo null. */
export function wykonajWymianeKlubow(s: StanGry, a: Klub, za: Zawodnik, b: Klub, zb: Zawodnik, doplata: number, opc: { zbadany?: string } = {}): string | null {
  if (za.klubId !== a.id || zb.klubId !== b.id || za.macierzysty || zb.macierzysty) return "Nieaktualne — któryś z zawodników zmienił klub.";
  for (const [z, kupiec] of [[za, b], [zb, a]] as const) {
    if (z.id === opc.zbadany) continue;
    if (!badaniaTransferuAI(s, z, kupiec.id, 1, `wym|${za.id}|${zb.id}`)) return `badania medyczne ${imieINazwisko(z)} w ${kupiec.nazwa} — wymiana zerwana`;
  }
  const va = wartoscWWymianie(s, za, a, b), vb = wartoscWWymianie(s, zb, b, a);
  if (doplata) { a.kasa -= doplata; b.kasa += doplata; ksieguj(s, a.id, -doplata, "transfery"); ksieguj(s, b.id, doplata, "transfery"); }
  if (va > 0) wyplacOdsprzedaz(s, za, va, a.id);
  if (vb > 0) wyplacOdsprzedaz(s, zb, vb, b.id);
  const przenies = (z: Zawodnik, od: Klub, dok: Klub, wart: number) => {
    od.zawodnicy = od.zawodnicy.filter((x) => x !== z.id); od.juniorzy = (od.juniorzy ?? []).filter((x) => x !== z.id);
    zapiszTransfer(s, z, od.nazwa, dok.nazwa, "wymiana", wart || undefined);
    z.klubId = dok.id; dok.zawodnicy.push(z.id); przejscieDoKlubu(s, z, dok.nazwa);
    z.pensja = Math.max(z.pensja, pensjaDla(z.umiej, dok.poziom)); z.kontraktTyp = kontraktTyp(dok.poziom);
    z.kontraktDo = koniecUmowy(s, dlugoscKontraktu(dok.poziom, false, z.wiek), z.wiek);
    delete z.klauzula; delete z.wystawiony; z.wystawionyWyp = false;
    nadajNumerNowemu(s, dok, z);
  };
  przenies(za, a, b, va); przenies(zb, b, a, vb);
  s.oferty = s.oferty.filter((o) => o.zawodnikId !== za.id && o.zawodnikId !== zb.id);
  return null;
}

/** Raz na kolejkę w oknie: kluby AI wymieniają się zawodnikami na pozycjach, których im brakuje (dopłata wg wyceny). */
export function wymianyAI(s: StanGry): void {
  const chron = chronieniZawodnicy(s);
  const r = losPT(s, "wymianyAI", s.sezon, s.kolejka);
  if (!r.szansa(0.35)) return;
  const kluby = Object.values(s.kluby).filter((k) => (k.id !== s.mojKlub || !!s.karieraZawodnika) && !k.rezerwaDla && k.zawodnicy.length >= 18 && oknoSzczebla(s, k.poziom));
  const a = r.wybierz(kluby); if (!a) return;
  const ile = (k: Klub, poz: string) => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === poz).length;
  const POZ = ["BR", "OBR", "POM", "NAP"] as const;
  const brakA = [...POZ].sort((x, y) => ile(a, x) - ile(a, y))[0], nadA = [...POZ].sort((x, y) => ile(a, y) - ile(a, x))[0];
  if (brakA === nadA) return;
  const b = r.wybierz(kluby.filter((k) => k.id !== a.id && Math.abs(k.poziom - a.poziom) <= 1 && ile(k, brakA) > ile(k, nadA)));
  if (!b) return;
  const wolny = (k: Klub, poz: string) => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.poz === poz && !z.macierzysty && !chron.has(z.id) && !z.przyszlyKlub && !jestAmatorem(z)).sort((x, y) => x.umiej - y.umiej);
  const zb = wolny(b, brakA)[1] ?? wolny(b, brakA)[0], za = wolny(a, nadA)[1] ?? wolny(a, nadA)[0];
  if (!za || !zb) return;
  const d = doplataWymiany(s, a, za, b, zb);
  if ((d > 0 && a.kasa < d) || (d < 0 && b.kasa < -d) || Math.abs(d) > Math.max(wartoscWWymianie(s, za, a, b), wartoscWWymianie(s, zb, b, a))) return;
  if (wykonajWymianeKlubow(s, a, za, b, zb, d)) return;
  if (a.poziom === s.kluby[s.mojKlub]?.poziom) wiadomosc(s, `🔄 Wymiana w lidze: ${imieINazwisko(za)} (${a.nazwa}) ↔ ${imieINazwisko(zb)} (${b.nazwa})${d ? `, dopłata ${zl(Math.abs(d))}` : ""}.`);
}

/** Kandydat do wymiany: zawodnik klubu `kupiec` na pozycji `z`, którego oddałby w rozliczeniu (nie chroniony, nie wypożyczony). */
export function kandydatWymiany(s: StanGry, kupiec: Klub, z: Zawodnik): Zawodnik | undefined {
  const chron = chronieniZawodnicy(s);
  return kupiec.zawodnicy.map((id) => s.zawodnicy[id]).filter((x): x is Zawodnik => !!x && x.id !== z.id && x.poz === z.poz && !x.macierzysty && !chron.has(x.id) && !x.przyszlyKlub && !jestAmatorem(x) && x.umiej < z.umiej)
    .sort((x, y) => y.umiej - x.umiej)[0];
}
