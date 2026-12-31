// ZACZEPKI (2.4.0, PW1 i PK43): derbowe transparenty i okrzyki zaczepiające rywala żartem — układane pod przeciwnika z faktów gry
// (miejsce w tabeli, stracone gole, seria bez zwycięstwa, ostatni mecz, droga, liczba przyjezdnych). Wulgaryzmy zawsze wykropkowane i tylko przy
// włączonym przełączniku w ustawieniach dźwięku; za wulgarny transparent klub dostaje karę.
// Jak to wygląda naprawdę (sprawdzone 30.12.2026): krótki, często rymowany tekst odpowiadający rywalowi (legionisci.com/news/25697, derby Krakowa: rymowany transparent w odpowiedzi na płótno rywala); kary
// finansowe dla obu klubów po derbach (kk24.info, sportowefakty.wp.pl/pilka-nozna/1283829) i za obraźliwy transparent (supersport.se.pl, Hutnik – Wisła).
// Treść wymyślona dla gry (MODEL). Nigdy: rasizm, pochodzenie, orientacja, groźby, przemoc, narkotyki, polityka, religia, tragedie, nazwiska —
// pilnuje tego ten sam filtr co przy przyśpiewkach (powodOdrzucenia).
import type { Klub, StanGry } from "../types";
import { odlegloscDrogowa } from "../../data/miasta";
import { tabelaLigi } from "../swiat";
import { dateKolejki } from "../kalendarz"; // nie „dzien”: zamykał pętlę modułów przy starcie
import { pogodaZeStanu } from "./relacja";
import { Los } from "./los";
import { powodOdrzucenia } from "./tekst";
import { rymowanki, type WynikRymu } from "./rymowanki";
import { wulgarnePrzyspiewki } from "./ustawieniaPrzyspiewek";

export interface Zaczepka { tekst: string; wulgarna: boolean }
/** Co wiadomo o rywalu w dniu meczu. */
export interface FaktyRywala { /** miejsce rywala i liczba drużyn (ta sama liga) */ miejsce?: number; druzyn?: number; /** jesteśmy niżej w tabeli */ nizej?: boolean; mecze?: number; stracone?: number; bezWygranej?: number; /** ostatni wspólny mecz: gole moje i rywala */ ostatni?: [number, number]; km?: number; /** wypełnienie sektora gości 0–1 */ sektor?: number; derby: boolean; /** nasza i ich miejscowość albo (to samo miasto) nazwy klubów */ my?: string; oni?: string; /** miesiąc 1–12 */ miesiac?: number; pogoda?: string }

const OGOLNE = ["Kupcie mapę – piłka jest u nas", "Bilet powrotny macie gratis", "Wasze puchary mieszczą się w szufladzie", "Cicho tam – słychać tylko nas", "Zgubiliście piłkę? Szukajcie w swojej siatce",
  "Instrukcja gry w piłkę – do odbioru w kasie", "Rozgrzewka wam wyszła – szkoda, że to koniec", "Dziś lekcja futbolu – zeszyty macie?", "Zostawcie światło w bramce – będziemy wpadać", "Chusteczki dla gości w szafce po lewej",
  "Zwrot kosztów nie przysługuje", "Autokar czeka z włączonym silnikiem", "Miało być groźnie, wyszło uroczo", "Uśmiechnijcie się – to już prawie koniec", "Punkty zostają u nas, wy zabierzcie kanapki", "Trening macie w środę, dziś jest mecz"];
const GOSCI = ["Ładny stadion – szkoda, że bez drużyny", "Przyjechaliśmy po swoje i zaraz jedziemy", "Dzięki za gościnę i za trzy punkty", "Słychać nas? Bo was nie", "Punkty poprosimy na wynos", "Mieliście być głośni – pomyliliśmy adres?"];
const DERBY = ["Wy derby oglądacie, my je gramy", "Derby jak zawsze: wy gadacie, my gramy", "Sąsiedzi, pożyczcie cukru – i napastnika"];
/** Wykropkowane już w danych — pełnych słów nie ma nigdzie w grze. */
const WULGARNE = ["Gracie jak d***a", "G***o gracie, g***o śpiewacie", "K***a, ale nuda w waszym sektorze", "Wasza obrona jest do d***y", "Ch***wo gracie, ale miło, że jesteście", "Nie p***lcie, tylko grajcie", "Taktyka na dziś: j***ć piłkę do przodu"];

