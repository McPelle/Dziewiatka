// Przepisy rynku transferowego (stan 2026/27) — w kodzie źródła, w UI tylko treść zasad (bez przypisów):
//  • Okna PZPN wg daty kalendarza (generatorRynku/okna.ts — jedna definicja dla całej gry): ligi zawodowe lato 1 VII–8 IX,
//    zima 1 II–ok. 25 II; ligi amatorskie lato 1 VII–30 IX, zima 1 II–pocz. IV. Wolny zawodnik (bez przynależności)
//    — rejestracja także poza oknem (FIFA RSTP art. 6 ust. 1; uchwała PZPN o statusie zawodników).
//  • Wypożyczenia: FIFA RSTP art. 10 (od 1 VII 2022, okres przejściowy 8 → 7 → 6): od 2024/25 klub może mieć jednocześnie
//    najwyżej 6 zawodników wypożyczonych DO siebie i 6 OD siebie, z tym samym klubem najwyżej 3 w każdą stronę; nie liczą
//    się zawodnicy do 21 lat i wychowankowie („club-trained”). Wypożyczenie trwa co najmniej do następnego okna,
//    najwyżej rok; dalsze podnajęcie zakazane. Amatorzy (umowa amatorska, karta zawodnika) — limity PZPN 8/8, 4 z jednym klubem.
//  • Rekompensata za wyszkolenie FIFA (RSTP zał. 4): kategorie klubów UEFA (I 90 000 €, II 60 000 €, III 30 000 €,
//    IV 10 000 € rocznie; lata 12–15 zawsze wg kategorii IV), należna przy pierwszym kontrakcie zawodowym i każdym
//    transferze międzynarodowym do końca sezonu 23. urodzin. Wkład solidarnościowy (zał. 5): 5% kwoty — 0,25% za każdy
//    sezon w wieku 12–15 i 0,5% za sezon w wieku 16–23. Krajowo: ekwiwalent za wyszkolenie PZPN (uchwała V/88, sezon.ekwiwalentPZPN).
//  • Limity boiskowe: zawodnicy spoza UE (mecz.limitSpozaUE), młodzieżowiec (swiat.wymogMlodziezowca).
import { dataGry } from "../extranet";
import { oknoWDniu } from "../generatorRynku/okna";
import { ligaZawodowa, oknoTransferowe } from "../kalendarz";
import { ileKolejek, kalMojejLigi, oknoOtwarte } from "../sezon";
import { ileSpozaUE, limitSpozaUE } from "../mecz";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { przepisyKadry } from "../kadryLimity/przepisy";
import type { Klub, StanGry, Zawodnik } from "../types";

const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
export const dataTxt = (d: Date) => `${d.getDate()} ${MIESIACE[d.getMonth()]}`;

export interface OknoKalendarza { nazwa: "letnie" | "zimowe"; od: Date; do: Date }

/** Okna transferowe szczebla w sezonie (daty z kalendarza PZPN, liczone dzień po dniu z jednej definicji okien). */
const PAMIEC_OKIEN = new Map<string, OknoKalendarza[]>(); // daty okien są stałe dla (sezon, szczebel) — liczone raz
export function kalendarzOkien(sezon: number, poziom: number): OknoKalendarza[] {
  const klucz = `${sezon}|${poziom}`; const juz = PAMIEC_OKIEN.get(klucz); if (juz) return juz;
  const out: OknoKalendarza[] = []; PAMIEC_OKIEN.set(klucz, out);
  const d = new Date(sezon, 5, 1); const koniec = new Date(sezon + 1, 5, 30);
  let akt: OknoKalendarza | null = null;
  for (; d <= koniec; d.setDate(d.getDate() + 1)) {
    const o = oknoWDniu(d, poziom);
    if (o && (!akt || akt.nazwa !== o)) { akt = { nazwa: o, od: new Date(d), do: new Date(d) }; out.push(akt); }
    else if (o && akt) akt.do = new Date(d);
    else akt = null;
  }
  return out;
}

