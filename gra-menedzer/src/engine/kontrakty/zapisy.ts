// Zapisy umowy (łatka 2.1.9) — detale kontraktu wspólne dla obu trybów (jedna logika: negocjacje menedżer ↔ zawodnik
// w transfery.ts i zawodnik ↔ klub w kontrakty/oferty.ts; karta umowy w obu karierach):
//  • hala i plaża — zapis o grze w futsalu / piłce plażowej (dozwolone / za zgodą klubu / zakaz) — czyta go futsalPlaza/zgoda.ts;
//  • premia za awans, za utrzymanie, za liczbę występów w sezonie, premia lojalnościowa (za każdy pełny sezon w klubie);
//  • obniżka pensji po spadku i klauzula odejścia po spadku (bez kwoty odstępnego, do końca letniego okna);
//  • świadczenia niepieniężne (mieszkanie, samochód, praca u sponsora) — niższe ligi; umowa szkoleniowa (szkoła) dla juniorów.
// Wszystkie widełki to MODEL gry (README kontraktów): kwoty liczone jako wielokrotność pensji z umowy albo średniej pensji
// kadry klubu — bez kwot udających prawdziwe. Stare zapisy gry: brak `z.zapisy` = dotychczasowe zachowanie (zapis o hali
// i plaży z haszu, premie za awans wg realia5 #126).
import type { Klub, StanGry, Zawodnik } from "../types";
import type { WarunkiKontraktu } from "../transfery";
import type { Klauzula } from "../futsalPlaza/typy";
import { notujPremie } from "./premieMeczu"; // punkt 41: premie meczu w raporcie
import { haszDna } from "../dna";
import { zl } from "../losuj";
import { osobaFPOdczyt } from "../futsalPlaza/stan";
import { kolejekLigi } from "../przepisyKadrowe/pensje";
import { przytnijSkrzynke } from "../skrzynka";
import { wiescK } from "./stan";
import { oknoKlubu } from "./przepisy";
import { poZmianieKlubu } from "./haki";
import { zapiszTransfer } from "../rejestrTransferow";
import { ksieguj } from "../ksiegaFinansow/ksiega";

export type FormaUmowy = "praca" | "zlecenie" | "dzialalnosc";
export const NAZWA_FORMY: Record<FormaUmowy, string> = { praca: "umowa o pracę", zlecenie: "umowa zlecenia (cywilnoprawna)", dzialalnosc: "kontrakt B2B (działalność gospodarcza)" };
export type Swiadczenie = "mieszkanie" | "samochod" | "praca";
export const NAZWA_SWIADCZENIA: Record<Swiadczenie, string> = { mieszkanie: "mieszkanie od klubu", samochod: "samochód służbowy", praca: "praca u sponsora" };
export const NAZWA_HP: Record<Klauzula, string> = { dozwolone: "gra dozwolona", zaZgoda: "za zgodą klubu", zakaz: "zakaz" };
const RANGA_HP: Record<Klauzula, number> = { zakaz: 0, zaZgoda: 1, dozwolone: 2 };

/** Zapisy umowy (pola opcjonalne w WarunkiKontraktu i w Zawodnik.zapisy). */
export interface ZapisyUmowy {
  /** gra w futsalu / piłce plażowej */ halaPlaza?: Klauzula;
  /** zł jednorazowo po awansie klubu */ premiaAwans?: number;
  /** zł po sezonie zakończonym bez spadku */ premiaUtrzymanie?: number;
  /** premia za występy: próg meczów w sezonie */ wystepyProg?: number;
  /** premia za występy: kwota (zł) */ wystepyKwota?: number;
  /** obniżka pensji po spadku klubu (%) */ obnizkaPoSpadku?: number;
  /** prawo odejścia bez odstępnego po spadku (lato) */ odejsciePoSpadku?: boolean;
  swiadczenia?: Swiadczenie[];
  /** umowa szkoleniowa: nauka / internat (juniorzy) */ szkola?: boolean;
  /** zł za każdy pełny sezon w klubie */ premiaLojalnosc?: number;
  /** 2.1.19 P76: zł za każdy punkt ligowy klubu w meczu, w którym zawodnik zagrał (wynagrodzenie dodatkowe — PZPN VI/90 art. 7 ust. 1 b) */ premiaPunkt?: number;
  /** 2.1.19 P77: forma umowy (o pracę / zlecenie / działalność) — wpływ na netto (PIT, ZUS) */ formaUmowy?: FormaUmowy;
  /** 2.1.19 P77: część wynagrodzenia jako licencja na wizerunek (%) — zasady wizerunku w kontrakcie: PZPN VI/90 art. 7 ust. 4 f */ wizerunekProc?: number;
  /** TYLKO oczekiwania zawodnika: jak bardzo zależy mu na zapisie o hali i plaży (0–1) */ wagaHP?: number;
}
/** Zapisy w kontrakcie zawodnika (z klubem, z którym je podpisał). */
export type ZapisyZawodnika = Omit<ZapisyUmowy, "wagaHP"> & { klubId: string; od: number; /** sezon, do którego końca okna działa klauzula odejścia */ odejscieDo?: number; /** licznik występów przy ostatnim rozliczeniu premii za punkty */ mLicz?: number };

