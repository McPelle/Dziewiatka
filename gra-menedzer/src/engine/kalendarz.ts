// Kalendarz sezonu: realny polski rytm jesień–wiosna z przerwą zimową.
// Silnik jest „kolejkowy", ale każdej kolejce przypisujemy realną datę (runda jesienna sie-gru,
// przerwa zimowa, runda wiosenna mar-cze). Sezon 0 = 2026/27.
import type { StanGry } from "./types";

import { KAL_GEN } from "../data/wojewodztwaGen";
const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

function fmt(d: Date): string {
  return `${d.getDate()} ${MIESIACE[d.getMonth()]} ${d.getFullYear()}`;
}

/** Rok kalendarzowy rundy jesiennej. `sezon` w stanie gry to już realny rok (2026, 2027…). */
export function rokJesieni(sezon: number): number {
  return sezon >= 2000 ? sezon : 2026 + sezon; // odporność na 0-based w testach
}

/** Start rundy w roku `rok` wyrównany do dnia tygodnia z sezonu 2026/27 (jesień 2026, wiosna 2027; przesunięcie o maks. ±3 dni):
 *  ligi grają w te same dni tygodnia co roku (Ekstraklasa — weekend), a nie w „ten sam dzień miesiąca” (2028: 25.07 = wtorek).
 *  Sezon 2026/27 bez zmian. Potrzebne m.in. puchary europejskie (wt/śr/czw) — bez kolizji z kolejkami w kolejnych latach. */
let staryKalendarz = false; // tylko migracja zapisu: liczy daty po staremu (bez wyrównania), by porównać
export function startRundy(rok: number, m: number, d: number, wiosna: boolean): Date {
  const x = new Date(rok, m - 1, d); const bazowy = wiosna ? 2027 : 2026;
  if (rok === bazowy || staryKalendarz) return x;
  let roz = (new Date(bazowy, m - 1, d).getDay() - x.getDay() + 7) % 7; if (roz > 3) roz -= 7;
  x.setDate(x.getDate() + roz); return x;
}
/** Surowa data danej kolejki (do okien transferowych i wyświetlania). */
/** [rozgrywki] Podział kolejek na rundy: liczba kolejek jesieni z danych szczebla (Ekstraklasa 2026/27: 18 — terminarz PZPN/ESA),
 *  inaczej połowa. Zapis sprzed zmiany (wersjaKalendarza < 3) zostaje w trwającym sezonie przy starym podziale (połowa). */
let staryPodzialSezon: number | null = null, stareWartosciSezon: number | null = null, stareOknaSezon: number | null = null, stare6Sezon: number | null = null, stare7Sezon: number | null = null, rokGry: number | null = null;
export function kalendarzGry(s: StanGry) {
  const x = s as { kalStaryPodzial?: number; kalStareWartosci?: number; kalStareOknaFifa?: number; kalStare6?: number; kalStare7?: number };
  staryPodzialSezon = x.kalStaryPodzial ?? null; stareWartosciSezon = x.kalStareWartosci ?? null; stareOknaSezon = x.kalStareOknaFifa ?? null; stare6Sezon = x.kalStare6 ?? null; stare7Sezon = x.kalStare7 ?? null; rokGry = s.sezon != null ? rokJesieni(s.sezon) : null;
}
/** [rozgrywki] Liczba kolejek rundy jesiennej ligi szczebla `poziom` (domyślnie ligi klubu gracza) w stanie gry — podział rund
 *  wg kalendarza szczebla (Ekstraklasa 2026/27: 18), nie połowa terminarza. Ustawia flagi kalendarza z tego stanu (stary zapis,
 *  nowa gra, hotseat — bez czekania na dalejDzien). */
export function polowaLigi(s: StanGry, poziom?: number, n?: number): number {
  kalendarzGry(s);
  const p = poziom ?? s.kluby[s.mojKlub]?.poziom ?? 1, lg = s.ligi[p - 1];
  return kolejekJesieni(s.sezon, n ?? lg?.terminarz.length ?? 0, lg ? kalendarzSzczebla(lg.nazwa, lg.poziom) : undefined);
}
export function kolejekJesieni(sezon: number, liczbaKolejek: number, kal?: KalSzczebla): number {
  const pol = Math.ceil(liczbaKolejek / 2);
  if (!kal?.jesienKolejek || staryPodzialSezon === rokJesieni(sezon) || staryKalendarz) return pol;
  return Math.max(1, Math.min(liczbaKolejek - 1, kal.jesienKolejek));
}
export function dateKolejki(sezon: number, liczbaKolejek: number, kolejka: number, kal?: KalSzczebla): Date {
  const half = kolejekJesieni(sezon, liczbaKolejek, kal);
  const rJ = rokJesieni(sezon), rW = rJ + 1;
  const [mJ, dJ] = kal?.startJesien ?? [8, 2], [mW, dW] = kal?.startWiosna ?? [3, 1];
  const jesien = kolejka < half;
  const d = jesien ? startRundy(rJ, mJ, dJ, false) : poczatekWiosny(rW, mW, dW, liczbaKolejek - half, kal);
  const ile = jesien ? kolejka : kolejka - half;
  if (!kal?.przerwyFifa) { d.setDate(d.getDate() + ile * 7); return d; }
  // R044: przerwy reprezentacyjne — weekend w oknie FIFA jest wolny od ligi, kolejne kolejki przesuwają się o tydzień
  const okna = oknaFifa(rJ);
  const wOknie = (x: Date) => okna.some(([a, b]) => x >= a && x <= b);
  while (wOknie(d)) d.setDate(d.getDate() + 7);
  for (let i = 0; i < ile; i++) { d.setDate(d.getDate() + 7); while (wOknie(d)) d.setDate(d.getDate() + 7); }
  return d;
}
/** [rozgrywki] Start rundy wiosennej. Wersja 4 (MODEL): silnik gra jedną kolejkę na tydzień, a ZPN-y przy licznych grupach
 *  (IV liga 18 drużyn, grupy 17-zespołowe z pauzami) dokładają kolejki w środy, by skończyć w czerwcu — gdy ostatnia kolejka
 *  wypadłaby po 30 czerwca, start wiosny cofa się o pełne tygodnie. Trwający sezon starego zapisu — bez przesunięcia. */
