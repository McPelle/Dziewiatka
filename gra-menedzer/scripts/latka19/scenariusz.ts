// Łatka 1.9 — wspólny scenariusz testów kibiców (scripts/latka19, scripts/latka110, scripts/parytet-trybow): świat testowy
// kariery menedżera (`swiat`) i — od scalenia z 2.0 — PRAWDZIWA kariera zawodnika z kreatora w tym samym świecie i klubie
// (`swiatKariery`); mecz klubu gracza z relacją kibiców (relacja zmieniona w grze — ten sam mechanizm co dane) rozgrywany pełną
// kolejką silnika, w obu trybach krok w krok (scripts/parytet-trybow/krokWKrok.ts).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { zapewnijLudziSwiata } from "../../src/engine/ludzieSwiata";
import { paryDanych, profilKibicowMeczu } from "../../src/engine/kibiceRelacje";
import { klubyStartowe, stworzKariereZawodnika } from "../../src/engine/karieraZawodnika";
import { krokWKrok } from "../parytet-trybow/krokWKrok";
import type { StanGry } from "../../src/engine/types";

// ——— świat testowy (kariera menedżera) ———
export function swiat(ziarno: number): StanGry {
  ustawZiarno(ziarno);
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Jan Testowy", sc);
  rozpocznijKariere(s, s.ligi[2].kluby[0]); // klub z ruchem kibicowskim (szczebel centralny) — impreza masowa
  zapewnijLudziSwiata(s);
  return s;
}
/**
 * Parytet z PRAWDZIWĄ karierą zawodnika (2.0): ten sam świat i ziarno; zawodnik startuje kreatorem (akademia U-19 klubu
 * szczebla centralnego z województwa ścieżki — klub z ruchem kibicowskim, impreza masowa), menedżer obejmuje ten sam klub
 * (asystent ustala skład — jak trener AI w karierze zawodnika). Od startu kariery ten sam strumień losowań w obu trybach.
 */
export function swiatKariery(ziarno: number, tryb: "menedzer" | "zawodnik"): StanGry {
  ustawZiarno(ziarno);
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Jan Testowy", sc);
  const kl = klubyStartowe(s, "akademiaU19").find((k) => k.poziom === 3) ?? klubyStartowe(s, "akademiaU19")[0];
  if (tryb === "zawodnik") stworzKariereZawodnika(s, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "akademiaU19", klubId: kl.klubId });
  else { // menedżer o tym samym nazwisku co „trener świata” kariery zawodnika (trener klubu) — kronika świata z tego samego ziarna
    const k0 = s.kluby[kl.klubId]; s.trener = `${k0.trenerImie ?? "Jan"} ${k0.trenerNazwisko ?? "Nowak"}`.trim();
    rozpocznijKariere(s, kl.klubId); s.taktyka.auto = true;
  }
  ustawZiarno(ziarno + 1);
  zapewnijLudziSwiata(s);
  return s;
}

export function paraWSwiecie(s: StanGry, typ: "zgoda" | "kosa"): [string, string] | null {
  const pierwsze = Object.values(s.kluby).filter((k) => k && !k.rezerwaDla);
  const poNazwie = new Map(pierwsze.map((k) => [k.nazwa, k.id]));
  for (const [a, b, t] of paryDanych()) if ((typ === "kosa" ? t === "kosa" : t !== "kosa") && poNazwie.has(a) && poNazwie.has(b)) return [poNazwie.get(a)!, poNazwie.get(b)!];
  return null;
}

// ——— 3. pełna kolejka w obu trybach (krok w krok) ———
export type Wynik = { teksty: string[]; stan: string; kat: number; zagrany: boolean };
const WPISY = /Kategoria meczu|Mecz przyjaźni|kosą|meczu podwyższonego ryzyka|Gwizdy|z kosą/;
/**
 * Rejestrator wpisów skrzynki na czas jednego kroku: każdy wpis dodany do s.wiadomosci (unshift/push albo nowa tablica) trafia do
 * `out` w kolejności dodania — ZANIM przycięcie skrzynki (skrzynka.ts, LIMIT_WIADOMOSCI) usunie go z listy. Dawniej wpisy brane
 * były z różnicy skrzynki przed i po kroku, a w dniu meczu widok menedżera dostaje ~60 wpisów (osiągnięcia, umowy sprzętowe
 * kolegów), więc wpis o meczu z kosą wypadał z jego skrzynki zależnie od liczby innych wpisów dnia (np. oferta z rynku klubów
 * UEFA, gdy dane gry są wczytane). Zwraca funkcję zdejmującą rejestrator (stan wraca do zwykłej tablicy).
 */