export interface StanOkna { otwarte: boolean; nazwa: string | null; dniDoKonca: number | null; ostatniDzien: boolean; ostatniTydzien: boolean; nastepne?: OknoKalendarza; biezace?: OknoKalendarza; zawodowe: boolean }
/** Stan okna dla klubu gracza: otwarte / ile dni do zamknięcia / następne okno (z datami). */
export function stanOkna(s: StanGry, poziom = s.kluby[s.mojKlub]?.poziom ?? 1): StanOkna {
  const zawodowe = ligaZawodowa(poziom);
  const otwarte = oknoOtwarte(s);
  let dzis: Date; try { dzis = dataGry(s); } catch { return { otwarte, nazwa: null, dniDoKonca: null, ostatniDzien: false, ostatniTydzien: false, zawodowe }; }
  // okno w silniku zamyka się z kolejką (data meczu po terminie) — ostatni tydzień = następna kolejka już poza oknem
  let ostatniTydzien = false;
  if (otwarte && !s.koniecSezonu && !s.okres) { try { ostatniTydzien = !oknoTransferowe(s.sezon, ileKolejek(s), s.kolejka + 1, false, poziom, kalMojejLigi(s)).otwarte; } catch { /* */ } }
  const okna = [...kalendarzOkien(s.sezon - 1, poziom), ...kalendarzOkien(s.sezon, poziom), ...kalendarzOkien(s.sezon + 1, poziom)];
  const t = new Date(dzis.getFullYear(), dzis.getMonth(), dzis.getDate()).getTime();
  let biezace = okna.find((o) => o.od.getTime() <= t && o.do.getTime() >= t);
  let nastepne = okna.find((o) => o.od.getTime() > t);
  if (otwarte && !biezace && nastepne && nastepne.od.getTime() - t < 45 * 864e5) { biezace = nastepne; nastepne = okna.find((o) => o.od.getTime() > biezace!.do.getTime()); } // przerwa letnia: okno „za pasem”
  let dni = biezace ? Math.max(0, Math.round((biezace.do.getTime() - t) / 864e5)) : null;
  if (ostatniTydzien) dni = s.niedzielaPo ? 5 : Math.max(0, 4 - (s.dzien ?? 0));
  return { otwarte, nazwa: biezace?.nazwa ?? (otwarte ? (dzis.getMonth() >= 5 && dzis.getMonth() <= 9 ? "letnie" : "zimowe") : null), dniDoKonca: otwarte ? dni : null, ostatniDzien: otwarte && ostatniTydzien && dni === 0, ostatniTydzien, nastepne, biezace, zawodowe };
}

/** Limit wypożyczeń w danym sezonie wg FIFA RSTP art. 10 (okres przejściowy). */
export function limitFIFA(sezon: number): number { return sezon <= 2022 ? 8 : sezon === 2023 ? 7 : 6; }
export const LIMIT_FIFA_JEDEN_KLUB = 3;
/** Czy zawodnik jest zwolniony z limitu wypożyczeń (do 21 lat albo wychowanek klubu, który go wypożycza). */
export function zwolnionyZLimitu(s: StanGry, z: Zawodnik, wlascicielId: string): boolean {
  if (z.macierzysty && z.wypZwolniony !== undefined ? z.wypZwolniony : z.wiek <= 21) return true; // status z dnia zawarcia umowy (jak zwolnionyZLimitu117)
  const w = s.kluby[wlascicielId]; return !!w && !!z.wychowanek && z.wychowanek === w.nazwa;
}
const amatorska = (z: Zawodnik) => z.kontraktTyp === "amator";

export interface LicznikWypozyczen { doMnie: number; odeMnie: number; limit: number; amDo: number; amOd: number }
/** Ilu zawodników (liczonych do limitu) klub ma wypożyczonych do siebie i od siebie. */
export function licznikWypozyczen(s: StanGry, klubId: string): LicznikWypozyczen {
  let doMnie = 0, odeMnie = 0, amDo = 0, amOd = 0;
  for (const x of Object.values(s.zawodnicy)) {
    if (!x.macierzysty || zwolnionyZLimitu117(s, x, x.macierzysty, wypozyczenieMiedzynarodowe(s, x.macierzysty, x.klubId ?? ""))) continue;
    if (x.klubId === klubId) { if (amatorska(x)) amDo++; else doMnie++; }
    if (x.macierzysty === klubId && x.klubId !== klubId) { if (amatorska(x)) amOd++; else odeMnie++; }
  }
  return { doMnie, odeMnie, limit: LIMIT_KRAJOWY, amDo, amOd }; // łatka 1.17: krajowo 8 / 8 (VIII/124 § 26)
}

