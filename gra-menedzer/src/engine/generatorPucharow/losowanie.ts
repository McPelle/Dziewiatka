// Losowanie par rundy pucharu wg regulaminów (jeden kod dla symulacji kraju i silnika gry):
//  • STS PP runda wstępna — stały schemat par (pkt 4.2);
//  • STS PP I runda — koszyk I (zdobywcy PP ZPN, zawsze gospodarze) i koszyk II (pozostali): każdy z koszyka I dostaje rywala
//    z koszyka II, reszta koszyka II losowana między sobą (pkt 5.2, 11.2);
//  • od 1/16 (i PP ZPN) — jeden koszyk; gospodarz: drużyna z niższej klasy w bieżącym sezonie, przy równych — wylosowana jako
//    pierwsza (pkt 6.2–9.2; regulaminy ZPN); finał — teren neutralny, formalny gospodarz pierwszy wylosowany;
//  • nieparzysta liczba — ostatni wylosowany ma wolny los.
// Silnik gry (puchar.ts) losuje CAŁĄ rundę w chwili losowania (UI „losowanie na żywo” albo dzień meczu) i zapisuje ją
// w `s.puchar.losowanie` — z niej biorą się para klubu gracza i wszystkie pozostałe mecze rundy.
import { haszDna, losDna } from "../dna";
import type { StanGry } from "../types";
import { ziarnoPucharow } from "./model";

export interface WynikLosowania<T> { pary: [T, T][]; wolny?: T; kolejnosc: T[]; koszyki: { nazwa: string; druzyny: T[] }[] }

/** Czyste losowanie par (generyczne: nazwy drużyn albo id klubów). `klasa` — większa liczba = niższa klasa. */
export function losujPary<T>(pole: T[], r: () => number, o: { klasa: (t: T) => number; koszykI?: (t: T) => boolean; schemat?: [T, T][]; final?: boolean }): WynikLosowania<T> {
  const tasuj = (a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const gosp = (a: T, b: T): [T, T] => (o.final ? [a, b] : o.klasa(b) > o.klasa(a) ? [b, a] : [a, b]);
  const pary: [T, T][] = []; const kolejnosc: T[] = []; const koszyki: { nazwa: string; druzyny: T[] }[] = [];
  let zostali = [...pole];
  if (o.schemat?.length) {
    const w = new Set(pole);
    for (const [a, b] of o.schemat) if (w.has(a) && w.has(b)) { pary.push([a, b]); kolejnosc.push(a, b); }
    const uzyte = new Set(kolejnosc); zostali = zostali.filter((x) => !uzyte.has(x));
    koszyki.push({ nazwa: "schemat rundy wstępnej", druzyny: [...kolejnosc] });
  }
  if (o.koszykI) {
    const k1 = tasuj(zostali.filter(o.koszykI)), k2 = tasuj(zostali.filter((x) => !o.koszykI!(x)));
    koszyki.push({ nazwa: "koszyk I", druzyny: [...k1] }, { nazwa: "koszyk II", druzyny: [...k2] });
    const n = Math.min(k1.length, k2.length);
    for (let i = 0; i < n; i++) { pary.push([k1[i], k2[i]]); kolejnosc.push(k1[i], k2[i]); }
    zostali = [...k1.slice(n), ...k2.slice(n)];
  } else zostali = tasuj(zostali);
  if (!o.koszykI) koszyki.push({ nazwa: "jeden koszyk", druzyny: [...zostali] });
  for (let i = 0; i + 1 < zostali.length; i += 2) { pary.push(gosp(zostali[i], zostali[i + 1])); kolejnosc.push(zostali[i], zostali[i + 1]); }
  const wolny = zostali.length % 2 ? zostali[zostali.length - 1] : undefined; if (wolny !== undefined) kolejnosc.push(wolny);
  return { pary, wolny, kolejnosc, koszyki };
}

export interface LosowanieRundy { klucz: string; pary: [string, string][]; wolny?: string; koszyki: { nazwa: string; ile: number }[]; dzien?: number }
const kluczLos = (s: StanGry, faza: string, runda: number) => `${s.sezon}|${faza}|${runda}`;
type ZLos = { losowanie?: LosowanieRundy };

/** Zapisane losowanie rundy (gdy było). */
export function losowanieRundy(s: StanGry, faza: string, runda: number): LosowanieRundy | undefined {
  const l = (s.puchar as ZLos | undefined)?.losowanie; return l && l.klucz === kluczLos(s, faza, runda) ? l : undefined;
}

/** Losowanie całej rundy silnika gry (ids klubów) — raz; kolejne wywołania zwracają zapisane. */
export function losujRundeSilnika(s: StanGry, faza: "glowny" | "regionalny", runda: number, pole: string[], o: { koszykI?: (id: string) => boolean; schemat?: [string, string][]; final?: boolean; z?: string }): LosowanieRundy {
  const juz = losowanieRundy(s, faza, runda);
  // zapisane losowanie tej rundy obejmuje drużynę, której dotyczy pytanie (o.z) — zwracamy je; inaczej (np. wcześniejszy mecz
  // dochodzących pod tym samym numerem rundy etapu ZPN) losujemy rundę od nowa z pełnym polem
  if (juz && (!o.z || juz.wolny === o.z || juz.pary.some((x) => x.includes(o.z!)))) return juz;
  const unik = [...new Set(pole)].filter((id) => s.kluby[id]);
  const r = losDna(haszDna(`losowanie:${ziarnoPucharow(s)}:${kluczLos(s, faza, runda)}:${[...unik].sort().join(",")}`));
  const { z: _z, ...oL } = o; const w = losujPary(unik, r, { klasa: (id) => (s.kluby[id]?.pozaLiga ? 99 : s.kluby[id]?.poziom ?? 9), ...oL });
  const l: LosowanieRundy = { klucz: kluczLos(s, faza, runda), pary: w.pary, wolny: w.wolny, koszyki: w.koszyki.map((k) => ({ nazwa: k.nazwa, ile: k.druzyny.length })), dzien: s.licznikDni };
  if (s.puchar) (s.puchar as ZLos).losowanie = l;
  return l;
}
/** Kolejność par z losowania dla listy (pary z losowania, potem drużyny spoza niego, wolny los na końcu). */
export function kolejnoscZLosowania(l: LosowanieRundy, lista: string[], bez: string[] = []): string[] {
  const jest = new Set(lista.filter((x) => !bez.includes(x))); const out: string[] = [];
  for (const [a, b] of l.pary) if (jest.has(a) && jest.has(b)) { out.push(a, b); jest.delete(a); jest.delete(b); }
  const reszta = [...jest].filter((x) => x !== l.wolny); if (l.wolny && jest.has(l.wolny)) reszta.push(l.wolny);
  return [...out, ...reszta];
}
