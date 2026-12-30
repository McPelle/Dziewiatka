// GENERATOR KORKÓW I SPRZĘTU OSOBISTEGO (#1156) — jedno API dla całej gry (README.md w tym katalogu).
//  • butyZawodnika(osoba, ctx)  — marka (wymyślona), linia, model, krój, materiał, kolorystyka, personalizacja, kontrakt, zużycie, szafka;
//  • butyNaMecz(buty, warunki)   — podeszwa FG/SG/AG/TF/MG/IC do nawierzchni i pogody (+ druga para na przerwę);
//  • rekawiceBramkarskie, akcesoriaZawodnika — osobiste dodatki;
//  • REJESTR: rejestrujDruzyneSprzetu / rejestrujKlubSprzetu(s, klubId) — gwarancja unikalności w drużynie (odcisk wizualny),
//    sprzetZRejestru(osoba, warunki) — droga dla scen 3D i kompletu meczowego (nogi.buty).
// Unikalność: deterministycznie z DNA/ID; w obrębie drużyny rejestr podbija `wariant` (inna kolorystyka/wzór), aż odcisk
// wizualny (znak marki + komórka koloru cholewki + komórka akcentu + wzór) będzie niepowtarzalny. Paczka P2 (punkt 46): do tego
// GLOBALNY rejestr (rejestrGlobalny.ts) — sygnatura pary korków, rękawic bramkarza i butów sędziego jest jedna na całą grę. Stabilność: para zmienia się
// tylko przy nowym pakiecie producenta (kontrakt), zakupie (co 1–3 sezony), zmianie kontraktu lub rozpadzie „szczęśliwych”.
import { barwyKlubu } from "../../data/barwy";
import { cechyWygladu } from "../wygladDodatki";
import { butyZawodnika, paraZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, wersjaUmowSprzetowych, umowaSprzetowa, zUmowa, type UmowaSprzetowa } from "./buty";
import { butyNaMecz, ocenaPodeszwy } from "./podeszwa";
import { nawierzchniaDomyslna } from "../generatorPogody/boisko";
import { rekawiceBramkarskie, rekawiceDruzyny, roznicaRekawic, akcesoriaZawodnika } from "./akcesoria";
import type { OsobaSprzetu, KontekstSprzetu, SprzetButow, WarunkiMeczuSprzetu, ButyNaMecz, NawierzchniaMeczu } from "./typy";
import type { Rekawice } from "./akcesoria";
import { wolnyWariant, zajmijSygnature, wyczyscDzialy, wyczyscRejestrGlobalny } from "./rejestrGlobalny";
import { cechyPary, koloryPary, paraWolna, przydzielPare, spodPary, wariantButa, wpiszPare, wyczyscCechy, type RodzajPary } from "./unikalnosc";
import { modelPodeszwy, opisUkladu } from "./podeszwaModelu";
export { wolnaSygnatura, zajmijSygnature, zwolnijOsobe, statystykaRejestru, przydzial, wyczyscRejestrGlobalny, type RodzajSprzetu } from "./rejestrGlobalny";
export * from "./typy";
export * from "./marki";
export { butyZawodnika, dzienSezonu, kontraktButowy, sklepLokalny, ustawUmoweSprzetowa, wyczyscUmowySprzetowe, type UmowaSprzetowa, butyNaMecz, ocenaPodeszwy, rekawiceBramkarskie, rekawiceDruzyny, akcesoriaZawodnika };
export { cechyPary, koloryPary, spodPary, wariantButa, MIN_ROZNIC } from "./unikalnosc";
export { modelPodeszwy, opisUkladu, podpisPodeszwy } from "./podeszwaModelu";
import { h32 } from "./kolory";
export { komorkaKoloru, NAZWA_WZORU, WZORY, type WzorCholewki } from "./kolory";

/** Czas gry (sezon, data) dla scen bez stanu — ustawiany przez rejestr (kompletMeczowy, ekrany). */
let CZAS: { sezon: number; data?: Date } = { sezon: 2025 };
const BARWY = new Map<string, [string, string]>(); // P21: barwy klubu zawodnika (kolorystyka korków „w barwach klubu”)
const INFO = new Map<string, OsobaSprzetu>(), WARIANT_H = new Map<string, number>(), WARIANT = new Map<string, number>(), DOM = new Map<string, NawierzchniaMeczu>();
const ZNANE_DRUZYNY = new Map<string, number>(); // klucz drużyny → skrót podpisu składu (bez ponownego liczenia); w zapisie gry, żeby po wczytaniu nie sprawdzać drugi raz tego samego dnia
/** Pamięć sprzętu (rejestry drużyn, warianty, rejestr globalny) — czyszczona przy nowej grze; tester parytetu woła ją wprost. */
export function wyczyscPamiecSprzetu(): void { BARWY.clear(); INFO.clear(); WARIANT.clear(); DOM.clear(); ZNANE_DRUZYNY.clear(); WARIANT_R.clear(); PARY_R.clear(); KOSZE_R.clear(); WARIANT_S.clear(); WARIANT_H.clear(); EPOKI.clear(); PAMIEC_PAR.clear(); PAMIEC_H.clear(); ODTWARZANA = ""; STAN_ZAPISU = null; DANE_ZAPISU = new Map(); DANE_PARY.clear(); EPOKA = ""; SWIAT = null; CZAS = { sezon: 2025 }; wyczyscRejestrGlobalny(); wyczyscCechy(); }
przyNowejGrze(wyczyscPamiecSprzetu); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (buty zawodników wg id)
export function ustawCzasSprzetu(sezon: number, data?: Date): void { if (sezon !== CZAS.sezon || (data && data.getTime() !== CZAS.data?.getTime())) { CZAS = { sezon, data }; ZNANE_DRUZYNY.clear(); } }
export function czasSprzetu() { return CZAS; }

