// Dynamiczna kariera: wydarzenia z życia zawodników w trakcie gry (ślub, narodziny dziecka, studia, praca,
// tęsknota za domem u obcokrajowców, oferta z zagranicy…). Lekko wpływają na morale i formę.
// Deterministyczne z ziarna osoby i licznika dni; każdy zawodnik „losowany” raz w tygodniu (koszt: ułamek pętli).
// Tylko zawodnicy wygenerowani — prawdziwym (z.realny) gra nie dopisuje życia prywatnego.
import { haszDna, losDna } from "../dna";
import { dataGry } from "../extranet";
import type { StanGry, Zawodnik } from "../types";
import type { KotwicaBio, WpisZycia } from "./typy";
import { imieINazwisko } from "../odmiana";

type R = () => number;
const wez = <T>(r: R, t: readonly T[]): T => t[Math.floor(r() * t.length) % Math.max(1, t.length)];
const polak = (z: Zawodnik) => !z.kraj || z.kraj === "Polska";
const MAX_WPISOW = 12;

const IMIONA_C = ["Zosia", "Hania", "Lena", "Maja", "Julia", "Ola", "Pola", "Nela", "Lilka", "Ania", "Basia", "Marysia", "Tosia", "Iga", "Natalka", "Gabrysia"];
const IMIONA_S = ["Antek", "Kuba", "Staś", "Franek", "Jaś", "Tymek", "Filip", "Szymek", "Leon", "Kacper", "Wojtek", "Ignaś", "Mikołaj", "Olek", "Bartek", "Michaś"];

export interface StanRodziny { zw: 0 | 1 | 2 | 3; dzieci: { p: "c" | "s"; i?: string }[] }

/** Stan rodzinny: baza z kotwicy (wiek w chwili „poznania”) + wydarzenia z gry. Bez danych wrażliwych. */
export function stanRodziny(z: Zawodnik, kot: KotwicaBio): StanRodziny {
  const r = losDna(haszDna(`${kot.x}|rodzinaBaza`));
  const w = kot.w;
  let zw: 0 | 1 | 2 | 3 = 0;
  const dzieci: StanRodziny["dzieci"] = [];
  if (w >= 18 && r() < (w < 21 ? 0.4 : w < 25 ? 0.6 : 0.78)) {
    zw = 1;
    const pM = w < 22 ? 0.04 : w < 25 ? 0.22 : w < 28 ? 0.48 : w < 32 ? 0.68 : 0.8;
    if (r() < pM) zw = 3; else if (w >= 22 && r() < 0.15) zw = 2;
    const pD = zw === 3 ? (w < 25 ? 0.25 : w < 28 ? 0.5 : w < 32 ? 0.75 : 0.85) : 0.08;
    if (r() < pD) { const n = 1 + (w >= 27 && r() < 0.45 ? 1 : 0) + (w >= 31 && r() < 0.2 ? 1 : 0); for (let i = 0; i < n; i++) dzieci.push({ p: r() < 0.5 ? "c" : "s" }); }
  }
  if (!polak(z)) dzieci.forEach((d) => delete d.i);
  for (const [, kod, arg] of kot.z ?? []) {
    if (kod === "poznal" && zw === 0) zw = 1;
    else if (kod === "zareczyny") zw = Math.max(zw, 2) as 2 | 3;
    else if (kod === "slub") zw = 3;
    else if (kod === "dziecko") { const [p, i] = (arg ?? "s").split(":"); dzieci.push({ p: p === "c" ? "c" : "s", i: i || undefined }); }
    else if (kod === "rozstanie" && zw < 3) zw = 0;
  }
  return { zw, dzieci };
}

