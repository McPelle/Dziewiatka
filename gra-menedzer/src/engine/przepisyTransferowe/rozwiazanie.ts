// P73 — rozwiązanie kontraktu z ważnej przyczyny (RSTP FIFA):
//  • art. 14bis — zaległości co najmniej dwóch miesięcznych pensji: zawodnik pisemnie wzywa klub do zapłaty i daje mu co
//    najmniej 15 dni; dopiero po bezskutecznym terminie może rozwiązać umowę (tu: wniosek do izby — kontrakty/spory.ts).
//  • art. 15 — sportowo uzasadniona przyczyna: zawodnik uznany (established professional), który zagrał w mniej niż 10%
//    oficjalnych meczów klubu w sezonie, może rozwiązać umowę w ciągu 15 dni po ostatnim oficjalnym meczu sezonu;
//    bez sankcji sportowych (odszkodowanie możliwe — model gry: izba go nie zasądza).
//  • art. 17 — skutki rozwiązania bez ważnej przyczyny / z winy strony: odszkodowanie (tu: rozwiązanie z winy klubu po 14bis —
//    klub płaci zawodnikowi pozostałą wartość umowy, ograniczoną do jednego sezonu, i ponosi zakaz rejestracji jak dotąd).
// Jedna reguła dla zawodnika kariery (decyzja gracza), zawodników klubu menedżera i klubów AI (decyzja AI).
import type { Klub, StanGry, Zawodnik } from "../types";
import { wiadomosc } from "../sezon";
import { chronieniZawodnicy } from "../swiat";
import { zapiszTransfer } from "../rejestrTransferow";
import { imieINazwisko } from "../odmiana";
import { ksieguj } from "../ksiegaFinansow/ksiega";
import { klubPlaci, portfelZawodnika } from "../kontrakty/portfel";
import { dzienK, wiescK } from "../kontrakty/stan";
import { poZmianieKlubu } from "../kontrakty/haki";
import { losPT } from "./los";
import { stanPT } from "./typy";

export const DNI_WEZWANIA = 15;          // art. 14bis ust. 1: co najmniej 15 dni na zapłatę
export const KOLEJEK_ZALEGLOSCI = 8;      // ≈ 2 miesiące (kolejka ≈ tydzień)
export const PROG_MECZOW_ART15 = 0.1;     // art. 15: mniej niż 10% oficjalnych meczów

/** Wezwanie klubu do zapłaty na piśmie (art. 14bis). Zwraca błąd albo null. */
export function wezwijDoZaplaty(s: StanGry, zid: string): string | null {
  const z = s.zawodnicy[zid]; if (!z?.klubId) return "Zawodnik nie ma klubu.";
  const p = portfelZawodnika(s, zid);
  if (p.kolejkiZaleglosci < KOLEJEK_ZALEGLOSCI) return `Wezwanie z art. 14bis przysługuje po co najmniej dwóch miesiącach zaległości (${p.kolejkiZaleglosci}/${KOLEJEK_ZALEGLOSCI} kolejek).`;
  if (p.wezwanie != null) return "Wezwanie już wysłane — klub ma 15 dni na zapłatę.";
  p.wezwanie = dzienK(s);
  const k = s.kluby[z.klubId];
  if (zid === s.karieraZawodnika?.zawodnikId) wiescK(s, zid, "✉️", `Wysłałeś ${k?.nazwa ?? "klubowi"} pisemne wezwanie do zapłaty zaległości — klub ma ${DNI_WEZWANIA} dni. Potem możesz rozwiązać kontrakt z winy klubu.`);
  else if (k?.id === s.mojKlub && !s.karieraZawodnika) wiadomosc(s, `✉️ ${imieINazwisko(z)} wzywa klub na piśmie do zapłaty zaległych pensji (art. 14bis) — ${DNI_WEZWANIA} dni, potem może rozwiązać kontrakt z winy klubu.`);
  return null;
}

/** Czy termin z wezwania minął bez zapłaty (warunek rozwiązania z art. 14bis). */
export function terminWezwaniaMinal(s: StanGry, zid: string): boolean {
  const p = s.kontrakty?.portfele[zid];
  return !!p && p.wezwanie != null && dzienK(s) - p.wezwanie >= DNI_WEZWANIA && p.kolejkiZaleglosci >= KOLEJEK_ZALEGLOSCI;
}

/** Art. 17: odszkodowanie przy rozwiązaniu z winy klubu — pozostała wartość umowy (pensja × kolejki do końca, maks. jeden sezon). */
export function odszkodowanieArt17(s: StanGry, z: Zawodnik): number {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; if (!k) return 0;
  const kolejek = s.ligi[k.poziom - 1]?.terminarz.length ?? 30;
  const zostalo = Math.max(0, kolejek - s.kolejka) + Math.max(0, z.kontraktDo - s.sezon) * kolejek;
  return Math.round(Math.min(zostalo, kolejek) * (z.pensja ?? 0) / 100) * 100;
}
/** Wypłata odszkodowania z art. 17 (klub → zawodnik), księgowana jako kara. */
export function zaplacOdszkodowanie(s: StanGry, z: Zawodnik, k: Klub): number {
  const kw = odszkodowanieArt17(s, z); if (kw <= 0) return 0;
  k.kasa -= kw; ksieguj(s, k.id, -kw, "kary");
  const p = portfelZawodnika(s, z.id); p.saldo += kw;
  return kw;
}

/** Art. 15: czy zawodnik spełnia warunki sportowo uzasadnionej przyczyny (liczone po ostatniej kolejce, przed zerowaniem statystyk). */
export function sportowaPrzyczyna(s: StanGry, z: Zawodnik, k: Klub, prog: number, kolejek: number): boolean {
  if (z.kontraktTyp !== "zawodowy" || z.wiek < 21 || z.macierzysty || z.kontraktDo <= s.sezon || z.umiej < prog) return false;
  return (z.mecze ?? 0) < kolejek * PROG_MECZOW_ART15 && !(z.kontuzja > 0) && k.zawodnicy.includes(z.id);
}