/** Łatka 1.17 — limity wypożyczeń zawodowców:
 *  • krajowe (oba kluby w Polsce) — uchwała PZPN VIII/124 § 26 ust. 4–7: najwyżej 8 wypożyczonych z klubu i 8 do klubu; nie liczy
 *    się wypożyczenie przed końcem sezonu, w którym zawodnik kończy 21 lat (sam wiek); między tą samą parą klubów najwyżej 4
 *    niezależnie od wieku;
 *  • międzynarodowe — FIFA RSTP art. 10 ust. 6–8: 6 / 6, wyjątek tylko dla zawodnika do 21 lat, który jest zarazem wychowankiem
 *    (club-trained) klubu wypożyczającego; z jednym klubem najwyżej 3 niezależnie od wieku;
 *  • amatorzy (VIII/124 § 26 ust. 1 pkt 5): bez limitów liczbowych (min. runda, najwyżej do końca sezonu).
 *  Jedna funkcja dla menedżera, kariery zawodnika i klubów AI. */
export const LIMIT_KRAJOWY = 8, LIMIT_KRAJOWY_PARA = 4;
export const wypozyczenieMiedzynarodowe = (s: StanGry, a: string, b: string) => !s.kluby[a] || !s.kluby[b];
/** Zwolnienie z limitu liczbowego: krajowo — sam wiek (do 21 lat); międzynarodowo — wiek do 21 lat I wychowanek właściciela. */
export function zwolnionyZLimitu117(s: StanGry, z: Zawodnik, wlascicielId: string, miedzynarodowe: boolean): boolean {
  // sesja 6 (2.1.23): trwające wypożyczenie — status z dnia zawarcia umowy (zawodnik, który w trakcie umowy skończył 22 lata,
  // nie wpada nagle do limitu i nie łamie go wstecz); nowe wypożyczenie i stare zapisy bez znacznika — wiek dziś
  const mlody = z.macierzysty && z.wypZwolniony !== undefined ? z.wypZwolniony : z.wiek <= 21;
  if (!miedzynarodowe) return mlody;
  const w = s.kluby[wlascicielId]; return mlody && !!w && !!z.wychowanek && z.wychowanek === w.nazwa;
}
/** Sprawdzenie limitów wypożyczeń dla wypożyczenia `z` między klubami (kierunek z perspektywy klubu `mojId`). null = OK. */
/** Wypożyczeni zawodowcy świata (jedyni, których liczą limity) — raz na serię sprawdzeń (paczka P17: przegląd kadr AI na starcie
 *  kariery sprawdzał limity dla każdego klubu-kandydata, za każdym razem przeglądając wszystkich zawodników świata). */