/** Opisy wpisów (oś czasu w profilu; 3. osoba, krótko). */
export const OPIS_ZYCIA: Record<string, (z: Zawodnik, arg?: string) => string> = {
  poznal: () => "w szatni gruchnęła wieść o nowej dziewczynie",
  rozstanie: () => "rozstał się z partnerką — ciężki czas",
  zareczyny: () => "zaręczył się",
  slub: () => "wziął ślub; koledzy z drużyny zrobili szpaler przed salą weselną",
  dziecko: (_z, a) => { const [p, i] = (a ?? "s").split(":"); return p === "c" ? `został ojcem — na świat przyszła córka${i ? ` ${i}` : ""}` : `został ojcem — na świat przyszedł syn${i ? ` ${i}` : ""}`; },
  studia: (_z, a) => `rozpoczął studia${a ? ` (${a})` : ""}`,
  sesja: () => "sesja egzaminacyjna — noce nad notatkami zamiast snu",
  dyplom: () => "obronił dyplom",
  praca: (_z, a) => `zaczął nową pracę${a ? ` — ${a}` : ""}`,
  awansPraca: () => "dostał awans w pracy",
  zmiany: () => "w pracy przesunięto go na nocne zmiany",
  utrataPracy: () => "stracił pracę — zakład ograniczył zatrudnienie",
  tesknota: () => "tęskni za domem i rodziną; trudniejszy okres",
  odwiedziny: () => "odwiedziła go rodzina z kraju",
  ofertaPracyZagr: (_z, a) => `dostał propozycję dobrze płatnej pracy ${a ?? "za granicą"} — bije się z myślami`,
  ofertaKlubZagr: (_z, a) => `agent sygnalizuje zainteresowanie klubu ${a ?? "z zagranicy"}`,
  dom: () => "zaczął budowę domu — weekendy spędza na budowie",
  mieszkanie: () => "kupił pierwsze własne mieszkanie",
  prawoJazdy: () => "zdał egzamin na prawo jazdy (za drugim podejściem)",
  matura: () => "zdał maturę",
  uefaC: () => "zrobił kurs trenerski UEFA C",
  dziadek: () => "na mecz pierwszy raz przyjechał dziadek — występ zadedykował właśnie jemu",
  wyroznienie: () => "dostał wyróżnienie dla sportowca roku w rodzinnej gminie",
  weseleBrata: () => "wesele brata w weekend — w poniedziałek trening był ciężki",
};

interface Def { kod: string; waga: number; warunek: (z: Zawodnik, k: Kontekst) => boolean; morale: number; forma: number; kondycja?: number; arg?: (z: Zawodnik, k: Kontekst, r: R) => string | undefined; jednorazowe?: boolean }
interface Kontekst { s: StanGry; kot: KotwicaBio; rodz: StanRodziny; mies: number; ma: (kod: string) => boolean; ile: (kod: string) => number; sezonyWKlubie: number; ostatnio: (kod: string, dni: number) => boolean; d: string }

const KIERUNKI = ["wychowanie fizyczne", "fizjoterapia", "zarządzanie", "budownictwo", "informatyka", "logistyka", "dietetyka"];
const PRACE = ["jako kierowca w firmie transportowej", "w hurtowni budowlanej", "jako magazynier", "w warsztacie samochodowym", "na budowie", "w firmie sponsora klubu", "jako trener dzieci w szkółce", "jako handlowiec", "w zakładzie produkcyjnym, na zmiany"];
const KRAJE_PRACY = ["w Norwegii", "w Holandii", "w Niemczech", "w Irlandii", "na Islandii", "w Belgii"];
const LIGI_ZAGR = ["z ligi czeskiej", "z ligi słowackiej", "z ligi cypryjskiej", "z drugiej ligi niemieckiej", "z ligi kazachskiej", "z ligi izraelskiej", "z ligi greckiej", "z ligi węgierskiej"];