// ——— przydział par w całym świecie gry ———
// Pary zmieniają się z pakietem producenta (co ~91 dni) i z sezonem: na każdy taki okres świat dostaje przydział raz, w stałej kolejności
// (najpierw pary na lata, na końcu wymieniane co pakiet; w grupie para noszona dłużej, potem numer osoby) — ten sam wynik po każdym wczytaniu gry, bez względu na to, czyją kartę otwarto pierwszą.
interface OsobaSwiata { o: OsobaSprzetu; c: KontekstSprzetu }
let SWIAT: { epoka: string; osoby: OsobaSwiata[]; praca: Record<RodzajPary, Generator<void, void> | null>; gotowe: Record<RodzajPary, boolean> } | null = null, EPOKA = "";
const EPOKI = new Map<string, { buty: Map<string, number>; hala: Map<string, number> }>(); // ostatnie okresy: powrót do dawnej daty = te same pary
/** Przydzielone pary: osoba → wariant i chwila zakupu (kodPary); para starsza niż bieżący pakiet przechodzi na następny okres, wymieniona — dostaje nowy przydział. Zapisywane z grą (ui/zapis → czasSprzetu.pary): zawodnik ma te same buty aż do wymiany, także po latach i po wczytaniu. */
const PAMIEC_PAR = new Map<string, number>(), PAMIEC_H = new Map<string, number>(); // korki, halówki (tylko bieżący okres)
/** Okres, z którego pochodzi wczytany przydział: w nim pary wracają dosłownie, bez wybierania od nowa (kolejność rozdawania po transferach jest inna niż na starcie okresu). */
let ODTWARZANA = "", STAN_ZAPISU: StanR | null = null;
const kodPary = (w: number, od: SprzetButow["od"]) => w * 10000 + (od.sezon % 1000) * 10 + od.pakiet;
export function pamiecPar(): Record<string, number> | undefined { return PAMIEC_PAR.size ? Object.fromEntries([...PAMIEC_PAR].sort((a, b) => (a[0] < b[0] ? -1 : 1))) : undefined; }
export function wczytajPary(p: Record<string, number> | undefined, okres?: string, hala?: Record<string, number>, dane?: Record<string, Record<number, unknown>>, s?: StanR, druzyny?: Record<string, number>): void {
  for (const [z, m] of [[p, PAMIEC_PAR], [hala, PAMIEC_H]] as const) for (const [id, k] of Object.entries(z ?? {})) if (Number.isInteger(k) && k >= 0) m.set(id, k);
  if (okres) for (const [k, h] of Object.entries(druzyny ?? {})) ZNANE_DRUZYNY.set(k, h); ODTWARZANA = okres ?? ""; STAN_ZAPISU = okres ? s ?? null : null; DANE_ZAPISU = new Map(); if (okres && s) zlozDane(s, dane ?? {});
}
/** Okres skończonego przydziału świata (do zapisu) i halówki inne niż pierwszy wybór; brak — przydział jeszcze trwa, po wczytaniu policzy się od nowa. */
export function okresPar(s?: StanR): { okres?: string; hala?: Record<string, number>; dane?: Record<string, DanePary>; druzyny?: Record<string, number> } {
  if (!SWIAT || SWIAT.epoka !== EPOKA || !SWIAT.gotowe.buty) return {};
  const h = [...WARIANT_H].filter(([, w]) => w > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1)); const dane = s ? zmienioneDane(s) : undefined; return { okres: EPOKA, ...(dane ? { dane } : {}), ...(ZNANE_DRUZYNY.size ? { druzyny: Object.fromEntries([...ZNANE_DRUZYNY].sort((a, b) => (a[0] < b[0] ? -1 : 1))) } : {}), ...(h.length ? { hala: Object.fromEntries(h) } : {}) };
}
/** Dane osoby z chwili wyboru pary. Para jest zapisana w rejestrze według nich, a transfer czy awans zmienia je w trakcie okresu — bez nich po wczytaniu gry rejestr miałby inny opis pary niż w grze bez przerwy. */
const POLA_PARY = ["dna", "wiek", "umiej", "poziom", "klubId", "kraj", "poz", "reprezentant", "nawierzchnia", "barwy", "dzien", "imie", "nazwisko", "umowa"] as const;
/** Same różnice wobec stanu gry: numer pola (POLA_PARY) → wartość z chwili wyboru pary. */
type DanePary = Record<number, unknown>;
const DANE_PARY = new Map<string, { o: OsobaSprzetu; c: KontekstSprzetu; u?: UmowaSprzetowa }>(); // osoba → dane, z których wyszła jej para
let DANE_ZAPISU = new Map<string, { o: OsobaSprzetu; c: KontekstSprzetu; u?: UmowaSprzetowa }>(); // wczytana gra: pełne dane każdej pary, złożone od razu przy wczytaniu (później stan gry idzie dalej)
const danePary = (o: OsobaSprzetu, c: KontekstSprzetu, u: UmowaSprzetowa | undefined): unknown[] => [o.dna ?? null, o.wiek ?? null, o.umiej ?? null, o.poziom ?? null, o.klubId ?? null, o.kraj ?? null, o.poz ?? null, o.reprezentant ? 1 : 0, c.nawierzchniaDomowa ?? null, c.barwy ? c.barwy.join() : null, c.data ? Math.round(c.data.getTime() / 6e4) : null, o.imie ?? null, o.nazwisko ?? null, u ? JSON.stringify(u) : null];
/** Dane osoby dla ekranów i meczu: przy zapisie i przy wczytaniu te same (stan gry z tej chwili; bez klubu — z chwili wyboru pary). */
const wpiszOsobe = (x: OsobaSwiata): void => { const id = x.o.id; INFO.set(id, x.o); if (x.c.nawierzchniaDomowa) DOM.set(id, x.c.nawierzchniaDomowa); else DOM.delete(id); { const b = x.c.barwy ?? x.c.barwyKlubu; if (b) BARWY.set(id, b); else BARWY.delete(id); } };
/** Osoby, których dane zmieniły się od wyboru pary (transfer, awans, forma) — do zapisu, bez liczenia par. */
function zmienioneDane(s: StanR): Record<string, DanePary> | undefined {
  const dzis = new Map<string, OsobaSwiata>(), out: Record<string, DanePary> = {}; let n = 0;
  for (const id of Object.keys(s.kluby ?? {})) for (const x of osobyKlubu(s, id)) { dzis.set(x.o.id, x); wpiszOsobe(x); }
  for (const [id, d] of [...DANE_PARY].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const t = dzis.get(id); if (!t) wpiszOsobe(d); const byly = danePary(d.o, d.c, d.u), teraz = t ? danePary(t.o, t.c, umowaSprzetowa(id)) : null, r: DanePary = {}; let zm = false;
    for (let i = 0; i < byly.length; i++) if (!teraz || byly[i] !== teraz[i] || (i === 13 && byly[i] != null)) { // umowa zawsze jawnie: przy wczytaniu umów jeszcze nie ma w pamięci
       r[i] = byly[i]; zm = true; } if (zm) { out[id] = r; n++; }
  }
  return n ? out : undefined;
}
function zlozDane(s: StanR, dane: Record<string, DanePary>): void {
  const dzis = new Map<string, OsobaSwiata>(); for (const id of Object.keys(s.kluby ?? {})) for (const x of osobyKlubu(s, id)) { dzis.set(x.o.id, x); wpiszOsobe(x); }
  for (const id of new Set([...dzis.keys(), ...Object.keys(dane)])) {
    const p = dzis.get(id), d = dane[id]; if (!d) { DANE_ZAPISU.set(id, p!); continue; }
    const v = p ? danePary(p.o, p.c, undefined) : POLA_PARY.map(() => null as unknown); for (const k of Object.keys(d)) v[+k] = d[+k]; const z = <T,>(i: number) => (v[i] ?? undefined) as T | undefined;
    DANE_ZAPISU.set(id, {
      o: { ...p?.o, id, dna: z(0), wiek: z(1), umiej: z(2), poziom: z(3), klubId: (v[4] ?? null) as string | null, kraj: z(5), poz: z(6), bramkarz: v[6] === "BR", reprezentant: !!v[7], imie: z(11), nazwisko: z(12) },
      c: { sezon: CZAS.sezon, data: v[10] == null ? undefined : new Date((v[10] as number) * 6e4), nawierzchniaDomowa: z(8), barwy: typeof v[9] === "string" ? (v[9].split(",") as [string, string]) : undefined },
      u: typeof v[13] === "string" ? (JSON.parse(v[13]) as UmowaSprzetowa) : undefined,
    });
    if (!p) wpiszOsobe(DANE_ZAPISU.get(id)!);
  }
}
/** Wariant osoby: z przydziału, a zaraz po wczytaniu gry — z zapisu tego samego okresu. */
const wariantOsoby = (r: RodzajPary, id: string): number | undefined => { const w = wariantyPar(r).get(id); if (w != null || ODTWARZANA !== EPOKA || !EPOKA) return w; const m = (r === "hala" ? PAMIEC_H : PAMIEC_PAR).get(id); return m == null ? undefined : r === "hala" ? m : Math.floor(m / 10000); };
/** Zanim ktoś nowy wybierze parę po wczytaniu gry, wracają pary wszystkich pozostałych — inaczej zająłby cudzą. */
function najpierwZZapisu(r: RodzajPary): void { const s = STAN_ZAPISU; if (!s || ODTWARZANA !== EPOKA) return; if (przydzielParySwiata(s, "buty") && r === "buty") STAN_ZAPISU = null; }
/** Zapisuje przydział pary osoby. */
function ustalPare(r: RodzajPary, o: OsobaSprzetu, c: KontekstSprzetu, w: number, b: SprzetButow): void { const id = o.id; wariantyPar(r).set(id, w); if (r === "buty") { DANE_PARY.set(id, { o, c, u: umowaSprzetowa(id) }); PAMIEC_PAR.set(id, kodPary(w, b.od)); } }
const wariantyPar = (r: RodzajPary) => (r === "hala" ? WARIANT_H : WARIANT);
function epokaPar(): string {
  const e = `${CZAS.sezon}|${Math.min(3, Math.floor(dzienSezonu(CZAS.sezon, CZAS.data) / 91))}`; if (e === EPOKA) return e;
  if (EPOKA) { EPOKI.set(EPOKA, { buty: new Map(WARIANT), hala: new Map(WARIANT_H) }); if (EPOKI.size > 3) EPOKI.delete(EPOKI.keys().next().value!); WARIANT.clear(); WARIANT_H.clear(); DANE_PARY.clear(); wyczyscDzialy("buty", "wyglad", "hala", "wygladHala"); wyczyscCechy(); ZNANE_DRUZYNY.clear();
    const z = EPOKI.get(e); if (z) { for (const [i, w] of z.buty) WARIANT.set(i, w); for (const [i, w] of z.hala) WARIANT_H.set(i, w); } }
  EPOKA = e; return e;
}
/** 2.2.0: barwy klubu dla korków „w barwach klubu” — dotąd działały tylko u klubów z kreatora (barwyWlasne), reszta dostawała grafit. */
const osobyKlubu = (s: StanR, klubId: string): OsobaSwiata[] => {
  const k = s.kluby?.[klubId], naw: NawierzchniaMeczu = (k?.murawa as NawierzchniaMeczu | undefined) ?? nawierzchniaDomyslna(k?.poziom ?? 5), out: OsobaSwiata[] = []; if (!k?.zawodnicy || !s.zawodnicy) return out; // jak generatorPogody/boisko
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) out.push({ o: { id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, umiej: z.umiej, kraj: z.kraj, poz: z.poz, bramkarz: z.poz === "BR", poziom: k.poziom ?? 5, klubId, reprezentant: !!z.reprezentant }, c: { sezon: CZAS.sezon, data: CZAS.data, nawierzchniaDomowa: naw, barwy: k.barwyWlasne, barwyKlubu: k.barwyWlasne ?? (k.nazwa ? barwyKlubu(k.nazwa) : undefined) } }); }
  return out;
};
/** Przydział jednego rodzaju par całemu światu — po osobie na krok (tło), bez zmiany par już przydzielonych. */
function* przydzialSwiata(r: RodzajPary, osoby: OsobaSwiata[]): Generator<void, void> {
  const W = wariantyPar(r), P: { o: OsobaSprzetu; c: KontekstSprzetu; gen: (w: number) => SprzetButow; b: SprzetButow }[] = [];
  for (const { o, c } of osoby) { const gen = paraZawodnika(o, c, r === "hala"); P.push({ o, c, gen, b: gen(0) }); yield; }
  P.sort((a, b) => (a.b.od.zmienna ? 1 : 0) - (b.b.od.zmienna ? 1 : 0) || a.b.od.sezon - b.b.od.sezon || a.b.od.pakiet - b.b.od.pakiet || a.o.id.length - b.o.id.length || (a.o.id < b.o.id ? -1 : 1));
  const DR = new Map<string, Set<string>>(), przydziel = (p: (typeof P)[number], start: number) => { const kl = p.o.klubId ?? ""; let d = DR.get(kl); if (!d) DR.set(kl, (d = new Set())); const x = przydzielPare(r, p.o.id, p.c.sezon, p.gen, start, p.b, d); ustalPare(r, p.o, p.c, x.w, x.b); };
  const zZapisu = ODTWARZANA !== "" && ODTWARZANA === EPOKA; // wczytana gra w tym samym okresie: pary z zapisu wracają dosłownie; kto pary jeszcze nie miał (nowy w klubie), dostanie ją przy pierwszym użyciu — jak w grze bez przerwy
  if (zZapisu) {
    for (const id of new Set([...DANE_ZAPISU.keys(), ...P.map((p) => p.o.id)])) {
      const w = W.has(id) ? undefined : wariantOsoby(r, id); if (w == null) continue; const d = DANE_ZAPISU.get(id) ?? P.find((p) => p.o.id === id)!, { o, c } = d, u = "u" in d ? d.u : undefined;
      wpiszPare(r, id, c.sezon, zUmowa(id, u, () => paraZawodnika(o, c, r === "hala")(w))); W.set(id, w); if (r === "buty") DANE_PARY.set(id, { o, c, u }); yield;
    }
    if (r === "buty") return;
  }
  else if (r === "buty") { const zyja = new Set(P.map((p) => p.o.id)); for (const p of P) { const m = PAMIEC_PAR.get(p.o.id); if (m != null && !W.has(p.o.id) && m % 10000 === kodPary(0, p.b.od)) { przydziel(p, Math.floor(m / 10000)); yield; } } for (const id of [...PAMIEC_PAR.keys()]) if (!zyja.has(id)) PAMIEC_PAR.delete(id); } // najpierw pary już noszone
  for (const p of P) { if (!W.has(p.o.id)) przydziel(p, 0); yield; }
}
/** Przydziela pary w całym świecie: `ms` — najwyżej tyle czasu naraz (tło po wczytaniu gry), brak — do końca. Zwraca true, gdy skończone. */
export function przydzielParySwiata(s: StanR | null, r: RodzajPary = "buty", ms = Infinity): boolean {
  const e = epokaPar(); if (SWIAT?.epoka !== e) { if (!s?.kluby || !s.zawodnicy) return true; const osoby = Object.keys(s.kluby).sort().flatMap((id) => osobyKlubu(s, id)); if (ODTWARZANA !== e) for (const { o, c } of osoby) { INFO.set(o.id, o); if (c.nawierzchniaDomowa) DOM.set(o.id, c.nawierzchniaDomowa); { const b = c.barwy ?? c.barwyKlubu; if (b) BARWY.set(o.id, b); } } SWIAT = { epoka: e, osoby, praca: { buty: null, hala: null }, gotowe: { buty: false, hala: false } }; }
  if (SWIAT.gotowe[r]) return true; const g = (SWIAT.praca[r] ??= przydzialSwiata(r, SWIAT.osoby)), t = ms === Infinity ? 0 : Date.now();
  for (let i = 0; ; i++) { if (g.next().done) { SWIAT.gotowe[r] = true; SWIAT.praca[r] = null; return true; } if (ms !== Infinity && i % 8 === 7 && Date.now() - t >= ms) return false; }
}