const POLA: (keyof ZapisyUmowy)[] = ["halaPlaza", "premiaAwans", "premiaUtrzymanie", "wystepyProg", "wystepyKwota", "obnizkaPoSpadku", "odejsciePoSpadku", "swiadczenia", "szkola", "premiaLojalnosc", "premiaPunkt", "formaUmowy", "wizerunekProc"];

/** MODEL (README kontraktów): widełki zapisów wg szczebla. Kwoty w pensjach za kolejkę (pk); świadczenia — ułamek pensji. */
export const MODEL_ZAPISOW = {
  awansPk: 3,            // jak premia za awans z realia5 (#126): równowartość 3 pensji
  utrzymaniePk: 2,
  wystepyPk: 2, wystepyUdzial: 0.5, // próg: połowa kolejek ligi
  lojalnoscPk: 1,
  punktPk: 0.1,          // 2.1.19 P76: premia za punkt — 10% pensji za kolejkę (model gry)
  wizerunekMax: (poziom: number) => (poziom <= 2 ? 20 : poziom <= 3 ? 10 : 0), // 2.1.19 P77: % pensji jako licencja wizerunku (model gry)
  obnizka: (poziom: number) => (poziom <= 2 ? 30 : poziom <= 4 ? 25 : 20), // % pensji po spadku
  swiadczenieWartosc: { mieszkanie: 0.15, samochod: 0.06, praca: 0.12 } as Record<Swiadczenie, number>, // dla zawodnika
  swiadczenieKoszt: { mieszkanie: 0.15, samochod: 0.06, praca: 0.02 } as Record<Swiadczenie, number>,   // dla klubu (praca — płaci sponsor)
  szkolaWartosc: 0.06, szkolaKoszt: 0.05,
  swiadczeniaOdPoziomu: 3, // II liga i niżej (półzawodowcy i amatorzy)
};

const r10 = (x: number) => Math.round(x / 10) * 10;
/** Średnia pensja kadry klubu (za kolejkę) — baza kosztu świadczeń, gdy zawodnik nie ma pensji. */
export function sredniaPensjaKlubu(s: StanGry, k: Klub | undefined): number {
  if (!k) return 0; let a = 0, n = 0;
  for (const id of k.zawodnicy) { const p = s.zawodnicy[id]?.pensja ?? 0; if (p > 0) { a += p; n++; } }
  return n ? a / n : 0;
}

/** Jak bardzo zawodnikowi zależy na grze w hali i na plaży (0–1): DNA + historia w futsalu/plaży + wiek. */
export function prefHalaPlaza(s: StanGry, z: Zawodnik): number {
  let p = (haszDna(`prefHP|${z.id}`) % 100) / 100 * 0.4;
  const o = osobaFPOdczyt(s, z.id);
  if (o && (o.historia.length || o.udzial.futsal || o.udzial.plaza)) p += 0.35;
  if (o && o.licz.futsal + o.licz.plaza >= 10) p += 0.1;
  if (z.wiek <= 21) p += 0.1; else if (z.wiek >= 31) p -= 0.1;
  return Math.max(0, Math.min(1, p));
}
const hpZPref = (p: number): Klauzula => (p >= 0.6 ? "dozwolone" : p >= 0.3 ? "zaZgoda" : "zakaz");