const DEFS: Def[] = [
  { kod: "poznal", waga: 3, warunek: (z, k) => z.wiek >= 18 && k.rodz.zw === 0 && !k.ostatnio("rozstanie", 120), morale: 3, forma: 0.2 },
  { kod: "rozstanie", waga: 0.8, warunek: (z, k) => z.wiek >= 19 && (k.rodz.zw === 1 || k.rodz.zw === 2) && k.rodz.dzieci.length === 0 && !k.ostatnio("poznal", 200), morale: -6, forma: -0.6 },
  { kod: "zareczyny", waga: 2.5, warunek: (z, k) => z.wiek >= 21 && k.rodz.zw === 1 && !k.ostatnio("poznal", 240), morale: 3, forma: 0.2 },
  { kod: "slub", waga: 6, warunek: (z, k) => z.wiek >= 22 && k.rodz.zw === 2 && k.mies >= 5 && k.mies <= 9 && !k.ostatnio("zareczyny", 180), morale: 5, forma: 0.3, kondycja: -4 },
  { kod: "dziecko", waga: 1.1, warunek: (z, k) => z.wiek >= 22 && (k.rodz.zw === 3 || (k.rodz.zw >= 1 && z.wiek >= 26)) && k.rodz.dzieci.length < 3 && !k.ostatnio("dziecko", 420) && !k.ostatnio("slub", 120), morale: 7, forma: 0.4, kondycja: -6,
    arg: (z, _k, r) => { const c = r() < 0.5; return polak(z) ? `${c ? "c" : "s"}:${wez(r, c ? IMIONA_C : IMIONA_S)}` : c ? "c" : "s"; } },
  { kod: "studia", waga: 1.5, jednorazowe: true, warunek: (z, k) => polak(z) && z.wiek >= 18 && z.wiek <= 24 && (k.mies === 10 || k.mies === 9) && z.kontraktTyp !== "zawodowy", morale: 2, forma: 0, arg: (_z, _k, r) => wez(r, KIERUNKI) },
  { kod: "sesja", waga: 4, warunek: (z, k) => k.ma("studia") && !k.ma("dyplom") && (k.mies === 1 || k.mies === 2 || k.mies === 6) && !k.ostatnio("sesja", 90), morale: -2, forma: -0.5, kondycja: -4 },
  { kod: "dyplom", waga: 3, jednorazowe: true, warunek: (z, k) => k.ma("studia") && !k.ostatnio("studia", 700) && (k.mies === 6 || k.mies === 7 || k.mies === 9), morale: 5, forma: 0.2 },
  { kod: "praca", waga: 0.9, warunek: (z, k) => z.kontraktTyp !== "zawodowy" && z.wiek >= 19 && !k.ostatnio("praca", 300), morale: 3, forma: 0, arg: (_z, _k, r) => wez(r, PRACE) },
  { kod: "awansPraca", waga: 0.9, warunek: (z, k) => z.kontraktTyp !== "zawodowy" && z.wiek >= 23 && !k.ostatnio("awansPraca", 500), morale: 3, forma: 0 },
  { kod: "zmiany", waga: 1.2, warunek: (z, k) => z.kontraktTyp === "amator" && z.wiek >= 19 && !k.ostatnio("zmiany", 150), morale: -3, forma: -0.6, kondycja: -5 },
  { kod: "utrataPracy", waga: 0.35, warunek: (z, k) => z.kontraktTyp !== "zawodowy" && z.wiek >= 20 && !k.ostatnio("utrataPracy", 400), morale: -5, forma: -0.3 },
  { kod: "tesknota", waga: 4, warunek: (z, k) => !polak(z) && (z.polski ?? 30) < 75 && k.sezonyWKlubie <= 2 && !k.ostatnio("tesknota", 100), morale: -6, forma: -0.5 },
  { kod: "odwiedziny", waga: 2.5, warunek: (z, k) => !polak(z) && !k.ostatnio("odwiedziny", 150), morale: 5, forma: 0.3 },
  { kod: "ofertaPracyZagr", waga: 0.5, warunek: (z, k) => polak(z) && z.kontraktTyp !== "zawodowy" && z.wiek >= 20 && z.wiek <= 34 && !k.ostatnio("ofertaPracyZagr", 300), morale: -3, forma: -0.2, arg: (_z, _k, r) => wez(r, KRAJE_PRACY) },
  { kod: "ofertaKlubZagr", waga: 1.2, warunek: (z, k) => z.kontraktTyp === "zawodowy" && z.umiej >= 58 && z.wiek <= 31 && !k.ostatnio("ofertaKlubZagr", 200), morale: -2, forma: -0.2, arg: (_z, _k, r) => wez(r, LIGI_ZAGR) },
  { kod: "dom", waga: 0.7, jednorazowe: true, warunek: (z, k) => z.wiek >= 25 && k.rodz.zw >= 1 && polak(z), morale: 2, forma: -0.2, kondycja: -3 },
  { kod: "mieszkanie", waga: 0.4, jednorazowe: true, warunek: (z, k) => z.wiek >= 22 && !k.ma("dom"), morale: 3, forma: 0 },
  { kod: "prawoJazdy", waga: 1.5, jednorazowe: true, warunek: (z) => z.wiek >= 17 && z.wiek <= 20, morale: 2, forma: 0 },
  { kod: "matura", waga: 6, jednorazowe: true, warunek: (z, k) => polak(z) && z.wiek >= 18 && z.wiek <= 19 && (k.mies === 5 || k.mies === 6), morale: 4, forma: -0.2 },
  { kod: "uefaC", waga: 0.6, jednorazowe: true, warunek: (z) => z.wiek >= 27, morale: 2, forma: 0 },
  { kod: "dziadek", waga: 0.6, jednorazowe: true, warunek: (z) => polak(z) && z.wiek <= 26, morale: 4, forma: 0.3 },
  { kod: "wyroznienie", waga: 0.5, jednorazowe: true, warunek: (z, k) => polak(z) && !!k.kot.m && (z.forma ?? 0) >= 1, morale: 4, forma: 0.2 },
  { kod: "weseleBrata", waga: 0.6, jednorazowe: true, warunek: (z, k) => z.wiek >= 20 && k.mies >= 5 && k.mies <= 9, morale: 1, forma: -0.3, kondycja: -6 },
];

