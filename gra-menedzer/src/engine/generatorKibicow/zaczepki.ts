// ZACZEPKI (2.4.0, PW1 i PK43): derbowe transparenty i okrzyki zaczepiające rywala żartem — układane pod przeciwnika z faktów gry
// (miejsce w tabeli, stracone gole, seria bez zwycięstwa, ostatni mecz, droga, liczba przyjezdnych). Wulgaryzmy zawsze wykropkowane i tylko przy
// włączonym przełączniku w ustawieniach dźwięku; za wulgarny transparent klub dostaje karę.
// Jak to wygląda naprawdę (sprawdzone 30.12.2026): krótki, często rymowany tekst odpowiadający rywalowi (gol24.pl/…/ar/9588918, derby Krakowa); kary
// finansowe dla obu klubów po derbach (kk24.info, sportowefakty.wp.pl/pilka-nozna/1283829) i za obraźliwy transparent (supersport.se.pl, Hutnik – Wisła).
// Treść wymyślona dla gry (MODEL). Nigdy: rasizm, pochodzenie, orientacja, groźby, przemoc, narkotyki, polityka, religia, tragedie, nazwiska —
// pilnuje tego ten sam filtr co przy przyśpiewkach (powodOdrzucenia).
import type { Klub, StanGry } from "../types";
import { odlegloscDrogowa } from "../../data/miasta";
import { tabelaLigi } from "../swiat";
import { Los } from "./los";
import { powodOdrzucenia } from "./tekst";
import { wulgarnePrzyspiewki } from "./ustawieniaPrzyspiewek";

export interface Zaczepka { tekst: string; wulgarna: boolean }
/** Co wiadomo o rywalu w dniu meczu. */
export interface FaktyRywala { /** miejsce rywala i liczba drużyn (ta sama liga) */ miejsce?: number; druzyn?: number; /** jesteśmy niżej w tabeli */ nizej?: boolean; mecze?: number; stracone?: number; bezWygranej?: number; /** ostatni wspólny mecz: gole moje i rywala */ ostatni?: [number, number]; km?: number; /** wypełnienie sektora gości 0–1 */ sektor?: number; derby: boolean }

const OGOLNE = ["Kupcie mapę – piłka jest u nas", "Bilet powrotny macie gratis", "Wasze puchary mieszczą się w szufladzie", "Cicho tam – słychać tylko nas", "Zgubiliście piłkę? Szukajcie w swojej siatce",
  "Instrukcja gry w piłkę – do odbioru w kasie", "Rozgrzewka wam wyszła – szkoda, że to koniec", "Dziś lekcja futbolu – zeszyty macie?", "Zostawcie światło w bramce – będziemy wpadać", "Chusteczki dla gości w szafce po lewej",
  "Zwrot kosztów nie przysługuje", "Autokar czeka z włączonym silnikiem", "Miało być groźnie, wyszło uroczo", "Uśmiechnijcie się – to już prawie koniec", "Punkty zostają u nas, wy zabierzcie kanapki", "Trening macie w środę, dziś jest mecz"];
const GOSCI = ["Ładny stadion – szkoda, że bez drużyny", "Przyjechaliśmy po swoje i zaraz jedziemy", "Dzięki za gościnę i za trzy punkty", "Słychać nas? Bo was nie", "Punkty poprosimy na wynos", "Mieliście być głośni – pomyliliśmy adres?"];
const DERBY = ["Wy derby oglądacie, my je gramy", "Derby jak zawsze: wy gadacie, my gramy", "Sąsiedzi, pożyczcie cukru – i napastnika"];
/** Wykropkowane już w danych — pełnych słów nie ma nigdzie w grze. */
const WULGARNE = ["Gracie jak d***a", "G***o gracie, g***o śpiewacie", "K***a, ale nuda w waszym sektorze", "Wasza obrona jest do d***y", "Ch***wo gracie, ale miło, że jesteście", "Nie p***lcie, tylko grajcie", "Taktyka na dziś: j***ć piłkę do przodu"];

const odmGoli = (n: number) => (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "stracone gole" : "straconych goli");
/** Zaczepki, które wynikają z prawdziwej sytuacji rywala. */
export function zaczepkiZFaktow(f: FaktyRywala): string[] {
  const t: string[] = [], { miejsce: p, druzyn: n = 18, mecze: mm = 0 } = f;
  if (p && mm >= 4) { if (p > n - 3) t.push("Spadacie czy tylko się schylacie?", `${p}. miejsce – niżej już tylko piwnica`); else if (p > n * 0.6) t.push(`${p}. miejsce – my was w tabeli długo szukaliśmy`); if (f.nizej) t.push("Tabela minie, wstyd zostanie"); }
  if (mm >= 5 && (f.stracone ?? 0) / mm >= 1.6 && f.stracone! > 4) t.push(`${f.stracone} ${odmGoli(f.stracone!)} – wymieńcie zamek w bramce`);
  if ((f.bezWygranej ?? 0) >= 4) t.push("Ostatnie zwycięstwo? Poprosimy o zdjęcie", `${f.bezWygranej} meczów bez wygranej – kto da więcej?`.replace(/^([234]) meczów/, "$1 mecze"));
  if (f.ostatni && f.ostatni[0] > f.ostatni[1]) t.push(`Ostatnio ${f.ostatni[0]}:${f.ostatni[1]} – przyszliście po dokładkę?`);
  if ((f.km ?? 0) >= 150) t.push(`${Math.round(f.km! / 10) * 10} km w jedną stronę i to po nic`);
  if (f.sektor !== undefined && f.sektor > 0 && f.sektor < 0.4) t.push("Przyjechał ktoś czy tylko kierowca?");
  return t;
}