const odmGoli = (n: number) => (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "stracone gole" : "straconych goli");
// ——— szablony składane: dwa człony dają setki różnych, sensownych zdań ———
const POCZATKI = ["Ładna pogoda", "Dobry obiad", "Wygodne krzesełka", "Nowe szaliki", "Ciepła herbata", "Miła podróż", "Zielona trawa", "Równe linie", "Świeża farba na bramce", "Pełny autokar", "Buty wyczyszczone", "Koszulki wyprasowane", "Siatka w bramce nowa", "Piłka napompowana",
  "Mina groźna", "Plan ambitny", "Rozgrzewka wzorowa", "Zdjęcie drużyny udane", "Fryzury pierwsza klasa", "Zapowiedzi głośne", "Program meczu kolorowy", "Kiełbaska ciepła"];
const KONCE = ["a grać nie ma komu", "tylko drużyny brak", "i na tym koniec dobrych wiadomości", "a punktów i tak nie będzie", "resztę pokażemy wam sami", "wynik dopiszemy sami", "szkoda, że to jeszcze nie futbol", "a goli jak nie było, tak nie ma", "poprosimy jeszcze o jedno celne podanie", "piłka nożna następnym razem", "do kompletu zabrakło strzału na bramkę", "teraz już tylko nauczyć się grać"];
const KONCE_WULG = ["a gracie jak d***a", "a gra i tak do d***y", "tylko grać, k***a, nie ma komu", "a w ataku g***o", "i ch***wa gra na deser", "a celność, k***a, żadna"];
const PARY = [["gra", "patrzy"], ["śpiewa", "słucha"], ["strzela", "liczy"], ["świętuje", "sprząta"], ["wygrywa", "się tłumaczy"], ["rządzi", "notuje"], ["tańczy", "siedzi"], ["mówi dzień dobry", "mówi do widzenia"], ["pisze historię", "robi ściągi"], ["ma drużynę", "ma wymówki"], ["zadaje pytania", "szuka odpowiedzi"], ["podnosi ręce", "podnosi ciśnienie"], ["stawia warunki", "stawia herbatę"], ["bierze punkty", "bierze paragon"]];
const RAMY = ["{A} {x}, {B} {y}", "Dziś {A} {x}, a {B} {y}", "Jak zawsze: {A} {x}, {B} {y}", "Porządek dnia: {A} {x}, {B} {y}"];
const MIESIACE = [["Styczeń: temperatura spada, wy też", "Styczeń, a wy już po feriach w obronie"], ["Luty najkrótszy, wasza lista zwycięstw krótsza", "Luty: lód puszcza, wasza obrona też"], ["W marcu jak w garncu, u was w obronie też", "Marzec: my się budzimy, wy śpicie dalej"], ["Kwiecień plecień, a goli u was nie widać", "Kwiecień: żart macie w składzie, nie w kalendarzu"], ["Maj: egzamin z futbolu, siadajcie, dwója", "Maj: wszystko kwitnie oprócz waszej gry"], ["Czerwiec: walizki spakowane, możecie jechać", "Czerwiec: wakacje zaczęliście w pierwszej połowie"],
  ["Lipiec: sezon ogórkowy, gracie zgodnie z kalendarzem", "Lipiec: urlop na boisku to nie urlop"], ["Sierpień: żniwa, my zbieramy punkty", "Sierpień: plażę macie za bramką"], ["Wrzesień: szkoła wróciła, zaczynamy od podstaw", "Wrzesień: dzwonek na lekcję futbolu"], ["Październik: liście lecą, wy też", "Październik: szara jesień, szara wasza gra"], ["Listopad: szybko ciemno, u was w ataku cały rok", "Listopad: mgła, i tylko dlatego was nie widać"], ["Grudzień: prezenty rozdajecie z tyłu", "Grudzień: Mikołaj gra dziś u was w obronie"]];