const P_TYDZIEN = 0.024; // ~1 wydarzenie na sezon na zawodnika
const dataTxt = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dniMiedzy = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/** Wydarzenie dla jednego zawodnika (lub null). Eksportowane dla testera. */
export function wydarzenieZawodnika(s: StanGry, z: Zawodnik, dzien: number, d: string, wymus = false): { kod: string; arg?: string; def: Def } | null {
  const kot = z.bio;
  if (!kot || z.realny) return null;
  const r = losDna(haszDna(`${kot.x}|zycie|${dzien}`));
  if (!wymus && r() >= P_TYDZIEN) return null;
  const wpisy = kot.z ?? [];
  const k: Kontekst = {
    s, kot, rodz: stanRodziny(z, kot), mies: Number(d.slice(5, 7)), d,
    ma: (kod) => wpisy.some((w) => w[1] === kod),
    ile: (kod) => wpisy.filter((w) => w[1] === kod).length,
    ostatnio: (kod, dni) => wpisy.some((w) => w[1] === kod && dniMiedzy(w[0], d) < dni),
    sezonyWKlubie: (() => { const o = z.kariera?.[z.kariera.length - 1]; return o && o.do === null ? s.sezon - o.od : 0; })(),
  };
  const kand = DEFS.filter((x) => (!x.jednorazowe || !k.ma(x.kod)) && x.warunek(z, k));
  if (!kand.length) return null;
  let suma = 0; for (const x of kand) suma += x.waga;
  let v = r() * suma, def = kand[kand.length - 1];
  for (const x of kand) { v -= x.waga; if (v <= 0) { def = x; break; } }
  return { kod: def.kod, arg: def.arg?.(z, k, r), def };
}

/** Raz dziennie (z dalejDzien): każdy zawodnik sprawdzany raz w tygodniu. Wiadomości tylko o Twoich zawodnikach. Zwraca liczbę wydarzeń. */
// hasz id zawodnika (stały) — liczony raz, nie przy każdym z ~3000 zawodników każdego dnia
const _haszId = new Map<string, number>();
const haszId = (id: string) => { let h = _haszId.get(id); if (h === undefined) { if (_haszId.size > 100000) _haszId.clear(); h = haszDna(id); _haszId.set(id, h); } return h; };
export function wydarzeniaZycia(s: StanGry): number {
  const dzien = s.licznikDni ?? 0;
  let d: string;
  try { d = dataTxt(dataGry(s)); } catch { return 0; }
  const moj = s.kluby[s.mojKlub];
  const moi = new Set<string>([...(moj?.zawodnicy ?? []), ...(moj?.juniorzy ?? [])]);
  if (moj?.rezerwaId) for (const id of s.kluby[moj.rezerwaId]?.zawodnicy ?? []) moi.add(id);
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z?.bio || z.realny) continue;
    if ((haszId(z.id) + dzien) % 7 !== 0) continue;
    const w = wydarzenieZawodnika(s, z, dzien, d);
    if (!w) continue;
    const wpis: WpisZycia = w.arg ? [d, w.kod, w.arg] : [d, w.kod];
    (z.bio.z ??= []).push(wpis);
    if (z.bio.z.length > MAX_WPISOW) z.bio.z.splice(0, z.bio.z.length - MAX_WPISOW);
    z.morale = Math.max(0, Math.min(100, (z.morale ?? 60) + w.def.morale));
    z.forma = Math.max(-5, Math.min(5, (z.forma ?? 0) + w.def.forma));
    if (w.def.kondycja) z.kondycja = Math.max(0, Math.min(100, (z.kondycja ?? 100) + w.def.kondycja));
    n++;
    if (moi.has(z.id)) {
      const ef = [w.def.morale ? `morale ${w.def.morale > 0 ? "+" : "−"}${Math.abs(w.def.morale)}` : "", w.def.forma ? `forma ${w.def.forma > 0 ? "+" : "−"}${String(Math.abs(w.def.forma)).replace(".", ",")}` : ""].filter(Boolean).join(", ");
      s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `👪 Z życia szatni — ${imieINazwisko(z)}: ${OPIS_ZYCIA[w.kod](z, w.arg)}.${ef ? ` (${ef})` : ""}` });
    }
  }
  return n;
}