export const wypozyczeniZawodowcy = (s: StanGry): Zawodnik[] => Object.values(s.zawodnicy).filter((x) => !!x.macierzysty && !amatorska(x));
/** `wypozyczeni` (opcjonalnie) — gotowa lista wypozyczeniZawodowcy(s) dla stanu bez zmian między sprawdzeniami; wynik ten sam. */
export function limitWypozyczenPro(s: StanGry, mojId: string, innyId: string, z: Zawodnik, kierunek: "do" | "z", wypozyczeni?: Zawodnik[]): string | null {
  if (amatorska(z)) return null; // amatorzy: bez limitów liczbowych
  const wlasciciel = kierunek === "do" ? innyId : mojId;
  const mn = wypozyczenieMiedzynarodowe(s, mojId, innyId);
  const lim = mn ? limitFIFA(s.sezon) : LIMIT_KRAJOWY, limK = mn ? LIMIT_FIFA_JEDEN_KLUB : LIMIT_KRAJOWY_PARA;
  const zwolniony = zwolnionyZLimitu117(s, z, wlasciciel, mn);
  let doMnie = 0, odeMnie = 0, zTym = 0;
  for (const x of wypozyczeni ?? Object.values(s.zawodnicy)) {
    if (!x.macierzysty || amatorska(x)) continue;
    const zTymKlubem = kierunek === "do" ? x.klubId === mojId && x.macierzysty === innyId : x.macierzysty === mojId && x.klubId === innyId;
    if (zTymKlubem) zTym++; // para klubów: niezależnie od wieku
    if (zwolnionyZLimitu117(s, x, x.macierzysty, wypozyczenieMiedzynarodowe(s, x.macierzysty, x.klubId ?? ""))) continue;
    if (x.klubId === mojId) doMnie++;
    if (x.macierzysty === mojId && x.klubId !== mojId) odeMnie++;
  }
  const kogo = mn ? "zawodowców (limit FIFA)" : "zawodowców starszych niż 21 lat";
  if (!zwolniony && kierunek === "do" && doMnie >= lim) return `Limit wypożyczeń: masz już ${lim} wypożyczonych ${kogo}.`;
  if (!zwolniony && kierunek === "z" && odeMnie >= lim) return `Limit wypożyczeń: wypożyczyłeś już ${lim} ${kogo}.`;
  if (zTym >= limK) return `Limit wypożyczeń: między tymi klubami najwyżej ${limK} wypożyczenia w jedną stronę (bez względu na wiek).`;
  return null;
}
/** Wersja dla klubów AI (ten sam przepis; true = wolno). */
export const wolnoWypozyczycAI = (s: StanGry, z: Zawodnik, wlasciciel: Klub, wypozyczajacy: Klub, wypozyczeni?: Zawodnik[]) =>
  !limitWypozyczenPro(s, wypozyczajacy.id, wlasciciel.id, z, "do", wypozyczeni) && !limitWypozyczenPro(s, wlasciciel.id, wypozyczajacy.id, z, "z", wypozyczeni);

// ——— FIFA: rekompensata za wyszkolenie i wkład solidarnościowy ———
const EURO = 4.3; // kurs przeliczeniowy gry (zł za euro)
const KAT_EUR = [0, 90_000, 60_000, 30_000, 10_000];
/** Kategoria klubu wg FIFA (dla rekompensaty): polska Ekstraklasa — II, I liga — III, niżej — IV. */
export const kategoriaFIFA = (poziom: number) => (poziom <= 1 ? 2 : poziom === 2 ? 3 : 4);
/** Rekompensata za wyszkolenie (zł) należna klubowi szkolącemu za `lat` sezonów szkolenia (wiek od..do) przy transferze
 *  międzynarodowym do klubu kategorii `katNabywcy`. Lata 12–15 — stawka kategorii IV; zawodnik 24+ — 0. */
export function rekompensataFIFA(wiek: number, latOd: number, latDo: number, katNabywcy: number): number {
  if (wiek > 23) return 0;
  let eur = 0;
  for (let w = Math.max(12, latOd); w <= Math.min(21, latDo); w++) eur += w <= 15 ? KAT_EUR[4] : KAT_EUR[Math.max(1, Math.min(4, katNabywcy))];
  return Math.round(eur * EURO / 1000) * 1000;
}
/** Wkład solidarnościowy (zł) dla klubu, który szkolił zawodnika w wieku latOd..latDo — część 5% kwoty transferu. */
export function wkladSolidarnosciowy(kwota: number, latOd: number, latDo: number): number {
  let proc = 0;
  for (let w = Math.max(12, latOd); w <= Math.min(23, latDo); w++) proc += w <= 15 ? 0.25 : 0.5;
  return Math.round(kwota * proc / 100 / 100) * 100;
}