/** Rejestr drużyny: ustala `wariant` każdego zawodnika tak, by odciski wizualne butów w zespole się nie powtarzały.
 *  Kolejność wg id (stabilna; nowy zawodnik nie zmienia butów starszych stażem w rejestrze, chyba że koliduje z nim). */
export function rejestrujDruzyneSprzetu(klucz: string, osoby: OsobaSprzetu[], ctx: Partial<KontekstSprzetu> = {}): Map<string, SprzetButow> {
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, nawierzchniaDomowa: ctx.nawierzchniaDomowa, barwy: ctx.barwy, barwyKlubu: ctx.barwyKlubu };
  const podpis = `${c.sezon}|${c.data?.toISOString().slice(0, 10) ?? ""}|${c.nawierzchniaDomowa ?? ""}|` + osoby.map((o) => `${o.id}:${o.poziom ?? ""}`).sort().join(",");
  const wynik = new Map<string, SprzetButow>(), wDruzynie = new Set<string>(); epokaPar();
  for (const o of [...osoby].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    INFO.set(o.id, o); if (o.dna != null) OSOBY_DNA.set(o.dna >>> 0, { id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom }); if (c.nawierzchniaDomowa) DOM.set(o.id, c.nawierzchniaDomowa); { const b = c.barwy ?? c.barwyKlubu; if (b) BARWY.set(o.id, b); }
    // para z przydziału świata zostaje; bez przydziału (albo gdy wygląd ma już kto inny) — pierwszy wolny wygląd w całej grze
    const gen = paraZawodnika(o, c), w0 = wariantOsoby("buty", o.id), b0 = gen(w0 ?? 0); if (w0 != null && !wDruzynie.has(b0.odciskWizualny) && paraWolna("buty", o.id, c.sezon, b0)) { wynik.set(o.id, b0); wDruzynie.add(b0.odciskWizualny); continue; }
    najpierwZZapisu("buty"); const { w, b } = przydzielPare("buty", o.id, c.sezon, gen, 0, b0, wDruzynie); ustalPare("buty", o, c, w, b); wynik.set(o.id, b);
  }
  ZNANE_DRUZYNY.set(klucz, h32(podpis));
  return wynik;
}

