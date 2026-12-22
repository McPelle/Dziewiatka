// Rozliczenie finansów w trakcie sezonu (co kolejkę) i na przełomie sezonów (długi, ratunek, kary PZPN).
//
// Klub AI: co kolejkę wpływy pozameczowe z planu (dotacja, sponsorzy, catering/bufet, sklepik, inne) + prawa TV, koszty
// pozapłacowe z planu i pensje BIEŻĄCEJ kadry. Właściciel/samorząd pokrywa bieżącą lukę do swojego limitu (z różną
// gotowością) — klub z drogą kadrą, którego właściciel nie udźwignie, wpada w długi. Gdy kasa rośnie ponad roczny budżet,
// nadwyżka idzie w infrastrukturę i spłatę pożyczek właścicielskich (kasa nie rośnie w nieskończoność).
// Klub gracza: z planu bierze dotację, stałych partnerów (umowy wieloletnie, poza negocjowanymi umowami sponsorskimi) i dopłatę
// właściciela zatwierdzoną NA START sezonu — resztę (bilety, bufet, sklep, sztab, koszty dnia meczowego) liczą istniejące
// systemy gry.
import { przelomFinansowania } from "../finanseRealia/finansowanie";
import { rozliczDotacje } from "../finanseRealia/dotacje";
import type { Klub, StanGry } from "../types";
import { pensjaDla } from "../swiat";
import { klubMatki } from "../rezerwyKlubu/matka";
import { haszDna } from "../dna";
import { budzetKlubu, kolejekKlubu, placeKlubu, placeTypowe, placeWyplacane, zaokrPlan } from "./budzet";
import { narzutGracza } from "./rownowaga";
import { KADRA_MECZOWA_PREMII, PREMIA_ZWYCIESTWA_AMATOROW, klasaAmatorska } from "./stawki";
import type { KodKosztu, StanEkonomii } from "./typy";
import { ksieguj, wplac } from "../ksiegaFinansow/ksiega";
import type { KategoriaKsiegi } from "../ksiegaFinansow/typy";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const wiad = (s: StanGry, tekst: string) => { s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst } as StanGry["wiadomosci"][number]); };
export const stanEkonomii = (s: StanGry): StanEkonomii => (s.ekonomia ??= { wersja: 1 });

/** Jedna kolejka klubu AI: wpływy, koszty, pensje i dopłaty właściciela. `tv` = roczne prawa TV klubu. `bezMeczu` — kolejka
 *  dogrywana w tle bez meczu ligi gracza (wpływy z biletów szacowane z planu, bo mecz nie liczy bramki). */