export function poczatekWiosny(rW: number, mW: number, dW: number, kolejekWiosna: number, kal?: KalSzczebla): Date {
  const d = startRundy(rW, mW, dW, true);
  if (kal?.przerwyFifa || staryKalendarz || (stareWartosciSezon !== null && stareWartosciSezon === rW - 1)) return d;
  const limit = new Date(rW, 5, 30, 23, 59);
  for (let i = 0; i < 6; i++) { const ost = new Date(d); ost.setDate(ost.getDate() + (kolejekWiosna - 1) * 7); if (ost <= limit) break; d.setDate(d.getDate() - 7); }
  return d;
}
/** Okna FIFA dla reprezentacji (mężczyźni) w sezonie zaczynającym się w roku `rJ` — kalendarz FIFA 2026–2030:
 *  koniec września/początek października 16 dni (od poniedziałku 20–26 IX; 2026: 21.09–6.10), listopad 9 dni
 *  (od poniedziałku 8–14 XI; 2026: 9–17.11) i marzec 9 dni (od poniedziałku 22–28 III; 2027: 22–30.03). */
export function oknaFifa(rJ: number): [Date, Date][] {
  const odPon = (r: number, m: number, d0: number, dni: number): [Date, Date] => {
    const a = new Date(r, m - 1, d0); while (a.getDay() !== 1) a.setDate(a.getDate() + 1);
    const b = new Date(a); b.setDate(b.getDate() + dni - 1); b.setHours(23, 59); return [a, b];
  };
  // [rozgrywki] wersja 5: okna z kalendarza FIFA (Men's International Match Calendar 2023-2030, digitalhub.fifa.com) — wzór
  // wyżej dawał w marcu 2028–2030 i we wrześniu 2028 tydzień za późno; po 2029/30 — wzór. Trwający sezon starego zapisu — wzór.
  const T = OKNA_FIFA[rJ];
  if (T && !(stareOknaSezon !== null && stareOknaSezon === rJ)) return T.map(([a, b]) => { const x = new Date(a[0], a[1] - 1, a[2]); const y = new Date(b[0], b[1] - 1, b[2]); y.setHours(23, 59); return [x, y] as [Date, Date]; });
  return [odPon(rJ, 9, 20, 16), odPon(rJ, 11, 8, 9), odPon(rJ + 1, 3, 22, 9)];
}
type D3 = [number, number, number];
const OKNA_FIFA: Record<number, [D3, D3][]> = {
  2026: [[[2026, 9, 21], [2026, 10, 6]], [[2026, 11, 9], [2026, 11, 17]], [[2027, 3, 22], [2027, 3, 30]]],
  2027: [[[2027, 9, 20], [2027, 10, 5]], [[2027, 11, 8], [2027, 11, 16]], [[2028, 3, 20], [2028, 3, 28]]],
  2028: [[[2028, 9, 18], [2028, 10, 3]], [[2028, 11, 13], [2028, 11, 21]], [[2029, 3, 19], [2029, 3, 27]]],
  2029: [[[2029, 9, 24], [2029, 10, 9]], [[2029, 11, 12], [2029, 11, 20]], [[2030, 3, 18], [2030, 3, 26]]],
};

/** Data (tekst) danej kolejki wg rytmu jesień/wiosna. */
export function dataKolejki(sezon: number, liczbaKolejek: number, kolejka: number, kal?: KalSzczebla): { tekst: string; runda: "jesienna" | "wiosenna"; pierwszaWiosenna: boolean } {
  const d = dateKolejki(sezon, liczbaKolejek, kolejka, kal);
  const pol = kolejekJesieni(sezon, liczbaKolejek, kal), runda = kolejka < pol ? "jesienna" : "wiosenna";
  return { tekst: fmt(d), runda, pierwszaWiosenna: kolejka === pol };
}

export type RodzajOkna = "letnie" | "zimowe" | null;
export interface InfoOkna {
  otwarte: boolean;
  nazwa: RodzajOkna;
  /** Czy szczebel jest zawodowy (Ekstraklasa, I liga, II liga). Amatorskie mają szersze okna. */
  zawodowe: boolean;
  /** Zakres bieżącego/najbliższego okna (tekst do UI). */
  zakres: string;
}

/** Szczeble zawodowe PZPN: Ekstraklasa (1), I liga (2), II liga (3). Reszta = amatorskie (III liga → klasa B). */
export function ligaZawodowa(poziom: number): boolean {
  return poziom <= 3;
}

/** Zakres okna letniego/zimowego jako tekst, zależny od szczebla. */
export function zakresOkna(nazwa: Exclude<RodzajOkna, null>, zawodowe: boolean): string {
  if (nazwa === "letnie") return zawodowe ? "1 lipca – 8 września" : "1 lipca – 30 września";
  return zawodowe ? "1 lutego – koniec lutego" : "1 lutego – początek kwietnia";
}

/**
 * Okno transferowe wg przepisów PZPN, zróżnicowane szczeblem.
 * ZAWODOWE (Ekstraklasa / I liga / II liga, poziom ≤ 3): letnie 1 VII–8 IX, zimowe 1 II–koniec lutego.
 * AMATORSKIE (III liga → klasa B): letnie 1 VII–30 IX, zimowe dłuższe (do początku kwietnia) —
 *   niższe ligi ruszają wiosnę później i mają dłuższy okres zmiany przynależności klubowej.
 * Między sezonami (koniecSezonu) traktujemy jak otwarte okno letnie.
 */