type StanR = { sezon: number; kluby: Record<string, { nazwa?: string; poziom?: number; zawodnicy?: string[]; murawa?: string; barwyWlasne?: [string, string] } | undefined>; zawodnicy?: Record<string, { id: string; dna?: number; wiek?: number; imie?: string; nazwisko?: string; umiej?: number; kraj?: string; poz?: string; reprezentant?: string } | undefined> };
/** Rejestr całego klubu ze stanu gry (kadra + szczebel + nawierzchnia domowa). Tanio: liczy raz na dzień/sezon. */
export function rejestrujKlubSprzetu(s: StanR, klubId: string, data?: Date): void {
  const k = s.kluby?.[klubId]; if (!k?.zawodnicy?.length || !s.zawodnicy) return;
  ustawCzasSprzetu(s.sezon, data ?? CZAS.data);
  epokaPar(); const podpis0 = ZNANE_DRUZYNY.get(klubId), lista = osobyKlubu(s, klubId), osoby = lista.map((x) => x.o), naw = lista[0]?.c.nawierzchniaDomowa;
  const podpis = `${CZAS.sezon}|${CZAS.data?.toISOString().slice(0, 10) ?? ""}|${naw ?? ""}|` + osoby.map((o) => `${o.id}:${o.poziom ?? ""}`).sort().join(",");
  if (podpis0 === h32(podpis)) return; przydzielParySwiata(s);
  rejestrujDruzyneSprzetu(klubId, osoby, { nawierzchniaDomowa: naw, barwy: k.barwyWlasne, barwyKlubu: lista[0]?.c.barwyKlubu });
}