/** Zapis o hali i plaży, od którego klub zaczyna (ten sam rozkład co dawny `klauzula()` — wyżej częściej zakaz). */
export function hpKlubuStart(s: StanGry, z: Zawodnik, klubId: string): Klauzula {
  const p = s.kluby[klubId]?.poziom ?? 5; const h = haszDna(`klauzula|${z.id}|${klubId}`) % 100;
  if (p <= 2) return h < 60 ? "zakaz" : "zaZgoda";
  if (p === 3) return h < 35 ? "zakaz" : h < 95 ? "zaZgoda" : "dozwolone";
  return h < 5 ? "zakaz" : h < 75 ? "zaZgoda" : "dozwolone";
}
const krokHP = (k: Klauzula, o: number): Klauzula => (["zakaz", "zaZgoda", "dozwolone"] as Klauzula[])[Math.max(0, Math.min(2, RANGA_HP[k] + o))];

/** Oczekiwania zawodnika co do zapisów (dopisywane do żądań — oba tryby). */
export function zapisyOczekiwane(s: StanGry, z: Zawodnik, klubId: string, pensja: number): ZapisyUmowy {
  const k = s.kluby[klubId]; const p = k?.poziom ?? 5; const pref = prefHalaPlaza(s, z);
  const w: ZapisyUmowy = { halaPlaza: hpZPref(pref), wagaHP: Math.round((0.01 + 0.06 * pref) * 1000) / 1000 };
  if (p >= MODEL_ZAPISOW.swiadczeniaOdPoziomu) {
    const sw: Swiadczenie[] = []; const h = haszDna(`sw|${z.id}|${klubId}`) % 100;
    if (h < 40 && z.wiek >= 18) sw.push("mieszkanie"); // spoza miasta klubu (model)
    if (p >= 5 && z.wiek >= 20 && h % 2 === 0) sw.push("praca");
    if (sw.length) w.swiadczenia = sw;
  }
  if (z.wiek < 19) w.szkola = true;
  void pensja; return w;
}

/** Zapisy w ofercie klubu (start) i dokąd klub może dojść (limit) — kariera zawodnika i AI. */
export function zapisyKlubu(s: StanGry, z: Zawodnik, klubId: string, pensja: number, amator: boolean, kluczowy: boolean): { start: ZapisyUmowy; max: ZapisyUmowy } {
  const k = s.kluby[klubId]; const p = k?.poziom ?? 5; const hp = hpKlubuStart(s, z, klubId);
  const hpMax = p <= 2 && kluczowy ? hp : krokHP(hp, 1);
  const start: ZapisyUmowy = { halaPlaza: hp }; const max: ZapisyUmowy = { halaPlaza: hpMax };
  if (!amator && pensja > 0) {
    if (p >= 2) { start.premiaAwans = r10(pensja * MODEL_ZAPISOW.awansPk); max.premiaAwans = start.premiaAwans; }
    max.premiaUtrzymanie = r10(pensja * MODEL_ZAPISOW.utrzymaniePk);
    max.wystepyProg = Math.round(kolejekLigi(s, p) * MODEL_ZAPISOW.wystepyUdzial); max.wystepyKwota = r10(pensja * MODEL_ZAPISOW.wystepyPk);
    max.premiaLojalnosc = r10(pensja * MODEL_ZAPISOW.lojalnoscPk);
    max.premiaPunkt = r10(pensja * MODEL_ZAPISOW.punktPk);
    start.formaUmowy = p <= 3 ? "praca" : "zlecenie"; max.formaUmowy = start.formaUmowy;
    if (MODEL_ZAPISOW.wizerunekMax(p)) max.wizerunekProc = MODEL_ZAPISOW.wizerunekMax(p);
    if (p >= 2 && p <= 5) { start.obnizkaPoSpadku = MODEL_ZAPISOW.obnizka(p); max.obnizkaPoSpadku = 0; }
  }
  if (p >= MODEL_ZAPISOW.swiadczeniaOdPoziomu) {
    const oc = zapisyOczekiwane(s, z, klubId, pensja).swiadczenia ?? [];
    if (oc.length) start.swiadczenia = oc.filter((x) => x !== "mieszkanie" || p >= 4);
    max.swiadczenia = p >= 5 ? ["mieszkanie", "samochod", "praca"] : ["mieszkanie", "praca"];
  }
  if (z.wiek < 19) { start.szkola = true; max.szkola = true; }
  return { start, max };
}