export function oknoTransferowe(
  sezon: number,
  liczbaKolejek: number,
  kolejka: number,
  koniecSezonu: boolean,
  poziom = 1,
  kal?: KalSzczebla,
): InfoOkna {
  const zawodowe = ligaZawodowa(poziom);
  if (koniecSezonu) return { otwarte: true, nazwa: "letnie", zawodowe, zakres: zakresOkna("letnie", zawodowe) };
  const d = dateKolejki(sezon, liczbaKolejek, kolejka, kal);
  const m = d.getMonth(); // 0 = styczeń
  const dz = d.getDate();
  const otw = (nazwa: Exclude<RodzajOkna, null>): InfoOkna => ({ otwarte: true, nazwa, zawodowe, zakres: zakresOkna(nazwa, zawodowe) });

  // LETNIE: lipiec i sierpień zawsze; wrzesień — zawodowe tylko do 8, amatorskie cały miesiąc.
  if (m === 6 || m === 7) return otw("letnie");
  if (m === 8 && (!zawodowe || dz <= 8)) return otw("letnie");

  // ZIMOWE (przerwa zimowa → restart wiosenny): luty i marzec.
  // runda wiosenna wg uchwały PZPN o statusie zawodników zaczyna się 1 lutego — okno zimowe od 1 II (w styczniu zamknięte);
  // ligi zawodowe zamykają je pod koniec lutego (Ekstraklasa 2026: 25 lutego), amatorskie trzymają do startu wiosny.
  if (m === 1 && (!zawodowe || dz <= 25)) return otw("zimowe");     // luty
  if (m === 2 && !zawodowe) return otw("zimowe");                   // marzec: tylko amatorskie
  if (!zawodowe && m === 3 && dz <= 10) return otw("zimowe");       // amatorskie: początek kwietnia

  return { otwarte: false, nazwa: null, zawodowe, zakres: zawodowe ? "lato 1 VII–8 IX · zima 1 II–koniec lutego" : "lato 1 VII–30 IX · zima 1 II–pocz. kwietnia" };
}

/** Pomocniczo ze stanu gry: data najbliższej kolejki mojej ligi. */
export function dataNajblizszej(s: StanGry, liczbaKolejek: number): { tekst: string; runda: "jesienna" | "wiosenna"; pierwszaWiosenna: boolean } {
  kalendarzGry(s);
  const p = s.kluby[s.mojKlub]?.poziom ?? 1;
  return dataKolejki(s.sezon, liczbaKolejek, s.kolejka, kalendarzSzczebla(s.ligi[p - 1]?.nazwa ?? "", p));
}

/** Czy właśnie zaczyna się runda wiosenna (po przerwie zimowej). */
export function koniecPrzerwyZimowej(s: StanGry, liczbaKolejek: number): boolean {
  kalendarzGry(s);
  const l = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  return s.kolejka === kolejekJesieni(s.sezon, liczbaKolejek, l ? kalendarzSzczebla(l.nazwa, l.poziom) : undefined);
}