export function rozliczKolejkeAI(s: StanGry, k: Klub, kolejek: number, tv: number, bezMeczu = false): void {
  const b = budzetKlubu(s, k);
  const n = Math.max(1, kolejek);
  const st = b.stale;
  const wplywy = (st.dotacja + st.sponsorzy + st.catering + st.sklepik + st.inne + tv) / n + (bezMeczu ? b.biletyPlan / n : 0);
  const place = placeWyplacane(s, k); // łatka 1.3: amatorzy (szczebel 6+) — diety za mecz, jak u gracza
  let koszty = b.kosztyPozaplacowe / n;
  // luka bieżąca (z oczekiwanymi biletami) — pokrywa właściciel/samorząd do limitu, z jego gotowością
  const luka = place + koszty - wplywy - (bezMeczu ? 0 : b.biletyPlan / n);
  const budzet = Math.max(1, b.przychodyRazem);
  const plan = (b.przychody.find((x) => x.kod === "wlasciciel")?.kwota ?? 0) / n; // dopłata zapisana w budżecie — płacona w całości
  let doplata = Math.min(Math.max(0, luka), plan) + Math.max(0, luka - plan) * b.gotowosc; // ponad plan — wg gotowości właściciela
  if (k.kasa < 0) doplata += Math.min(-k.kasa * 0.05, budzet * 0.01) * b.gotowosc; // spłata zaległości (raty od właściciela)
  if (k.kasa > budzet * 0.6) doplata = 0; else if (k.kasa > budzet * 0.3) doplata *= 0.4; // gruba poduszka — właściciel nie dokłada
  doplata = Math.min(doplata, b.limitDoplat / n);
  if (k.kasa > budzet) koszty += (k.kasa - budzet) * 0.03; // nadwyżka: inwestycje w obiekt, spłata pożyczek właścicielskich
  // Audyt 2026 — hamulec akumulacji: kluby w Polsce nie trzymają na kontach połowy rocznego budżetu (sprawozdania finansowe
  // spółek Ekstraklasy w KRS: środki pieniężne na koniec roku zwykle kilka–kilkanaście % przychodów; w klubach amatorskich
  // niewykorzystaną dotację gminy trzeba zwrócić — ustawa o finansach publicznych, art. 251). Ponad ćwierć budżetu kasa
  // idzie w premie, obiekt i młodzież (~3% nadwyżki na kolejkę ≈ 2/3 nadwyżki w sezonie; równowaga ok. 30% budżetu).
  if (k.kasa > budzet * 0.25) koszty += (k.kasa - budzet * 0.25) * 0.03;
  k.kasa += wplywy + doplata - koszty - place;
  // księga finansów (kluby ligi gracza): te same kategorie, co u gracza — porównanie gracz–AI
  if (s.ksiega?.kluby[k.id]) {
    const tvK = tv / n, bilK = bezMeczu ? b.biletyPlan / n : 0;
    ksieguj(s, k.id, st.dotacja / n, "dotacje"); ksieguj(s, k.id, st.sponsorzy / n, "sponsorzy");
    ksieguj(s, k.id, st.catering / n, "dzienMeczowy"); ksieguj(s, k.id, st.sklepik / n, "sklep");
    ksieguj(s, k.id, st.inne / n, "inne"); ksieguj(s, k.id, tvK, "tv"); ksieguj(s, k.id, bilK, "bilety");
    ksieguj(s, k.id, doplata, "wlasciciel"); ksieguj(s, k.id, -place, "pensje");
    let plan = 0;
    for (const x of b.koszty) {
      if (x.kod === "pensje") continue;
      const kw = x.kwota / n; plan += kw;
      ksieguj(s, k.id, -kw, KAT_KOSZTU[x.kod]);
    }
    ksieguj(s, k.id, -(koszty - plan), "inwestycje"); // nadwyżka ponad bufor: obiekt, młodzież, spłata pożyczek
  }
}
const KAT_KOSZTU: Record<KodKosztu, KategoriaKsiegi> = { pensje: "pensje", sztab: "sztab", obiekt: "obiekt", sedziowie: "kosztyMeczowe", wyjazdy: "wyjazdy", licencja: "administracja", mlodziez: "akademia", administracja: "administracja" };

/** Wartość oczekiwana (zł/sezon) lokalnych partnerów z wydarzeń realiów gracza (region.ts #2, realia.ts sponsor tytularny). */
export function lokalniPartnerzyRealiow(poziom: number, klasaAC: boolean): number {
  if (poziom < 5) return 0;
  const lokalny = 0.7 * (poziom <= 5 ? 8000 : poziom === 6 ? 4000 : 1500);
  return Math.round(lokalny + (klasaAC ? 0.3 * 2750 : 0));
}
/** Plan klubu gracza zatwierdzony na sezon (dopłata właściciela stała w sezonie — gracz zarządza w jej granicach). */
export function planGracza(s: StanGry, informuj = false): NonNullable<StanEkonomii["gracz"]> {
  const e = stanEkonomii(s); const k = s.kluby[s.mojKlub];
  if (!(e.gracz && e.gracz.sezon === s.sezon && e.gracz.klubId === s.mojKlub)) e.gracz = ulozPlanGracza(s);
  if (informuj && !e.gracz.ogloszony) {
    e.gracz.ogloszony = true;
    const matka = klubMatki(s, k);
    if (matka) { wiad(s, `🏛 Budżet sekcji rezerw na sezon: ${matka.nazwa} przydziela ${zl(e.gracz.doplata)} (pensje, wyjazdy, sprzęt). Rezerwy nie mają własnych sponsorów, dotacji ani sklepu — to część klubu macierzystego.`); return e.gracz; }
    const w = budzetKlubu(s, k).wlasciciel;
    const kto = w === "inwestor" ? "właściciel" : w === "spolka" ? "akcjonariusze" : w === "samorzad" ? "gmina (właściciel)" : "zarząd stowarzyszenia";
    wiad(s, `🏛 Budżet na sezon zatwierdzony: dotacja ${zl(e.gracz.dotacja)}, stali partnerzy ${zl(e.gracz.partnerzy)}, ${kto} — ${zl(e.gracz.doplata)}. Pensje i transfery planuj w tych granicach (Finanse → Struktura budżetu).`);
  }
  return e.gracz;
}