/** Zapisy w oczekiwaniach zawodnika wobec propozycji menedżera (transfery.ts). Klubowy limit nie dotyczy — decyduje menedżer. */
export const dopiszOczekiwania = <T extends WarunkiKontraktu>(s: StanGry, z: Zawodnik, klubId: string, w: T): T => ({ ...w, ...zapisyOczekiwane(s, z, klubId, w.pensja) });

/** Wartość zapisów propozycji `p` wobec oczekiwań `w` (te same jednostki co ocenaWarunkow: ułamek pensji). */
export function ocenaZapisow(p: WarunkiKontraktu, w: WarunkiKontraktu): number {
  const baza = Math.max(1, w.pensja || p.pensja || 1);
  let o = 0;
  if (p.halaPlaza || w.halaPlaza) {
    const d = RANGA_HP[p.halaPlaza ?? w.halaPlaza ?? "zaZgoda"] - RANGA_HP[w.halaPlaza ?? "zaZgoda"];
    o += d < 0 ? d * (w.wagaHP ?? 0.02) : Math.min(0.01, d * 0.005);
  }
  const kw = (x: WarunkiKontraktu) => (x.premiaAwans ?? 0) * 0.25 + (x.premiaUtrzymanie ?? 0) * 0.6 + (x.wystepyKwota ?? 0) * 0.5 + (x.premiaLojalnosc ?? 0) * 0.9 + (x.premiaPunkt ?? 0) * 12; // ~12 pkt w meczach z udziałem zawodnika na sezon (model)
  o += (kw(p) - kw(w)) / (baza * 20);
  o -= ((p.obnizkaPoSpadku ?? 0) - (w.obnizkaPoSpadku ?? 0)) / 100 * 0.15;
  o += ((p.odejsciePoSpadku ? 1 : 0) - (w.odejsciePoSpadku ? 1 : 0)) * 0.02;
  const chce = new Set(w.swiadczenia ?? []);
  const sw = (x: WarunkiKontraktu) => (x.swiadczenia ?? []).reduce((a, y) => a + MODEL_ZAPISOW.swiadczenieWartosc[y] * (chce.has(y) ? 1 : 0.35), 0);
  o += sw(p) - sw(w);
  o += ((p.szkola ? 1 : 0) - (w.szkola ? 1 : 0)) * (w.szkola ? MODEL_ZAPISOW.szkolaWartosc : 0.01);
  return o;
}

/** Zapisanie zapisów w kontrakcie (oba tryby, przy podpisie). Bez żadnego pola — kontrakt bez zapisów (jak dawniej). */
export function ustawZapisy(s: StanGry, z: Zawodnik, w: WarunkiKontraktu, klubId: string): void {
  const x: Partial<ZapisyZawodnika> = {};
  for (const k of POLA) { const v = w[k]; if (v !== undefined && v !== 0 && v !== false && !(Array.isArray(v) && !v.length)) (x as Record<string, unknown>)[k] = Array.isArray(v) ? [...v] : v; }
  if (z.wiek >= 19) delete x.szkola;
  if (!Object.keys(x).length) { delete z.zapisy; return; }
  z.zapisy = { ...x, klubId, od: s.koniecSezonu ? s.sezon + 1 : s.sezon };
}
/** Zapisy obowiązujące w obecnym klubie (umowa z innym klubem nie wiąże). */
export const zapisyZawodnika = (z: Zawodnik): ZapisyZawodnika | undefined => (z.zapisy && z.zapisy.klubId === z.klubId ? z.zapisy : undefined);