/** Sprzęt zawodnika z rejestru (dane i wariant z rejestru drużyny; brak — z tego, co podano). Bez jawnego `wariant` para przechodzi
 *  przez rejestr globalny (P2): gdy jej sygnatura należy do kogoś innego w grze, wariant jest podbijany i zapamiętany. */
export function sprzetZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): SprzetButow {
  const inf = INFO.get(o.id);
  const os: OsobaSprzetu = inf ? { ...o, ...inf, dna: o.dna ?? inf.dna, wiek: o.wiek ?? inf.wiek } : o;
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, nawierzchniaDomowa: ctx.nawierzchniaDomowa ?? DOM.get(o.id), barwy: ctx.barwy, derby: ctx.derby, barwyKlubu: ctx.barwyKlubu ?? ctx.barwy ?? BARWY.get(o.id) };
  if (ctx.wariant != null || ctx.derby) return butyZawodnika(os, { ...c, wariant: ctx.wariant ?? WARIANT.get(o.id) ?? 0 }); // jawny wariant / edycja derbowa — bez zmian w rejestrze
  return zRejestru("buty", os, c);
}
/** Para osoby z przydziału; bez przydziału albo gdy jej wygląd ma już kto inny — pierwszy wolny. */
function zRejestru(r: RodzajPary, o: OsobaSprzetu, c: KontekstSprzetu): SprzetButow {
  epokaPar(); if (!INFO.has(o.id)) INFO.set(o.id, o); const gen = paraZawodnika(o, c, r === "hala"), w0 = wariantOsoby(r, o.id), b0 = gen(w0 ?? 0);
  if (w0 != null && paraWolna(r, o.id, c.sezon, b0)) return b0;
  najpierwZZapisu(r); const { w, b } = przydzielPare(r, o.id, c.sezon, gen, 0, b0); ustalPare(r, o, c, w, b); return b;
}
/** Halówki zawodnika — osobna para tej samej marki (inny model, krój i kolory), niepowtarzalna wśród halówek świata gry. */
export function halowkiZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): SprzetButow {
  const inf = INFO.get(o.id), os: OsobaSprzetu = inf ? { ...o, ...inf, dna: o.dna ?? inf.dna, wiek: o.wiek ?? inf.wiek } : o; przydzielParySwiata(null, "hala");
  return zRejestru("hala", os, { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data, barwyKlubu: ctx.barwyKlubu ?? ctx.barwy ?? BARWY.get(o.id) });
}
/** Halówki osoby o danym id dla modelu 3D (futsal: scena ma komplet z boiska i podeszwę IC); null — osoba nieznana rejestrom. */
export function halowkiOsoby(id: string | undefined): { kolor: string; akcent: string; wzor: WzorButa3d } | null {
  const o = id ? INFO.get(id) : undefined; if (!o) return null; try { const b = halowkiZRejestru(o); return { kolor: b.kolorystyka.baza, akcent: b.kolorystyka.akcent, wzor: wzorButa3d(b) }; } catch { return null; }
}
/** 2.2.0: zwykłe buty sportowe osoby w dresie (rezerwowy, sztab, asystent klubowy) — niski but z płaską gumą z tego samego generatora: marka, szwy, panele i sznurówki zamiast gładkiej bryły.
 *  Kolor cholewki zostaje z ubioru; spokojna wersja (bez mocnego wzoru), bo to buty codzienne. MODEL. */
