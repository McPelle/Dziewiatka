// Szczegółowe umiejętności zawodnika — model jak w Football Managerze (skala gry 1–99, spójna z OVR).
//
// • 14 technicznych, 14 mentalnych, 8 fizycznych, 11 bramkarskich, 10 ukrytych (osobowość) + słabsza noga (1–5).
// • Źródłem prawdy są umiejętności szczegółowe. Dawne 9 atrybutów (`z.atrybuty`: br, obr, czy, pod, dry, str, szy, fiz, prz)
//   to teraz PODSUMOWANIE grup (średnia ważona) — trzymane w zapisie jako pamięć podręczna, żeby cały dotychczasowy kod
//   (trening, karty, skauting, 3D, edytor) działał bez zmian.
// • OVR (`z.umiej`) = suma umiejętności ważona wagami POZYCJI SZCZEGÓŁOWEJ (ŚO liczy krycie i główki, LO szybkość
//   i dośrodkowania, OP wizję i technikę itd.).
// • Zapis zwięzły: `z.at` = napis z 2 znaków base64 na umiejętność (rozdzielczość 1/40 punktu, zaokrąglanie
//   losowe — bez dryfu przy drobnych przyrostach treningowych). ~115 B na zawodnika.
// • Stare zapisy: umiejętności wyprowadzane deterministycznie z dotychczasowych atrybutów, pozycji, wieku, wzrostu,
//   cech i DNA osoby — OVR zostaje taki sam (korekta przesunięciem; różnica < 0,01).
// • Edytor zawodnika (zmienia stare 9 atrybutów) — przy najbliższym `zapewnijDetale` różnica grupy rozkłada się na
//   jej umiejętności („synchronizacja z podsumowaniem”).
import type { Atrybuty, Pozycja, PozycjaSzczegolowa, StanGry, Zawodnik } from "./types";
import { haszDna, losDna, profilWygladu } from "./dna";
import { budowaOsoby, czynnikiFizyczne, wplywBudowy } from "./budowa";

export type GrupaUm = "tech" | "ment" | "fiz" | "br" | "ukr";

/** Klucze w KOLEJNOŚCI ZAPISU — tylko dopisywać na końcu (zmiana kolejności psuje zapisy). */
export const KLUCZE_UM = [
  // techniczne (14)
  "dryb", "podK", "podD", "przyj", "dyst", "wyk", "glow", "dosr", "wolne", "karne", "rozne", "odb", "kryc", "tech",
  // mentalne (14)
  "agr", "przew", "odw", "opan", "konc", "dec", "det", "kreat", "przyw", "ust", "bezP", "zesp", "prac", "wizja",
  // fizyczne (8)
  "przysp", "zwin", "rown", "skocz", "wytrz", "szyb", "sila", "spraw",
  // bramkarskie (11)
  "ref", "przed", "reka", "nogi", "wybic", "wyrz", "jeden", "kom", "ekscen", "chwyt", "piast",
  // ukryte (9 zapisanych; podatność na kontuzje liczona z `z.podatnosc`)
  "stal", "wazne", "prof", "ambic", "lojal", "presja", "temper", "sport", "wszech",
  // słabsza noga 1–5
  "slabN",
] as const;
export type KluczUm = (typeof KLUCZE_UM)[number];
export const N_UM = KLUCZE_UM.length;
export const IDX: Record<KluczUm, number> = Object.fromEntries(KLUCZE_UM.map((k, i) => [k, i])) as Record<KluczUm, number>;

