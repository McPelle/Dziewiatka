// Żywy świat między sezonami i w trakcie sezonu (#78, łatka 1.8) — kadry klubów AI w zgodzie z przepisami PZPN/ZPN przez
// cały cykl: okna transferowe liczone dla szczebla KAŻDEGO klubu (nie wg ligi gracza), porządki kadr na przełomie sezonów
// (powroty z wypożyczeń, wygasłe kontrakty, emerytury), bramkarze i minimum kadry, młodzieżowcy z własnej akademii.
//
// Przepisy (źródła tylko w komentarzu, nigdy w UI):
//  • okna: uchwała Zarządu PZPN VIII/124 (status zawodników) — ligi zawodowe 1 VII–8 IX i 1–25 II, amatorskie
//    1 VII–30 IX i 1 II–ok. 10 IV (generatorRynku/okna); zawodnik niezrzeszony (wolny) może być potwierdzony poza oknem
//    (RSTP FIFA art. 6.1 — kontrakt wygasł przed końcem okna), także wychowanek wchodzący z juniorów do seniorów klubu;
//  • młodzieżowiec: uchwała PZPN VI/78 art. 5 ust. 4 (1. Liga 1, 2. i 3. Liga 2) i regulaminy ZPN (IV liga i niżej) —
//    klub musi mieć w kadrze zapas ponad wymóg (kontuzje, kartki), inaczej grozi walkower;
//  • limity kadr: kadryLimity/przepisy (Ekstraklasa — lista A/B; niżej granica gry).
// Moduł nie importuje sezon.ts (bez cykli) — funkcje z sezon.ts przychodzą parametrem.
import { szlifStyluAkademii } from "../aiKlubu/stylKlubu";
import { liczySieJakoMlodziezowiec, nadajNumerNowemu, nowyZawodnik, pensjaDla, kontraktTyp, koniecUmowy, dlugoscKontraktu, przejscieDoKlubu, wymogMlodziezowca } from "../swiat";
import { oknoSzczebla } from "../generatorRynku/okna";
import { liczySieDoLimituUE, limitSpozaUE } from "../mecz";
import { dopelnijRezerwyAI, porzadkujKadreAI } from "../kadryLimity/ai";
import { przepisyKadry } from "../kadryLimity/przepisy";
import { zapiszTransfer } from "../rejestrTransferow";
import { kadraProtokolu } from "../zmiany"; // 2.1.22
import { zespolyKlubu } from "../rezerwy";
import type { Klub, Pozycja, StanGry, Zawodnik } from "../types";

/** Minimum kadry klubu AI w sezonie (11 + 5 rezerwowych; to samo co sezon.ts MIN_KADRA_AI). */
const MIN_KADRY = 16;
const aktywny = (k?: Klub) => !!k && !k.pozaLiga && !k.pozaPiramida && !k.wycofany;

/** Czy klub może dziś rejestrować zawodników z innych klubów (okno jego szczebla). */
export const oknoKlubu = (s: StanGry, k: Klub): boolean => !!oknoSzczebla(s, k.poziom);
/** Czy dziś otwarte jest jakiekolwiek okno (amatorskie jest najszersze: obejmuje zawodowe). */
export const oknoKtoregokolwiek = (s: StanGry): boolean => !!oknoSzczebla(s, 99);

const bramkarze = (s: StanGry, k: Klub) => k.zawodnicy.filter((id) => s.zawodnicy[id]?.poz === "BR").length;
/** Klub bez dwóch bramkarzy albo poniżej minimum kadry. */
// 2.1.22: minimum = co najmniej pełny protokół szczebla (11 + rezerwowi z przepisu PZPN/ZPN — zmiany.ts: kadraProtokolu);
// dotąd stałe 16 — kluby III ligi (ławka 9) miały 18 zawodników i ławkę 7 (audyt danych rzeczywistych, sesja 2)
const minimumKadry = (s: StanGry, k: Klub): number => Math.max(MIN_KADRY, kadraProtokolu(s, k.poziom));
export const brakiKadry = (s: StanGry, k: Klub): boolean => k.zawodnicy.length < Math.max(MIN_KADRY, kadraProtokolu(s, k.poziom)) || bramkarze(s, k) < 2;
/** B7 (2.1.23): braki kadry — drużynę rezerw najpierw dopełnia pierwszy zespół (młodzi, kadryLimity/ai → dopelnijRezerwyAI),
 *  resztę (i każdy pierwszy zespół) — dobór klubu (sezon.ts → uzupelnijKadreAI: wolny na miarę ligi, rezerwy bez „klasy ponad
 *  ligę”, potem zawodnik z miejscowej drużyny). Dotąd rezerwy w trakcie sezonu pomijano: kadra 14 przez cały sezon. */
function dopelnijBraki(s: StanGry, k: Klub, uzupelnij: (s: StanGry, k: Klub) => void, partii: number): boolean {
  if (!brakiKadry(s, k)) return false;
  if (k.rezerwaDla) dopelnijRezerwyAI(s, k, (x) => minimumKadry(s, x));
  for (let i = 0; i < partii && brakiKadry(s, k); i++) uzupelnij(s, k);
  return true;
}