export function butySportoweOsoby(ziarno: number, kolor?: string): WzorButa3d {
  const dna = (Math.imul(ziarno | 0, 2654435761) ^ 0x5bd1e995) >>> 0, b = butyZawodnika({ id: `sport${dna}`, dna, wiek: 30, poziom: 3, umiej: 55 } as OsobaSprzetu, { sezon: 2026 } as KontekstSprzetu), w = wzorButa3d({ ...b, kroj: "niski" } as SprzetButow);
  return { ...w, kroj: 0, skarpeta: false, sila: Math.min(w.sila, 0.25), wykonczenie: 0, sznurowki: undefined, ...(kolor ? { drugi: jasnosc(kolor) > 0.5 ? "#4a5058" : "#8d939c", kolnierz: kolor, znakKolor: znakKontrast(w.znakKolor ?? kolor, kolor) } : {}) };
}
/** Podeszwa pary słowami na kartę „Strój i sprzęt”: układ kołków modelu i kolory spodu — to samo rysuje model 3D. */
export function opisSpodu(b: SprzetButow, rodzaj: SprzetButow["szafka"][number]): string {
  const k = koloryPary(b, rodzaj), n = (c: string, f?: "m" | "d") => nazwaBarwy(c, f), jeden = n(k.plyta) === n(k.druga), sp = k.tryb === 3 ? `półprzezroczysty, ${n(k.plyta, "m")}` : !k.tryb || jeden ? n(k.plyta, "m") : k.tryb === 1 ? `${n(k.plyta, "m").replace(/y$/, "o").replace(/ki$/, "ko")}-${n(k.druga, "m")}` : `przechodzi z ${n(k.plyta, "d")} w ${n(k.druga, "m")}`;
  return `${opisUkladu(modelPodeszwy(b.model, rodzaj))}; spód ${sp}${rodzaj !== "IC" && n(k.kolki) !== n(k.plyta) ? `, kołki ${n(k.kolki)}` : ""}`;
}

/** P2: rękawice bramkarza z rejestru globalnego — para niepowtarzalna w całej grze (wariant podbijany przy kolizji). */
/** Pary sezonu w koszach cech bez koloru: przy najwyżej 2 różnicach z 10 co najmniej jeden z trzech koszy jest wspólny, więc wystarczy przejrzeć je zamiast całego świata. */
const PARY_R = new Map<string, { odcisk: string; r: Rekawice; kosze: string[] }>(), KOSZE_R = new Map<string, Set<string>>();
const koszeR = (sezon: number, r: Rekawice): string[] => [`${sezon}|a|${r.kroj}|${r.detale.wzor}`, `${sezon}|b|${r.detale.piastka}|${r.marka.id}`, `${sezon}|c|${r.detale.dlMankietu}|${r.detale.ksztalt}`];
function zaPodobna(id: string, sezon: number, r: Rekawice): boolean {
  if (PARY_R.get(`${sezon}|${id}`)?.odcisk === r.odcisk) return false; // ta sama osoba z tą samą parą — już sprawdzona
  for (const k of koszeR(sezon, r)) for (const q of KOSZE_R.get(k) ?? []) if (q !== `${sezon}|${id}` && roznicaRekawic(r, PARY_R.get(q)!.r) < 3) return true;
  return false;
}
function zapiszPare(id: string, sezon: number, r: Rekawice): void {
  const kl = `${sezon}|${id}`, st = PARY_R.get(kl); if (st?.odcisk === r.odcisk) return; for (const k of st?.kosze ?? []) KOSZE_R.get(k)?.delete(kl);
  const kosze = koszeR(sezon, r); PARY_R.set(kl, { odcisk: r.odcisk, r, kosze }); for (const k of kosze) { let z = KOSZE_R.get(k); if (!z) KOSZE_R.set(k, (z = new Set())); z.add(kl); }
}
const WARIANT_R = new Map<string, number>(), WARIANT_S = new Map<string, number>();
export function rekawiceZRejestru(o: OsobaSprzetu, ctx: Partial<KontekstSprzetu> = {}): Rekawice {
  // 2.2.0: kraj i szczebel z rejestru drużyny — karta „Sprzęt” (zna kraj) i mecz (nie znał) losowały inną markę
  const inf = INFO.get(o.id); if (inf) o = { ...o, dna: o.dna ?? inf.dna, kraj: inf.kraj ?? o.kraj, poziom: inf.poziom ?? o.poziom, wiek: inf.wiek ?? o.wiek };
  const c: KontekstSprzetu = { sezon: ctx.sezon ?? CZAS.sezon, data: ctx.data ?? CZAS.data };
  // 2.2.0: sam inny odcisk to za mało (dwie pary różniły się tylko odcieniem i szwem) — nowa para ma co najmniej 3 widoczne różnice wobec każdej innej w tym sezonie
  let start = WARIANT_R.get(o.id) ?? 0, { w, x } = wolnyWariant("rekawice", o.id, start, (w) => rekawiceBramkarskie({ ...o, bramkarz: true }, { ...c, wariant: w }), (r) => `${c.sezon}|${r.odcisk}`);
  for (let n = 0; n < 60 && zaPodobna(o.id, c.sezon, x); n++) { start = w + 1; ({ w, x } = wolnyWariant("rekawice", o.id, start, (w) => rekawiceBramkarskie({ ...o, bramkarz: true }, { ...c, wariant: w }), (r) => `${c.sezon}|${r.odcisk}`)); }
  zapiszPare(o.id, c.sezon, x);
  zajmijSygnature("rekawice", o.id, `${c.sezon}|${x.odcisk}`); WARIANT_R.set(o.id, w);
  return x;
}