/** Teksty zapisów (karta umowy, oferta, negocjacje — oba tryby). */
export function opisZapisow(w: ZapisyUmowy): string[] {
  const t: string[] = [];
  if (w.halaPlaza) t.push(`hala i plaża: ${NAZWA_HP[w.halaPlaza]}`);
  if (w.premiaAwans) t.push(`premia za awans ${zl(w.premiaAwans)}`);
  if (w.premiaUtrzymanie) t.push(`premia za utrzymanie ${zl(w.premiaUtrzymanie)}`);
  if (w.wystepyKwota && w.wystepyProg) t.push(`premia ${zl(w.wystepyKwota)} za ${w.wystepyProg}+ występów w sezonie`);
  if (w.premiaLojalnosc) t.push(`premia lojalnościowa ${zl(w.premiaLojalnosc)} za sezon`);
  if (w.premiaPunkt) t.push(`premia ${zl(w.premiaPunkt)} za każdy punkt w meczu z udziałem zawodnika`);
  if (w.formaUmowy) t.push(NAZWA_FORMY[w.formaUmowy]);
  if (w.wizerunekProc) t.push(`wizerunek: ${w.wizerunekProc}% wynagrodzenia jako licencja`);
  if (w.obnizkaPoSpadku) t.push(`po spadku pensja −${w.obnizkaPoSpadku}%`);
  if (w.odejsciePoSpadku) t.push("po spadku możliwe odejście bez odstępnego");
  for (const x of w.swiadczenia ?? []) t.push(NAZWA_SWIADCZENIA[x]);
  if (w.szkola) t.push("umowa szkoleniowa (szkoła, internat)");
  return t;
}

/** Koszt świadczeń i szkoły na kolejkę dla klubu (sezon.ts: tydzień — razem z pensjami). */
export function kosztZapisowKolejki(s: StanGry, k: Klub): number {
  let suma = 0; let sr = -1;
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; const x = z && zapisyZawodnika(z); if (!x || (!x.swiadczenia?.length && !x.szkola)) continue;
    if (sr < 0) sr = sredniaPensjaKlubu(s, k);
    const baza = Math.max(z.pensja ?? 0, sr);
    for (const y of x.swiadczenia ?? []) suma += MODEL_ZAPISOW.swiadczenieKoszt[y] * baza;
    if (x.szkola) suma += MODEL_ZAPISOW.szkolaKoszt * baza;
  }
  return Math.round(suma);
}

/** Migawka przed przełomem sezonu: klub, szczebel, występy i prośba o odejście zawodników z zapisami. */
export type MigawkaZapisow = Record<string, { klubId: string; poziom: number; mecze: number; prosi: boolean }>;
export function migawkaZapisow(s: StanGry): MigawkaZapisow {
  const m: MigawkaZapisow = {};
  for (const z of Object.values(s.zawodnicy)) { const x = z.zapisy; if (!x || x.klubId !== z.klubId || !s.kluby[x.klubId]) continue; m[z.id] = { klubId: x.klubId, poziom: s.kluby[x.klubId].poziom, mecze: z.mecze ?? 0, prosi: !!z.prosiOTransfer }; }
  return m;
}

