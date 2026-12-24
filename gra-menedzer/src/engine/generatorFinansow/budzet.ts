// Plan finansowy klubu na sezon — unikalna, realna struktura przychodów i kosztów wg szczebla.
//
// Model (dla każdego klubu, deterministycznie z ziarna klub+sezon i żywego stanu gry):
//  1. Typowy budżet szczebla = fundusz płac średniaka (kadra × PENSJA_BAZA × kolejki) + typowe koszty pozapłacowe + margines.
//  2. Klub dostaje własną zamożność: pozycja w lidze wg renomy, trwała „zasobność” (hasz klubu), drobne wahanie sezonowe,
//     wielkość gminy, model własności (inwestor bywa hojny).
//  3. Wpływy meczowe (bilety, catering, sklepik) i prawa TV szacowane z frekwencji/szczebla — reszta budżetu to wpływy
//     pozameczowe, dzielone wg modelu własności: dotacja gminy/miasta (rośnie z wielkością gminy, dzielona między kluby
//     miasta), sponsorzy (wymyślone firmy, umowy 1–4 sezony), właściciel/inwestor/akcjonariusze, „inne” (składki, 1,5%
//     podatku, wynajem obiektu, opłaty szkółki).
//  4. Koszty: pensje (realne poziomy; niżej ryczałty i zwroty kosztów), sztab, obiekt, sędziowie i delegaci, wyjazdy,
//     licencja i opłaty związkowe, młodzież, administracja.
import type { Klub, StanGry, WlasnoscKlubu } from "../types";
import { BILET, tabelaLigi, widzowiePoziomu } from "../swiat";
import { dnaOsoby, haszDna } from "../dna";
import { Los } from "../generatorSwiata/los";
import { indeksImion } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { gminaKlubu, samorzadNazwa } from "./gminy";
import { firmaDuza, firmaLokalna, firmaRoli } from "./firmy";
import { DIETA_AMATORA, KADRA_TYP, KOD_KOSZTU, KOSZTY_TYP, MARGINES, PENSJA_BAZA, PRAWA_TV, klasaAmatorska, skalaGT, zPoziomu } from "./stawki";
import type { BudzetKlubu, KodKosztu, KodPrzychodu, Pozycja, UmowaSponsorska } from "./typy";
import { ochronaAI, sponsorzyRynkowi } from "./rownowaga";
import { imieINazwisko } from "../odmiana";
import { budzetMurawyPlanu } from "../murawa/dane";
import { prawaMedialneKlubu } from "../finanseRealia/prawaMedialne";

const u01 = (klucz: string) => (haszDna(klucz) % 100000) / 100000;
const ogr = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** „Ludzka” kwota w planie: tysiące wyżej, setki niżej. */
export const zaokrPlan = (x: number) => (x >= 1_000_000 ? Math.round(x / 10_000) * 10_000 : x >= 50_000 ? Math.round(x / 1000) * 1000 : x >= 5000 ? Math.round(x / 100) * 100 : Math.round(x / 10) * 10);

/** Model własności — zapisany w klubie albo deterministyczny z hasza (rozkład jak ustalWlasciciela w sezon.ts). */
export function wlascicielKlubu(k: Klub): WlasnoscKlubu {
  if (k.wlasciciel) return k.wlasciciel;
  const a = u01(`wl1:${k.id}`), b = u01(`wl2:${k.id}`), p = k.poziom;
  if (p <= 2) return a < 0.5 ? "spolka" : "inwestor";
  if (p <= 4) return a < 0.4 ? "inwestor" : b < 0.5 ? "spolka" : "samorzad";
  if (p <= 6) return a < 0.5 ? "samorzad" : b < 0.5 ? "stowarzyszenie" : "spolka";
  return a < 0.6 ? "samorzad" : "stowarzyszenie";
}

