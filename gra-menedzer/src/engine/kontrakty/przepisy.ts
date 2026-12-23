// Przepisy kontraktów i transferów zawodnika (2.0.2) — JEDNO miejsce dla obu trybów. W kodzie źródła i stan weryfikacji
// (PRZEPISY_KONTRAKTOW), w UI tylko treść zasad bez numerów przepisów (ZASADY_KONTRAKTOW, bezZrodel.ts).
//  • Długość: kontrakt najwyżej 5 lat; zawodnik niepełnoletni (do 18 lat) — najwyżej 3 lata (RSTP FIFA art. 18 ust. 2,
//    przepisy PZPN o statusie zawodników § 9). Reguła gry: kontrakt (zawodnik kontraktowy/zawodowiec) od 16 lat — tak jak
//    pierwszy kontrakt wychowanka akademii (akademia/umowy.ts). Przepisy o statusie dopuszczają kontrakt małoletniego od 15 lat.
//  • Amator: deklaracja gry amatora, bez wynagrodzenia (tylko zwrot wydatków) — bez pensji, premii i odstępnego.
//  • Okna: jedna definicja okien dla każdego szczebla (generatorRynku/okna.ts); wolny zawodnik — rejestracja także poza oknem.
//  • Ekwiwalent za wyszkolenie (uchwała PZPN V/88, E = L × W × M — sezon.ts: ekwiwalentPZPN), zgoda klubu amatora
//    (generatorRynku/amatorzy.ts), rekompensata FIFA i 5% wkładu solidarnościowego (rynekTransferowy/przepisy.ts),
//    art. 19 RSTP — transfer międzynarodowy małoletniego (przepisyPzpn/maloletni.ts), młodzieżowiec (swiat.ts).
import { wolnoRejestrowac } from "../nadzorFinansowy";
import { ligaKlubuZawodnika } from "../sezon";
import type { KontraktTyp, StanGry, Zawodnik } from "../types";
import { kontraktTyp } from "../swiat";
import { liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../swiat";
import { ekwiwalentPZPN } from "../sezon";
import { oknoSzczebla } from "../generatorRynku/okna";
import { rekompensataFIFA, wkladSolidarnosciowy } from "../rynekTransferowy/przepisy";
import { mozeWyjechac, type OcenaArt19 } from "../przepisyPzpn/maloletni";
import type { TypKontraktu, WarunkiOferty } from "./typy";

export const WIEK_KONTRAKTU = 16;
export const MAKS_LAT = 5;
export const MAKS_LAT_MALOLETNI = 3;
export const MAKS_LAT_MANDATU = 2;
export const NAZWA_TYPU: Record<TypKontraktu, string> = { amator: "amator (deklaracja gry)", kontraktowy: "zawodnik kontraktowy", zawodowy: "kontrakt zawodowy" };

const Z_SILNIKA: Record<KontraktTyp, TypKontraktu> = { amator: "amator", polprofesjonalny: "kontraktowy", zawodowy: "zawodowy" };
const DO_SILNIKA: Record<TypKontraktu, KontraktTyp> = { amator: "amator", kontraktowy: "polprofesjonalny", zawodowy: "zawodowy" };
export const typKontraktu = (z: Pick<Zawodnik, "kontraktTyp">): TypKontraktu => Z_SILNIKA[z.kontraktTyp] ?? "amator";
export const kontraktTypSilnika = (t: TypKontraktu): KontraktTyp => DO_SILNIKA[t];

/** Najdłuższa dopuszczalna umowa dla wieku. */
export const maksLat = (wiek: number) => (wiek < 18 ? MAKS_LAT_MALOLETNI : MAKS_LAT);

/** Rodzaj umowy, jaki klub danego szczebla proponuje zawodnikowi w danym wieku. */
export function typUmowyKlubu(poziom: number, wiek: number): TypKontraktu {
  if (wiek < WIEK_KONTRAKTU) return "amator";
  return Z_SILNIKA[kontraktTyp(poziom)];
}

/** Walidacja warunków umowy (oba tryby: propozycja menedżera i żądania zawodnika). null = zgodne z przepisami. */
export function walidujWarunki(wiek: number, typ: TypKontraktu, w: Pick<WarunkiOferty, "lata" | "pensja" | "klauzula" | "premia" | "bonusGol" | "bonusMecz" | "udzial">): string | null {
  if (!Number.isFinite(w.lata) || w.lata < 1 || w.lata > MAKS_LAT) return `Umowa: od 1 do ${MAKS_LAT} sezonów.`;
  if (wiek < 18 && w.lata > MAKS_LAT_MALOLETNI) return `Zawodnik niepełnoletni — umowa najwyżej na ${MAKS_LAT_MALOLETNI} lata.`;
  if (typ !== "amator" && wiek < WIEK_KONTRAKTU) return `Kontrakt najwcześniej w wieku ${WIEK_KONTRAKTU} lat — wcześniej tylko status amatora.`;
  if (typ === "amator" && ((w.pensja ?? 0) > 0 || (w.premia ?? 0) > 0 || (w.klauzula ?? 0) > 0)) return "Amator nie dostaje wynagrodzenia ani premii za podpis i nie ma klauzuli odstępnego — tylko zwrot kosztów.";
  if ((w.klauzula ?? 0) > 0 && typ !== "zawodowy") return "Klauzula odstępnego tylko w kontrakcie zawodowym.";
  if ([w.pensja, w.premia, w.bonusGol, w.bonusMecz, w.klauzula].some((x) => (x ?? 0) < 0)) return "Kwoty nie mogą być ujemne.";
  if ((w.udzial ?? 0) < 0 || (w.udzial ?? 0) > 20) return "Udział w następnym transferze: od 0 do 20%.";
  return null;
}

/** Okno transferowe szczebla klubu (dziś). */
export const oknoKlubu = (s: StanGry, klubId: string) => !!s.kluby[klubId] && !!oknoSzczebla(s, s.kluby[klubId].poziom);
/** Czy zawodnika można dziś zarejestrować w klubie: w oknie albo jako wolnego (bez klubu). */
export function moznaZarejestrowac(s: StanGry, z: Zawodnik, klubId: string): boolean {
  if (!wolnoRejestrowac(s, klubId, z)) return false; // 2.1.19: zakaz rejestracji klubu (nadzorFinansowy) — oferta czeka
  return !z.klubId || oknoKlubu(s, klubId);
}

/** Ekwiwalent za wyszkolenie należny przy zmianie klubu (zawodnik do 23 lat; klasy A–C — bez ekwiwalentu). */
export function ekwiwalentDla(s: StanGry, z: Zawodnik, klubId: string): number {
  const k = s.kluby[klubId]; if (!k || z.wiek > 23) return 0;
  return ekwiwalentPZPN(z.wiek, k.poziom, s.ligi[k.poziom - 1]?.nazwa ?? "", ligaKlubuZawodnika(s, z));
}

/** Udział klubu w szkoleniu (lata życia w klubie) i należna kwota. */
export interface UdzialSzkolenia { klub: string; klubId?: string; lata: [number, number][]; kwota: number }
/** Rozliczenie szkoleniowe transferu międzynarodowego (FIFA): rekompensata za wyszkolenie dla klubu sprzedającego
 *  (zawodnik do 23 lat, szkolony tam w wieku 12–21) i wkład solidarnościowy (5% kwoty: 0,25% za sezon w wieku 12–15,
 *  0,5% za sezon 16–23) dla pozostałych klubów, które szkoliły zawodnika. Lata wg ścieżki kariery (z.kariera). */
export function rozliczenieSzkoleniowe(s: StanGry, z: Zawodnik, kwota: number, katNabywcy: number, sprzedajacy: string): { rekompensata: UdzialSzkolenia[]; solidarnosc: UdzialSzkolenia[]; razemRek: number; razemSolid: number } {
  const wiekW = (sezon: number) => z.wiek - (s.sezon - sezon);
  const lataW = (nazwa: string): [number, number][] => (z.kariera ?? []).filter((w) => w.klub === nazwa && !w.wypozyczenie).map((w) => [wiekW(w.od), wiekW(w.do ?? s.sezon)]);
  const idKlubu = (n: string) => Object.values(s.kluby).find((x) => x.nazwa === n)?.id;
  const rekompensata: UdzialSzkolenia[] = [];
  if (z.wiek <= 23) {
    const lata: [number, number][] = z.wychowanek === sprzedajacy ? [[12, Math.min(21, z.wiek)]] : lataW(sprzedajacy);
    const kw = lata.reduce((a, [o, d]) => a + rekompensataFIFA(z.wiek, o, d, katNabywcy), 0);
    if (kw > 0) rekompensata.push({ klub: sprzedajacy, klubId: idKlubu(sprzedajacy), lata, kwota: kw });
  }
  const solidarnosc: UdzialSzkolenia[] = [];
  if (kwota > 0) {
    const kluby = new Set((z.kariera ?? []).map((w) => w.klub).filter((n) => n && n !== sprzedajacy));
    if (z.wychowanek && z.wychowanek !== sprzedajacy) kluby.add(z.wychowanek);
    for (const nazwa of kluby) {
      const lata: [number, number][] = nazwa === z.wychowanek && !lataW(nazwa).length ? [[12, 16]] : lataW(nazwa);
      const kw = lata.reduce((a, [o, d]) => a + wkladSolidarnosciowy(kwota, o, d), 0);
      if (kw > 0) solidarnosc.push({ klub: nazwa, klubId: idKlubu(nazwa), lata, kwota: kw });
    }
  }
  return { rekompensata, solidarnosc, razemRek: rekompensata.reduce((a, x) => a + x.kwota, 0), razemSolid: solidarnosc.reduce((a, x) => a + x.kwota, 0) };
}

/** Transfer międzynarodowy małoletniego (art. 19): czy wolno wyjechać do kraju `kraj`. */
export const transferZagranicznyMozliwy = (z: Zawodnik, kraj: string): OcenaArt19 => mozeWyjechac(z, kraj);

/** Czy zawodnik liczy się w klubie jako młodzieżowiec (i czy liga klubu w ogóle ma taki wymóg). */
export function mlodziezowiecWKlubie(s: StanGry, z: Zawodnik, klubId: string): { liczySie: boolean; wymog: number } {
  const k = s.kluby[klubId]; if (!k) return { liczySie: false, wymog: 0 };
  const wymog = wymogMlodziezowca(k.poziom, s.sciezka, s.ligi[k.poziom - 1]?.nazwa ?? "");
  return { liczySie: wymog > 0 && liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka), wymog };
}

