// Haki poziomu trudności — małe, czyste funkcje wołane z istniejących modułów (jedna linia w miejscu użycia).
// Bez importów silnika poza typami i taktyka.ts (starcie kształtów) — bez cykli.
import { korektaProguZwolnienia } from "../zarzad/prezes"; // sesja 6 (zgoda koordynatora): charakter prezesa w decyzjach zarządu
import type { StanGry } from "../types";
import { parametryTrudnosci, poziomTrudnosci } from "./poziomy";

const kl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Deterministyczny hasz (0–1) — decyzje trenera AI muszą być te same przy każdym wywołaniu (podgląd = mecz). */
export function hasz01(...k: (string | number)[]): number {
  let h = 2166136261 >>> 0; const t = k.join("|");
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// ——— pieniądze (ksiegaFinansow/ksiega.ts: wplac) ———
/** Wpływ dla klubu gracza po uwzględnieniu poziomu (sponsorzy, dotacje). */
export function korektaWplywu(s: StanGry, klubId: string, kwota: number, kat: string): number {
  if (klubId !== s.mojKlub || kwota <= 0 || (kat !== "sponsorzy" && kat !== "dotacje") || !s.trudnosc) return kwota;
  return kwota * parametryTrudnosci(s).wplywy;
}

// ——— zarząd (sezon.ts) ———
/** Przesunięcie „zasłużonego” zaufania zarządu (oczekiwania wg poziomu). */
export const oczekiwaniaZarzadu = (s: StanGry, zasluzone: number) => kl(zasluzone + parametryTrudnosci(s).oczekiwania, 0, 100);
/** Właściciel-założyciel (sesja 6, MODEL): kariera menedżera we własnym klubie założonym jako spółka (sp. z o.o. / S.A.,
 *  engine/zakladanieKlubu) — gracz jest wspólnikiem i prezesem, więc zarząd, który sam powołał, nie może go zwolnić
 *  (KSH: zarząd spółki powołują wspólnicy). Zostają nacisk i wiadomości; z pracy odchodzi tylko sam (rozstanie) albo
 *  gdy klub wypada z piramidy / upada. Stowarzyszenie i UKS — zarząd wybierają członkowie, zwolnienie możliwe. */
export function wlascicielZalozyciel(s: StanGry): boolean {
  if (s.karieraZawodnika) return false;
  const k = s.kluby[s.mojKlub]; if (!k?.wlasny) return false;
  const f = k.zakladanie?.forma;
  return f ? f === "spzoo" || f === "sa" : k.wlasciciel === "spolka" || k.wlasciciel === "inwestor";
}
/** Wiadomość o nacisku wspólników najwyżej raz na 4 kolejki (deterministycznie, bez losowania). */
export const naciskWspolnikow = (s: StanGry) => s.kolejka % 4 === 0;
/** Zwolnienie w trakcie sezonu: próg zaufania i najwcześniejsza kolejka. */
export function zwolnienieWSezonie(s: StanGry, kolejek: number): boolean {
  const P = parametryTrudnosci(s);
  return s.zarzad <= P.progZwolnienia + korektaProguZwolnienia(s) && s.kolejka >= Math.min(16, Math.ceil(kolejek * P.odKolejki)); // sesja 6: charakter prezesa (zarzad/prezes.ts, MODEL)
}
/** Próg zwolnienia po sezonie. */
export const progZwolnieniaPoSezonie = (s: StanGry) => parametryTrudnosci(s).progZwolnieniaKoniec + korektaProguZwolnienia(s); // sesja 6: charakter prezesa

// ——— kibice (zaufanieKibicow/model.ts: zmienZaufanie) ———
export function korektaKibicow(s: StanGry, d: number): number {
  if (!s.trudnosc || !Number.isFinite(d)) return d;
  const P = parametryTrudnosci(s);
  return d < 0 ? d * P.kibiceKary : d * P.kibiceNagrody;
}

// ——— rynek transferowy (transfery.ts, sezon.ts) ———
export const cenaKlubuAI = (s: StanGry, ask: number) => ask * parametryTrudnosci(s).cenaAI;
export const progKontryAI = (s: StanGry) => parametryTrudnosci(s).progKontry;
export const rundyKlubuAI = (s: StanGry) => parametryTrudnosci(s).rundyKlubu;
export const szansaKonkurencji = (s: StanGry) => parametryTrudnosci(s).konkurencja;
export const ofertaKupcaAI = (s: StanGry, kwota: number) => kwota * parametryTrudnosci(s).ofertyAI;
export const rundyZawodnika = (s: StanGry) => parametryTrudnosci(s).zawRundy;
export const progZawodnika = (s: StanGry) => parametryTrudnosci(s).zawProg;
export const zadaniaZawodnika = (s: StanGry, pensja: number) => Math.round((pensja * parametryTrudnosci(s).zawZadania) / 10) * 10;

// ——— skauting (skauting.ts: sporzadzRaport) ———
/** Połowa szerokości widełek raportu po uwzględnieniu poziomu. */
export const mglaRaportu = (s: StanGry, w: number) => Math.max(0, Math.round(w * parametryTrudnosci(s).mglaSkautow + (poziomTrudnosci(s) === "legendarny" ? 1 : 0)));

// ——— zdrowie (urazy.ts, sezon.ts) ———
export const dniUrazu = (s: StanGry, dni: number) => dni * parametryTrudnosci(s).urazyDni;
export const wagaCiezkiegoUrazu = (s: StanGry) => parametryTrudnosci(s).urazyCiezkie;
export const premiaRegeneracji = (s: StanGry) => parametryTrudnosci(s).regeneracja;
export const szansaPrzeciazenia = (s: StanGry, p: number) => p * parametryTrudnosci(s).przeciazenie;

// ——— oferty pracy (ofertyPracy.ts) ———
export const szansaOfertyPracy = (s: StanGry, p: number) => p * parametryTrudnosci(s).ofertyPracy;
export const liczbaOfertPracy = (s: StanGry, n: number) => Math.max(1, Math.round(n * Math.sqrt(parametryTrudnosci(s).ofertyPracy)));
/** Łatwy: dobra opinia wystarcza (zarząd ≥ 60 zamiast sukcesu) do ofert po sezonie. */
export const ofertyBezSukcesu = (s: StanGry) => parametryTrudnosci(s).ofertyPracy >= 1.3 && s.zarzad >= 60;

// ——— trener AI (silnikSymulacja/trenerMeczu.ts) ———
export const bystroscTrenera = (s: StanGry) => parametryTrudnosci(s).bystrosc;