/** Sekcja rezerw: przydział z klubu macierzystego najwyżej taką częścią jego rocznych przychodów. */
const UDZIAL_SEKCJI = 0.3;

function ulozPlanGracza(s: StanGry): NonNullable<StanEkonomii["gracz"]> {
  const k = s.kluby[s.mojKlub];
  const b = budzetKlubu(s, k);
  const kolejek = kolejekKlubu(s, k);
  const sztab = Object.values(k.sztab ?? {}).reduce((a, x) => a + ((x as { pensja?: number } | undefined)?.pensja ?? 0), 0) * kolejek;
  const umowy = (s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon).reduce((a, x) => a + x.wartosc, 0);
  // równowaga gracz–AI (rownowaga.ts): z planu tylko partnerzy spoza systemu umów (umowy sponsorskie gracza są w skali puli AI)
  // łatka 1.6: lokalnych partnerów spoza umów gracz dostaje też jako wydarzenia realiów (region.ts: lokalny sponsor z branży
  //   regionu, 70%; realia.ts: sponsor tytularny drużyny w klasach A–C, 30%) — w planie AI to ta sama pula sponsorów, więc plan
  //   gracza pomniejszamy o ich wartość oczekiwaną (wcześniej klasa A: +2 tys. zł sponsorów ponad AI przy budżecie ~45 tys.)
  const partnerzy = Math.round(Math.max(0, (b.partnerzyPozaUmowami ?? 0) - lokalniPartnerzyRealiow(k.poziom, !!klasaAmatorska(s.ligi[k.poziom - 1]?.nazwa))));
  // potrzeby: płace + sztab + koszty pozapłacowe (narzut planu + systemy gry); źródła: plan + umowy
  const potrzeby = placeWyplacane(s, k) * kolejek + sztab + b.kosztyPozaplacowe;
  const zrodla = b.stale.dotacja + partnerzy + umowy + b.tvPlan + b.biletyPlan + b.stale.catering + b.stale.sklepik + b.stale.inne;
  // drużyna rezerw = sekcja klubu: bez dotacji gminy i własnych partnerów — budżet przydziela klub macierzysty (rezerwyKlubu)
  //   — najwyżej UDZIAL_SEKCJI budżetu klubu-matki (rezerwy klubu z klasy A nie kosztują tyle, co pierwszy zespół)
  const matka = klubMatki(s, k);
  if (matka) return { sezon: s.sezon, klubId: s.mojKlub, doplata: Math.max(0, zaokrPlan(Math.min(potrzeby - (b.tvPlan + b.biletyPlan + b.stale.catering), budzetKlubu(s, matka).przychodyRazem * UDZIAL_SEKCJI))), dotacja: 0, partnerzy: 0 };
  // równowaga gracz–AI: ta sama reguła dopłaty, co u klubu AI (rozliczKolejkeAI) — luka do planu w całości, ponad plan wg
  // gotowości właściciela, gruba poduszka w kasie = brak dopłat; zaufanie zarządu tylko ±10%
  const zaufanie = 0.9 + 0.2 * Math.max(0, Math.min(100, s.zarzad ?? 50)) / 100;
  const planowana = b.przychody.find((x) => x.kod === "wlasciciel")?.kwota ?? 0;
  const luka = Math.max(0, potrzeby - zrodla);
  let dop = Math.min(luka, planowana) + Math.max(0, luka - planowana) * b.gotowosc;
  const budzet = Math.max(1, b.przychodyRazem);
  if (k.kasa > budzet * 0.6) dop = 0; else if (k.kasa > budzet * 0.3) dop *= 0.4;
  const doplata = zaokrPlan(Math.min(b.limitDoplat, dop * zaufanie));
  return { sezon: s.sezon, klubId: s.mojKlub, doplata: Math.max(0, doplata), dotacja: b.stale.dotacja, partnerzy };
}

