// PK43: rymowanki, które prowadzący doping układa na poczekaniu — dwa wersy z tym samym rymem, dobrane do chwili i wyniku (nie zaśpiewa „nie strzelicie” rywalowi, który już strzelił).
// WZÓR: przyśpiewki trybun to krótkie, rymowane przeróbki tworzone pod rywala i sytuację (opracowania o folklorze kibiców). Teksty własne gry; wykropkowane już w danych, pełnych słów nie ma nigdzie.
import type { ChwilaDopingu } from "./zaczepki";
export interface WynikRymu { /** gole śpiewających */ my: number; /** gole rywala */ oni: number }
type Warunek = "czyste" | "prowadzimy" | "nieprzegrywamy"; type Wers = string | [string, Warunek];
const pasuje = (w: Warunek, x: WynikRymu) => (w === "czyste" ? x.oni === 0 : w === "prowadzimy" ? x.my > x.oni : x.my >= x.oni);
const ICIE_A = ["Hej, {R}, grzecznie dziś siedzicie", "Tylko na zegar wciąż patrzycie", "Na jeden remis dziś liczycie", "Od rana mocno się stroicie"], ACIE_A = ["Ładne koszulki dzisiaj macie", "Tyle o sobie opowiadacie", "Drogi do bramki nadal szukacie", "Pod własną bramką dziś mieszkacie", "Hej, {R}, cicho dziś śpiewacie", "Mapę boiska w ręku trzymacie"];
const ICIE_B: Wers[] = [["z pustymi rękami stąd wrócicie", "nieprzegrywamy"], "dziś się futbolu nauczycie", ["i tak nam gola nie strzelicie", "czyste"], "punkty na zdjęciu zobaczycie", "szybko tego nie zapomnicie", "nas i tak nie przekrzyczycie"], ACIE_B: Wers[] = ["ale w piłkę słabo gracie", ["tylko goli nie strzelacie", "czyste"], "a pomysłu wciąż nie macie", ["a na koniec przegrywacie", "prowadzimy"], "nas i tak nie zagłuszacie", "a po punkty rękę wyciągacie"];
const WULG_ICIE: Wers[] = ["i g***o dzisiaj zrobicie", "ale d***y nie ruszycie", ["i g***o dzisiaj strzelicie", "czyste"]], WULG_ACIE: Wers[] = ["a jak zwykle g***o gracie", "ale ch***wo dzisiaj gracie", "i g***o z tego macie"];
const IMY_B = ["i do końca nie odpuścimy", "zaraz sami im strzelimy", "tę trybunę rozpalimy", "razem z wami to odwrócimy", "doping jeszcze podkręcimy"];
const PARY: Record<ChwilaDopingu | "golGosci" | "odpowiedz", [string[], Wers[], Wers[]?][]> = {
  zaczepka: [[ICIE_A, ICIE_B, WULG_ICIE], [ACIE_A, ACIE_B, WULG_ACIE]],
  odpowiedz: [[["Tak się staracie, a nas słyszycie", "Hej, {R}, głośno się dziś chwalicie", "Hej, {R}, na remis dziś liczycie"], ICIE_B, WULG_ICIE], [["Wy u siebie, a cicho śpiewacie", "Cały stadion dla siebie macie", "Tyle krzesełek, a nie śpiewacie"], ACIE_B, WULG_ACIE]],
  stracony: [[["Tego gola odrobimy", "My w was dalej wierzymy", "Głów w dół dzisiaj nie spuścimy", "Jeszcze głośniej zadudnimy"], IMY_B]],
  czerwonaNasza: [[["Nawet w dziesięciu nie ustąpimy", "Jednego mniej? Nie zauważymy", "Brak zawodnika my zastąpimy"], IMY_B.filter((x) => !/odwrócimy|sami im/.test(x))]],
  czerwonaRywala: [[["Jednego mniej na boisku macie", "Dziesięciu tylko w składzie macie", "Do szatni kogoś odprowadzacie"], ACIE_B, WULG_ACIE]],
  wysokie: [[["Piłkę z siatki wyciągacie", "Bramkarza dziś nie oszczędzacie", "Znów od środka zaczynacie"], ACIE_B, WULG_ACIE]],
  golGosci: [[["Na wyjeździe też śpiewamy", "Tu się bardzo dobrze mamy", "Kawał drogi za sobą mamy", "Waszą ciszę podziwiamy"], ["i punkty stąd zabieramy", "bo dobrą drużynę mamy", "na następnego gola czekamy", "i głośno to zaśpiewamy"]]],
};
/** Wszystkie rymowanki pasujące do chwili i wyniku. `wulgarne` — zamiast łagodnych te wykropkowane (puste, gdy chwila ich nie ma). */
export function rymowanki(chwila: ChwilaDopingu | "golGosci" | "odpowiedz", n: { K: string; R: string }, w: WynikRymu, wulgarne = false): string[] {
  return PARY[chwila].flatMap(([a, b, wu]) => { const l = (wulgarne ? wu ?? [] : b).filter((x) => typeof x === "string" || pasuje(x[1], w)).map((x) => (typeof x === "string" ? x : x[0])); return a.flatMap((x) => l.filter((y) => y.split(" ").pop() !== x.split(" ").pop()).map((y) => `${x} – ${y}!`.replace(/\{K\}/g, n.K).replace(/\{R\}/g, n.R))); }); }