export interface DefUm { nazwa: string; grupa: GrupaUm; opis: string }
export const DEF_UM: Record<KluczUm, DefUm> = {
  dryb: { nazwa: "Drybling", grupa: "tech", opis: "Prowadzenie piłki i mijanie rywala." },
  podK: { nazwa: "Podania krótkie", grupa: "tech", opis: "Dokładność krótkich i średnich podań." },
  podD: { nazwa: "Podania długie", grupa: "tech", opis: "Przerzuty, crossy na drugą stronę, długie piłki za obronę." },
  przyj: { nazwa: "Przyjęcie", grupa: "tech", opis: "Pierwszy kontakt z piłką." },
  dyst: { nazwa: "Strzały z dystansu", grupa: "tech", opis: "Uderzenia zza pola karnego." },
  wyk: { nazwa: "Wykończenie", grupa: "tech", opis: "Skuteczność w polu karnym." },
  glow: { nazwa: "Gra głową", grupa: "tech", opis: "Główki — w ataku i w obronie (rożne, dośrodkowania)." },
  dosr: { nazwa: "Dośrodkowania", grupa: "tech", opis: "Wrzutki z boku boiska." },
  wolne: { nazwa: "Rzuty wolne", grupa: "tech", opis: "Bezpośrednie strzały i wrzutki z rzutów wolnych." },
  karne: { nazwa: "Rzuty karne", grupa: "tech", opis: "Skuteczność z jedenastu metrów." },
  rozne: { nazwa: "Rzuty rożne", grupa: "tech", opis: "Jakość dośrodkowań z narożnika." },
  odb: { nazwa: "Odbiór", grupa: "tech", opis: "Wślizgi i odbiór piłki bez faulu." },
  kryc: { nazwa: "Krycie", grupa: "tech", opis: "Pilnowanie rywala, gra „na plecach”." },
  tech: { nazwa: "Technika", grupa: "tech", opis: "Ogólna jakość techniczna, czyste zagrania." },
  agr: { nazwa: "Agresja", grupa: "ment", opis: "Ostrość w walce (więcej odbiorów, ale i kartek)." },
  przew: { nazwa: "Przewidywanie", grupa: "ment", opis: "Czytanie gry, przechwyty." },
  odw: { nazwa: "Odwaga", grupa: "ment", opis: "Gotowość do ryzyka — wślizgi, blokowanie strzałów." },
  opan: { nazwa: "Opanowanie", grupa: "ment", opis: "Zimna krew — sam na sam, karne, presja." },
  konc: { nazwa: "Koncentracja", grupa: "ment", opis: "Skupienie przez 90 minut — mniej błędów w końcówce." },
  dec: { nazwa: "Decyzje", grupa: "ment", opis: "Wybór najlepszego zagrania." },
  det: { nazwa: "Determinacja", grupa: "ment", opis: "Wola walki, gdy wynik nie układa się po myśli." },
  kreat: { nazwa: "Kreatywność", grupa: "ment", opis: "Nieszablonowe pomysły w ataku." },
  przyw: { nazwa: "Przywództwo", grupa: "ment", opis: "Wpływ na kolegów — kapitan, szatnia." },
  ust: { nazwa: "Ustawianie się", grupa: "ment", opis: "Pozycja w obronie." },
  bezP: { nazwa: "Gra bez piłki", grupa: "ment", opis: "Ruch w ataku, wychodzenie na pozycję." },
  zesp: { nazwa: "Praca zespołowa", grupa: "ment", opis: "Gra dla drużyny, wykonywanie założeń taktycznych." },
  prac: { nazwa: "Pracowitość", grupa: "ment", opis: "Ile biega — pressing, powroty." },
  wizja: { nazwa: "Wizja gry", grupa: "ment", opis: "Widzi otwierające podania." },
  przysp: { nazwa: "Przyspieszenie", grupa: "fiz", opis: "Pierwsze metry sprintu." },
  zwin: { nazwa: "Zwinność", grupa: "fiz", opis: "Zmiany kierunku, obroty." },
  rown: { nazwa: "Równowaga", grupa: "fiz", opis: "Utrzymanie się na nogach w kontakcie." },
  skocz: { nazwa: "Skoczność", grupa: "fiz", opis: "Wyskok do górnych piłek." },
  wytrz: { nazwa: "Wytrzymałość", grupa: "fiz", opis: "Kondycja — wolniej się męczy." },
  szyb: { nazwa: "Szybkość", grupa: "fiz", opis: "Prędkość maksymalna." },
  sila: { nazwa: "Siła", grupa: "fiz", opis: "Gra ciałem, pojedynki bark w bark." },
  spraw: { nazwa: "Naturalna sprawność", grupa: "fiz", opis: "Regeneracja, odporność organizmu, długość kariery." },
  ref: { nazwa: "Refleks", grupa: "br", opis: "Obrona strzałów z bliska." },
  przed: { nazwa: "Gra na przedpolu", grupa: "br", opis: "Panowanie nad polem karnym, wyjścia do dośrodkowań." },
  reka: { nazwa: "Gra ręką", grupa: "br", opis: "Pewność rąk — bez wypuszczania piłki." },
  nogi: { nazwa: "Gra nogami", grupa: "br", opis: "Rozegranie od tyłu, gra jako bramkarz-libero." },
  wybic: { nazwa: "Wybicia", grupa: "br", opis: "Długość i celność wykopów." },
  wyrz: { nazwa: "Wyrzuty", grupa: "br", opis: "Szybkie wznowienie ręką do kontry." },
  jeden: { nazwa: "Jeden na jeden", grupa: "br", opis: "Sytuacje sam na sam." },
  kom: { nazwa: "Komunikacja", grupa: "br", opis: "Dyrygowanie obroną." },
  ekscen: { nazwa: "Ekscentryczność", grupa: "br", opis: "Skłonność do ryzykownych, nieprzewidywalnych interwencji." },
  chwyt: { nazwa: "Chwytanie", grupa: "br", opis: "Wyłapywanie górnych piłek." },
  piast: { nazwa: "Piąstkowanie", grupa: "br", opis: "Skłonność do wybijania piłki pięściami (zamiast łapania)." },
  stal: { nazwa: "Stałość formy", grupa: "ukr", opis: "Jak równo gra z meczu na mecz." },
  wazne: { nazwa: "Ważne mecze", grupa: "ukr", opis: "Jak gra w derbach, finałach i meczach o stawkę." },
  prof: { nazwa: "Profesjonalizm", grupa: "ukr", opis: "Dbanie o siebie — rozwój, wolniejsze starzenie." },
  ambic: { nazwa: "Ambicja", grupa: "ukr", opis: "Chęć rozwoju i gry na wyższym poziomie." },
  lojal: { nazwa: "Lojalność", grupa: "ukr", opis: "Przywiązanie do klubu." },
  presja: { nazwa: "Odporność na presję", grupa: "ukr", opis: "Gra pod presją (karne, końcówki)." },
  temper: { nazwa: "Temperament", grupa: "ukr", opis: "Spokój — wysoki = mniej głupich kartek." },
  sport: { nazwa: "Sportowa postawa", grupa: "ukr", opis: "Fair play, szacunek dla sędziego i rywala." },
  wszech: { nazwa: "Wszechstronność", grupa: "ukr", opis: "Łatwość gry na różnych pozycjach." },
  slabN: { nazwa: "Słabsza noga", grupa: "ukr", opis: "Jakość gry słabszą nogą (1–5)." },
};

export const GRUPY_WIDOCZNE: { grupa: GrupaUm; tytul: string; ikona: string; klucze: KluczUm[] }[] = [
  { grupa: "tech", tytul: "Techniczne", ikona: "🎯", klucze: KLUCZE_UM.filter((k) => DEF_UM[k].grupa === "tech") },
  { grupa: "ment", tytul: "Mentalne", ikona: "🧠", klucze: KLUCZE_UM.filter((k) => DEF_UM[k].grupa === "ment") },
  { grupa: "fiz", tytul: "Fizyczne", ikona: "💪", klucze: KLUCZE_UM.filter((k) => DEF_UM[k].grupa === "fiz") },
  { grupa: "br", tytul: "Bramkarskie", ikona: "🧤", klucze: KLUCZE_UM.filter((k) => DEF_UM[k].grupa === "br") },
];
export const KLUCZE_UKRYTE: KluczUm[] = ["stal", "wazne", "prof", "ambic", "lojal", "presja", "temper", "sport", "wszech"];