/** Udziały wpływów pozameczowych wg właściciela: [dotacja, sponsorzy, właściciel, inne]. */
// Audyt 9.12 (pkt 27) — realia finansowania przez samorząd (ustawa o sporcie, art. 27–28: dotacja celowa tylko dla klubu,
// który NIE działa w celu osiągnięcia zysku, w trybie konkursu na cel publiczny — szkolenie, sprzęt, zawody):
//  • klub gminny / spółka miejska (samorzad) — gmina jest właścicielem: dopłaty kapitałowe + umowa promocyjna miasta;
//  • stowarzyszenie — dotacja celowa z konkursu (najważniejsze źródło w niższych ligach), składki, 1,5% podatku;
//  • prywatna spółka z inwestorem (inwestor) — dotacji nie dostaje; z miastem najwyżej umowa promocyjna (zakup usług
//    reklamowych), resztę dokłada właściciel;
//  • spółka akcyjna z udziałem gminy (spolka) — miasto jako akcjonariusz i zleceniodawca promocji, główny ciężar: sponsorzy.
const UDZIALY: Record<WlasnoscKlubu, [number, number, number, number]> = {
  samorzad: [0.56, 0.26, 0.08, 0.10],
  stowarzyszenie: [0.40, 0.34, 0.08, 0.18],
  inwestor: [0.05, 0.32, 0.57, 0.06],
  spolka: [0.13, 0.48, 0.33, 0.06],
};
/** Ile ponad plan właściciel może dołożyć w sezonie (pokrycie bieżącej luki) — wielokrotność planowanej dopłaty + część budżetu. */
const LIMIT_DOPLAT: Record<WlasnoscKlubu, number> = { inwestor: 0.30, spolka: 0.20, samorzad: 0.16, stowarzyszenie: 0.08 };

/** Catering/bufet i sklepik (zł na widza na mecz) — u klubów AI w całości w planie; klub gracza ma własne systemy. */
const CATERING_WIDZ = [9, 7, 6, 5, 4.5, 4, 3.5, 3, 3];
// zysk netto sklepu na widza (po VAT, towarze i obsłudze) — jak sklep kibica gracza przy „Dalej” (scripts/ekonomia-rownowaga)
const SKLEPIK_WIDZ = [7, 4, 1.5, 0.3, 0.15, 0.1, 0.05, 0.02, 0.02];

/** Prawa TV na sezon — podział puli szczebla (finanseRealia/prawaMedialne.ts, ta sama funkcja co w sezon.ts). */
export function prawaTV(s: StanGry, k: Klub): number { return prawaMedialneKlubu(s, k.id); }

/** Fundusz płac (zł/sezon) z bieżącej kadry. */
export const placeKlubu = (s: StanGry, k: Klub) => k.zawodnicy.reduce((a, id) => a + (s.zawodnicy[id]?.pensja ?? 0), 0);
/** Łatka 1.3 — od szczebla 6 (okręgówka; na ścieżkach z V ligą: V liga) amatorzy nie mają stałych pensji: „dieta” za mecz
 *  dla tych, którzy zagrali (jedenastka), pozostali amatorzy — zwrot kosztów dojazdu (30%). Tak płaci klub gracza (sezon.ts,
 *  tydzien: #127) — teraz tak samo kluby AI i plan budżetu (wcześniej plan i dopłata właściciela gracza liczyły pełne
 *  pensje całej kadry, więc gracz dostawał ~25% funduszu płac ponad potrzeby, a AI płaciło więcej niż realny klub A-klasowy). */
export const POZIOM_DIET = 6;
const DIETA_REZERWOWY = 0.3;
/** Udział funduszu płac typowej kadry wypłacany przy dietach (11 grających w pełni, reszta 30%; grający zarabiają więcej —
 *  zmierzone na świecie gry: okręgówka 0,83, klasa A 0,83, B 0,86, C 0,88). */
export const UDZIAL_DIET = 0.84;
/** Fundusz płac na kolejkę, który klub faktycznie wypłaca (u amatorów: diety za mecz). Gracz — wg jego jedenastki. */
export function placeWyplacane(s: StanGry, k: Klub): number {
  if (k.poziom < POZIOM_DIET) return placeKlubu(s, k);
  const zs = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is NonNullable<typeof z> => !!z);
  const gra = new Set(k.id === s.mojKlub && s.taktyka?.sklad?.length ? s.taktyka.sklad : [...zs].sort((a, b) => b.umiej - a.umiej).slice(0, 11).map((z) => z.id));
  // łatka 1.6: w klasach A–C te same widełki diety szczebla dla gracza i AI (stawki.ts DIETA_AMATORA) — dieta nie zależy od umiejętności
  const kl = klasaAmatorska(s.ligi[k.poziom - 1]?.nazwa); const wid = kl ? DIETA_AMATORA[kl] : null;
  const dieta = (z: { pensja: number; kontraktTyp?: string }) => wid && z.kontraktTyp === "amator" ? Math.max(wid[0], Math.min(wid[1], z.pensja)) : z.pensja;
  return zs.reduce((a, z) => a + (z.kontraktTyp === "amator" && !gra.has(z.id) ? Math.round(dieta(z) * DIETA_REZERWOWY) : dieta(z)), 0);
}
export const kolejekKlubu = (s: StanGry, k: Klub) => Math.max(1, s.ligi[k.poziom - 1]?.terminarz.length ?? 30);