const POGODA: Record<string, string[]> = { deszcz: ["Pada deszcz, padacie i wy", "Mokro? To od waszych łez", "Parasole macie, pomysłu na grę nie"], snieg: ["Śnieg biały, konto punktowe też", "Zima zaskoczyła drogowców i waszą obronę"], upal: ["Gorąco? Wynik was ochłodzi", "W cieniu naszej trybuny chłodniej, zostańcie tam"], wiatr: ["Wieje, więc macie na co zwalić", "Wiatr w oczy i piłka w siatce"], mgla: ["Mgła opadnie, wynik zostanie"] };
const TABELA = ["nawet winda tam nie staje", "szukaliśmy was od góry", "lornetki wydajemy w kasie", "ładna liczba, brzydkie miejsce", "z daleka wygląda lepiej", "ktoś musi, dziękujemy", "widok na szczyt macie piękny", "schody w górę są zajęte"];
const SERIA = ["kto da więcej?", "poprosimy o autograf", "rekord w zasięgu ręki", "nie przerywajcie w takiej chwili", "konsekwencja godna podziwu", "kalendarz też już nie pamięta"];
const STRACONE = ["wymieńcie zamek w bramce", "bramka czynna całą dobę", "hurtem byłoby taniej", "gościnność godna pochwały", "dorzucimy kolejne", "licznik się grzeje"];
const OSTATNI = ["przyszliście po dokładkę?", "wisi u nas w ramce", "pamiętacie? My codziennie", "dziś odcinek drugi", "ten sam scenariusz, nowe bilety"];
const DROGA = ["w jedną stronę i to po nic", "a do bramki dalej niż do domu", "po lekcję gry w piłkę", "wrócicie z pustym bagażnikiem"];

/** Zaczepki, które wynikają z prawdziwej sytuacji rywala. */
export function zaczepkiZFaktow(f: FaktyRywala): string[] {
  const t: string[] = [], { miejsce: p, druzyn: n = 18, mecze: mm = 0 } = f, z = (pocz: string, l: string[]) => t.push(...l.map((x) => `${pocz} – ${x}`));
  if (p && mm >= 4) { if (p > n - 3) t.push("Spadacie czy tylko się schylacie?", "Pod wami już tylko piwnica"); if (p > n * 0.6) z(`${p}. miejsce`, TABELA); if (f.nizej) t.push("Tabela minie, wstyd zostanie", "W tabeli wyżej, na boisku niżej"); }
  if (mm >= 5 && (f.stracone ?? 0) / mm >= 1.6 && f.stracone! > 4) z(`${f.stracone} ${odmGoli(f.stracone!)}`, STRACONE);
  if ((f.bezWygranej ?? 0) >= 4) { t.push("Ostatnie zwycięstwo? Poprosimy o zdjęcie"); z(`${f.bezWygranej} ${f.bezWygranej! < 5 ? "mecze" : "meczów"} bez wygranej`, SERIA); }
  if (f.ostatni && f.ostatni[0] > f.ostatni[1]) z(`Ostatnio ${f.ostatni[0]}:${f.ostatni[1]}`, OSTATNI);
  if ((f.km ?? 0) >= 150) z(`${Math.round(f.km! / 10) * 10} km`, DROGA);
  if (f.sektor !== undefined && f.sektor > 0 && f.sektor < 0.4) t.push("Przyjechał ktoś czy tylko kierowca?", "Pustki w sektorze? U was w ataku tak samo", "Liczymy was: raz, dwa i po liczeniu");
  return t;
}
/** Zdania składane z miejscowości, miesiąca, pogody i dwuczłonowych szablonów — kilkaset na każdy mecz. */
export function zaczepkiSkladane(f: FaktyRywala): string[] {
  const t = POCZATKI.flatMap((a) => KONCE.map((b) => `${a}, ${b}`)); if (f.my && f.oni && f.my !== f.oni) for (const [x, y] of PARY) for (const r of RAMY) t.push(r.replace("{A}", f.my).replace("{B}", f.oni).replace("{x}", x).replace("{y}", y));
  if (f.miesiac) t.push(...MIESIACE[f.miesiac - 1]); if (f.pogoda) t.push(...(POGODA[f.pogoda] ?? [])); return t;
}
const wulgarneSkladane = () => [...WULGARNE, ...POCZATKI.flatMap((a) => KONCE_WULG.map((b) => `${a}, ${b}`))];