/** P2: rejestr całego świata (wszystkie kluby wg id — deterministyczny przydział; tester „0 kolizji”, start sezonu). */
export function rejestrujSwiatSprzetu(s: StanR, data?: Date): number {
  let n = 0; ustawCzasSprzetu(s.sezon, data ?? CZAS.data); przydzielParySwiata(s);
  for (const id of Object.keys(s.kluby ?? {}).sort()) { const k = s.kluby[id]; if (!k?.zawodnicy?.length) continue; rejestrujKlubSprzetu(s, id, data); n++;
    for (const zid of k.zawodnicy) { const z = s.zawodnicy?.[zid]; if (z?.poz === "BR") rekawiceZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom ?? 5, kraj: z.kraj, bramkarz: true }); } }
  return n;
}

/** Wygląd butów dla 3D (korki3d.ts: materialButa) — wszystko, co rysuje shader. */
export interface WzorButa3d { /** właściciel pary (scena hali bierze jego halówki — halowkiOsoby) */ id?: string; znak: number; pelny: boolean; wzor: number; sila: number; kroj: number; kolnierz: string; znakKolor: string; drugi: string; zuzycie: number; sygnowana: boolean;
  /** 1.6.3: nazwa marki, gdy znak 3D to logo z generatora (bez tła) */ logo?: string; sznurowki?: string; /** 0 mat, 1 połysk, 2 metalik, 3 perła */ wykonczenie?: number; /** 2.3.0: podeszwa — ziarno modelu (układ kołków, bieżnik), ziarno pary i spód z generatora (kolory), stonowana para, but ze skarpetą */ spod?: { model: string; para: string; podeszwa: string; stonowana: boolean }; skarpeta?: boolean; /** grafika 4K: materiał cholewki (0 syntetyk, 1 dzianina, 2 skóra, 3 skóra „kangurza”) */ material?: number; /** kategoria linii (KATEGORIE_LINII): bryła buta 3D — nosek, pięta, panele */ linia?: number }
import { ZNAKI, type KategoriaLinii, type Kroj } from "./marki";
import { WZORY as WZ, jasnosc, nazwaBarwy } from "./kolory";
import { przyNowejGrze } from "../resetModulow";
/** 1.6.3: znak marki zawsze czytelny na cholewce — przy zbyt małej różnicy jasności biały albo czarny. */
export function znakKontrast(znak: string, baza: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(znak) || !/^#[0-9a-f]{6}$/i.test(baza)) return znak;
  return Math.abs(jasnosc(znak) - jasnosc(baza)) >= 0.3 ? znak : jasnosc(baza) > 0.5 ? "#141414" : "#f4f4f4";
}
const KROJE: Kroj[] = ["niski", "skarpeta", "bezSznurowek", "boczneSznurowanie"];
/** Kolejność kategorii linii w WzorButa3d.linia (korki4k.modelButa). */
export const KATEGORIE_LINII: KategoriaLinii[] = ["szybkosc", "kontrola", "sila", "komfort", "klasyka", "budzet", "dziecieca"];
export function wzorButa3d(b: SprzetButow): WzorButa3d {
  const k = b.kolorystyka;
  return { znak: ZNAKI.indexOf(b.marka.znak), pelny: b.marka.pelny, wzor: WZ.indexOf(k.wzor), sila: k.sila, kroj: KROJE.indexOf(b.kroj), kolnierz: k.kolnierz, znakKolor: k.edycja === "zamalowana" ? k.baza : znakKontrast(k.znak, k.baza), drugi: k.akcent, zuzycie: b.zuzycie.poziom, sygnowana: k.edycja === "sygnowana",
    id: b.id, spod: spodPary(b), skarpeta: wariantButa(b).skarpeta,
    logo: b.marka.logo ? b.marka.nazwa : undefined, sznurowki: b.detal.sznurowki, wykonczenie: ["mat", "polysk", "metalik", "perla"].indexOf(b.detal.wykonczenie), material: ["syntetyk", "dzianina", "skora", "skoraKangura"].indexOf(b.material), linia: KATEGORIE_LINII.indexOf(b.kategoria) };
}

/** Buty na mecz w formie kompletu meczowego (kompletMeczowy/getry.ts → NogiZawodnika.buty). */
export function butyKompletu(o: OsobaSprzetu, w: WarunkiMeczuSprzetu & { poziom?: number }): { kolor: string; akcent: string; korki: ButyNaMecz["korki3d"]; opis: string; podeszwa: ButyNaMecz["podeszwa"]; marka: string; model: string; wzor: WzorButa3d; dopasowanie: ButyNaMecz["dopasowanie"]; drugaPara: ButyNaMecz["drugaPara"] } {
  const hala = w.nawierzchnia === "hala", b = hala ? halowkiZRejestru(osobaButow(o, w.poziom)) : sprzetZRejestru(osobaButow(o, w.poziom)); // hala: osobna para
  const m = butyNaMecz(b, { ...w, preferowana: w.preferowana ?? cechyWygladu(o.dna).podeszwa ?? undefined }); // 2.1.10: podeszwa z kreatora
  return { kolor: b.kolorystyka.baza, akcent: b.kolorystyka.akcent, korki: m.korki3d, podeszwa: m.podeszwa, marka: b.marka.nazwa, model: b.model, wzor: wzorButa3d(b), dopasowanie: m.dopasowanie, drugaPara: m.drugaPara,
    opis: `${b.model} (${b.kolorystyka.nazwa}), ${m.uwaga}` };
}