/** Rozwiązanie ze sportowo uzasadnionej przyczyny (art. 15) — wspólne wykonanie. */
export function rozwiazArt15(s: StanGry, z: Zawodnik, k: Klub, mecze: number, kolejek: number): void {
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id);
  zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
  z.klubId = null; z.kontraktDo = s.sezon; delete z.klauzula; if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
  if (k.id === s.mojKlub && !s.karieraZawodnika) {
    s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id); if (s.kapitan === z.id) s.kapitan = null;
    wiadomosc(s, `📜 ${imieINazwisko(z)} rozwiązał kontrakt ze sportowo uzasadnionej przyczyny: jako zawodnik uznany zagrał w ${mecze} z ${kolejek} meczów (<10%). Odchodzi jako wolny zawodnik — bez kar sportowych.`);
  }
  const p = s.kontrakty?.portfele[z.id]; if (p) delete p.sportowa;
  if (z.id === s.karieraZawodnika?.zawodnikId) { wiescK(s, z.id, "📜", `Rozwiązałeś kontrakt z ${k.nazwa} ze sportowo uzasadnionej przyczyny (${mecze} z ${kolejek} meczów). Jesteś wolnym zawodnikiem — bez kar sportowych.`); poZmianieKlubu(s, z, null, "rozwiazanie"); }
}

/** Koniec sezonu (sezon.ts, przed zerowaniem statystyk): art. 15 we WSZYSTKICH klubach. Zawodnik kariery dostaje prawo
 *  (15 dni na decyzję), pozostali — decyzja AI (chce odejść albo niskie morale, rzut 50%). */
export function art15KoniecSezonu(s: StanGry): void {
  const kariera = s.karieraZawodnika?.zawodnikId;
  for (const k of Object.values(s.kluby)) {
    const lg = s.ligi[k.poziom - 1]; const kolejek = lg?.terminarz.length ?? 0; if (!kolejek) continue;
    const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
    const prog = kadra[Math.min(kadra.length - 1, 13)]?.umiej ?? 0; // „uznany” = w czołowej czternastce kadry (model gry)
    for (const z of kadra) {
      if (!sportowaPrzyczyna(s, z, k, prog, kolejek)) continue;
      if (z.id === kariera) {
        portfelZawodnika(s, z.id).sportowa = { sezon: s.sezon, do: dzienK(s) + DNI_WEZWANIA };
        wiescK(s, z.id, "📜", `Zagrałeś w ${z.mecze ?? 0} z ${kolejek} meczów (<10%). Jako zawodnik uznany możesz w ciągu ${DNI_WEZWANIA} dni rozwiązać kontrakt ze sportowo uzasadnionej przyczyny (Kontrakt → izba).`);
        continue;
      }
      const r = losPT(s, "art15", z.id, s.sezon);
      if (!(z.prosiOTransfer || z.morale < 35) || !r.szansa(0.5)) continue;
      rozwiazArt15(s, z, k, z.mecze ?? 0, kolejek);
    }
  }
}

/** Raz na kolejkę: kluby AI z zaległościami (ta sama granica co klubPlaci) — zawodowi zawodnicy idą drogą 14bis
 *  (wezwanie → 15 dni → wniosek o rozwiązanie z winy klubu). Klub menedżera ma tę samą drogę w wydzialGier.ts. */
export function zaleglosciKlubowAI(s: StanGry, zlozWniosek: (zid: string) => void): void {
  const st = stanPT(s); const chron = chronieniZawodnicy(s);
  for (const k of Object.values(s.kluby)) {
    if (k.id === s.mojKlub && !s.karieraZawodnika) continue; // klub menedżera: wydzialGier.ts (W.zaleglosci)
    if (klubPlaci(s, k.id)) { if (st.zal[k.id]) { delete st.zal[k.id]; for (const id of k.zawodnicy) { const p = s.kontrakty?.portfele[id]; if (p && id !== s.karieraZawodnika?.zawodnikId) { p.kolejkiZaleglosci = 0; delete p.wezwanie; } } } continue; }
    const n = (st.zal[k.id] = (st.zal[k.id] ?? 0) + 1);
    if (n < KOLEJEK_ZALEGLOSCI) continue;
    const r = losPT(s, "wezw", k.id, s.sezon, s.kolejka);
    // najwyżej jeden zawodnik na kolejkę wysyła wezwanie, najwyżej jeden składa wniosek (po upływie 15 dni)
    const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && z.kontraktTyp === "zawodowy" && z.id !== s.karieraZawodnika?.zawodnikId && !chron.has(z.id));
    const gotowy = zaw.find((z) => terminWezwaniaMinal(s, z.id) && !(s.kontrakty?.spory ?? []).some((x) => x.zid === z.id && x.st === "toczy"));
    if (gotowy) zlozWniosek(gotowy.id);
    const nowy = r.szansa(0.3) ? r.wybierz(zaw.filter((z) => s.kontrakty?.portfele[z.id]?.wezwanie == null)) : undefined;
    if (nowy) { const p = portfelZawodnika(s, nowy.id); p.kolejkiZaleglosci = Math.max(p.kolejkiZaleglosci, n); wezwijDoZaplaty(s, nowy.id); }
  }
}

/** Klub wyrównał zaległości — wezwanie traci znaczenie. */
export function wyczyscWezwanie(s: StanGry, zid: string): void { const p = s.kontrakty?.portfele[zid]; if (p) delete p.wezwanie; }