// ——— Kalendarz szczebli: start rund i okresy przygotowawcze (lato / zima) ———
// Wartości wg typowych terminarzy PZPN/ZPN (Ekstraklasa startuje pod koniec lipca, klasy A/B pod koniec sierpnia;
// runda wiosenna: Ekstraklasa koniec stycznia/luty, niższe ligi marzec–kwiecień). Urlop i przygotowania liczone w dniach.
export interface KalSzczebla { /** [rozgrywki] wartości sprzed wersji 4 kalendarza — trwający sezon starego zapisu */ stary?: Partial<KalSzczebla>; /** wartości sprzed wersji 7 (2. Liga: wiosna) */ stary7?: Partial<KalSzczebla>; /** wartości sprzed wersji 6 (1. Liga: jesień 18 kolejek, przerwy FIFA) */ stary6?: Partial<KalSzczebla>; startJesien: [number, number]; startWiosna: [number, number]; urlopLato: number; urlopZima: number; przygLato: number; przygZima: number; /** liga pauzuje w oknach FIFA (Ekstraklasa) */ przerwyFifa?: boolean; /** kolejek w rundzie jesiennej (gdy nie połowa) — terminarz ramowy */ jesienKolejek?: number }
// Realne terminarze 2026/27 (PZPN B1L/B2L/B3L, ekstraklasa.org, ramowe terminarze ZPN i terminarze grup z regiowyniki.pl —
// gdy wiosna 2027 nie jest jeszcze opublikowana, przyjęty typowy rytm szczebla). Urlop + przygotowania = przerwa między ostatnią a pierwszą kolejką danej rundy.
const KAL: { re: RegExp; k: KalSzczebla }[] = [
  ...KAL_GEN, // Województwa z generatora (scripts/wojewodztwa) — wojewodztwaGen
  // Urlop + przygotowania w czterech blokach niżej dopasowane tak, by okres zaczynał się nie wcześniej niż ostatnia kolejka rundy
  // w rytmie gry (kolejka co tydzień; najliczniejsza grupa szczebla) — scripts/audyt-wojewodztw (kalendarz_regio.py).
  // Kujawsko-Pomorski ZPN — jesień 2026 wg terminarzy regiowyniki.pl (IV liga 8.08 → 21.11, okręgowa 14–15.08, klasy A i B 22.08),
  // wiosna 2027 wg ramowego terminarza K-PZPN (kpzpn.pl, TERMINARZ-SENIORZY-2027.pdf): IV liga 6–7.03, okręgowa 13–14.03,
  // klasa A 20–21.03, klasa B 3–4.04 (gr. 1 i 3; gr. 2 i 4 od 10–11.04, gr. 5 od 13–14.03); koniec IV ligi 12–13.06.
  { re: /iv liga kujawsko-pomorska/i, k: { startJesien: [8, 8], startWiosna: [3, 6], urlopLato: 12, urlopZima: 47, przygLato: 30, przygZima: 50 } },
  { re: /okręgowa — kujawsko-pomorska/i, k: { startJesien: [8, 15], startWiosna: [3, 13], urlopLato: 26, urlopZima: 63, przygLato: 30, przygZima: 48 } },
  { re: /^klasa a — (bydgoszcz|toruń|włocławek)/i, k: { startJesien: [8, 22], startWiosna: [3, 20], urlopLato: 42, urlopZima: 74, przygLato: 28, przygZima: 45 } },
  { re: /^klasa b — (bydgoszcz|toruń|włocławek)/i, k: { startJesien: [8, 22], startWiosna: [4, 3], urlopLato: 28, urlopZima: 97, przygLato: 28, przygZima: 42 } },
  // Małopolski ZPN — terminarze 2026/27 z regiowyniki.pl (scripts/audyt-wojewodztw/kalendarz_regio.py): IV liga 6.08 → 14.11, wiosna 13.03;
  // V liga 8.08, wiosna 13.03; okręgówki 14–15.08 → 7.11, wiosna 20.03 (Kraków I–III); klasy A od 15.08 (wiosna 20.03 — Wieliczka),
  // klasy B od 15–22.08 (wiosna 20.03–3.04 — Wieliczka, Myślenice, Limanowa; przyjęto 27.03).
  // [rozgrywki] wersja 4: koniec sezonu do końca czerwca. IV liga (18 drużyn, 34 kolejki) realnie gra 1–2 kolejki w środy (np. ramowy
  // terminarz Mazowieckiego ZPN wiosna 2026: 7.03 → 13–14.06, środy 6.05 i 13.05); silnik gra kolejkę co tydzień — MODEL: wiosna
  // od 6.03 (zamiast 13.03), ostatnia kolejka 26–27.06. Klasy B: wiosna od 20.03 (realny start części grup MZPN, np. Wieliczka).
  { re: /iv liga .*małopolska/i, k: { startJesien: [8, 6], startWiosna: [3, 6], urlopLato: 10, urlopZima: 49, przygLato: 23, przygZima: 50, stary: { startWiosna: [3, 13], urlopZima: 56 } } },
  { re: /^v liga \((wschód|zachód)\)/i, k: { startJesien: [8, 8], startWiosna: [3, 13], urlopLato: 19, urlopZima: 68, przygLato: 30, przygZima: 50 } },
  { re: /^klasa okręgowa \(/i, k: { startJesien: [8, 15], startWiosna: [3, 20], urlopLato: 19, urlopZima: 70, przygLato: 30, przygZima: 48 } },
  { re: /^klasa a \(/i, k: { startJesien: [8, 15], startWiosna: [3, 20], urlopLato: 35, urlopZima: 87, przygLato: 28, przygZima: 45 } },
  // klasy B: audyt 4.12.2026 (scripts/audyt-wojewodztw/zgodnosc.ts) — 1. kolejka w 19 grupach 8–22.08, mediana 15.08 (było 22.08)
  { re: /^klasa b \(/i, k: { startJesien: [8, 15], startWiosna: [3, 20], urlopLato: 7, urlopZima: 62, przygLato: 21, przygZima: 42, stary: { startWiosna: [3, 27], urlopZima: 69 } } },
  // Pomorski ZPN — jesień 2026 z terminarzy regiowyniki.pl: IV liga 8.08 → 21.11, V liga (okręgowa) 21–22.08, klasa A 22.08, klasa B 29.08
  // (wiosna 2027 jeszcze nieopublikowana — typowy rytm szczebla).
  { re: /^iv liga pomorska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 11, urlopZima: 48, przygLato: 30, przygZima: 50 } },
  { re: /^v liga pomorska/i, k: { startJesien: [8, 22], startWiosna: [3, 14], urlopLato: 32, urlopZima: 57, przygLato: 30, przygZima: 48 } },
  { re: /^klasa a pomorska/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 41, urlopZima: 81, przygLato: 28, przygZima: 45 } },
  { re: /^klasa b pomorska/i, k: { startJesien: [8, 29], startWiosna: [3, 28], urlopLato: 41, urlopZima: 84, przygLato: 28, przygZima: 42 } },
  // Zachodniopomorski ZPN — terminarze 2026/27 z regiowyniki.pl: IV liga 15.08 → 21.11, wiosna 6.03; okręgowe 15.08; klasy A 22.08;
  // klasy B 29.08 (wiosna 3.04 — gr. VIII); wiosna okręgowych i klas A jeszcze nieopublikowana — typowy rytm szczebla.
  { re: /iv liga zachodniopomorska/i, k: { startJesien: [8, 15], startWiosna: [3, 6], urlopLato: 33, urlopZima: 54, przygLato: 30, przygZima: 50 } },
  { re: /okręgowa zachodniopomorska/i, k: { startJesien: [8, 15], startWiosna: [3, 14], urlopLato: 25, urlopZima: 64, przygLato: 30, przygZima: 48 } },
  { re: /klasa a zachodniopomorska/i, k: { startJesien: [8, 22], startWiosna: [3, 21], urlopLato: 41, urlopZima: 75, przygLato: 28, przygZima: 45 } },
  { re: /klasa b zachodniopomorska/i, k: { startJesien: [8, 29], startWiosna: [4, 3], urlopLato: 49, urlopZima: 98, przygLato: 28, przygZima: 42 } },
  // Warmińsko-Mazurski ZPN — ramowy kalendarz 2026/27 (wmzpn.pl): IV liga i okręgówka 1–2.08 → 14–15.11, wiosna od 6–7.03,
  // koniec 12–13.06; klasa A 15–16.08 → 14–15.11, wiosna od 20–21.03; klasa B 15–16.08 → 24–25.10, wiosna od 3–4.04.
  { re: /iv liga warmińsko|okręgowa — warmińsko/i, k: { startJesien: [8, 1], startWiosna: [3, 6], urlopLato: 21, urlopZima: 60, przygLato: 28, przygZima: 51 } },
  { re: /klasa a — warmińsko/i, k: { startJesien: [8, 15], startWiosna: [3, 20], urlopLato: 35, urlopZima: 77, przygLato: 28, przygZima: 48 } },
  { re: /klasa b — warmińsko/i, k: { startJesien: [8, 15], startWiosna: [4, 3], urlopLato: 35, urlopZima: 118, przygLato: 28, przygZima: 42 } },
  // Lubuski ZPN — terminarz jesień 2026 (lubuskizpn.pl): IV liga 1.08 → 21.11 (17 kolejek), okręgówka 8.08 → 14.11,
  // klasa A 15–16.08 → 15.11, klasa B 23.08 → 8.11 (wiosna 2027 jeszcze nieopublikowana — typowy rytm szczebla).
  { re: /iv liga lubuska/i, k: { startJesien: [8, 1], startWiosna: [3, 7], urlopLato: 21, urlopZima: 56, przygLato: 28, przygZima: 50 } },
  // okręgówki osobno (audyt 4.12.2026: 1. kolejka obu grup 8.08, wiosna Zielona Góra 6.03 — wcześniej wspólny wpis z IV ligą dawał 1.08)
  { re: /okręgowa — lubuska/i, k: { startJesien: [8, 8], startWiosna: [3, 6], urlopLato: 28, urlopZima: 61, przygLato: 28, przygZima: 50 } },
  { re: /klasa a — lubuska/i, k: { startJesien: [8, 15], startWiosna: [3, 21], urlopLato: 35, urlopZima: 74, przygLato: 28, przygZima: 47 } },
  { re: /klasa b — lubuska/i, k: { startJesien: [8, 23], startWiosna: [3, 28], urlopLato: 42, urlopZima: 98, przygLato: 28, przygZima: 42 } },
  // Opolski ZPN — terminarze 2026/27 (pilkaopolska.pl): IV liga 8.08 → 31.10, wiosna 13.03 → 5.06; okręgowa 8.08 → 7.11, wiosna 6.03;
  // klasa A 16.08 → 15.11, wiosna 7.03 → 19.06; klasa B 30.08 → 15.11, wiosna 14.03 → 6.06.
  { re: /iv liga opolska/i, k: { startJesien: [8, 8], startWiosna: [3, 13], urlopLato: 30, urlopZima: 80, przygLato: 32, przygZima: 52 } },
  { re: /okręgowa — opolska/i, k: { startJesien: [8, 8], startWiosna: [3, 6], urlopLato: 30, urlopZima: 66, przygLato: 32, przygZima: 52 } },
  { re: /klasa a — opolska/i, k: { startJesien: [8, 16], startWiosna: [3, 7], urlopLato: 25, urlopZima: 62, przygLato: 32, przygZima: 49 } },
  { re: /klasa b — opolska/i, k: { startJesien: [8, 30], startWiosna: [3, 14], urlopLato: 50, urlopZima: 70, przygLato: 34, przygZima: 49 } },
  // Audyt 4.12.2026 (scripts/audyt-wojewodztw/zgodnosc.ts, 1. kolejki grup z regiowyniki.pl 2026/27) — wpisy przed wspólnym
  // kalendarzem DZPN/ŚlZPN niżej: okręgówki DZPN 8–15.08 (mediana 14.08; Wałbrzych wiosna 6.03), klasy B DZPN 15–23.08 (mediana 16.08),
  // II Liga Śląska 6–8.08 (wiosna 6.03), III Liga Śląska 6–15.08 (mediana 8.08; wiosna 13.03), klasy A ŚlZPN 1–29.08 (mediana 22.08;
  // wiosna 13.03), klasy C (Racibórz, Zabrze) 8–15.08 (wiosna 13.03).
  // Urlop + przygotowania = przerwa między ostatnią a pierwszą kolejką w rytmie gry (najliczniejsza grupa szczebla).
  { re: /okręgowa — dolnośląska/i, k: { startJesien: [8, 15], startWiosna: [3, 6], urlopLato: 33, urlopZima: 52, przygLato: 30, przygZima: 52 } },
  { re: /klasa b — dolnośląska/i, k: { startJesien: [8, 16], startWiosna: [3, 21], urlopLato: 19, urlopZima: 72, przygLato: 30, przygZima: 46 } },
  { re: /v liga — śląska/i, k: { startJesien: [8, 8], startWiosna: [3, 6], urlopLato: 26, urlopZima: 59, przygLato: 30, przygZima: 52 } },
  { re: /okręgowa — śląska/i, k: { startJesien: [8, 8], startWiosna: [3, 13], urlopLato: 7, urlopZima: 52, przygLato: 28, przygZima: 52 } },
  { re: /klasa a — śląska/i, k: { startJesien: [8, 22], startWiosna: [3, 13], urlopLato: 33, urlopZima: 55, przygLato: 30, przygZima: 49 } },
  { re: /klasa c — śląska/i, k: { startJesien: [8, 15], startWiosna: [3, 13], urlopLato: 26, urlopZima: 65, przygLato: 30, przygZima: 46 } },
  // Dolnośląski ZPN i Śląski ZPN — rytm 2026/27 (IV liga od 1. weekendu sierpnia, klasy A/B/C 2–3 tygodnie później; wiosna od marca)
  { re: /iv liga (dolno)?śląska|v liga — śląska|okręgowa — (dolno)?śląska/i, k: { startJesien: [8, 2], startWiosna: [3, 7], urlopLato: 24, urlopZima: 70, przygLato: 30, przygZima: 52 } },
  { re: /klasa a — (dolno)?śląska/i, k: { startJesien: [8, 16], startWiosna: [3, 14], urlopLato: 30, urlopZima: 74, przygLato: 30, przygZima: 49 } },
  { re: /klasa [bc] — (dolno)?śląska/i, k: { startJesien: [8, 23], startWiosna: [3, 21], urlopLato: 42, urlopZima: 84, przygLato: 30, przygZima: 46 } },
  // Podlaski ZPN — terminarz jesień 2026 (podlaskizpn.org): IV liga i okręgówka od 8–9.08 do 14–15.11; klasa A od 29–30.08
  // (wiosna 2027 jeszcze nieopublikowana — przyjęty typowy rytm szczebla).
  { re: /iv liga podlaska|okręgowa — podlaska/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 26, urlopZima: 60, przygLato: 30, przygZima: 52 } },
  { re: /klasa a — podlaska/i, k: { startJesien: [8, 29], startWiosna: [3, 21], urlopLato: 50, urlopZima: 76, przygLato: 28, przygZima: 43 } },
  { re: /ekstraklasa/i, k: { startJesien: [7, 25], startWiosna: [1, 29], urlopLato: 27, urlopZima: 20, przygLato: 37, przygZima: 34, przerwyFifa: true, jesienKolejek: 18 } }, // R043/R044: start 24–25.07.2026, przerwy FIFA, jesień 18 kolejek (18. kolejka 11–14.12.2026), wiosna od 19. kolejki 29.01.2027, 27. kolejka 3–4.04.2027, ostatnia 22.05.2027 (terminarz ramowy ESA/PZPN 2026/27, zatwierdzony 22.04.2026)
  // [rozgrywki] wersja 6: 1. Liga 2026/27 — jesień 18 kolejek do 11–14.12, wiosna od 19. kolejki 6.02.2027 (en.wikipedia 2026–27 I liga,
  // meczyki.pl terminarz); przerwy w oknach FIFA (3 weekendy jesienią) — 18. kolejka 12.12. Stary zapis: trwający sezon jak dotąd (stary6).
  { re: /\b1\.? liga|\bi liga/i, k: { startJesien: [7, 25], startWiosna: [2, 6], urlopLato: 24, urlopZima: 21, przygLato: 33, przygZima: 35, przerwyFifa: true, jesienKolejek: 18, stary6: { przerwyFifa: undefined, jesienKolejek: undefined } } },
  // [rozgrywki] wersja 7 (2.1.23): 2. Liga 2026/27 — sezon 24.07.2026 → 29.05.2027 (sezon zasadniczy), baraże o awans 1–2 i 5–6.06,
  // o utrzymanie 2, 5–6 i 9.06.2027 (en.wikipedia „2026–27 II liga” — źródło wtórne; terminarz PZPN B2L, pzpn.pl 403). Wiosna od
  // 6.02.2027 (17 kolejek co tydzień → 34. kolejka 29.05). Jesień: MODEL — silnik gra kolejkę co tydzień, realnie runda do ok. 10.12
  // (pauzy); stary zapis: trwający sezon jak dotąd (stary7).
  { re: /\b2\.? liga|\bii liga/i, k: { startJesien: [7, 25], startWiosna: [2, 6], urlopLato: 24, urlopZima: 28, przygLato: 33, przygZima: 52, stary7: { startWiosna: [2, 20], przygZima: 49 } } },
  // 3. Liga: luka — brak oficjalnego terminu końca sezonu 2026/27 (terminarz PZPN B3L nieczytelny z tego środowiska); bez zmian.
  { re: /\b3\.? liga|\biii liga/i, k: { startJesien: [8, 1], startWiosna: [2, 27], urlopLato: 28, urlopZima: 35, przygLato: 36, przygZima: 56 } },
  { re: /iv liga/i, k: { startJesien: [8, 8], startWiosna: [3, 7], urlopLato: 26, urlopZima: 55, przygLato: 30, przygZima: 49 } },
  { re: /v liga|okręgow/i, k: { startJesien: [8, 15], startWiosna: [3, 14], urlopLato: 30, urlopZima: 70, przygLato: 30, przygZima: 43 } },
  { re: /klasa a/i, k: { startJesien: [8, 22], startWiosna: [3, 20], urlopLato: 42, urlopZima: 84, przygLato: 28, przygZima: 35 } },
  { re: /klasa (b|c)/i, k: { startJesien: [8, 29], startWiosna: [3, 28], urlopLato: 49, urlopZima: 98, przygLato: 28, przygZima: 36 } },
];
/** SIL-052: domyślne kalendarze wg szczebla (Ekstraklasa … klasa B/C) — fallback, gdy nazwa ligi nie pasuje do żadnego wpisu
 *  (wcześniej KAL[poziom-1] wskazywał przypadkowy kalendarz regionalny z początku tablicy). */