const potocznie = (n: string) => n.split(" ").filter((w) => w.length > 2 && !/^(KS|MKS|GKS|LKS|LZS|TS|SKS|KP|MZKS|ZKS|FC|II|III)$/.test(w))[0] ?? n;
const miesiacGry = (s: StanGry): number | undefined => { try { const l = s.ligi?.[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1], n = l?.terminarz?.length ?? 34; return dateKolejki(s.sezon, n, Math.min(s.kolejka, n - 1)).getMonth() + 1; } catch { return undefined; } };
/** Fakty o `r` z punktu widzenia kibiców `k` (tabela tej samej ligi, archiwum meczów klubu gracza, droga). */
export function faktyRywala(s: StanGry, k: Klub, r: Klub, derby: boolean, sektor?: number, gospodarz: Klub = k): FaktyRywala {
  const f: FaktyRywala = { derby, sektor, ...(k.miasto && r.miasto && k.miasto !== r.miasto ? { my: k.miasto, oni: r.miasto } : { my: potocznie(k.nazwa), oni: potocznie(r.nazwa) }), miesiac: miesiacGry(s), pogoda: pogodaZeStanu(s, gospodarz.miasto) }, l = s.ligi?.find((x) => x.kluby.includes(r.id));
  if (l) { const kol = tabelaLigi(s, l), i = kol.findIndex((w) => w.klubId === r.id), j = kol.findIndex((w) => w.klubId === k.id), w = kol[i];
    f.miejsce = i + 1; f.druzyn = kol.length; f.nizej = j > i; f.mecze = w.m; f.stracone = w.bs; let b = 0; for (const x of [...(w.forma ?? [])].reverse()) { if (x === "Z") break; b++; } f.bezWygranej = b; }
  if (k.id === s.mojKlub) { const o = (s.archiwumMeczow ?? []).filter((x) => x.rywal === r.nazwa).slice(-1)[0]; if (o) f.ostatni = [o.my, o.oni]; }
  try { f.km = odlegloscDrogowa(k.miasto, r.miasto, k.woj, r.woj); } catch { /* bez drogi */ }
  return f;
}

const czysta = (t: string) => powodOdrzucenia(t) === null;
/** Transparent pod rywala. Losowanie z własnego ziarna — nie rusza losów meczu; `bezWulgarnych` dla haseł, które zawsze mają być łagodne;
 *  `uzyte` — teksty, które ten klub już kiedyś pokazał (pamięć w zapisie): nie wracają. */
export function zaczepkaNaRywala(L: Los, f: FaktyRywala, o: { goscie?: boolean; bezWulgarnych?: boolean; uzyte?: ReadonlySet<string> } = {}): Zaczepka {
  const wulg = L.szansa(f.derby ? 0.3 : 0.2), qW = L.los(), q1 = L.los(), q2 = L.los(), wez = (l: string[], q: number) => { const w = l.filter((t) => czysta(t) && t.length <= 60 && !o.uzyte?.has(t)); return w.length ? w[Math.floor(q * w.length)] : undefined; };
  if (wulg && !o.bezWulgarnych && wulgarnePrzyspiewki()) { const w = wulgarneSkladane().filter((t) => !o.uzyte?.has(t)); if (w.length) return { tekst: w[Math.floor(qW * w.length)], wulgarna: true }; }
  const zF = zaczepkiZFaktow(o.goscie ? { ...f, sektor: undefined, km: undefined } : f), bank = [...(o.goscie ? GOSCI : OGOLNE), ...(f.derby ? DERBY : [])], skl = zaczepkiSkladane(f);
  const kol = q1 < 0.45 ? [zF, bank, skl] : q1 < 0.65 ? [bank, zF, skl] : [skl, zF, bank]; for (const l of kol) { const w = wez(l, q2); if (w) return { tekst: w, wulgarna: false }; }
  return { tekst: bank[Math.floor(q2 * bank.length)], wulgarna: false };
}
/** Pamięć kariery: co klub już wywiesił (klucz meczu przy tekście, żeby ten sam mecz liczony drugi raz dał to samo). Tylko mecze klubu gracza. */
export function pokazaneZaczepki(s: StanGry, klub: string, mecz: string): Set<string> { return new Set((s.zaczepkiPokazane?.[klub] ?? []).filter(([m]) => m !== mecz).map(([, t]) => t)); }
export function zapamietajZaczepke(s: StanGry, klub: string, mecz: string, tekst: string): void { const l = ((s.zaczepkiPokazane ??= {})[klub] ??= []); if (l.some(([m, t]) => m === mecz && t === tekst)) return; l.push([mecz, tekst]); if (l.length > 400) l.splice(0, l.length - 400); }