/** Roczne stałe wpływy klubu gracza z planu (dotacja + stali partnerzy + dopłata właściciela) — bez TV, biletów i umów sponsorskich. */
export function wplywyStaleGracza(s: StanGry): number {
  const g = planGracza(s);
  return g.dotacja + g.partnerzy + g.doplata;
}

/** Jedna kolejka klubu gracza: wpływy z planu + prawa TV (pensje, sztab i resztę liczy sezon.ts). */
export function wplywyKolejkiGracza(s: StanGry, kolejek: number, tv: number): number {
  planGracza(s, true); // pierwsza kolejka sezonu: zatwierdzenie budżetu (komunikat dla gracza)
  return (wplywyStaleGracza(s) + tv) / Math.max(1, kolejek);
}

/** Jedna kolejka klubu gracza z księgowaniem kategorii (dotacja, stali partnerzy, dopłata właściciela, prawa TV). */
export function wplywyKolejkiGraczaKsiega(s: StanGry, kolejek: number, tv: number): void {
  planGracza(s, true);
  const g = planGracza(s); const n = Math.max(1, kolejek); const id = s.mojKlub;
  wplac(s, id, g.dotacja / n, "dotacje"); wplac(s, id, g.partnerzy / n, "sponsorzy");
  wplac(s, id, g.doplata / n, "wlasciciel"); wplac(s, id, tv / n, "tv");
  // narzut kosztów stałych z planu — to, czego gra nie liczy osobnymi systemami (biuro, licencja, akademia, obiekt, podróże…)
  const b = budzetKlubu(s, s.kluby[id]);
  for (const x of b.koszty) {
    const plan = x.kod === "sedziowie" ? Math.max(0, x.kwota - (b.ochrona ?? 0)) : x.kod === "administracja" ? Math.max(0, x.kwota - (b.drobne ?? 0)) : x.kwota;
    const nz = narzutGracza(x.kod, plan, b.poziom);
    if (nz > 0) wplac(s, id, -nz / n, KAT_KOSZTU[x.kod]);
  }
}
/** Narzut kosztów stałych gracza na sezon (do UI i bilansu kolejki). */
export function narzutSezonuGracza(s: StanGry): number {
  const b = budzetKlubu(s, s.kluby[s.mojKlub]);
  return b.koszty.reduce((a, x) => a + narzutGracza(x.kod, x.kod === "sedziowie" ? Math.max(0, x.kwota - (b.ochrona ?? 0)) : x.kod === "administracja" ? Math.max(0, x.kwota - (b.drobne ?? 0)) : x.kwota, b.poziom), 0);
}

/** Próg zadłużenia, od którego PZPN/ZPN karze punktami: 3 pkt (< −20% rocznego budżetu), 6 (< −40%), 9 (< −70%). */
export function karaZaDlug(s: StanGry, k: Klub): number {
  if (k.kasa >= 0) return 0;
  const budzet = Math.max(1000, budzetKlubu(s, k).przychodyRazem);
  const d = -k.kasa / budzet;
  return d > 0.7 ? 9 : d > 0.4 ? 6 : d > 0.2 ? 3 : 0;
}

/** Przełom sezonów (przed karami PZPN): klauzule spadkowe w kontraktach AI i ratowanie zadłużonych klubów AI —
 *  gmina oddłuża klub, właściciel umarza pożyczki, nowy sponsor, sprzedaż zawodników. Zwraca liczbę uratowanych. */