/** Rozliczenie zapisów po sezonie (sezon.ts → nowySezon, po awansach i spadkach): premie, obniżka, klauzula odejścia. */
export function rozliczZapisySezonu(s: StanGry, m: MigawkaZapisow, czyGracz: (zid: string) => boolean): string[] {
  const out: string[] = [];
  for (const [zid, x] of Object.entries(m)) {
    const z = s.zawodnicy[zid]; const k = s.kluby[x.klubId]; const zp = z?.zapisy;
    if (!z || !k || !zp || z.klubId !== x.klubId || zp.klubId !== x.klubId) continue; // odszedł — zapisy z tym klubem nie wiążą
    const awans = k.poziom < x.poziom, spadek = k.poziom > x.poziom;
    const gracz = czyGracz(zid); const mojKlub = k.id === s.mojKlub;
    const plac = (kw: number, opis: string) => {
      if (kw <= 0) return; k.kasa -= kw; z.morale = Math.min(100, z.morale + 2); if (s.ksiega?.kluby[k.id]) ksieguj(s, k.id, -kw, "premie"); // 2.1.19 P76: z księgi
      const p = s.kontrakty?.portfele?.[zid];
      if (p) { p.saldo += kw; const w = p.sezony.find((y) => y.sezon === s.sezon) ?? (p.sezony.push({ sezon: s.sezon, pensje: 0, premie: 0, inne: 0 }), p.sezony[p.sezony.length - 1]); w.premie += kw; }
      if (gracz) wiescK(s, zid, "💰", `${opis} z umowy: ${zl(kw)}.`);
      else if (mojKlub) out.push(`💰 ${z.imie} ${z.nazwisko}: ${opis.toLowerCase()} z umowy — ${zl(kw)}.`);
    };
    if (awans) plac(zp.premiaAwans ?? 0, "Premia za awans");
    if (!spadek) plac(zp.premiaUtrzymanie ?? 0, "Premia za utrzymanie");
    if (zp.wystepyProg && x.mecze >= zp.wystepyProg) plac(zp.wystepyKwota ?? 0, `Premia za występy (${x.mecze} meczów)`);
    if (!x.prosi) plac(zp.premiaLojalnosc ?? 0, "Premia lojalnościowa");
    if (spadek && zp.obnizkaPoSpadku && (z.pensja ?? 0) > 0) {
      const stara = z.pensja; z.pensja = r10(z.pensja * (1 - zp.obnizkaPoSpadku / 100));
      if (z.umowaZaMecz) z.umowaZaMecz = r10(z.umowaZaMecz * (1 - zp.obnizkaPoSpadku / 100));
      if (gracz) wiescK(s, zid, "📉", `Spadek klubu — zgodnie z umową pensja niższa o ${zp.obnizkaPoSpadku}% (było ${zl(stara)} za kolejkę, jest ${zl(z.pensja)}).`);
      else if (mojKlub) out.push(`📉 ${z.imie} ${z.nazwisko}: po spadku pensja niższa o ${zp.obnizkaPoSpadku}% (zapis w umowie).`);
    }
    if (spadek && zp.odejsciePoSpadku) {
      zp.odejscieDo = s.sezon;
      if (gracz) wiescK(s, zid, "📜", "Spadek klubu — możesz skorzystać z klauzuli odejścia bez odstępnego (do końca letniego okna, zakładka Kontrakt).");
      else {
        // AI zawodnika: odchodzi, gdy jest wyraźnie lepszy niż liga, do której klub spadł (deterministycznie)
        const lg = s.ligi[k.poziom - 1]; const kadra = lg ? lg.kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]?.umiej ?? 0) : [];
        const sr = kadra.length ? kadra.reduce((a, b) => a + b, 0) / kadra.length : 0;
        if (z.umiej >= sr + 6 || haszDna(`odejscie|${zid}|${s.sezon}`) % 100 < 25) {
          if (mojKlub) out.push(`📜 ${z.imie} ${z.nazwisko} korzysta z klauzuli odejścia po spadku — odchodzi bez odstępnego.`);
          zwolnijPoKlauzuli(s, z, k);
        }
      }
    }
  }
  if (out.length) { for (const t of out.reverse()) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); }
  return out;
}

/** Odejście na mocy klauzuli po spadku: umowa rozwiązana, zawodnik wolny (kariera zawodnika: rynek wolnego). */
export function zwolnijPoKlauzuli(s: StanGry, z: Zawodnik, k: Klub): void {
  k.zawodnicy = k.zawodnicy.filter((x) => x !== z.id); z.macierzysty = undefined; z.wypozyczenieDo = undefined; k.juniorzy = (k.juniorzy ?? []).filter((x) => x !== z.id);
  z.klubId = null; z.kontraktDo = s.sezon; delete z.klauzula; delete z.zapisy;
  if (!s.wolni.includes(z.id)) s.wolni.push(z.id);
  zapiszTransfer(s, z, k.nazwa, undefined, "rozwiazanie");
  poZmianieKlubu(s, z, null, "rozwiazanie"); // kariera zawodnika: rynek wolnego zawodnika (jak po rozwiązaniu przez izbę)
}
/** Czy klauzula odejścia po spadku działa dziś (sezon po spadku, otwarte okno klubu). */
export function klauzulaOdejsciaCzynna(s: StanGry, z: Zawodnik): boolean {
  const zp = zapisyZawodnika(z); return !!zp?.odejsciePoSpadku && zp.odejscieDo === s.sezon && !!z.klubId && oknoKlubu(s, z.klubId);
}
/** Kariera zawodnika: gracz korzysta z klauzuli odejścia po spadku. */
export function skorzystajZKlauzuliOdejscia(s: StanGry, zid: string): string | null {
  const z = s.zawodnicy[zid]; const zp = z && zapisyZawodnika(z); if (!z || !zp?.odejsciePoSpadku) return "Twoja umowa nie ma klauzuli odejścia po spadku.";
  const k = s.kluby[z.klubId!]; if (!k) return "Brak klubu.";
  if (!klauzulaOdejsciaCzynna(s, z)) return "Klauzula działa tylko w letnim oknie po spadku klubu.";
  zwolnijPoKlauzuli(s, z, k); return null;
}