/** Na co prowadzący doping reaguje od razu. */
export type ChwilaDopingu = "stracony" | "czerwonaRywala" | "czerwonaNasza" | "wysokie" | "zaczepka";
const OKRZYKI: Record<ChwilaDopingu, string[]> = {
  stracony: ["{K}, nic się nie stało – gramy dalej!", "Głowy do góry! Cała trybuna jest z wami!", "Jeden gol nas nie uciszy – głośniej!"],
  czerwonaRywala: ["Do szatni! Do szatni! Ciepła woda czeka!", "Jednego mniej – a i tak was nie było widać!", "Pa, pa, pa! Do widzenia!"],
  czerwonaNasza: ["Dziesięciu gra, a my śpiewamy za jedenastego!", "{K} walczy do końca – wszyscy ręce w górę!"],
  wysokie: ["Jeszcze raz! Jeszcze raz! {R} prosi o jeszcze!", "Liczymy głośno: raz, dwa, trzy – i zaczynamy od nowa!", "{R}, {R}, sędzia już patrzy na zegarek!"],
  zaczepka: ["Hej, sektor gości – pobudka!", "Śpiewajcie głośniej, bo zasypiamy!", "Gdzie jest wasz napastnik? Szukamy od początku!", "{R}, {R}, nic was nie słychać!", "Kto tu dziś gra? {K}! A kto patrzy? {R}!"],
};
/** Okrzyk, który prowadzący intonuje z podestu: rymowanka ułożona pod chwilę i wynik, fakt o rywalu albo krótki okrzyk. `goracy` (derby, kosa) — z włączonymi wulgarnymi przyśpiewkami czasem wykropkowana. `uzyte` — teksty, które już padły. */
export function okrzykProwadzacego(L: Los, chwila: ChwilaDopingu | "golGosci" | "odpowiedz", n: { K: string; R: string }, f?: FaktyRywala, o: { wynik?: WynikRymu; goracy?: boolean; uzyte?: ReadonlySet<string> } = {}): string {
  const w = o.wynik ?? { my: 1, oni: 1 }, wul = L.szansa(0.3), rym = L.szansa(0.65), qF = L.szansa(0.5), nowe = (l: string[]) => l.filter((t) => !o.uzyte?.has(t));
  if (o.goracy && wul && wulgarnePrzyspiewki()) { const l = nowe(rymowanki(chwila, n, w, true)); if (l.length) return L.jeden(l); }
  const zF = chwila === "zaczepka" && f && qF ? zaczepkiZFaktow({ ...f, km: undefined }) : [], bank = (zF.length ? zF : chwila === "golGosci" || chwila === "odpowiedz" ? [] : OKRZYKI[chwila]).map((t) => t.replace(/\{K\}/g, n.K).replace(/\{R\}/g, n.R)).filter(czysta), ry = rymowanki(chwila, n, w).filter(czysta);
  for (const l of rym ? [ry, bank] : [bank, ry]) { const x = nowe(l); if (x.length) return L.jeden(x); } return ry[0] ?? bank[0] ?? "Wszyscy razem – głośniej!";
}
/** Wszystkie teksty banku (test treści). */
export const BANK_ZACZEPEK = { gospodarze: [...OGOLNE, ...DERBY], goscie: GOSCI, lagodne: [...OGOLNE, ...GOSCI, ...DERBY], get wulgarne() { return wulgarneSkladane(); }, okrzyki: Object.values(OKRZYKI).flat() };