export function przelomSezonuFinanse(s: StanGry): number {
  przelomRealiow(s); // 2.1.19 (P88, P91): rozliczenie dotacji gminy, kapitał własny netto do licencji, pożyczki — każdy klub
  let ile = 0;
  for (const k of Object.values(s.kluby)) {
    if (k.id === s.mojKlub || k.pozaLiga || k.pozaPiramida || k.wycofany || k.rezerwaDla) continue;
    const typ = placeTypowe(s, k);
    const place = placeKlubu(s, k) * kolejekKlubu(s, k);
    // klauzula spadkowa / renegocjacja: kadra opłacana ponad stan szczebla (np. po spadku) — pensje schodzą ku stawkom ligi
    if (place > typ * 1.45) {
      for (const id of k.zawodnicy) {
        const z = s.zawodnicy[id]; if (!z) continue;
        const docel = pensjaDla(z.umiej, k.poziom) * 1.15;
        if (z.pensja > docel) z.pensja = Math.max(Math.round(docel), Math.round(z.pensja * 0.65));
      }
    }
    if (k.kasa >= 0) continue;
    const b = budzetKlubu(s, k);
    const dlug = -k.kasa, wzgl = dlug / Math.max(1000, b.przychodyRazem);
    if (wzgl < 0.12) continue;
    const szansa = { samorzad: 0.55, inwestor: 0.45, spolka: 0.4, stowarzyszenie: 0.3 }[b.wlasciciel] * (0.7 + 0.5 * b.gotowosc);
    const los = (haszDna(`ratunek:${k.id}:${s.sezon}`) % 10000) / 10000;
    if (los < szansa) {
      const czesc = 0.5 + 0.5 * ((haszDna(`ratunek2:${k.id}:${s.sezon}`) % 1000) / 1000);
      k.kasa += Math.round(dlug * czesc);
      ile++;
    }
  }
  stanEkonomii(s).ratunki = { sezon: s.sezon, ile };
  return ile;
}

/** Łatka 1.6 — premie za zwycięstwo w klasach A–C dla klubów AI (te same stawki, co u gracza: realia.ts #65). Wcześniej
 *  płacił je tylko klub gracza, więc w klasach A–C gracz miał koszt, którego porównywalne kluby AI nie znały. Walkower to
 *  nie mecz — bez premii. Klub gracza pomijany (u niego premię z komunikatem i morale wypłaca tydzienRealiow2). */
export function premieZwyciestwAmatorow(s: StanGry, liga: { nazwa: string }, wyniki: readonly { dom: string; gosc: string; gd: number; gg: number; walkower?: boolean }[]): void {
  const kl = klasaAmatorska(liga.nazwa); if (!kl) return;
  const kw = KADRA_MECZOWA_PREMII * PREMIA_ZWYCIESTWA_AMATOROW[kl];
  for (const w of wyniki) {
    if (w.walkower || w.gd === w.gg) continue;
    const id = w.gd > w.gg ? w.dom : w.gosc; const k = s.kluby[id];
    if (!k || id === s.mojKlub || k.rezerwaDla) continue;
    k.kasa -= kw; ksieguj(s, id, -kw, "premie");
  }
}

/** Łatka 2.1.19 — przełom sezonu dla wszystkich klubów (ta sama reguła dla AI i gracza): rozliczenie dotacji celowej
 *  (UFP art. 251–252), ocena kapitału własnego netto (licencja PZPN 12.3), spłata pożyczki podporządkowanej. */
function przelomRealiow(s: StanGry): void {
  for (const k of Object.values(s.kluby)) {
    if (!(k as { finR?: unknown }).finR) continue;
    const roz = rozliczDotacje(s, k);
    const msg = przelomFinansowania(s, k);
    if (k.id === s.mojKlub) { if (roz) wiad(s, roz.tekst); for (const m of msg) wiad(s, m); }
  }
}