const KAL_SZCZEBLE = KAL.slice(KAL.findIndex((x) => x.re.source === "ekstraklasa"));
export function kalendarzSzczebla(nazwaLigi: string, poziom: number): KalSzczebla {
  const k = (KAL.find((x) => x.re.test(nazwaLigi)) ?? KAL_SZCZEBLE[Math.min(KAL_SZCZEBLE.length - 1, Math.max(0, poziom - 1))]).k;
  let w = k.stary && stareWartosciSezon !== null && stareWartosciSezon === rokGry ? { ...k, ...k.stary } : k;
  if (w.stary6 && stare6Sezon !== null && stare6Sezon === rokGry) w = { ...w, ...w.stary6 };
  if (w.stary7 && stare7Sezon !== null && stare7Sezon === rokGry) w = { ...w, ...w.stary7 };
  return w;
}
/** Okres (lato/zima) dla poziomu: data startu urlopu, długość urlopu i przygotowań — tak, by kończyły się ze startem rundy. */
/** G136: `najwczesniej` (lato) — pierwszy dzień po ostatnim dniu starego sezonu klubu gracza. Okres nie może zacząć się wcześniej
 *  (data w grze nie cofa się na styku sezonów, np. koniec 2. Ligi w czerwcu, a lato 1. Ligi od końca maja): skraca się urlop
 *  (do 7 dni), potem przygotowania (do 14 dni), na końcu reszta urlopu — start rundy zostaje w terminie kalendarza. Minima: MODEL. */