// ——— Podsumowania grup (dawne 9 atrybutów) — rozłączne grupy umiejętności z wagami ———
export const KOMP: Record<keyof Atrybuty, Partial<Record<KluczUm, number>>> = {
  br: { ref: 3, przed: 2, reka: 2, chwyt: 2, jeden: 2, nogi: 1, wybic: 1, wyrz: 1, kom: 1, piast: 0.5 },
  obr: { odb: 3, kryc: 3, odw: 1 },
  czy: { przew: 2, ust: 2, dec: 2, konc: 1, opan: 1, bezP: 1, zesp: 1 },
  pod: { podK: 3, podD: 2, dosr: 1, wizja: 2, rozne: 0.5 },
  dry: { dryb: 3, tech: 2, przyj: 2, kreat: 1 },
  str: { wyk: 4, dyst: 2, glow: 1.5, karne: 0.5, wolne: 0.5 },
  szy: { szyb: 3, przysp: 3, zwin: 2 },
  fiz: { sila: 2, wytrz: 2, skocz: 1, rown: 1, spraw: 1, prac: 1 },
  prz: { przyw: 3, det: 1 },
};
const KOMP_KLUCZE = Object.keys(KOMP) as (keyof Atrybuty)[];
/** Do której grupy-podsumowania należy umiejętność (albo żadnej: agresja, ekscentryczność, ukryte). */
export const GRUPA_KOMP: Partial<Record<KluczUm, keyof Atrybuty>> = {};
for (const g of KOMP_KLUCZE) for (const k of Object.keys(KOMP[g]) as KluczUm[]) GRUPA_KOMP[k] = g;

// ——— Wagi OVR dla pozycji szczegółowych (normalizowane do sumy 1) ———
const W_RAW: Record<PozycjaSzczegolowa, Partial<Record<KluczUm, number>>> = {
  BR: { ref: 10, jeden: 6, reka: 6, chwyt: 5, przed: 5, kom: 3, nogi: 2, wybic: 2, wyrz: 2, piast: 1, konc: 4, dec: 3, opan: 3, ust: 5, przew: 2, przysp: 2, zwin: 4, skocz: 2, rown: 1, odw: 1 },
  SO: { odb: 8, kryc: 9, glow: 7, ust: 8, przew: 5, konc: 4, dec: 3, odw: 3, opan: 2, sila: 6, skocz: 6, szyb: 3, przysp: 2, rown: 2, wytrz: 1, podK: 2, przyj: 1, zesp: 1 },
  LO: { odb: 6, kryc: 6, ust: 5, przew: 4, konc: 3, dec: 2, szyb: 5, przysp: 5, wytrz: 5, prac: 3, zesp: 2, dosr: 4, podK: 3, dryb: 2, przyj: 2, tech: 1, zwin: 2, sila: 1, glow: 1, bezP: 1 },
  PO: {},
  LWA: { dosr: 6, szyb: 6, przysp: 5, wytrz: 7, prac: 4, odb: 4, kryc: 3, ust: 3, dryb: 3, podK: 3, przyj: 2, tech: 2, bezP: 3, dec: 2, zesp: 3, przew: 2, zwin: 2 },
  PWA: {},
  DP: { odb: 8, kryc: 5, ust: 6, przew: 6, konc: 4, dec: 5, podK: 5, podD: 2, przyj: 3, zesp: 4, prac: 4, wytrz: 4, sila: 3, odw: 2, opan: 2, tech: 1, wizja: 1, rown: 2 },
  SP: { podK: 8, podD: 4, przyj: 5, tech: 4, dec: 6, wizja: 5, zesp: 4, prac: 4, wytrz: 5, ust: 2, przew: 3, odb: 3, dryb: 3, dyst: 2, bezP: 3, opan: 2, kreat: 2, konc: 2, rown: 1, sila: 1 },
  LP: { dosr: 7, dryb: 5, podK: 4, przyj: 4, tech: 4, szyb: 6, przysp: 6, wytrz: 5, prac: 4, bezP: 4, dec: 3, wizja: 2, zesp: 3, kreat: 2, zwin: 3, odb: 1 },
  PP: {},
  OP: { podK: 6, przyj: 6, tech: 6, wizja: 7, kreat: 6, dec: 5, dryb: 5, bezP: 5, dyst: 4, opan: 3, wyk: 3, przysp: 3, zwin: 4, rown: 2, zesp: 1, podD: 1 },
  LS: { dryb: 8, przysp: 7, szyb: 6, zwin: 5, dosr: 5, tech: 5, przyj: 4, bezP: 5, kreat: 4, wyk: 4, dec: 3, dyst: 2, podK: 3, opan: 2, rown: 2, wizja: 1, prac: 2 },
  PS: {},
  NAP: { wyk: 10, bezP: 8, opan: 6, glow: 5, przyj: 5, dec: 3, przysp: 5, szyb: 4, sila: 4, skocz: 3, rown: 3, tech: 3, dryb: 3, przew: 2, zwin: 2, podK: 2, dyst: 2, prac: 1 },
  DN: { wyk: 7, bezP: 6, opan: 5, przyj: 5, tech: 5, dryb: 5, podK: 4, wizja: 4, kreat: 4, dec: 4, przysp: 5, zwin: 4, dyst: 3, szyb: 3, rown: 2, prac: 2 },
};
W_RAW.PO = W_RAW.LO; W_RAW.PWA = W_RAW.LWA; W_RAW.PP = W_RAW.LP; W_RAW.PS = W_RAW.LS;
/** Wagi OVR: pozycja szczegółowa → tablica wag (indeks = IDX). Suma = 1. */
export const WAGI_POZ: Record<PozycjaSzczegolowa, Float64Array> = {} as Record<PozycjaSzczegolowa, Float64Array>;
for (const p of Object.keys(W_RAW) as PozycjaSzczegolowa[]) {
  const a = new Float64Array(N_UM); let sum = 0;
  for (const [k, w] of Object.entries(W_RAW[p]) as [KluczUm, number][]) { a[IDX[k]] = w; sum += w; }
  for (let i = 0; i < N_UM; i++) a[i] /= sum;
  WAGI_POZ[p] = a;
}
export const POZ_DOMYSLNA: Record<Pozycja, PozycjaSzczegolowa> = { BR: "BR", OBR: "SO", POM: "SP", NAP: "NAP" };
export const pozSZaw = (z: { poz: Pozycja; pozS?: PozycjaSzczegolowa }): PozycjaSzczegolowa => z.pozS ?? POZ_DOMYSLNA[z.poz];

/** Wagi dawnych atrybutów w OVR dla kategorii (agregat wag pozycji typowej) — używa `overall()` (edytor, generator). */
export function wagiKompozytow(poz: Pozycja): Partial<Record<keyof Atrybuty, number>> {
  const w = WAGI_POZ[POZ_DOMYSLNA[poz]]; const out: Partial<Record<keyof Atrybuty, number>> = {};
  for (let i = 0; i < N_UM; i++) { if (!w[i]) continue; const g = GRUPA_KOMP[KLUCZE_UM[i]]; if (g) out[g] = (out[g] ?? 0) + w[i]; }
  return out;
}