const NAZWY_KOSZTOW: Record<KodKosztu, (p: number) => string> = {
  pensje: (p) => p <= 3 ? "Kontrakty zawodników" : p === 4 ? "Kontrakty i umowy cywilnoprawne zawodników" : p <= 6 ? "Ryczałty zawodników" : "Zwroty kosztów dojazdu i premie meczowe",
  sztab: (p) => p <= 3 ? "Sztab szkoleniowy i medyczny" : p <= 5 ? "Trenerzy, fizjoterapeuta, kierownik drużyny" : "Trener (ryczałt) i kierownik drużyny",
  obiekt: (p) => p <= 3 ? "Stadion: dzierżawa, murawa, media, ochrona" : p <= 6 ? "Obiekt: murawa, media, sprzątanie" : "Boisko: koszenie, wapno, prąd, woda",
  sedziowie: (p) => p <= 4 ? "Sędziowie, delegaci, służby porządkowe" : "Opłaty za obsadę sędziowską i delegata",
  wyjazdy: (p) => p <= 3 ? "Wyjazdy, noclegi, obozy" : p <= 6 ? "Autokar na wyjazdy" : "Dojazdy na mecze (busy, paliwo)",
  licencja: (p) => p <= 4 ? "Licencja, opłaty PZPN, ubezpieczenia, badania" : "Opłaty ZPN, ubezpieczenie zawodników, badania",
  mlodziez: (p) => p <= 3 ? "Akademia" : p <= 6 ? "Grupy młodzieżowe" : "Trampkarze i orliki",
  administracja: (p) => p <= 3 ? "Biuro, księgowość, marketing" : p <= 6 ? "Księgowość i biuro" : "Księgowość, opłaty bankowe",
};

interface Pamiec { sezon: number; plany: Map<string, BudzetKlubu>; pasma: Map<number, [number, number]> }
const PAMIEC = new WeakMap<StanGry, Pamiec>();
function pamiec(s: StanGry): Pamiec {
  let p = PAMIEC.get(s);
  if (!p || p.sezon !== s.sezon) {
    p = { sezon: s.sezon, plany: new Map(), pasma: new Map() };
    const we = s.budzetyWe?.sezon === s.sezon ? s.budzetyWe : undefined;
    if (we) for (const [poz, w] of Object.entries(we.pasma)) p.pasma.set(Number(poz), w);
    else {
      for (const l of s.ligi) {
        const r = l.kluby.map((id) => s.kluby[id]?.renoma).filter((x): x is number => typeof x === "number");
        if (r.length) p.pasma.set(l.poziom, [Math.min(...r), Math.max(...r)]);
      }
      s.budzetyWe = { sezon: s.sezon, pasma: Object.fromEntries(p.pasma), k: {} };
    }
    PAMIEC.set(s, p);
  }
  return p;
}
/** Unieważnia zapamiętane plany (np. po migracji zapisu albo zmianie właściciela). */
export function odswiezBudzety(s: StanGry) { PAMIEC.delete(s); delete s.budzetyWe; }
/** Sesja 2 (zapis = gra bez przerwy): plan sezonu liczony jest raz, przy pierwszym użyciu, z wartości klubu z tej chwili
 *  (renoma, pojemność, akademia, płace, prawa TV, kluby w mieście) — te wejścia idą do zapisu (s.budzetyWe), żeby plan
 *  po wczytaniu był ten sam co w grze bez przerwy (wcześniej po wczytaniu liczył się od nowa z bieżących wartości). */