function rejestrujWpisy(s: StanGry, out: string[]): () => void {
  type W = StanGry["wiadomosci"];
  const znane = new Set<object>(s.wiadomosci);
  const nowe = (lista: readonly W[number][]) => { for (const w of lista) if (w && !znane.has(w)) { znane.add(w); out.push(w.tekst); } };
  const METODY = ["unshift", "push"] as const;
  const opakuj = (l: W): W => {
    for (const f of METODY) Object.defineProperty(l, f, { value: (...a: W) => { nowe(a); return Array.prototype[f].apply(l, a); }, configurable: true, writable: true, enumerable: false });
    return l;
  };
  let lista = opakuj(s.wiadomosci);
  Object.defineProperty(s, "wiadomosci", { configurable: true, enumerable: true, get: () => lista, set: (v: W) => { nowe(v); lista = opakuj(v); } });
  return () => {
    for (const f of METODY) delete (lista as unknown as Record<string, unknown>)[f];
    Object.defineProperty(s, "wiadomosci", { value: lista, configurable: true, enumerable: true, writable: true });
  };
}
/**
 * Mecz klubu gracza z relacją kibiców w pełnej kolejce: prawdziwa kariera zawodnika i widok menedżera tego samego świata
 * robią każdy dzień krok w krok (to samo ziarno). Wynik dla każdego trybu: wpisy o meczu, stan relacji, kategoria.
 */
/** Pełna kolejka klubu gracza z relacją krok w krok. Wpisy o meczu muszą być identyczne; stan s.kibiceRelacje porównywany po każdym
 *  dniu — różnica dopuszczalna tylko w dniu, w którym oba tryby zużyły inną liczbę losowań (`innyLos`, krokWKrok: losZgodny), bo
 *  drużyna gracza trenuje w obu trybach inaczej (plan menedżera / trener AI + trening 1:1) i dalsze mecze świata (kary innych
 *  klubów, transfery AI) dostają inny los. `stanZgodny`: stan końcowy równy albo różnica wyłącznie z innego strumienia losowań. */
/** Stan relacji kibiców bez listy transferów (rynek AI — patrz kolejkaZRelacja). */
const bezTransferow = (x: StanGry) => JSON.stringify(x.kibiceRelacje ? { ...x.kibiceRelacje, transfery: undefined } : null);

export function kolejkaZRelacja(typ: "kosa" | "zgoda", ziarno = 1919): { m: Wynik; z: Wynik; rozne: number; dni: number; innyLos: number; stanZgodny: boolean } {
  const s = swiatKariery(ziarno, "zawodnik");
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const k0 = s.kolejka;
  const para = liga.terminarz[k0]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  const pusty: Wynik = { teksty: [], stan: "", kat: 0, zagrany: false };
  if (!para) return { m: pusty, z: pusty, rozne: 0, dni: 0, innyLos: 0, stanZgodny: true };
  const ryw = s.kluby[para[0] === s.mojKlub ? para[1] : para[0]];
  s.relacjeDyn = [{ a: s.kluby[s.mojKlub].nazwa, b: ryw.nazwa, typ, od: s.sezon }]; // relacja zmieniona w grze (ten sam mechanizm co dane)
  const kat = profilKibicowMeczu(s, para[0], para[1]).kategoria;
  const tm: string[] = [], tz: string[] = []; let ostatniM: StanGry = s;
  let nm: string[] = [], nz: string[] = [], zdejmij: (() => void)[] = [];
  const w = krokWKrok(s, (x, i) => (i < 200 && x.kolejka === k0 && !x.koniecSezonu ? "dzien" : null), ziarno * 10,
    // 2.1.20 (G6-77): transfery do klubów z relacją pochodzą z rynku AI, który w karierze zawodnika obejmuje też jego klub
    // (sezon.ts, rynek AI) — łańcuch transferów różni się z założenia: porównujemy stan bez listy, różnicę listy liczymy jako innyLos
    bezTransferow,
    { losZgodny: true,
      przedKrokiem: (m, z) => { nm = []; nz = []; zdejmij = [rejestrujWpisy(m, nm), rejestrujWpisy(z, nz)]; },
      poKroku: (m) => { for (const f of zdejmij) f(); ostatniM = m; tm.push(...nm.filter((t) => WPISY.test(t))); tz.push(...nz.filter((t) => WPISY.test(t))); } });
  return {
    m: { teksty: tm, stan: JSON.stringify(ostatniM.kibiceRelacje), kat, zagrany: ostatniM.kolejka > k0 },
    z: { teksty: tz, stan: JSON.stringify(s.kibiceRelacje), kat, zagrany: s.kolejka > k0 },
    rozne: w.rozne, dni: w.kroki, innyLos: w.innyLos + (JSON.stringify(ostatniM.kibiceRelacje?.transfery ?? []) === JSON.stringify(s.kibiceRelacje?.transfery ?? []) ? 0 : 1),
    stanZgodny: bezTransferow(ostatniM) === bezTransferow(s) || w.innyLos > 0,
  };
}