export function okresyDlaPoziomu(s: StanGry, poziom: number, rodzaj: "lato" | "zima", najwczesniej?: Date): { start: Date; urlop: number; przygotowania: number } {
  kalendarzGry(s); // sezon mógł się właśnie zmienić (nowySezon) — stare wartości tylko w trwającym sezonie starego zapisu
  const k = kalendarzSzczebla(s.ligi[poziom - 1]?.nazwa ?? "", poziom);
  const rok = rodzaj === "lato" ? rokJesieni(s.sezon) : rokJesieni(s.sezon) + 1;
  const [m, d] = rodzaj === "lato" ? k.startJesien : k.startWiosna;
  const nK = s.ligi[poziom - 1]?.terminarz.length ?? 0;
  const poczatek = rodzaj === "zima" && nK ? poczatekWiosny(rok, m, d, nK - kolejekJesieni(s.sezon, nK, k), k) : startRundy(rok, m, d, rodzaj === "zima");
  let urlop = rodzaj === "lato" ? k.urlopLato : k.urlopZima; const przyg = rodzaj === "lato" ? k.przygLato : k.przygZima;
  if (rodzaj === "zima" && nK > 1) { // wiosna cofnięta (poczatekWiosny): przerwa nie może zacząć się przed ostatnią kolejką jesieni — krótszy urlop
    const ostJ = dateKolejki(s.sezon, nK, kolejekJesieni(s.sezon, nK, k) - 1, k); ostJ.setDate(ostJ.getDate() + 2);
    const brak = Math.ceil((ostJ.getTime() - (poczatek.getTime() - (urlop + przyg) * 864e5)) / 864e5);
    if (brak > 0) urlop = Math.max(7, urlop - brak);
  }
  let przygotowania = przyg;
  if (rodzaj === "lato" && najwczesniej) { // G136: styk sezonów — okres od dnia po ostatnim dniu starego sezonu
    const od = new Date(najwczesniej.getFullYear(), najwczesniej.getMonth(), najwczesniej.getDate());
    let brak = Math.round((od.getTime() - (poczatek.getTime() - (urlop + przygotowania) * 864e5)) / 864e5);
    if (brak > 0) { const zU = Math.min(brak, Math.max(0, urlop - 7)); urlop -= zU; brak -= zU; } // MODEL: urlop min. 7 dni
    if (brak > 0) { const zP = Math.min(brak, Math.max(0, przygotowania - 14)); przygotowania -= zP; brak -= zP; } // MODEL: przygotowania min. 14 dni
    if (brak > 0) { const zU = Math.min(brak, urlop); urlop -= zU; brak -= zU; }
    if (brak > 0) przygotowania = Math.max(1, przygotowania - brak);
  }
  const start = new Date(poczatek); start.setDate(start.getDate() - urlop - przygotowania);
  return { start, urlop, przygotowania };
}