/** Zasady w grze (UI) — bez numerów przepisów i źródeł. */
export const ZASADY_KONTRAKTOW = [
  "Amator gra na deklaracji gry: bez pensji i premii, tylko zwrot kosztów. Zmiana klubu w trakcie deklaracji — za zgodą klubu.",
  `Kontrakt (zawodnik kontraktowy albo zawodowiec) możesz podpisać od ${WIEK_KONTRAKTU} lat. Najdłużej na ${MAKS_LAT} lat, a przed 18. urodzinami — na ${MAKS_LAT_MALOLETNI} lata. Przed 18. rokiem życia podpisują też rodzice.`,
  "Transfer i wypożyczenie dochodzą do skutku tylko w oknie transferowym szczebla nowego klubu. Zawodnik bez klubu może podpisać umowę w każdej chwili.",
  "Klub, który bierze zawodnika do 23 lat, płaci poprzedniemu klubowi ekwiwalent za wyszkolenie (w klasach A–C nie płaci).",
  "Przy transferze za granicę klub szkolący dostaje rekompensatę za wyszkolenie, a kluby, które szkoliły zawodnika od 12. roku życia, dzielą 5% kwoty (wkład solidarnościowy).",
  "Niepełnoletni może wyjechać do klubu zagranicznego tylko w wyjątkowych sytuacjach (np. od 16 lat w Unii Europejskiej, z zapewnioną nauką).",
  "Odstępne wpisane w kontrakt: klub, który je zapłaci, może rozmawiać z zawodnikiem bez zgody obecnego klubu.",
  "Agent z licencją reprezentuje Cię najwyżej przez 2 lata (potem nowa umowa). Agent bez licencji działa tylko w okolicy, a kluby szczebla centralnego z nim nie rozmawiają.",
  "Zaległości w pensjach możesz zgłosić do izby rozstrzygającej spory. Przy zaległościach dłuższych niż 2 miesiące możesz też rozwiązać kontrakt z winy klubu.",
];

