// P72: umowy wstępne zawierane przez kluby AI (obie kariery) — ten sam stan co umowa wstępna gracza (z.przyszlyKlub),
// to samo okno (transfery.ts → oknoUmowyWstepnej) i ta sama realizacja na przełomie sezonu (transfery.ts → realizujUmowyWstepne).
// Przepis: FIFA RSTP art. 18.3 — zawodnik może zawrzeć umowę z innym klubem, gdy jego kontrakt wygasa w ciągu 6 miesięcy
// (u nas: ostatni sezon umowy, od rundy wiosennej); po wygaśnięciu przechodzi bez kwoty transferowej.
// Wynagrodzenie agenta płaci klub pozyskujący przy podpisie — tym samym kodem co gracz (generatorRynku/agenciFifa → rozliczenieAgenta).
// MODEL gry (bez potwierdzonego źródła, nie przepis): szansa ~1,2% na kolejkę dla zawodnika, który wzmocniłby kupca
// (×2 przy złym morale lub słabej relacji z trenerem), kupiec z tego samego albo wyższego szczebla, najwyżej 2 umowy wstępne
// na klub w sezonie, pensja ~115% stawki szczebla kupca (premia za przyjście bez odstępnego), bez niepełnoletnich
// (kontrakt zawodowy małoletniego — osobne reguły), bez wypożyczonych i bez postaci gracza w karierze zawodnika
// (o niej decyduje sam gracz — engine/kontrakty). Gracz dostaje wiadomość, gdy umowę podpisze jego zawodnik.
import type { Klub, StanGry, Zawodnik } from "./types";
import type { WarunkiKontraktu } from "./transfery";
import { oknoUmowyWstepnej } from "./transfery";
import { wiadomosc } from "./sezon";
import { chronieniZawodnicy, dlugoscKontraktu, koniecUmowy, kontraktTyp, nadajNumerNowemu, pensjaDla, przejscieDoKlubu, zakresUmiej } from "./swiat";
import { prowizjaAgentaDla } from "./generatorRynku/agenci";
import { rng } from "./generatorRynku/los";
import { zapiszTransfer } from "./rejestrTransferow";
import { klubGenerowany } from "./osobyGenerowane/osoby";
import { premieUmowyAI } from "./aiKlubu/premieUmowy";
import { imieINazwisko, dopKlubu, narzKlubu } from "./odmiana";

export const SZANSA_KOLEJKI = 0.012, MAX_NA_KLUB = 2, PREMIA_PENSJI = 1.15;

const klubRynku = (k: Klub | undefined) => !!k && !k.rezerwaDla && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;
const prog = (poziom: number) => { const [a, b] = zakresUmiej(poziom); return a + (b - a) * 0.4; };