type WejsciePlanu = [renoma: number, pojemnosc: number | null, akademia: number | null, place: number, tv: number, klubowMiasta: number, kolejek?: number, wlasciciel?: WlasnoscKlubu];
function wejsciePlanu(s: StanGry, k: Klub, klucz: string): WejsciePlanu {
  const pm = s.budzetyWe; const juz = pm?.k[klucz]; if (juz) return juz;
  const p = Math.max(1, k.poziom);
  const w: WejsciePlanu = [k.renoma, k.pojemnosc ?? null, k.akademia ?? null, placeWyplacane(s, k), prawaTV(s, k),
    Object.values(s.kluby).filter((x) => x.miasto === k.miasto && !x.rezerwaDla && !x.pozaLiga && x.poziom <= p + 2).length || 1,
    kolejekKlubu(s, k), wlascicielKlubu(k)]; // liczba kolejek (terminarz nowego sezonu powstaje w trakcie przełomu) i forma własności z chwili planu
  if (pm) pm.k[klucz] = w;
  return w;
}

const IMIONA_WL = ["Andrzej", "Krzysztof", "Tomasz", "Marek", "Paweł", "Grzegorz", "Jacek", "Dariusz", "Rafał", "Zbigniew", "Mariusz", "Robert", "Janusz", "Wojciech"];
const NAZW_WL = ["Wilk", "Sobczak", "Ryba", "Gajewski", "Kubacki", "Lewandowicz", "Pasternak", "Zalewski", "Borowiec", "Nawrot", "Grabowiecki", "Kmita", "Piątek", "Stachura"];

/** Właściciel-inwestor klubu jako osoba: trwałe id (klub) → unikalne DNA wyglądu (dna.ts, rola „prezes”).
 *  Sesja 7 (audyt 10 sezonów): w klubie gracza (życie klubu — zapisane i widoczne) imię i nazwisko jedyne w świecie, jak
 *  w generatorZyciaKlubu/ludzie.ts nowa(): omija osoby już obecne w indeksie świata (siebie poznaje po DNA). Wcześniej czysta
 *  funkcja klubu (14 imion × 14 nazwisk) — po przejęciu klubu przez gracza właściciel bywał imiennikiem człowieka świata
 *  (policjant „Andrzej Wilk”, menedżer, 5. sezon), a przejście unikalności życia klubu nie zmienia. Raz zapisany w życiu
 *  klubu właściciel zachowuje imię (o ile indeks nie przypisuje go nikomu innemu); inne kluby — jak dotąd. */
export function osobaWlasciciela(k: Klub, s?: StanGry): { id: string; imie: string; nazwisko: string; dna: number } {
  const id = `${k.id}:wlasciciel`; const los = new Los("wlasciciel", k.id);
  const dna = dnaOsoby("prezes", id);
  let imie = los.z(IMIONA_WL), nazwisko = los.z(NAZW_WL);
  if (s && k.id === s.mojKlub) {
    const ja = `d:${dna >>> 0}`, ind = indeksImion(s), wolne = (n: string) => { const kto = ind.get(n); return kto === undefined || kto === ja; };
    const zyc = (s as { zycieKlubu?: { klubId?: string; osoby?: { id: string; imie: string; nazwisko: string; dna?: number }[] } }).zycieKlubu;
    const byl = zyc?.klubId === k.id ? zyc.osoby?.find((x) => x.id === id) : undefined;
    // DNA zapisane w życiu klubu mogło poprawić strażnik unikalności DNA — to wciąż ta sama osoba
    if (byl?.imie && byl.nazwisko && (wolne(`${byl.imie} ${byl.nazwisko}`) || (typeof byl.dna === "number" && ind.get(`${byl.imie} ${byl.nazwisko}`) === `d:${byl.dna >>> 0}`))) { imie = byl.imie; nazwisko = byl.nazwisko; }
    else {
      for (let p = 0; p < 40 && !wolne(`${imie} ${nazwisko}`); p++) { const L = new Los("wlasciciel-wolne", k.id, p); imie = L.z(IMIONA_WL); nazwisko = L.z(NAZW_WL); }
      if (!wolne(`${imie} ${nazwisko}`)) { const w = wolneImieWSwiecie(s, id, { imie, nazwisko, plec: "M" }); if (w) ({ imie, nazwisko } = w); } // pula 14 × 14 wyczerpana
    }
  }
  return { id, imie, nazwisko, dna };
}