/** Ilu młodzieżowców klub powinien mieć w kadrze: wymóg szczebla + 1 zapasowy (0, gdy wymogu nie ma). */
export function potrzebaMlodziezowcow(s: StanGry, k: Klub): number {
  const w = wymogMlodziezowca(k.poziom, s.sciezka, s.ligi[k.poziom - 1]?.nazwa ?? "");
  return w > 0 ? w + 1 : 0;
}

/** Wychowanek z juniorów klubu (16–18 lat) wchodzi do kadry seniorów jako młodzieżowiec — bez okna (ten sam klub). */
function wychowanekDoKadry(s: StanGry, k: Klub, tylkoZPola = false): boolean {
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
  const naPoz = (p: Pozycja) => kadra.filter((z) => z.poz === p).length;
  const poz: Pozycja = naPoz("BR") < 2 && !tylkoZPola ? "BR" : (["OBR", "POM", "NAP", "POM", "OBR"] as Pozycja[]).sort((a, b) => naPoz(a) / { BR: 2, OBR: 7, POM: 7, NAP: 4 }[a] - naPoz(b) / { BR: 2, OBR: 7, POM: 7, NAP: 4 }[b])[0];
  for (let proba = 0; proba < 4; proba++) {
    const m = nowyZawodnik(s, k.poziom, poz, { mlody: true });
    if (!liczySieJakoMlodziezowiec(m, k.poziom, s.sciezka) || (m.kraj && m.kraj !== "Polska")) { delete s.zawodnicy[m.id]; continue; } // wychowanek z polskim obywatelstwem: młodzieżowiec i lista B Ekstraklasy
    m.klubId = k.id; m.wychowanek = k.nazwa; m.szkolonyPZPN = true; k.zawodnicy.push(m.id); szlifStyluAkademii(s, k, m); // 2.1.22 P40
    m.pensja = pensjaDla(m.umiej, k.poziom, s); m.kontraktTyp = kontraktTyp(k.poziom);
    m.kontraktDo = koniecUmowy(s, dlugoscKontraktu(k.poziom, true, m.wiek), m.wiek);
    przejscieDoKlubu(s, m, k.nazwa); zapiszTransfer(s, m, undefined, k.nazwa, "akademia"); nadajNumerNowemu(s, k, m);
    return true;
  }
  return false;
}

/** Uzupełnia młodzieżowców do wymogu szczebla + 1 (najpierw miejsce w limicie kadry). */
export function dobierzMlodziezowcow(s: StanGry, k: Klub): number {
  const potrzeba = potrzebaMlodziezowcow(s, k);
  if (!potrzeba) return 0;
  const limit = przepisyKadry(s, k.poziom).limit;
  let ile = k.zawodnicy.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], k.poziom, s.sciezka)).length;
  let dodani = 0;
  // kadra pełna, a brakuje młodzieżowca: najpierw miejsce (porządki chronią młodzieżowców, bramkarzy i minimum pozycji)
  if (ile < potrzeba && k.zawodnicy.length >= limit) porzadkujKadreAI(s, k, limit - Math.min(2, potrzeba - ile), oknoKlubu(s, k));
  while (ile < potrzeba && k.zawodnicy.length < limit && dodani < 3) {
    if (!wychowanekDoKadry(s, k)) break;
    ile++; dodani++;
  }
  return dodani;
}

/** Zawodnik pozyskany przez klub w tym sezonie (transfer, wypożyczenie) — klub AI nie odsprzedaje go w tym samym sezonie
 *  (RSTP FIFA art. 5.3: najwyżej 3 kluby w sezonie, gra najwyżej w 2; w praktyce klub nie kupuje, żeby od razu sprzedać). */
export function pozyskanyWTymSezonie(s: StanGry, z: Zawodnik): boolean {
  const k = z.kariera; const ost = k?.[k.length - 1];
  return !!ost && k!.length > 1 && ost.od === s.sezon && ost.klub === s.kluby[z.klubId ?? ""]?.nazwa;
}

/** Limit spoza UE na boisku (1.–3. Liga 2, ZPN wg regulaminu; Ukraińcy nie liczeni na żadnym szczeblu): klub musi mieć tylu
 *  zawodników z pola z UE, żeby wystawić przepisową jedenastkę mimo urazów i kartek — 10 − limit + 2 zapasu.
 *  Brakuje → wychowanek z polskim obywatelstwem z akademii (najpierw miejsce w limicie kadry). */
export function dobierzZUe(s: StanGry, k: Klub): number {
  const lim = limitSpozaUE(k.poziom, s.sciezka, s.ligi[k.poziom - 1]?.nazwa ?? "");
  if (lim == null || lim >= 10) return 0;
  const potrzeba = 10 - lim + 2;
  const zUe = () => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR" && !liczySieDoLimituUE(z, k.poziom)).length;
  let ile = zUe();
  if (ile >= potrzeba) return 0;
  const limit = przepisyKadry(s, k.poziom).limit;
  if (k.zawodnicy.length >= limit) porzadkujKadreAI(s, k, limit - Math.min(2, potrzeba - ile), oknoKlubu(s, k));
  let dodani = 0;
  while (ile < potrzeba && k.zawodnicy.length < limit && dodani < 3) {
    if (!wychowanekDoKadry(s, k, true)) break;
    ile = zUe(); dodani++;
  }
  return dodani;
}