/** Aneks o hali i plaży: zmiana zapisu w trakcie umowy. `odKlubu` — menedżer zmienia zapis (zawodnik musi się zgodzić
 *  przy zaostrzeniu); inaczej zawodnik prosi klub (decyzja klubu: menedżer albo AI). Zwraca komunikat. */
export function aneksHalaPlaza(s: StanGry, zid: string, nowy: Klauzula, decyzjaKlubu?: boolean): string {
  const z = s.zawodnicy[zid]; if (!z?.klubId || !s.kluby[z.klubId]) return "Brak klubu.";
  const k = s.kluby[z.klubId]; const pref = prefHalaPlaza(s, z);
  const obecny = zapisyZawodnika(z)?.halaPlaza ?? hpKlubuStart(s, z, z.klubId);
  if (obecny === nowy) return "Umowa ma już taki zapis.";
  const lagodniej = RANGA_HP[nowy] > RANGA_HP[obecny];
  const zapisz = () => { if (zapisyZawodnika(z)) z.zapisy!.halaPlaza = nowy; else z.zapisy = { klubId: k.id, od: s.sezon, halaPlaza: nowy }; };
  if (decyzjaKlubu === undefined) { // menedżer (klub) proponuje aneks zawodnikowi
    if (lagodniej) { zapisz(); z.morale = Math.min(100, z.morale + Math.round(2 + 6 * pref)); z.relacja = Math.min(100, (z.relacja ?? 60) + Math.round(1 + 4 * pref)); return `Aneks podpisany: hala i plaża — ${NAZWA_HP[nowy]}.`; }
    if (pref >= 0.5) { z.morale = Math.max(0, z.morale - 4); z.relacja = Math.max(0, (z.relacja ?? 60) - 3); return "Zawodnik nie podpisze aneksu — gra w hali i na plaży jest dla niego ważna."; }
    zapisz(); z.morale = Math.max(0, z.morale - Math.round(1 + 4 * pref)); return `Aneks podpisany: hala i plaża — ${NAZWA_HP[nowy]}.`;
  }
  if (!decyzjaKlubu) { z.morale = Math.max(0, z.morale - Math.round(2 + 6 * pref)); z.relacja = Math.max(0, (z.relacja ?? 60) - Math.round(1 + 4 * pref)); return "Klub nie zgodził się na aneks."; }
  zapisz(); z.morale = Math.min(100, z.morale + 3); return `Aneks podpisany: hala i plaża — ${NAZWA_HP[nowy]}.`;
}
/** Decyzja klubu AI o aneksie (prośba zawodnika): wyższy szczebel i kluczowy zawodnik — rzadziej. */
export function decyzjaAneksuAI(s: StanGry, z: Zawodnik): boolean {
  const k = s.kluby[z.klubId!]; if (!k) return false;
  const top = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a)[5] ?? 99;
  const p = 0.2 + (k.poziom - 2) * 0.1 - (z.umiej >= top ? 0.15 : 0);
  return (haszDna(`aneks|${z.id}|${k.id}|${s.sezon}`) % 100) / 100 < Math.max(0.05, Math.min(0.85, p));
}

/** Widok zapisów dla karty umowy (oba tryby). */
export function zapisyDlaUI(z: Zawodnik): { opis: string[]; odejscie: boolean; zapisy?: ZapisyZawodnika } {
  const x = zapisyZawodnika(z); return { opis: x ? opisZapisow(x) : [], odejscie: !!x?.odejsciePoSpadku && x.odejscieDo != null, zapisy: x };
}