/** Przepisy z podstawą i stanem weryfikacji (kod i dokumentacja — nie do UI). */
export const PRZEPISY_KONTRAKTOW: { id: string; tresc: string; zrodlo: string; zweryfikowany: boolean }[] = [
  { id: "dlugosc", tresc: "Kontrakt maks. 5 lat; niepełnoletni maks. 3 lata.", zrodlo: "RSTP FIFA art. 18 ust. 2; przepisy PZPN o statusie zawodników § 9 (wersja ŚlZPN 34/24/Z)", zweryfikowany: true },
  { id: "wiek-kontraktu", tresc: "Kontrakt od 16 lat (reguła gry; przepisy o statusie dopuszczają kontrakt małoletniego od 15 lat za zgodą rodziców).", zrodlo: "§ 7 ust. 2 przepisów o statusie — 15 lat; 16 lat to decyzja projektowa łatki 2.0.2 i akademii", zweryfikowany: false },
  { id: "mandat", tresc: "Umowa o reprezentację najwyżej 2 lata, bez automatycznego przedłużenia.", zrodlo: "FIFA Football Agent Regulations (2023), umowa reprezentacyjna — potwierdzone w krajowych wdrożeniach FFAR", zweryfikowany: true },
  { id: "mandat-maloletni", tresc: "Agent może związać się z małoletnim najwcześniej pół roku przed wiekiem pierwszego kontraktu, za zgodą rodziców; bez prowizji za małoletniego bez umowy zawodowej.", zrodlo: "FFAR — zasady dot. małoletnich (NIEZWERYFIKOWANE w tej łatce)", zweryfikowany: false },
  { id: "ekwiwalent", tresc: "Ekwiwalent za wyszkolenie do 23 lat, E = L × W × M.", zrodlo: "uchwała Zarządu PZPN V/88 z 23.05.2018 (t.j. 2021)", zweryfikowany: true },
  { id: "solidarnosc", tresc: "Wkład solidarnościowy 5% kwoty transferu międzynarodowego.", zrodlo: "RSTP FIFA zał. 5", zweryfikowany: true },
  { id: "art19", tresc: "Transfer międzynarodowy małoletniego — zakaz z wyjątkami.", zrodlo: "RSTP FIFA art. 19 (przepisyPzpn/maloletni.ts)", zweryfikowany: true },
  { id: "izba", tresc: "Spory kontraktowe rozstrzyga izba PZPN; zaległości > 2 mies. — rozwiązanie z winy klubu.", zrodlo: "RSTP FIFA art. 14bis; regulamin Izby ds. Rozwiązywania Sporów Sportowych PZPN — terminy i opłaty w grze orientacyjne (NIEZWERYFIKOWANE)", zweryfikowany: false },
];