// ——— Kadra wobec przepisów boiskowych ———
export interface StanKadry { kadra: number; maks: number; spozaUE: number; limitSpozaUE: number; mlodziezowcy: number; wymogMlodziezowca: number; wyp: LicznikWypozyczen }
export function stanKadryPrzepisy(s: StanGry): StanKadry {
  const k = s.kluby[s.mojKlub]; const p = k.poziom; const ln = s.ligi[p - 1]?.nazwa ?? "";
  const ids = k.zawodnicy.filter((id) => s.zawodnicy[id]);
  return {
    kadra: ids.length, maks: przepisyKadry(s, p).limit, // kadryLimity: limit wg szczebla
    spozaUE: ileSpozaUE(s, ids, p), limitSpozaUE: limitSpozaUE(p, s.sciezka, ln),
    mlodziezowcy: ids.filter((id) => liczySieJakoMlodziezowiec(s.zawodnicy[id], p, s.sciezka)).length, wymogMlodziezowca: wymogMlodziezowca(p, s.sciezka, ln),
    wyp: licznikWypozyczen(s, k.id),
  };
}

/** Ryzyko oblanych badań medycznych (zamiast stałych 5%): historia urazów, wiek, obecny uraz, podatność. */
export function ryzykoMedyczne(z: Zawodnik): number {
  let r = 0.025;
  r += Math.min(0.08, (z.urazy ?? 0) * 0.012);
  if (z.wiek >= 30) r += (z.wiek - 29) * 0.008;
  if ((z.kontuzja ?? 0) > 0) r += 0.25;
  if ((z.podatnosc ?? 1) > 1.2) r += 0.03;
  if (z.cechy?.includes("kontuzjogenny")) r += 0.05;
  return Math.min(0.45, r);
}

/** Zasady rynku w skrócie (UI — bez źródeł i numerów przepisów). */
export function zasadyRynku(s: StanGry): string[] {
  const p = s.kluby[s.mojKlub]?.poziom ?? 1; const zaw = ligaZawodowa(p); const lim = limitFIFA(s.sezon);
  return [
    zaw ? "Okna PZPN dla lig zawodowych: letnie od 1 lipca do 8 września, zimowe od 1 lutego do ok. 25 lutego." : "Okna PZPN dla lig amatorskich: letnie od 1 lipca do 30 września, zimowe od 1 lutego do początku kwietnia.",
    "Zawodnika bez klubu (wolnego) możesz zarejestrować także poza oknem — kupno, wypożyczenie i wymiana tylko w oknie.",
    `Wypożyczenia: najwyżej ${lim} zawodników do klubu i ${lim} od klubu jednocześnie, z jednym klubem najwyżej ${LIMIT_FIFA_JEDEN_KLUB} w każdą stronę. Młodzi do 21 lat i wychowankowie nie liczą się do limitu. Amatorzy: 8 i 4.`,
    "Wypożyczenie trwa do końca sezonu (najwyżej rok), wypożyczonego nie można podnająć dalej. Możesz ustalić udział w pensji, opłatę, opcję lub obowiązek wykupu i klauzulę gry.",
    "Umowa wstępna: z zawodnikiem z innego klubu rozmawiasz w ostatnich 6 miesiącach jego kontraktu — latem przyjdzie za darmo (Bosman).",
    "Młody zawodnik (do 23 lat) zmieniający klub w kraju: ekwiwalent za wyszkolenie dla klubu szkolącego. Przy wyjeździe za granicę: rekompensata za wyszkolenie i 5% wkładu solidarnościowego dla klubów, które go szkoliły.",
    "Amator ma kartę zawodnika i deklarację gry: odejście za zgodą klubu (porozumienie), a po wygaśnięciu deklaracji — bez zgody.",
    "Klauzule: procent od następnego transferu, raty, bonusy za występy lub awans, prawo pierwokupu (wyrównanie najlepszej oferty) i klauzula odkupu. Odstępne w Polsce wpisuje się rzadko — głównie na szczeblu centralnym.",
    "Agent zawodnika bierze prowizję od kontraktu, a niektórzy także od klubu sprzedającego. Badania medyczne mogą wykryć uraz — wtedy kontynuujesz, renegocjujesz albo zrywasz.",
  ];
}