/** Tygodniowa kontrola kadry klubu AI (hak: sezon.ts → tydzien): minimum, bramkarze, młodzieżowcy. */
export function kadraTygodniaAI(s: StanGry, k: Klub, uzupelnij: (s: StanGry, k: Klub) => void): void {
  // zespoły gracza — decyzje gracza; 2.1.12: w karierze zawodnika klub zawodnika prowadzi trener AI — kadra jak w każdym klubie AI
  if (!s.karieraZawodnika && (k.id === s.mojKlub || (k.rezerwaDla && k.rezerwaDla === s.mojKlub))) return;
  // Ekstraklasa: lista A bywa pełna — wolny bramkarz spoza listy byłby od razu skreślany (porządki kadr) i znów podpisywany;
  // brakującego bramkarza daje więc akademia (młodzieżowiec z polskim obywatelstwem idzie na listę B)
  if (!k.rezerwaDla && przepisyKadry(s, k.poziom).listaA && bramkarze(s, k) < 2) wychowanekDoKadry(s, k);
  dopelnijBraki(s, k, uzupelnij, 1); // B7: rezerwy — najpierw z pierwszego zespołu, potem dobór (jak każdy klub AI)
  dobierzMlodziezowcow(s, k); // rezerwy też muszą spełnić wymóg młodzieżowca swojej ligi
  dobierzZUe(s, k); // limit spoza UE na boisku musi dać się spełnić
}

export interface WynikPrzelomu { odchudzone: number; uzupelnione: number; mlodziezowcy: number }

/** Przełom sezonów (hak: sezon.ts → nowySezonWlasciwy, po powrotach z wypożyczeń i wygasłych kontraktach): kadry AI
 *  w limicie szczebla (lato — okno otwarte: wypożyczenia, sprzedaż, rezerwy, rozwiązania), z minimum i 2 bramkarzami,
 *  z młodzieżowcami na nowy sezon (wychowankowie wchodzą do kadr). */
export function przelomKadrAI(s: StanGry, uzupelnij: (s: StanGry, k: Klub) => void): WynikPrzelomu {
  const w: WynikPrzelomu = { odchudzone: 0, uzupelnione: 0, mlodziezowcy: 0 };
  // zespoły prowadzone przez gracza: jego klub i jego rezerwy — gdy gracz prowadzi rezerwy (np. Śląsk II), pierwszy
  // zespół jest klubem AI i też musi zmieścić się w limicie kadry
  const moje = new Set(zespolyKlubu(s, s.mojKlub).filter((x) => x.id === s.mojKlub || x.rezerwaDla === s.mojKlub).map((x) => x.id));
  const wLigach = new Set(s.ligi.flatMap((l) => l.kluby));
  const kluby = Object.values(s.kluby).filter((k) => aktywny(k) && k.id !== s.mojKlub && !moje.has(k.id) && wLigach.has(k.id));
  // 1) braki: minimum kadry, 2 bramkarzy, młodzieżowcy — po lecie kadra bywa bardzo wąska (wygasłe kontrakty, odejścia
  //    po spadku, wycofani do wolnych), więc uzupełnienie partiami (sezon.ts dobiera do 6 naraz: wolni, potem nabór niżej)
  // 2.1.28: kariera zawodnika — klub postaci prowadzi trener AI, więc braki uzupełnia się tak samo (jak kadraTygodniaAI); bez tego zaczynał
  // sezon z 15 zawodnikami. Tylko dobór: odchudzanie niżej omija ten klub, żeby nie ruszyć postaci gracza.
  const doBrakow = s.karieraZawodnika ? [...kluby, ...Object.values(s.kluby).filter((k) => aktywny(k) && moje.has(k.id) && wLigach.has(k.id))] : kluby;
  for (const k of doBrakow) {
    if (przepisyKadry(s, k.poziom).listaA && bramkarze(s, k) < 2) wychowanekDoKadry(s, k);
    if (dopelnijBraki(s, k, uzupelnij, 4)) w.uzupelnione++;
    w.mlodziezowcy += dobierzMlodziezowcow(s, k);
    dobierzZUe(s, k);
  }
  // 2) nadmiar ponad limit szczebla (powroty z wypożyczeń, nabór) — dopiero gdy wszyscy uzupełnili braki, bo sprzedaż
  //    i wypożyczenie trafiają do klubów z wolnym miejscem
  for (const k of kluby) {
    const limit = przepisyKadry(s, k.poziom).limit;
    if (k.zawodnicy.length <= limit) continue;
    for (let i = 0; i < 3 && k.zawodnicy.length > limit; i++) if (!porzadkujKadreAI(s, k, limit, true).length) break;
    w.odchudzone++;
  }
  return w;
}