/** Fakty o `r` z punktu widzenia kibiców `k` (tabela tej samej ligi, archiwum meczów klubu gracza, droga). */
export function faktyRywala(s: StanGry, k: Klub, r: Klub, derby: boolean, sektor?: number): FaktyRywala {
  const f: FaktyRywala = { derby, sektor }, l = s.ligi?.find((x) => x.kluby.includes(r.id));
  if (l) { const kol = tabelaLigi(s, l), i = kol.findIndex((w) => w.klubId === r.id), j = kol.findIndex((w) => w.klubId === k.id), w = kol[i];
    f.miejsce = i + 1; f.druzyn = kol.length; f.nizej = j > i; f.mecze = w.m; f.stracone = w.bs; let b = 0; for (const x of [...(w.forma ?? [])].reverse()) { if (x === "Z") break; b++; } f.bezWygranej = b; }
  if (k.id === s.mojKlub) { const o = (s.archiwumMeczow ?? []).filter((x) => x.rywal === r.nazwa).slice(-1)[0]; if (o) f.ostatni = [o.my, o.oni]; }
  try { f.km = odlegloscDrogowa(k.miasto, r.miasto, k.woj, r.woj); } catch { /* bez drogi */ }
  return f;
}

const czysta = (t: string) => powodOdrzucenia(t) === null;
/** Transparent pod rywala. Losowanie z własnego ziarna — nie rusza losów meczu; `bezWulgarnych` dla haseł, które zawsze mają być łagodne. */
export function zaczepkaNaRywala(L: Los, f: FaktyRywala, o: { goscie?: boolean; bezWulgarnych?: boolean; uzyte?: Set<string> } = {}): Zaczepka {
  const wulg = L.szansa(f.derby ? 0.3 : 0.2), wT = L.jeden(WULGARNE), zF = zaczepkiZFaktow(o.goscie ? { ...f, sektor: undefined, km: undefined } : f), bank = [...(o.goscie ? GOSCI : OGOLNE), ...(f.derby ? DERBY : [])];
  const zFaktow = L.szansa(0.65) && zF.length > 0, pula = (zFaktow ? zF : bank).filter((t) => czysta(t) && !o.uzyte?.has(t)), t = L.jeden(pula.length ? pula : bank);
  if (wulg && !o.bezWulgarnych && wulgarnePrzyspiewki()) return { tekst: wT, wulgarna: true };
  return { tekst: t, wulgarna: false };
}

/** Na co prowadzący doping reaguje od razu. */
export type ChwilaDopingu = "stracony" | "czerwonaRywala" | "czerwonaNasza" | "wysokie" | "zaczepka";
const OKRZYKI: Record<ChwilaDopingu, string[]> = {
  stracony: ["{K}, nic się nie stało – gramy dalej!", "Głowy do góry! Cała trybuna jest z wami!", "Jeden gol nas nie uciszy – głośniej!"],
  czerwonaRywala: ["Do szatni! Do szatni! Ciepła woda czeka!", "Jednego mniej – a i tak was nie było widać!", "Pa, pa, pa! Do widzenia!"],
  czerwonaNasza: ["Dziesięciu gra, a my śpiewamy za jedenastego!", "{K} walczy do końca – wszyscy ręce w górę!"],
  wysokie: ["Jeszcze raz! Jeszcze raz! {R} prosi o jeszcze!", "Liczymy głośno: raz, dwa, trzy – i zaczynamy od nowa!", "{R}, {R}, sędzia już patrzy na zegarek!"],
  zaczepka: ["Hej, sektor gości – pobudka!", "Śpiewajcie głośniej, bo zasypiamy!", "Gdzie jest wasz napastnik? Szukamy od początku!", "{R}, {R}, nic was nie słychać!", "Kto tu dziś gra? {K}! A kto patrzy? {R}!"],
};
/** Okrzyk, który prowadzący intonuje z podestu; zaczepka — czasem z faktów o rywalu. */
export function okrzykProwadzacego(L: Los, chwila: ChwilaDopingu, n: { K: string; R: string }, f?: FaktyRywala): string {
  const zF = chwila === "zaczepka" && f && L.szansa(0.5) ? zaczepkiZFaktow({ ...f, km: undefined }) : [], pula = (zF.length ? zF : OKRZYKI[chwila]).map((t) => t.replace(/\{K\}/g, n.K).replace(/\{R\}/g, n.R)).filter(czysta);
  return pula.length ? L.jeden(pula) : "Wszyscy razem – głośniej!";
}
/** Wszystkie teksty banku (test treści). */
export const BANK_ZACZEPEK = { gospodarze: [...OGOLNE, ...DERBY], goscie: GOSCI, lagodne: [...OGOLNE, ...GOSCI, ...DERBY], wulgarne: WULGARNE, okrzyki: Object.values(OKRZYKI).flat() };