/** Raz na kolejkę: kluby AI podpisują umowy wstępne z zawodnikami w ostatnich 6 miesiącach umowy. Zwraca liczbę nowych umów. */
export function umowyWstepneAI(s: StanGry, test?: { mnoznik: number; tylko: Set<string> }): number { // test — tylko scripts/umowy-wstepne
  if (!s.mojKlub || s.koniecSezonu) return 0;
  const r = rng(`umowaWstepnaAI|${s.sezon}|${s.kolejka}|${s.licznikDni ?? 0}`);
  const chron = chronieniZawodnicy(s);
  const postac = s.karieraZawodnika?.zawodnikId;
  const kupcy = Object.values(s.kluby).filter((k) => k.id !== s.mojKlub && klubRynku(k)).sort((a, b) => (a.id < b.id ? -1 : 1));
  const zajete = new Map<string, number>();
  for (const z of Object.values(s.zawodnicy)) if (z.przyszlyKlub) zajete.set(z.przyszlyKlub.klubId, (zajete.get(z.przyszlyKlub.klubId) ?? 0) + 1);
  const kand = Object.values(s.zawodnicy)
    .filter((z) => z.id !== postac && !chron.has(z.id) && !z.macierzysty && !z.test && z.wiek >= 18 && z.kontraktTyp !== "amator"
      && klubRynku(z.klubId ? s.kluby[z.klubId] : undefined) && (!test || test.tylko.has(z.id)) && !oknoUmowyWstepnej(s, z))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  let ile = 0;
  for (const z of kand) {
    const stary = s.kluby[z.klubId!];
    const zly = (z.morale ?? 60) < 40 || (z.relacja ?? 60) < 35;
    if (r.f() >= SZANSA_KOLEJKI * (test?.mnoznik ?? 1) * (zly ? 2 : 1)) continue;
    const pasuja = kupcy.filter((k) => k.id !== stary.id && k.poziom <= stary.poziom && k.poziom >= stary.poziom - 1 && (zajete.get(k.id) ?? 0) < MAX_NA_KLUB
      && z.umiej >= prog(k.poziom) && !(z.realny && klubGenerowany(k)));
    if (!pasuja.length) continue;
    const k = pasuja[Math.floor(r.f() * pasuja.length)];
    const lata = dlugoscKontraktu(k.poziom, false, z.wiek + 1);
    const pensja = Math.max(5, Math.round(pensjaDla(z.umiej, k.poziom, s) * PREMIA_PENSJI / 10) * 10);
    const prowizja = z.agent ? prowizjaAgentaDla(z.agent, pensja, lata, { wiek: z.wiek, kontraktTyp: kontraktTyp(k.poziom) }) : 0;
    if (k.kasa < prowizja + pensja * 10) continue;
    k.kasa -= prowizja;
    const warunki: WarunkiKontraktu = { pensja, lata, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja" };
    z.przyszlyKlub = { klubId: k.id, warunki, prowizja, od: s.sezon * 100 + s.kolejka };
    zajete.set(k.id, (zajete.get(k.id) ?? 0) + 1); ile++;
    if (stary.id === s.mojKlub)
      wiadomosc(s, `✍️ ${imieINazwisko(z)} podpisał umowę wstępną z ${narzKlubu(k.nazwa)} — kontrakt z Wami kończy się po sezonie, więc latem odejdzie za darmo.${s.karieraZawodnika ? "" : " Nowej umowy z Wami już nie podpisze."}`);
  }
  return ile;
}

/** Realizacja umowy wstępnej klubu AI na przełomie sezonu (wołane z realizujUmowyWstepne). */
export function realizujUmoweWstepnaAI(s: StanGry, z: Zawodnik, klubId: string, w: WarunkiKontraktu): boolean {
  const nowy = s.kluby[klubId];
  if (!nowy || nowy.wycofany || z.klubId === klubId || z.macierzysty) return false; // klub wycofany z rozgrywek — umowa wstępna upada (MODEL); zmiana ligi/statusu jej nie unieważnia
  if (z.klubId && z.kontraktDo > s.sezon) return false; // zawodnik ma już nowszą umowę — umowa wstępna bezprzedmiotowa (MODEL)
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  if (stary) stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
  s.wolni = s.wolni.filter((x) => x !== z.id);
  if (stary && stary.id === s.mojKlub) {
    s.taktyka.sklad = s.taktyka.sklad.filter((x) => x !== z.id);
    wiadomosc(s, `✈️ ${imieINazwisko(z)} odchodzi za darmo do ${dopKlubu(nowy.nazwa)} na mocy umowy wstępnej (kontrakt wygasł).`);
  }
  z.klubId = nowy.id; if (!nowy.zawodnicy.includes(z.id)) nowy.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, nowy.nazwa); zapiszTransfer(s, z, stary?.nazwa, nowy.nazwa, "umowaWstepna");
  z.pensja = w.pensja; z.kontraktTyp = kontraktTyp(nowy.poziom); z.kontraktDo = koniecUmowy(s, w.lata, z.wiek);
  premieUmowyAI(s, z, nowy);
  delete z.klauzula; z.wystawiony = undefined; z.prosiOTransfer = false;
  nadajNumerNowemu(s, nowy, z);
  return true;
}