/** Nazwa i opis wpływu od samorządu wg modelu własności (ustawa o sporcie art. 27–28: dotacja celowa tylko dla klubu
 *  niedziałającego dla zysku; spółki prywatne — umowa promocyjna, czyli zakup usług reklamowych przez miasto). */
function nazwaDotacji(wl: WlasnoscKlubu, p: number, sam: string): { nazwa: string; opis: string } {
  if (wl === "inwestor" || wl === "spolka") return { nazwa: `Umowa promocyjna — ${sam}`, opis: wl === "spolka" ? "miasto jako akcjonariusz zamawia promocję na stadionie i koszulkach" : "zakup usług reklamowych — prywatna spółka nie dostaje dotacji" };
  if (wl === "samorzad") return p <= 4 ? { nazwa: `Dopłata i umowa promocyjna — ${sam}`, opis: "gmina jest właścicielem spółki: promocja miasta i wsparcie bieżące" } : { nazwa: `Budżet gminy — ${sam}`, opis: "klub gminny: utrzymanie drużyny i obiektu z budżetu gminy" };
  return { nazwa: `Dotacja celowa — ${sam}`, opis: "otwarty konkurs na rozwój sportu: szkolenie, sprzęt, udział w rozgrywkach" };
}

/** Plan finansowy klubu na bieżący sezon (zapamiętany w obrębie sezonu). */
export function budzetKlubu(s: StanGry, k: Klub): BudzetKlubu {
  const pm = pamiec(s);
  const klucz = `${k.id}|${k.poziom}`;
  const juz = pm.plany.get(klucz); if (juz) return juz;
  const we = wejsciePlanu(s, k, klucz);
  k = { ...k, renoma: we[0], pojemnosc: we[1] ?? undefined, akademia: we[2] ?? undefined } as Klub; // wejścia z chwili pierwszego planu
  const p = Math.max(1, k.poziom), kolejek = we[6] ?? kolejekKlubu(s, k), dom = kolejek / 2;
  const wl = we[7] ?? wlascicielKlubu(k);
  const gmina = gminaKlubu(k.miasto);
  const los = new Los("finanse", k.id, s.sezon);

  // — zamożność klubu —
  const [rMin, rMax] = pm.pasma.get(p) ?? [k.renoma - 0.05, k.renoma + 0.05];
  const relR = ogr((k.renoma - rMin) / Math.max(0.02, rMax - rMin), 0, 1);
  const trwala = 0.86 + 0.32 * u01(`zasobnosc:${k.id}`);                   // „bogate miasteczko” vs biedny klub — stałe
  const wahanie = 0.95 + 0.1 * los.f();                                      // sezon lepszy/gorszy u sponsorów
  const hojnyInwestor = wl === "inwestor" ? 1 + 0.35 * u01(`inwestor:${k.id}`) : 1;
  const zamoznosc = ogr((0.82 + 0.36 * relR) * trwala * wahanie * hojnyInwestor, 0.6, 1.6);

  // — typowy budżet szczebla —
  // 2.1.21: skala GT 2025/26 (stawki.skalaGT, MODEL) — pensje zawodników i koszty pozapłacowe Ekstraklasy i I ligi
  const skP = skalaGT(s, p, "pensje"), skK = skalaGT(s, p, "koszty");
  const placeTyp = zPoziomu(KADRA_TYP, p) * zPoziomu(PENSJA_BAZA, p) * skP * kolejek * (p >= POZIOM_DIET ? UDZIAL_DIET : 1);
  const kTyp = zPoziomu(KOSZTY_TYP, p).map((x) => x * skK);
  const skalaNizej = p > KOSZTY_TYP.length ? Math.pow(0.85, p - KOSZTY_TYP.length) : 1;
  const kosztyTyp = kTyp.reduce((a, x) => a + x, 0) * skalaNizej;
  // równowaga gracz–AI (tester ekonomia-rownowaga, klasa A/B): gracz płaci w wydarzeniach gry ~12 tys. zł drobnych kosztów
  // rocznie (badania lekarskie, OC i NNW, sprzęt, ekwiwalent sędziów, opłatek, sprawozdanie), których plan nie miał —
  // plan dostaje je jako koszt klubu AI („administracja”) i tyle samo wpływów; gracz nie płaci ich drugi raz w narzucie
  // łatka 1.4: także klasa okręgowa (szczebel 7) — gracz płaci tam te same wydarzenia (sprzęt, OC, zwroty dojazdów
  // amatorom, gala sponsorów, ekwiwalent sędziów), a plan ich nie miał: w okręgówce gracz tracił ~10–12 tys. zł/sezon do AI
  const drobne = p >= 7 ? 12000 : 0;
  const budzetTyp = (placeTyp + kosztyTyp + drobne) * (1 + zPoziomu(MARGINES, p));
  const budzet = budzetTyp * zamoznosc;

  // — wpływy meczowe i TV (plan) —
  // frekwencja planu ≈ derby.ts: frekwencja (niżej plan ostrożniejszy — deszcz, mecze w tygodniu, rywale bez kibiców)
  const widz = Math.min(Math.max(50, k.pojemnosc || 0) * 0.92, widzowiePoziomu(s, p) * (0.6 + 0.8 * k.renoma) * (p <= 3 ? 1 : 0.88));
  const bilety = widz * zPoziomu(BILET, p) * dom;
  const catering = widz * zPoziomu(CATERING_WIDZ, p) * dom;
  const sklepik = widz * zPoziomu(SKLEPIK_WIDZ, p) * dom;
  const tv = we[4];
  const reszta = Math.max(budzet * 0.15, budzet - bilety - catering - sklepik - tv);

  // — podział wpływów pozameczowych —
  const [uD, uS, uW, uI] = UDZIALY[wl];
  const klubowMiasta = we[5];
  const gminaF = p <= 3
    ? ogr(Math.pow(gmina.tys / 120, 0.3), 0.55, 1.7) / Math.sqrt(Math.max(1, klubowMiasta - 1) * 0.5 + 1)
    : ogr(Math.pow(gmina.tys / 10, 0.22), 0.75, 1.6) / Math.sqrt(Math.max(1, klubowMiasta) * 0.6 + 0.4);
  // prywatny klub: umowa promocyjna z miastem nie rośnie z wielkością miasta tak jak dotacja klubu gminnego
  const gminaW = wl === "inwestor" ? Math.min(1, gminaF) : wl === "spolka" ? Math.min(1.25, gminaF) : gminaF;
  const dotacja = Math.min(reszta * 0.82, reszta * uD * gminaW * (p >= 6 ? 1.15 : 1) * (0.9 + 0.2 * los.f()));
  const pozostale = reszta - dotacja, sumaUdz = uS + uW + uI;
  const sponsorzyPlan = pozostale * uS / sumaUdz;
  // równowaga gracz–AI (rownowaga.ts): pula sponsorów w skali umów sponsorskich gracza; o tyle mniej dokłada właściciel
  const rynkowi = sponsorzyRynkowi(k);
  const sponsorzyKw = Math.max(sponsorzyPlan, rynkowi);
  const partnerzyPozaUmowami = Math.max(0, sponsorzyPlan - rynkowi);
  const wlasciciel = Math.max(0, pozostale * uW / sumaUdz - (sponsorzyKw - sponsorzyPlan));
  // równowaga gracz–AI: gracz amatorski składa wniosek do Programu „KLUB” (MSiT) i robi zbiórki (region.ts, realia.ts);
  // klub AI dostaje ich wartość oczekiwaną (≈60% wniosków przyznanych, ~12,5 tys. zł bazowo; zbiórka ~50% szans)
  const programKlub = p >= 5 ? 0.6 * 12500 * (p === 5 ? 1 : p === 6 ? 0.7 : 0.45) + 0.5 * (p >= 7 ? 1900 : 5000) : 0;
  const inne = pozostale * uI / sumaUdz + programKlub;
  const gotowosc = 0.62 + 0.38 * u01(`gotowosc:${k.id}:${Math.floor(s.sezon / 3)}`); // zmienia się co ~3 sezony (zmiana zarządu)
  const limitDoplat = wlasciciel * (1.3 + gotowosc) + budzet * LIMIT_DOPLAT[wl];

  // — sponsorzy: wymyślone firmy, umowy na 1–4 sezony (slot = rola umowy) —
  const sponsorzy: UmowaSponsorska[] = [];
  const ileSlotow = p <= 2 ? 6 : p <= 4 ? 5 : p <= 6 ? 4 : 3;
  const wagi = Array.from({ length: ileSlotow }, (_, i) => (i === 0 ? (p <= 4 ? 3.2 : 1.8) : 1) * (0.6 + 0.8 * u01(`wsp:${k.id}:${i}`)));
  const sw = wagi.reduce((a, x) => a + x, 0);
  for (let i = 0; i < ileSlotow; i++) {
    const dl = 1 + (haszDna(`dl:${k.id}:${i}`) % 4); const przes = haszDna(`prz:${k.id}:${i}`) % dl;
    const epoka = Math.floor((s.sezon + przes) / dl);
    const duza = i === 0 && p <= 4;
    const rolaC = p <= 3 && i > 0 ? (["partner techniczny", "partner medyczny", "sponsor stadionu", "partner klubu", "dostawca"][i - 1] ?? "partner klubu") : "";
    const f = duza ? firmaDuza(k.id, i, epoka) : rolaC ? firmaRoli(rolaC, k.id, i, epoka) : firmaLokalna(k.id, i, epoka);
    const rola = i === 0 ? (p <= 4 ? "sponsor strategiczny" : "sponsor główny") : p <= 3 ? ["partner techniczny", "partner medyczny", "sponsor stadionu", "partner klubu", "dostawca"][i - 1] ?? "partner klubu" : "sponsor lokalny";
    sponsorzy.push({ nazwa: f.nazwa, branza: f.branza, kwota: zaokrPlan(sponsorzyKw * wagi[i] / sw), doSezonu: (epoka + 1) * dl - przes - 1, rola });
  }

  // — koszty —
  const fK = Math.pow(zamoznosc, 0.85);
  const ochrona = ochronaAI(widz, dom, p);
  const placeTeraz = we[3] * kolejek;
  const koszty: Pozycja<KodKosztu>[] = [{ kod: "pensje", nazwa: NAZWY_KOSZTOW.pensje(p), kwota: zaokrPlan(placeTeraz) }];
  KOD_KOSZTU.forEach((kod, i) => {
    let x = kTyp[i] * skalaNizej * fK * (0.9 + 0.2 * new Los("koszt", k.id, kod, s.sezon).f());
    if (kod === "obiekt" && wl === "samorzad") x *= 0.65;                          // obiekt gminny/MOSiR — symboliczna dzierżawa
    if (kod === "obiekt") x *= ogr(Math.pow((k.pojemnosc || 500) / Math.max(200, widzowiePoziomu(s, p) * 3), 0.2), 0.8, 1.3);
    // 2.1.24 (jeden mechanizm): plan obiektu nie schodzi poniżej budżetu murawy szczebla (murawa/dane.budzetMurawyPlanu —
    // ta sama kwota, którą klub gracza wydaje w module murawy: etatowy greenkeeper, pomocnicy, nawozy, woda). Murawa nie
    // tanieje ani na obiekcie gminnym, ani przy małych trybunach: wcześniej Siarka (gminny ×0,65) i Moravia (800 miejsc ×0,8)
    // miały w planie 93–120 tys. zł, a murawa w grze kosztowała je 165–185 tys. — gracz tracił do AI 5–6% budżetu.
    if (kod === "obiekt") x = Math.max(x, budzetMurawyPlanu(p, k.renoma));
    if (kod === "mlodziez") x *= 0.6 + 0.15 * (k.akademia ?? 2);
    if (kod === "sedziowie") x += ochrona;
    if (kod === "administracja") x += drobne * zamoznosc; // służby porządkowe i medyczne meczów u siebie (u gracza: moduł bezpieczeństwa)
    koszty.push({ kod, nazwa: NAZWY_KOSZTOW[kod](p), kwota: zaokrPlan(x) });
  });
  const kosztyPozaplacowe = koszty.slice(1).reduce((a, x) => a + x.kwota, 0);

  // — przychody (pozycje planu) —
  const sam = samorzadNazwa(gmina);
  const wlOsoba = osobaWlasciciela(k, s);
  const opisWlasciciela = wl === "inwestor" ? `właściciel: ${imieINazwisko(wlOsoba)} (${firmaDuza(k.id, "wlasciciel").branza})`
    : wl === "spolka" ? `spółka akcyjna (akcjonariusze: ${p <= 3 ? "inwestorzy prywatni i miasto" : "lokalni przedsiębiorcy"})`
    : wl === "samorzad" ? `${p <= 4 ? "spółka miejska" : "klub gminny"} — ${sam}`
    : "stowarzyszenie kultury fizycznej (zarząd społeczny)";
  const przychody: Pozycja<KodPrzychodu>[] = [
    { kod: "dotacja", ...nazwaDotacji(wl, p, sam), kwota: zaokrPlan(dotacja) },
    { kod: "sponsorzy", nazwa: `Sponsorzy (${sponsorzy.length} ${sponsorzy.length >= 2 && sponsorzy.length <= 4 ? "umowy" : "umów"})`, kwota: sponsorzy.reduce((a, x) => a + x.kwota, 0) },
    { kod: "wlasciciel", nazwa: wl === "inwestor" ? "Dopłaty właściciela" : wl === "spolka" ? "Dokapitalizowanie przez akcjonariuszy" : wl === "samorzad" ? "Dopłaty z budżetu gminy (właściciel)" : "Darowizny członków zarządu", kwota: zaokrPlan(wlasciciel), opis: `w razie potrzeby do ${zaokrPlan(limitDoplat).toLocaleString("pl-PL")} zł` },
    { kod: "bilety", nazwa: p <= 5 ? "Bilety i karnety" : "Bilety (cegiełki na mecz)", kwota: zaokrPlan(bilety) },
    { kod: "catering", nazwa: p <= 4 ? "Catering i loże w dniu meczu" : "Bufet / grill (dzierżawa)", kwota: zaokrPlan(catering) },
    { kod: "sklepik", nazwa: p <= 4 ? "Sklep klubowy i gadżety" : "Sklepik: szaliki i koszulki", kwota: zaokrPlan(sklepik) },
    ...(tv > 0 ? [{ kod: "tv" as const, nazwa: p === 1 ? "Prawa TV (podział Ekstraklasy SA)" : p <= 3 ? "Prawa TV i wpływy centralne (PZPN)" : "Transmisje i dotacja PZPN", kwota: zaokrPlan(tv) }] : []),
    { kod: "inne", nazwa: wl === "stowarzyszenie" ? "Składki członków, 1,5% podatku, zbiórki" : p <= 4 ? "Wynajem obiektu, obozy, szkółka" : "Opłaty szkółki, festyny, wynajem boiska", kwota: zaokrPlan(inne) },
    { kod: "nagrody", nazwa: "Nagrody i premie za wyniki", kwota: 0, opis: "wg miejsca w tabeli i pucharu" },
    { kod: "transfery", nazwa: "Saldo transferów", kwota: 0, opis: "poza planem — sprzedaże i ekwiwalenty" },
  ];

  const b: BudzetKlubu = {
    klubId: k.id, sezon: s.sezon, poziom: p, gmina, wlasciciel: wl, opisWlasciciela, zamoznosc: Math.round(zamoznosc * 100) / 100,
    przychody, koszty, sponsorzy,
    przychodyRazem: przychody.reduce((a, x) => a + x.kwota, 0),
    kosztyRazem: koszty.reduce((a, x) => a + x.kwota, 0),
    limitDoplat: zaokrPlan(limitDoplat), gotowosc: Math.round(gotowosc * 100) / 100,
    stale: { dotacja: przychody[0].kwota, sponsorzy: przychody[1].kwota, catering: przychody[4].kwota, sklepik: przychody[5].kwota, inne: przychody.find((x) => x.kod === "inne")!.kwota },
    kosztyPozaplacowe, biletyPlan: zaokrPlan(bilety), tvPlan: tv,
    partnerzyPozaUmowami: zaokrPlan(partnerzyPozaUmowami), ochrona: zaokrPlan(ochrona), drobne: zaokrPlan(drobne * zamoznosc),
  };
  pm.plany.set(klucz, b);
  return b;
}

/** Fundusz płac typowego klubu szczebla na sezon (do progów i korekt płac AI). */
export function placeTypowe(s: StanGry, k: Klub): number {
  return zPoziomu(KADRA_TYP, k.poziom) * zPoziomu(PENSJA_BAZA, k.poziom) * skalaGT(s, k.poziom, "pensje") * kolejekKlubu(s, k);
}