/** 2.1.19 P76: premie za punkty — po kolejce ligi, każdy klub (gracz i AI) płaci zawodnikom z zapisem `premiaPunkt`,
 *  którzy zagrali w tym meczu (licznik występów wzrósł od ostatniego rozliczenia). Księguje „premie”. Zwraca sumę klubu gracza. */
export function premiePunktoweKolejki(s: StanGry, wyniki: readonly { dom: string; gosc: string; gd: number; gg: number; walkower?: boolean }[]): number {
  let mojaSuma = 0;
  for (const w of wyniki) {
    for (const [id, pkt] of [[w.dom, w.gd > w.gg ? 3 : w.gd === w.gg ? 1 : 0], [w.gosc, w.gg > w.gd ? 3 : w.gd === w.gg ? 1 : 0]] as [string, number][]) {
      const k = s.kluby[id]; if (!k) continue;
      for (const zid of k.zawodnicy) {
        const z = s.zawodnicy[zid]; const x = z && zapisyZawodnika(z); if (!x?.premiaPunkt) continue;
        const zagral = (z.mecze ?? 0) > (x.mLicz ?? 0); x.mLicz = z.mecze ?? 0;
        if (!zagral || !pkt || w.walkower) continue;
        const kw = x.premiaPunkt * pkt; k.kasa -= kw; if (s.ksiega?.kluby[k.id]) ksieguj(s, k.id, -kw, "premie"); notujPremie(s, k.id, "punkty", kw, zid, pkt);
        const p = s.kontrakty?.portfele?.[zid]; if (p) { p.saldo += kw; p.premie += kw; }
        if (k.id === s.mojKlub) mojaSuma += kw;
      }
    }
  }
  return mojaSuma;
}

/** 2.1.19 P77: rozbicie wynagrodzenia rocznego wg formy umowy. PIT: skala art. 27 ust. 1 (12% z kwotą zmniejszającą 3600 zł,
 *  32% ponad 120 000 zł), działalność — 19% (art. 30c ust. 1); ZUS zawodnika przy umowie o pracę i zleceniu: emerytalne 9,76%
 *  (połowa z 19,52%), rentowe 1,5%, chorobowe 2,45% — przy zleceniu chorobowe dobrowolne, gra go nie liczy (ustawa o s.u.s. art. 11 ust. 2, 16, 22). Uproszczenie:
 *  kosztów uzyskania przychodu i stałego ZUS przedsiębiorcy. 2.1.20: składka zdrowotna — ustawa o świadczeniach opieki
 *  zdrowotnej (t.j. Dz.U. 2025 poz. 1461) art. 79 ust. 1: 9% podstawy (podstawa pomniejszona o ZUS zawodnika, art. 81 ust. 6);
 *  działalność z podatkiem 19% — 4,9% (art. 79a ust. 1; bez minimalnej składki). Nie odliczana od podatku. Licencja na wizerunek — osobna część kwoty, ten sam podatek. */
export function rozbicieWynagrodzenia(bruttoRok: number, forma: FormaUmowy = "praca", wizerunekProc = 0): { brutto: number; wizerunek: number; zus: number; zdrowotna: number; pit: number; netto: number } {
  const b = Math.max(0, bruttoRok); const wiz = Math.round(b * wizerunekProc / 100);
  const zus = forma === "dzialalnosc" ? 0 : Math.round(b * (forma === "zlecenie" ? 0.1126 : 0.1371)); // zlecenie: chorobowe dobrowolne (art. 11 ust. 2)
  const pdst = Math.max(0, b - zus);
  const pit = forma === "dzialalnosc" ? Math.round(pdst * 0.19) : Math.max(0, Math.round(pdst <= 120_000 ? pdst * 0.12 - 3600 : 10_800 + (pdst - 120_000) * 0.32));
  const zdrowotna = Math.round(pdst * (forma === "dzialalnosc" ? 0.049 : 0.09));
  return { brutto: b, wizerunek: wiz, zus, zdrowotna, pit, netto: b - zus - zdrowotna - pit };
}