// ——— Kodowanie (2 znaki base64 / umiejętność, wartość × 40) ———
const ALFABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const ODWR = new Int16Array(128).fill(-1); for (let i = 0; i < 64; i++) ODWR[ALFABET.charCodeAt(i)] = i;
const SKALA = 40;
const WERSJA = "a";
const KODY_ALF = Array.from(ALFABET, (c) => c.charCodeAt(0));
const _kody = new Array<number>(1 + 2 * N_UM).fill(0);
/** Próg zaokrąglenia w [0, 1) z haszu wartości i numeru umiejętności (zamiast Math.random): rozkład równomierny jak losowy —
 *  bez systematycznego dryfu przy codziennych małych przyrostach — ale ta sama wartość zawsze koduje się tak samo, więc ponowne
 *  wczytanie zapisu nie przesuwa umiejętności (parytet 252). Używane tylko przy wczytaniu (zapewnijUmiejetnosci z { stabilnie });
 *  Math.random jest pobierany jak dotąd, więc strumień losowań reszty gry się nie zmienia. */
let kodujStabilnie = false;
function ditherKodu(x: number, i: number): number {
  let h = Math.imul(Math.round(x * 1048576) | 0, 0x9e3779b1) ^ Math.imul(i + 1, 0x85ebca6b);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** Kodowanie umiejętności; `zdekodowane` (opcjonalnie) dostaje od razu wartości, jakie dałoby dekoduj(wynik) — bez parsowania. */
function koduj(arr: Float64Array, zdekodowane?: Float64Array): string {
  _kody[0] = WERSJA.charCodeAt(0);
  for (let i = 0; i < N_UM; i++) {
    const x = arr[i] * SKALA; const r = Math.round(x);
    // gra: zaokrąglenie losowe jak dotąd (bez dryfu przy małych przyrostach); wczytanie zapisu: deterministyczne — to samo wczytanie = ten sam stan
    let n = Math.abs(x - r) < 1e-6 ? r : (() => { const u = Math.random(); return Math.floor(x + (kodujStabilnie ? ditherKodu(x, i) : u)); })(); // zaokrąglenie „losowe” bez dryfu przy małych przyrostach — deterministyczne (2.1.19: to samo wczytanie = ten sam stan)
    n = Math.max(0, Math.min(4095, n));
    const k = n | 0; // jak dawne ALFABET[n >> 6] + ALFABET[n & 63] (NaN → „AA” = 0)
    _kody[1 + 2 * i] = KODY_ALF[k >> 6]; _kody[2 + 2 * i] = KODY_ALF[k & 63];
    if (zdekodowane) zdekodowane[i] = k / SKALA;
  }
  return String.fromCharCode.apply(null, _kody);
}
function dekoduj(t: string): Float64Array | null {
  if (!t || t[0] !== WERSJA || t.length < 1 + 2 * N_UM) return null;
  const a = new Float64Array(N_UM);
  for (let i = 0; i < N_UM; i++) {
    const h = ODWR[t.charCodeAt(1 + 2 * i)], l = ODWR[t.charCodeAt(2 + 2 * i)];
    if (h < 0 || l < 0) return null;
    a[i] = ((h << 6) | l) / SKALA;
  }
  return a;
}

// Pamięć podręczna dekodowania (silnik meczu czyta umiejętności setki razy na mecz).
const CACHE = new WeakMap<object, { src: string; a: Float64Array; ref?: Atrybuty }>(); // ref: obiekt podsumowań zapisany razem z umiejętnościami
const klamp = (x: number, lo = 1, hi = 99) => (x < lo ? lo : x > hi ? hi : x);
const OVR_KLUCZE_IDX = KLUCZE_UM.map((_, i) => i).filter((i) => DEF_UM[KLUCZE_UM[i]].grupa !== "ukr");

/** Surowe wartości umiejętności (tylko do odczytu!). Brak = wyprowadza je z dotychczasowych atrybutów (migracja). */
export function detale(z: Zawodnik): Float64Array {
  const t = z.at;
  if (t) {
    const c = CACHE.get(z);
    if (c && c.src === t) return c.a;
    const a = dekoduj(t);
    if (a) { CACHE.set(z, { src: t, a }); return a; }
  }
  const a = wyprowadzDetale(z);
  zapisz(z, a, true);
  return detale(z);
}
/** Wartość jednej umiejętności (1–99; słabsza noga 1–5). */
export function um(z: Zawodnik | undefined, k: KluczUm): number {
  if (!z) return 40;
  return detale(z)[IDX[k]];
}
/** OVR z umiejętności dla pozycji szczegółowej. */
export function ovrDetali(pozS: PozycjaSzczegolowa, a: Float64Array): number {
  const w = WAGI_POZ[pozS]; let s = 0;
  for (const i of OVR_KLUCZE_IDX) s += a[i] * w[i];
  return s;
}
/** OVR zawodnika na dowolnej pozycji szczegółowej (np. „jak zagrałby na LO”) — z jego umiejętności. */
export function ovrNaPozycjiZ(z: Zawodnik, pozS: PozycjaSzczegolowa): number { return ovrDetali(pozS, detale(z)); }

const KOMP_IDX = KOMP_KLUCZE.map((g) => { const e = Object.entries(KOMP[g]) as [KluczUm, number][]; return { g, i: e.map(([k]) => IDX[k]), w: e.map(([, x]) => x), suma: e.reduce((a, [, x]) => a + x, 0) }; });
function kompozyty(a: Float64Array): Atrybuty {
  const out = {} as Atrybuty;
  for (const { g, i, w, suma } of KOMP_IDX) {
    let s = 0;
    for (let j = 0; j < i.length; j++) s += a[i[j]] * w[j];
    out[g] = Math.round((s / suma) * 100) / 100;
  }
  return out;
}
/** Zapisuje umiejętności (kodowanie + podsumowania + OVR). */
function zapisz(z: Zawodnik, a: Float64Array, ovr = true) {
  const d = new Float64Array(N_UM);
  const t = koduj(a, d); // d = dekoduj(t), policzone przy kodowaniu
  z.at = t;
  z.atrybuty = kompozyty(d);
  CACHE.set(z, { src: t, a: d, ref: z.atrybuty });
  if (ovr) z.umiej = Math.round(ovrDetali(pozSZaw(z), d) * 1000) / 1000;
}

// ——— Wyprowadzenie (generowanie / migracja) ———
const FIZ_SZYBKIE: KluczUm[] = ["przysp", "szyb", "zwin"];
const DOSW: KluczUm[] = ["dec", "opan", "przew", "ust", "konc", "kom", "przyw", "zesp"];
const TECHNICZNE_POZIOM: KluczUm[] = ["podK", "podD", "przyj", "tech", "dryb", "wizja", "dec", "kreat", "dosr", "wolne"];
// przynależność umiejętności (po indeksie) policzona raz — wyprowadzDetale jest wołane dla każdego nowego zawodnika
// (start kariery: tysiące razy), a .includes() na listach w pętli po umiejętnościach było jego głównym kosztem
const JEST_FIZ_SZ = KLUCZE_UM.map((k) => FIZ_SZYBKIE.includes(k));
const JEST_DOSW = KLUCZE_UM.map((k) => DOSW.includes(k));
const JEST_TECH = KLUCZE_UM.map((k) => TECHNICZNE_POZIOM.includes(k));

/** Deterministycznie wyprowadza umiejętności z dotychczasowych atrybutów, pozycji, wieku, wzrostu, cech i DNA.
 *  Wynik: w każdej grupie średnia = dawny atrybut, a OVR na pozycji szczegółowej = dotychczasowy `z.umiej`. */
export function wyprowadzDetale(z: Zawodnik): Float64Array {
  const pozS = pozSZaw(z);
  const br = z.poz === "BR";
  const baza: Atrybuty = z.atrybuty ? { ...z.atrybuty } : (() => {
    const u = z.umiej ?? 40; return { br: br ? u + 8 : Math.max(5, u - 34), obr: u, czy: u, pod: u, dry: u, str: u, szy: u, fiz: u, prz: 40 };
  })();
  const r = losDna(haszDna("um:" + z.id));
  const g = () => r() + r() + r() + r() - 2; // ~N(0; 0,58), zakres ±2
  const w = WAGI_POZ[pozS];
  let maxW = 0; for (let i = 0; i < N_UM; i++) maxW = Math.max(maxW, w[i]);
  const wiek = z.wiek ?? 25, L = z.umiej ?? 40;
  const cechy = new Set(z.cechy ?? []);
  // budowa ciała: prawdziwy/zapisany wzrost i waga, inaczej z DNA (engine/budowa.ts — te same liczby co w 3D i w profilu)
  const bud = budowaOsoby({ id: z.id, dna: z.dna, wzrost: z.wzrost, waga: z.wagaMeczowa ?? z.waga }, br ? "bramkarz" : "zawodnik", { wiek, pozycja: z.pozS ?? z.poz, kraj: z.kraj });
  const wpl = wplywBudowy();
  const h = wpl ? klamp((bud.wzrost - (br ? 189 : 181)) / 6, -2.5, 2.5)
    : klamp(z.wzrost ? (z.wzrost - (br ? 189 : 181)) / 6 : (profilWygladu(z.dna ?? haszDna("zawodnik:" + z.id), br ? "bramkarz" : "zawodnik").postura.wzrost - (br ? 1.04 : 1.0)) / 0.03, -2.5, 2.5); // laboratorium „przed”
  const fz = wpl ? czynnikiFizyczne(bud, br) : { wytrzymalosc: 0, szybkosc: 0 };
  const masa = wpl ? klamp((bud.waga - (br ? 85 : 76.5)) / 7.5 - h * 0.55, -2, 2) : 0; // masa ponad typową dla wzrostu (krępy/„szczypiorek”)
  const sk = klamp((55 - L) / 7, -2, 4); // niższe ligi: słabsza technika i decyzje, relatywnie lepsza „fizyka”
  const off = new Float64Array(N_UM);
  for (let i = 0; i < N_UM; i++) {
    const k = KLUCZE_UM[i]; const gr = DEF_UM[k].grupa; if (gr === "ukr") continue;
    let o = 9 * (w[i] / maxW);
    if (JEST_FIZ_SZ[i]) o += wiek <= 20 ? 2 : wiek >= 29 ? -(wiek - 28) * 1.6 : 0;
    if (k === "wytrz" && wiek >= 30) o -= (wiek - 29);
    if (k === "sila") o += wiek <= 19 ? -4 : wiek >= 30 ? 1 : 0;
    if (JEST_DOSW[i]) o += wiek <= 20 ? -6 : wiek <= 23 ? -3 : wiek >= 28 ? Math.min(8, (wiek - 27) * 1.2) : 0;
    if (JEST_TECH[i]) o -= sk;
    if (k === "sila" || k === "wytrz" || k === "skocz") o += sk * 0.8;
    if (k === "prac") o += sk * 0.5;
    // budowa ciała
    if (k === "glow") o += (wplywBudowy() ? 3.4 : 2.2) * h; if (k === "skocz") o += 1.5 * h; if (k === "sila") o += 1.6 * h; // budowa: wzrost wyraźnie pod główki
    if (k === "przed" || k === "chwyt") o += 1.5 * h;
    if (k === "zwin") o -= 1.6 * h; if (k === "przysp") o -= 1.0 * h; if (k === "rown") o -= 0.8 * h; if (k === "dryb") o -= 0.6 * h;
    // masa i tusza: krępy = silny w starciach i stabilny, „szczypiorek” = zwinny, ale przegrywa bark w bark; nadwaga męczy
    if (k === "sila") o += 1.4 * masa; if (k === "rown") o += 0.5 * masa; if (k === "zwin") o -= 0.7 * masa; if (k === "przysp") o -= 0.5 * masa;
    if (k === "wytrz") o += 1.5 * fz.wytrzymalosc; if (k === "szyb") o += 1.5 * fz.szybkosc;
    // cechy specjalne
    if (cechy.has("egzekutor")) { if (k === "karne") o += 12; if (k === "wolne") o += 4; if (k === "opan") o += 3; }
    if (cechy.has("szybki") && (k === "szyb" || k === "przysp")) o += 8;
    if (cechy.has("mur")) { if (k === "kryc" || k === "odb") o += 6; if (k === "glow") o += 4; }
    if (cechy.has("snajper") && (k === "wyk" || k === "opan")) o += 6;
    if (cechy.has("lider") && k === "przyw") o += 6;
    if (cechy.has("weteran") && JEST_DOSW[i]) o += 3;
    o += (k === "wolne" || k === "rozne" || k === "karne" ? 12 : k === "piast" || k === "ekscen" ? 14 : 7) * g();
    off[i] = o;
  }
  const a = new Float64Array(N_UM);
  // zerowa średnia w grupie → podsumowanie grupy = dawny atrybut
  for (const { g: gk, i: ix, w: wx, suma } of KOMP_IDX) { // = Object.entries(KOMP[gk]) w tej samej kolejności (wynik identyczny)
    let s = 0; for (let j = 0; j < ix.length; j++) s += off[ix[j]] * wx[j];
    const m = s / suma;
    for (let j = 0; j < ix.length; j++) a[ix[j]] = klamp(baza[gk] + off[ix[j]] - m);
  }
  // poza grupami
  a[IDX.agr] = klamp(45 + 14 * g() + (cechy.has("nerwowy") ? 18 : 0) + (pozS === "SO" || pozS === "DP" ? 6 : 0) - (br ? 10 : 0), 5, 95);
  a[IDX.ekscen] = klamp(35 + 18 * g(), 2, 95);
  // ukryte (osobowość)
  const n = (sr: number, rozrzut = 16) => klamp(sr + rozrzut * g(), 3, 97);
  a[IDX.stal] = n(52 + (cechy.has("weteran") ? 10 : 0) + (cechy.has("profesjonalista") ? 8 : 0) - (cechy.has("nerwowy") ? 8 : 0) + Math.min(8, Math.max(-6, (wiek - 24) * 0.8)));
  a[IDX.wazne] = cechy.has("bigmecz") ? n(80, 8) : n(50);
  a[IDX.prof] = cechy.has("profesjonalista") ? n(84, 7) : n(52);
  a[IDX.ambic] = n(52 + (cechy.has("talent") ? 12 : 0) + (cechy.has("niespokojny") ? 10 : 0));
  a[IDX.lojal] = cechy.has("lojalny") ? n(84, 7) : cechy.has("niespokojny") ? n(26, 10) : n(52);
  a[IDX.presja] = n(52 + (cechy.has("bigmecz") ? 12 : 0) - (cechy.has("nerwowy") ? 15 : 0) + (cechy.has("egzekutor") ? 8 : 0));
  a[IDX.temper] = cechy.has("nerwowy") ? n(22, 8) : n(58);
  a[IDX.sport] = n(56 - (cechy.has("nerwowy") ? 15 : 0));
  a[IDX.wszech] = n(42 + (z.pozycjeDodatkowe?.length ?? 0) * 10);
  {
    const x = r();
    a[IDX.slabN] = z.noga === "obie" ? (x < 0.55 ? 4 : 5) : x < 0.25 ? 1 : x < 0.65 ? 2 : x < 0.93 ? 3 : 4;
  }
  // korekta przesunięciem — OVR na pozycji szczegółowej = dotychczasowy OVR
  if (z.umiej != null) dopasujOvr(a, pozS, z.umiej);
  return a;
}

/** Przesuwa umiejętności liczone do OVR, aż OVR = cel (z uwzględnieniem obcięcia do 1–99). */
function dopasujOvr(a: Float64Array, pozS: PozycjaSzczegolowa, cel: number) {
  const w = WAGI_POZ[pozS];
  for (let it = 0; it < 4; it++) {
    const d = cel - ovrDetali(pozS, a);
    if (Math.abs(d) < 0.002) break;
    let wol = 0; for (let i = 0; i < N_UM; i++) if (w[i] && (d > 0 ? a[i] < 99 : a[i] > 1)) wol += w[i];
    if (wol <= 0) break;
    const sh = d / wol;
    for (let i = 0; i < N_UM; i++) if (w[i] && (d > 0 ? a[i] < 99 : a[i] > 1)) a[i] = klamp(a[i] + sh);
  }
}

/** Zapewnia umiejętności zawodnika: wyprowadza brakujące, synchronizuje po zmianie dawnych atrybutów (edytor). */
export function zapewnijDetale(z: Zawodnik): void {
  const a0 = detale(z);
  if (!z.atrybuty) { zapisz(z, a0); return; }
  const c = CACHE.get(z);
  if (c && c.ref === z.atrybuty) return; // podsumowania nietknięte od zapisu (szybka ścieżka — wołane codziennie dla całego świata)
  const k = kompozyty(a0);
  let zmiana = false; const a = new Float64Array(a0);
  for (const g of KOMP_KLUCZE) {
    const d = (z.atrybuty[g] ?? k[g]) - k[g];
    if (Math.abs(d) <= 0.06) continue;
    zmiana = true;
    for (const kk of Object.keys(KOMP[g]) as KluczUm[]) a[IDX[kk]] = klamp(a[IDX[kk]] + d);
  }
  if (zmiana) zapisz(z, a);
  else if (c) c.ref = z.atrybuty;
}
/** Czy zapewnijDetale(z) nic by nie zrobiło: umiejętności zdekodowane w pamięci i podsumowania nietknięte od zapisu. */
const detaleAktualne = (z: Zawodnik): boolean => { const t = z.at; if (!t || !z.atrybuty) return false; const c = CACHE.get(z); return !!c && c.src === t && c.ref === z.atrybuty; };
/** Przebieg po całym świecie (wczytanie gry, nowy dzień): każdy zawodnik ma umiejętności szczegółowe.
 *  `lista` = gotowe Object.values(s.zawodnicy) (dzień liczy je raz dla wszystkich strażników). */
export function zapewnijUmiejetnosci(s: StanGry, lista?: (Zawodnik | undefined)[], o: { stabilnie?: boolean } = {}): number {
  let n = 0; const bylo = kodujStabilnie; kodujStabilnie = !!o.stabilnie; // wczytanie zapisu: kodowanie deterministyczne (idempotentne)
  try { for (const z of lista ?? Object.values(s.zawodnicy ?? {})) { if (!z) continue; if (!z.at) n++; if (!detaleAktualne(z)) zapewnijDetale(z); } } finally { kodujStabilnie = bylo; }
  return n;
}

// ——— Rozwój i starzenie ———
type Kat = "F" | "FS" | "T" | "M" | "B";
const KAT: Record<KluczUm, Kat> = {} as Record<KluczUm, Kat>;
for (const k of KLUCZE_UM) { const g = DEF_UM[k].grupa; KAT[k] = g === "fiz" ? (FIZ_SZYBKIE.includes(k) ? "FS" : "F") : g === "ment" ? "M" : g === "br" ? "B" : "T"; }

/** Zmiana OVR o `delta` rozłożona na umiejętności wg wieku: młodzi rosną fizycznie i technicznie, dojrzali mentalnie;
 *  po 30. r.ż. spadek głównie szybkości/przyspieszenia, a decyzje, ustawianie i opanowanie nadal rosną (doświadczenie). */
export function rozwinDetale(z: Zawodnik, delta: number): void {
  if (delta > 0) delta = Math.min(delta, z.potencjal - z.umiej);
  if (Math.abs(delta) < 1e-4) return;
  const a = new Float64Array(detale(z));
  const pozS = pozSZaw(z), w = WAGI_POZ[pozS];
  const prof = a[IDX.prof];
  const wiek = z.wiek ?? 25;
  if (delta < 0 && wiek >= 29) delta *= 1.2 - prof / 250; // profesjonalista starzeje się wolniej
  const mn = (k: KluczUm): number => {
    const c = KAT[k];
    if (delta > 0) {
      if (wiek <= 21) return c === "FS" ? 1.3 : c === "F" ? 1.4 : c === "M" ? 0.7 : 1;
      if (wiek <= 27) return c === "FS" ? 0.5 : c === "F" ? 0.7 : c === "M" ? 1.1 : 1;
      return c === "FS" ? 0.05 : c === "F" ? 0.2 : c === "M" ? 1.3 : 0.5;
    }
    if (wiek >= 30) {
      if (c === "FS") return 3.2;
      if (c === "F") return k === "sila" ? 1 : 2.2;
      if (c === "M") return k === "prac" || k === "det" ? 0.8 : -0.35;
      if (c === "B") return k === "ref" || k === "jeden" ? 1.4 : 0.4;
      return 0.6;
    }
    return 1;
  };
  // Duże korekty (generator: „ustaw poziom zawodnika”, skauting, kalibracja realnych składów) — równomiernie;
  // profil wiekowy dotyczy zwykłego rozwoju/starzenia (małe kroki).
  const p = Math.max(0, Math.min(1, 1 - (Math.abs(delta) - 2.5) / 4));
  const v = new Float64Array(N_UM); let E = 0;
  for (const i of OVR_KLUCZE_IDX) {
    const k = KLUCZE_UM[i];
    v[i] = (p * mn(k) + (1 - p)) * (w[i] > 0 ? 1 : 0.3) * (0.7 + Math.random() * 0.6);
    E += w[i] * v[i];
  }
  if (E <= 1e-6) { for (const i of OVR_KLUCZE_IDX) v[i] = w[i] > 0 ? 1 : 0.3; E = 1; }
  const sc = delta / E;
  const cel = ovrDetali(pozS, a) + delta;
  for (const i of OVR_KLUCZE_IDX) a[i] = klamp(a[i] + v[i] * sc);
  dopasujOvr(a, pozS, Math.max(1, delta > 0 ? Math.min(Math.max(z.potencjal, cel - delta), cel) : cel));
  zapisz(z, a);
}

/** Równe przesunięcie wszystkich umiejętności liczonych do OVR o delta (deterministycznie, bez losowania; 1–99) — np. nakładka
 *  kalibracji UEFA na czas meczu (generatorPucharowEuropejskich/kalibracjaGosci). Słabsza noga i cechy ukryte bez zmian. */
export function przesunUmiejetnosci(z: Zawodnik, delta: number): void {
  if (Math.abs(delta) < 1e-4) return;
  const a = new Float64Array(detale(z)); const pozS = pozSZaw(z); const cel = ovrDetali(pozS, a) + delta;
  for (const i of OVR_KLUCZE_IDX) if (i !== IDX.slabN) a[i] = klamp(a[i] + delta);
  dopasujOvr(a, pozS, cel);
  zapisz(z, a);
}

/** Rozwija grupę (dawny atrybut, np. „str”) o delta punktów — trening fokusowy/indywidualny.
 *  Grupa liczona do OVR rośnie najwyżej do potencjału; grupy spoza OVR (np. przywództwo) — swobodnie. */
export function rozwinGrupe(z: Zawodnik, g: keyof Atrybuty, delta: number): void {
  if (delta <= 0) return;
  const a = new Float64Array(detale(z));
  const pozS = pozSZaw(z), w = WAGI_POZ[pozS];
  const czl = Object.keys(KOMP[g]) as KluczUm[];
  const W = czl.reduce((s, k) => s + w[IDX[k]], 0);
  if (W > 1e-6) {
    const przed = ovrDetali(pozS, a);
    if (przed >= z.potencjal) return;
    delta = Math.min(delta, (z.potencjal - przed) / W);
  }
  for (const k of czl) a[IDX[k]] = klamp(a[IDX[k]] + delta);
  zapisz(z, a);
}
/** Rozwija jedną umiejętność szczegółową (np. trening rzutów wolnych) — w granicy potencjału, jeśli liczy się do OVR. */
export function rozwinUmiejetnosc(z: Zawodnik, k: KluczUm, delta: number): void {
  if (delta <= 0 || DEF_UM[k].grupa === "ukr") return;
  const a = new Float64Array(detale(z));
  const pozS = pozSZaw(z), wk = WAGI_POZ[pozS][IDX[k]];
  if (wk > 0) { const przed = ovrDetali(pozS, a); if (przed >= z.potencjal) return; delta = Math.min(delta, (z.potencjal - przed) / wk); }
  a[IDX[k]] = klamp(a[IDX[k]] + delta);
  zapisz(z, a);
}

// ——— Ukryte, wiedza o zawodniku, opisy ———
/** Podatność na kontuzje 1–99 (z mnożnika `z.podatnosc` 0,8–1,6 i cechy „kontuzjogenny”). */
export function podatnosc99(z: Zawodnik): number { return klamp(Math.round(((z.podatnosc ?? 1) - 0.8) / 0.8 * 90 + 8 + (z.cechy?.includes("kontuzjogenny") ? 18 : 0)), 1, 99); }

/** Ile sztab wie o zawodniku (0 = nic, 1 = ogólnie, 2 = dość dokładnie, 3 = prawie wszystko) — jak w FM.
 *  Własny zawodnik: asystent/trener (rośnie z czasem w klubie); obcy: skaut. */
export function wiedzaOUkrytych(s: StanGry, z: Zawodnik): 0 | 1 | 2 | 3 {
  const sz = s.kluby[s.mojKlub]?.sztab;
  const lv = (r: "asystent" | "skaut" | "analityk") => sz?.[r]?.poziom ?? 0;
  if (z.klubId === s.mojKlub) {
    const p = Math.max(lv("asystent"), lv("analityk")) + ((z.mecze ?? 0) >= 8 || (z.kariera?.find((w) => w.do === null)?.od ?? s.sezon) < s.sezon ? 1 : 0);
    return p >= 4 ? 3 : p >= 2 ? 2 : 1;
  }
  const obs = (s.obserwowani ?? []).includes(z.id) ? 1 : 0;
  const p = lv("skaut") + obs;
  return p >= 4 ? 3 : p >= 2 ? 2 : p >= 1 ? 1 : 0;
}
/** Opis ukrytej cechy w przybliżeniu zależnym od wiedzy sztabu (FM: „raczej profesjonalny” zamiast liczby). */
export function opisUkrytej(v: number, wiedza: 0 | 1 | 2 | 3): { tekst: string; v?: number; zakres?: [number, number] } {
  if (wiedza === 0) return { tekst: "nieznana" };
  const slowo = v >= 80 ? "bardzo wysoka" : v >= 64 ? "wysoka" : v >= 42 ? "przeciętna" : v >= 25 ? "niska" : "bardzo niska";
  if (wiedza === 1) return { tekst: v >= 60 ? "raczej wysoka" : v >= 40 ? "trudno ocenić" : "raczej niska" };
  if (wiedza === 2) { const lo = Math.max(1, Math.round(v / 10) * 10 - 10), hi = Math.min(99, lo + 20); return { tekst: slowo, zakres: [lo, hi] }; }
  return { tekst: slowo, v: Math.round(v) };
}

// ——— Radar (pajęczyna) — osie grup ———
export interface OsRadaru { etykieta: string; klucze: KluczUm[] }
export const OSIE_POLOWEGO: OsRadaru[] = [
  { etykieta: "Tempo", klucze: ["przysp", "szyb"] },
  { etykieta: "Strzały", klucze: ["wyk", "dyst", "glow", "opan"] },
  { etykieta: "Podania", klucze: ["podK", "podD", "dosr", "wizja"] },
  { etykieta: "Drybling", klucze: ["dryb", "tech", "przyj", "zwin"] },
  { etykieta: "Obrona", klucze: ["odb", "kryc", "ust", "przew"] },
  { etykieta: "Fizyczność", klucze: ["sila", "wytrz", "skocz", "rown", "spraw"] },
  { etykieta: "Mentalność", klucze: ["dec", "konc", "det", "prac", "zesp", "bezP", "kreat"] },
  { etykieta: "Stałe fr.", klucze: ["wolne", "karne", "rozne"] },
];
export const OSIE_BRAMKARZA: OsRadaru[] = [
  { etykieta: "Refleks", klucze: ["ref"] },
  { etykieta: "Przedpole", klucze: ["przed", "chwyt", "piast"] },
  { etykieta: "Gra ręką", klucze: ["reka", "chwyt"] },
  { etykieta: "Gra nogami", klucze: ["nogi", "podK"] },
  { etykieta: "Wznowienia", klucze: ["wyrz", "wybic", "podD"] },
  { etykieta: "Sam na sam", klucze: ["jeden", "przysp"] },
  { etykieta: "Mentalność", klucze: ["konc", "dec", "opan", "kom", "ust"] },
  { etykieta: "Fizyczność", klucze: ["zwin", "skocz", "rown", "sila"] },
];
export function osieRadaru(z: Zawodnik): OsRadaru[] { return z.poz === "BR" ? OSIE_BRAMKARZA : OSIE_POLOWEGO; }
export function wartosciRadaru(z: Zawodnik, osie = osieRadaru(z)): number[] {
  const a = detale(z);
  return osie.map((o) => o.klucze.reduce((s, k) => s + a[IDX[k]], 0) / o.klucze.length);
}
/** Średnie wartości osi dla grupy zawodników (np. ta sama pozycja w lidze) — nakładka porównawcza radaru. */
export function sredniaRadaru(zs: Zawodnik[], osie: OsRadaru[]): number[] | null {
  if (!zs.length) return null;
  const sum = osie.map(() => 0);
  for (const z of zs) { const v = wartosciRadaru(z, osie); v.forEach((x, i) => { sum[i] += x; }); }
  return sum.map((x) => x / zs.length);
}
/** Najmocniejsze / najsłabsze umiejętności (opis skauta). */
export function mocneSlabe(z: Zawodnik, ile = 3): { mocne: KluczUm[]; slabe: KluczUm[] } {
  const a = detale(z); const w = WAGI_POZ[pozSZaw(z)];
  const kl = OVR_KLUCZE_IDX.filter((i) => w[i] > 0).map((i) => KLUCZE_UM[i]).sort((x, y) => a[IDX[y]] - a[IDX[x]]);
  return { mocne: kl.slice(0, ile), slabe: kl.slice(-ile).reverse() };
}

/** Rozwija cechę spoza OVR (słabsza noga 1–5, ukryte: profesjonalizm, odporność na presję…) — trening indywidualny,
 *  mentor, psycholog (engine/generatorTreningu/indywidualne.ts). Bez wpływu na OVR; górna granica `max`. */
export function rozwinCecheUkryta(z: Zawodnik, k: KluczUm, delta: number, max = k === "slabN" ? 5 : 99): void {
  if (!delta) return;
  const a = new Float64Array(detale(z));
  const i = IDX[k];
  a[i] = Math.max(k === "slabN" ? 1 : 1, Math.min(max, a[i] + delta));
  zapisz(z, a, false);
}