/** Dzień meczu ligowego Twojej drużyny w tygodniu kolejki (5 = sobota, 6 = niedziela): wyższe ligi — sobota/niedziela
 *  wg kolejki, niższe — wg gospodarza (kluby mają swoje stałe terminy). Wspólne dla planu tygodnia (dzien.ts) i daty
 *  gry (extranet.ts) — wcześniej data gry zakładała zawsze sobotę i przy meczach niedzielnych była przesunięta o dzień. */
export function dzienMeczuTygodnia(s: StanGry, kolejka: number = s.kolejka): number {
  const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1];
  const para = liga?.terminarz[kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return 5;
  const baza = bazaDniaMeczu(para[0], liga.poziom, kolejka);
  if (kolejka !== s.kolejka) return s.uefa?.przelozenia?.[`${s.sezon}:${kolejka}`] ?? baza; // inna kolejka: zapisana decyzja albo termin bazowy
  return przelozenieZPowoduPucharow(s, liga, baza);
}
/** Dzień bazowy meczu (5 = sobota, 6 = niedziela) z gospodarza pary: wyższe ligi — naprzemiennie wg kolejki, niższe — stały termin gospodarza. */
function bazaDniaMeczu(gospodarz: string, poziom: number, kolejka: number): 5 | 6 {
  let h = 0; for (const c of gospodarz) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (h + (poziom <= 3 ? kolejka : 0)) % 2 === 0 ? 5 : 6;
}
/** 2.1.20 (hala i plaża, VII/104): czy klub `klubId` gra mecz ligowy 11 × 11 w dniu `iso` — tydzień kolejki z kalendarza jego szczebla
 *  i dzień z tej samej reguły co dzienMeczuTygodnia (bez przełożeń UEFA — te dotyczą tylko klubu gracza, liczonego w planie tygodnia). */
export function meczLigowyKlubuWDniu(s: StanGry, klubId: string, iso: string): boolean {
  const k = s.kluby[klubId]; const liga = k ? s.ligi[(k.poziom ?? 0) - 1] : undefined; if (!liga?.terminarz?.length) return false;
  const kal = kalendarzSzczebla(liga.nazwa, liga.poziom), n = liga.terminarz.length;
  for (let r = 0; r < n; r++) {
    const pon = poniedzialekTygodnia(dateKolejki(s.sezon, n, r, kal)); const p = isoD(pon); if (p > iso) break;
    const kon = new Date(pon); kon.setDate(kon.getDate() + 6); if (isoD(kon) < iso) continue;
    const para = liga.terminarz[r]?.find(([a, b]) => a === klubId || b === klubId); if (!para) return false;
    const d = new Date(pon); d.setDate(d.getDate() + bazaDniaMeczu(para[0], liga.poziom, r)); return isoD(d) === iso;
  }
  return false;
}
/** 2.1.12: data meczu kolejki `kolejka` drużyny gracza — ta sama, w której mecz się rozgrywa (poniedziałek tygodnia kolejki
 *  + dzienMeczuTygodnia: sobota albo niedziela). Terminarz (ListaTwoichMeczow) i raport meczu muszą pokazywać jedną datę;
 *  wcześniej terminarz brał sobotę z dateKolejki, a mecz niedzielny rozgrywano dzień później. Liga juniorów gra w dniu kolejki seniorów. */
export function dataMeczuKolejki(s: StanGry, liczbaKolejek: number, kolejka: number, kal?: KalSzczebla): Date {
  const pon = poniedzialekTygodnia(dateKolejki(s.sezon, liczbaKolejek, kolejka, kal));
  pon.setDate(pon.getDate() + dzienMeczuTygodnia(s, kolejka));
  return pon;
}
/** Poniedziałek tygodnia, w którym wypada data (tydzień kolejki: pon–niedz). */
export function poniedzialekTygodnia(d: Date): Date { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; }
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const pamiecPrzelozen = new WeakMap<object, { klucz: string; wynik: number }>();
/** Przełożenie meczu ligowego klubu gracza z powodu pucharów UEFA (wniosek klubu, decyzja organizatora ligi — praktyka
 *  Ekstraklasy SA): mecz w Europie w czwartek (lub piątek) → mecz ligowy w niedzielę; mecz LM we wtorek następnego tygodnia
 *  → mecz ligowy w sobotę. Pozostałe mecze kolejki bez zmian (kolejka w różne dni). Decyzja zapisana w s.uefa.przelozenia,
 *  więc nie zmienia się w trakcie tygodnia. Odczyt stanu bez importu generatora (bez cykli). */