/** 2.1.14: osoba do rejestru butów — JEDNA normalizacja dla kompletu meczowego (nogi.buty) i umowy na buty (markaUmowyButow):
 *  te same pola (id, DNA, wiek, bramkarz) i szczebel (podany → z rejestru drużyny → z meczu), więc marka jest ta sama. */
export function osobaButow(o: Pick<OsobaSprzetu, "id" | "dna" | "wiek" | "bramkarz" | "poziom">, poziomMeczu?: number): OsobaSprzetu {
  return { id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom ?? INFO.get(o.id)?.poziom ?? poziomMeczu };
}
/** 2.1.14: JEDNA osobista umowa na buty zawodnika — marka butów, którą noszą też jego skarpety antypoślizgowe, frotki na
 *  nadgarstki i opaska na włosy (zmiana butów = zmiana marki tych elementów). Marka nie zależy od wariantu kolorystyki
 *  (rejestr podbija tylko kolory), więc karta, model 3D, mecz i kreator dostają tę samą nazwę. Sędzia — marka jego butów
 *  (butySedziego, rejestr „sedzia”). */
export function markaUmowyButow(o: Pick<OsobaSprzetu, "id" | "dna" | "wiek" | "bramkarz" | "poziom">, poziomMeczu?: number): string {
  const os = osobaButow(o, poziomMeczu); if (o.dna != null && !OSOBY_DNA.has(o.dna >>> 0)) OSOBY_DNA.set(o.dna >>> 0, os);
  return sprzetZRejestru(os).marka.nazwa;
}
/** 2.1.14: osoby wg DNA (portret 3D zna tylko DNA): ze stanu gry (zarejestrujOsobySprzetu — wczytanie gry), z rejestrów drużyn
 *  i z każdego wyliczenia umowy. Portret bierze z niej markę opaski na włosy — tę samą co model w meczu i karta sprzętu. */
const OSOBY_DNA = new Map<number, OsobaSprzetu>(), MARKA_DNA = new Map<string, string>();
przyNowejGrze(() => { OSOBY_DNA.clear(); MARKA_DNA.clear(); });
export function zarejestrujOsobySprzetu(s: { kluby?: Record<string, { poziom?: number } | undefined>; zawodnicy?: Record<string, { id: string; dna?: number; wiek?: number; poz?: string; klubId?: string | null } | undefined> }): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) { if (!z || z.dna == null) continue; const k = z.klubId ? s.kluby?.[z.klubId] : undefined;
    OSOBY_DNA.set(z.dna >>> 0, { id: z.id, dna: z.dna, wiek: z.wiek, bramkarz: z.poz === "BR", poziom: k?.poziom }); n++; }
  return n;
}
/** 2.1.14: osoba znana rejestrom po DNA (edytor wyglądu: podgląd 3D z prawdziwym id zawodnika — te same buty co w meczu). */
export function osobaSprzetuDna(dna: number | undefined): OsobaSprzetu | null { return dna == null ? null : OSOBY_DNA.get(dna >>> 0) ?? null; }
/** 2.1.14: marka umowy na buty osoby o danym DNA (portret: logo na opasce na włosy); null — osoba nieznana rejestrom. */
export function markaUmowyButowDna(dna: number | undefined): string | null {
  if (dna == null) return null; const o = OSOBY_DNA.get(dna >>> 0); if (!o) return null;
  const k = `${dna >>> 0}|${CZAS.sezon}|${CZAS.data?.toISOString().slice(0, 10) ?? ""}|${o.id}|${INFO.get(o.id)?.poziom ?? o.poziom ?? ""}|${wersjaUmowSprzetowych()}`, z = MARKA_DNA.get(k); if (z) return z; // pamięć: klucz portretu pyta często
  try { const m = markaUmowyButow(o); if (MARKA_DNA.size > 20000) MARKA_DNA.clear(); MARKA_DNA.set(k, m); return m; } catch { return null; }
}

/** 1.6.3: buty sędziego — ciemne (Przepisy: strój sędziego bez jaskrawych butów), marka i model z prywatnego wyboru (50 marek),
 *  znak marki kontrastowy (widoczny), para unikalna (sygnatura z rejestru jak u zawodników). */
const CIEMNE_BUTY = ["#121212", "#1a1a1a", "#161b24", "#1f1f22", "#14181a", "#231d1d"];
export function butySedziego(o: OsobaSprzetu): { kolor: string; akcent: string; wzor: WzorButa3d; marka: string; model: string; sygnatura: string } {
  // P2: para sędziego niepowtarzalna wśród wszystkich sędziów gry (rejestr globalny „sedzia”)
  const sez = CZAS.sezon;
  const { w: wS, x: b } = wolnyWariant("sedzia", o.id, WARIANT_S.get(o.id) ?? 0, (w) => sprzetZRejestru({ ...o, bramkarz: false }, { wariant: w }), (b) => `${sez}|${b.sygnatura}`);
  zajmijSygnature("sedzia", o.id, `${sez}|${b.sygnatura}`); WARIANT_S.set(o.id, wS);
  const kolor = CIEMNE_BUTY[[...b.sygnatura].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % CIEMNE_BUTY.length];
  const w = wzorButa3d(b), akcent = "#2a2a2a";
  return { kolor, akcent, marka: b.marka.nazwa, model: b.model, sygnatura: `sedzia|${b.sygnatura}`,
    wzor: { ...w, kolnierz: kolor, drugi: akcent, pelny: false, wykonczenie: w.wykonczenie === 2 || w.wykonczenie === 3 ? 0 : w.wykonczenie, znakKolor: znakKontrast(w.znakKolor, kolor) } };
}