function przelozenieZPowoduPucharow(s: StanGry, liga: StanGry["ligi"][number], baza: number): number {
  const sz = s.uefa; if (!sz?.mojKlub || sz.pozno || liga.poziom > 2 || s.okres) return baza;
  const klucz = `${s.sezon}:${s.kolejka}`; const zap = sz.przelozenia?.[klucz]; if (zap != null) return zap;
  const p = pamiecPrzelozen.get(sz); const kp = `${klucz}:${baza}:${sz.przetworzono ?? ""}:${Object.keys(sz.mecze).length}`; if (p?.klucz === kp) return p.wynik;
  const pon = poniedzialekTygodnia(dateKolejki(s.sezon, liga.terminarz.length, s.kolejka, kalendarzSzczebla(liga.nazwa, liga.poziom)));
  const dzien = (n: number) => { const d = new Date(pon); d.setDate(d.getDate() + n); return isoD(d); };
  const k = sz.mojKlub; const daty = new Set<string>(); for (const m of Object.values(sz.mecze)) if (m.d === k || m.g === k) daty.add(m.data);
  let wynik = baza;
  if (baza === 5 && (daty.has(dzien(3)) || daty.has(dzien(4)))) wynik = 6;
  else if (baza === 6 && daty.has(dzien(8))) wynik = 5;
  if (wynik !== baza) (sz.przelozenia ??= {})[klucz] = wynik;
  pamiecPrzelozen.set(sz, { klucz: kp, wynik });
  return wynik;
}

/** Migracja zapisu (wersja kalendarza 2): tydzień kolejki od prawdziwego poniedziałku (mecz w niedzielę = niedziela), start rund
 *  od 2027/28 wyrównany do dnia tygodnia z 2026/27, przełożenia meczów z powodu pucharów UEFA. Stan gry liczony jest z dat
 *  (generatory dzienne nadrabiają/pomijają dni idempotentnie), więc migracja nie przelicza wyników — tylko odnotowuje zmianę
 *  daty „dziś” i zwraca komunikat dla gracza (null, gdy data się nie zmienia). */
export function migrujKalendarz(s: StanGry): string | null {
  const x = s;
  // [rozgrywki] wersja 3: jesień Ekstraklasy 18 kolejek (terminarz ESA/PZPN 2026/27) — trwający sezon starego zapisu zostaje
  // przy starym podziale (bez przeskoku dat w połowie sezonu), od następnego sezonu nowy
  if ((x.wersjaKalendarza ?? 1) < 3) { if (rokJesieni(s.sezon) <= 2026 && !s.koniecSezonu) (s as { kalStaryPodzial?: number }).kalStaryPodzial = rokJesieni(s.sezon); }
  // [rozgrywki] wersja 4: IV liga małopolska i klasy B MZPN kończą do końca czerwca — trwający sezon starego zapisu na starych datach
  if ((x.wersjaKalendarza ?? 1) < 4 && !s.koniecSezonu && s.sezon != null) (s as { kalStareWartosci?: number }).kalStareWartosci = rokJesieni(s.sezon);
  // wersja 5: okna FIFA z kalendarza FIFA 2023-2030 — zapis sprzed wersji 5 kończy trwający sezon na oknach ze wzoru
  if ((x.wersjaKalendarza ?? 1) < 5 && !s.koniecSezonu && s.sezon != null) (s as { kalStareOknaFifa?: number }).kalStareOknaFifa = rokJesieni(s.sezon);
  // wersja 6: 1. Liga — jesień 18 kolejek i przerwy w oknach FIFA; zapis sprzed wersji 6 kończy trwający sezon na starym podziale
  if ((x.wersjaKalendarza ?? 1) < 6 && !s.koniecSezonu && s.sezon != null) (s as { kalStare6?: number }).kalStare6 = rokJesieni(s.sezon);
  // wersja 7 (2.1.23): 2. Liga — wiosna od 6.02 (koniec 29.05, baraże 1–6.06); zapis sprzed wersji 7 kończy trwający sezon po staremu
  if ((x.wersjaKalendarza ?? 1) < 7 && !s.koniecSezonu && s.sezon != null) (s as { kalStare7?: number }).kalStare7 = rokJesieni(s.sezon);
  kalendarzGry(s);
  if ((x.wersjaKalendarza ?? 1) >= 2) { x.wersjaKalendarza = 7; return null; }
  x.wersjaKalendarza = 7; // dalsza część: migracja z wersji 1 (flagi wersji 3–4 ustawione wyżej)
  if (s.okres || !s.ligi?.length || !s.kluby?.[s.mojKlub]) return null;
  const lg = s.ligi[(s.kluby[s.mojKlub].poziom ?? 1) - 1]; if (!lg) return null;
  const n = Math.max(1, lg.terminarz.length); const kal = kalendarzSzczebla(lg.nazwa, lg.poziom); const kol = Math.min(s.kolejka, n - 1);
  const para = lg.terminarz[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  let h = 0; if (para) for (const c of para[0]) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const dm = !para ? 5 : (h + (lg.poziom <= 3 ? s.kolejka : 0)) % 2 === 0 ? 5 : 6;
  staryKalendarz = true; let stara: Date; try { stara = dateKolejki(s.sezon, n, kol, kal); } finally { staryKalendarz = false; }
  stara.setDate(stara.getDate() - (s.kolejka < n ? dm : 5) + Math.min(6, s.dzien ?? 0) + (s.koniecSezonu ? 7 : 0));
  const nowa = poniedzialekTygodnia(dateKolejki(s.sezon, n, kol, kal)); nowa.setDate(nowa.getDate() + Math.min(6, s.dzien ?? 0) + (s.koniecSezonu ? 7 : 0));
  const roz = Math.round((nowa.getTime() - stara.getTime()) / 864e5);
  if (!roz) return null;
  return `📅 Kalendarz uporządkowany: tydzień kolejki liczony od poniedziałku, mecze niedzielne grane w niedzielę, od sezonu 2027/28 kolejki w stałe dni tygodnia, a mecze ligowe klubów grających w pucharach UEFA przekładane na niedzielę/sobotę. Dzisiejsza data przesunęła się o ${Math.abs(roz)} ${Math.abs(roz) === 1 ? "dzień" : "dni"} (${fmt(stara)} → ${fmt(nowa)}) — wyniki i postępy bez zmian.`;
}
