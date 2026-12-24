// Życie amatorów (IV liga i niżej): sprawy, które zabierają zawodnika na kilka kolejek — nie losowo co tydzień, tylko
// jako ciąg zdarzeń jego życia, deterministyczny z (zawodnik, sezon):
//  • wyjazd do pracy za granicę (sezonowo: Niemcy, Holandia, Norwegia, Belgia, Wielka Brytania, Irlandia, Dania…) — 2–8 kolejek,
//  • własny ślub i wesele (+ poprawiny) — 1 kolejka, latem; podróż poślubna — kolejna,
//  • narodziny dziecka — 1 kolejka,
//  • praca w soboty (sezon w budownictwie, zmiana grafiku) — nie gra w sobotnie mecze przez kilka kolejek,
//  • szkolenie/egzamin zawodowy (uprawnienia, kurs na wózki widłowe, egzamin na prawo jazdy kat. C) — 1 kolejka.
// Bez nowego stanu w zapisie: kolejne wywołania dają to samo (stare zapisy działają bez migracji).
// Hak: sezon.ts → przygotujKolejke, po sezonoweNieobecnosci (wpis do s.niedostepni + komunikat na start zdarzenia).
import { polowaLigi } from "../kalendarz";
import type { StanGry, Zawodnik } from "../types";
import { czy, hasz, losZ, wez, zakres, type Los } from "./los";
import { imieINazwisko } from "../odmiana";

export type RodzajSprawy = "praca-zagranica" | "slub" | "podroz-poslubna" | "dziecko" | "soboty" | "szkolenie";
export interface SprawaZycia { zawodnikId: string; rodzaj: RodzajSprawy; od: number; do: number; powod: string; zapowiedz: string; tylkoSobota?: boolean }

const KRAJE: [string, string, string[]][] = [
  ["Niemiec", "w Niemczech", ["na budowie", "w magazynie", "przy montażu okien", "w zakładzie mięsnym", "przy dociepleniach"]],
  ["Holandii", "w Holandii", ["w szklarniach", "przy pomidorach", "w centrum logistycznym", "na kwiatach"]],
  ["Norwegii", "w Norwegii", ["na budowie", "w stoczni", "przy łososiach", "na dachach"]],
  ["Belgii", "w Belgii", ["na budowie", "przy dociepleniach", "w chłodni"]],
  ["Wielkiej Brytanii", "w Wielkiej Brytanii", ["na budowie", "w magazynie", "przy remontach"]],
  ["Irlandii", "w Irlandii", ["na budowie", "na farmie", "w przetwórni"]],
  ["Danii", "w Danii", ["na farmie", "w ubojni", "w szklarniach"]],
  ["Szwecji", "w Szwecji", ["na budowie", "przy wycince lasu", "w tartaku"]],
  ["Francji", "we Francji", ["przy winobraniu", "na budowie"]],
  ["Austrii", "w Austrii", ["w hotelu w Alpach", "na budowie"]],
];
const SZKOLENIA = ["egzamin na prawo jazdy kat. C", "kurs na wózki widłowe", "egzamin na uprawnienia elektryczne", "szkolenie BHP w nowej pracy", "egzamin czeladniczy", "kurs operatora koparki", "obrona pracy inżynierskiej"];
const PRACA_SOBOTY = ["sezon w budowlance — pracuje w soboty", "zmiana grafiku w zakładzie — soboty w pracy", "dorabia w weekendy na weselach jako kelner", "prowadzi grill-bar nad zalewem, soboty zajęte", "sezon w sadzie — zbiory w soboty"];

const nazwisko = (z: Zawodnik) => imieINazwisko(z); // Audyt 2026 r6: pseudonimy bez podwójnej spacji
/** Szansa w sezonie wg szczebla (im niżej, tym więcej życia poza boiskiem). */
const skala = (poziom: number) => (poziom >= 8 ? 1.25 : poziom >= 7 ? 1 : poziom >= 6 ? 0.8 : 0.55);

/** Sprawy życiowe zawodnika w sezonie (czysta funkcja — bez zapisu). */
export function sprawyZawodnika(s: StanGry, z: Zawodnik, n: number): SprawaZycia[] {
  const k = s.kluby[z.klubId ?? ""]; if (!k || k.poziom < 5 || z.kontraktTyp === "zawodowy" || n < 4) return [];
  const r: Los = losZ(hasz(`zycie:${z.id}:${s.sezon}`));
  const sk = skala(k.poziom); const out: SprawaZycia[] = [];
  const pol = polowaLigi(s, k.poziom, n);
  // wyjazd do pracy za granicę: często od rundy wiosennej (wyjechał zimą i nie wrócił) albo na koniec sezonu
  if (z.wiek >= 20 && z.wiek <= 36 && czy(r, 0.06 * sk)) {
    const [kraj, wKraju, prace] = wez(r, KRAJE);
    const od = czy(r, 0.5) ? pol + zakres(r, 0, 1) : zakres(r, 2, n - 3);
    const dl = zakres(r, 2, 8);
    const praca = wez(r, prace); // łowca N21: jedno losowanie — ten sam powód w zapowiedzi i w odprawie
    out.push({ zawodnikId: z.id, rodzaj: "praca-zagranica", od, do: Math.min(n - 1, od + dl - 1), powod: `wyjazd do pracy do ${kraj} (${praca})`, zapowiedz: `✈️ ${nazwisko(z)} wyjeżdża do pracy ${wKraju} (${praca}) — nie będzie go przez ok. ${dl} ${dl >= 5 ? "kolejek" : "kolejki"}. „Trenerze, muszę dorobić, wrócę na koniec rundy.”` });
  }
  // ślub: sezon wesel to maj–wrzesień → pierwsze kolejki jesieni albo końcówka wiosny
  if (z.wiek >= 23 && z.wiek <= 34 && czy(r, 0.045 * sk)) {
    const od = czy(r, 0.5) ? zakres(r, 0, Math.min(5, pol - 1)) : zakres(r, Math.max(pol, n - 6), n - 1);
    out.push({ zawodnikId: z.id, rodzaj: "slub", od, do: od, powod: "własny ślub i wesele", zapowiedz: `💍 ${nazwisko(z)} bierze ślub — w ten weekend wesele, a w niedzielę poprawiny. Drużyna zaproszona na oczepiny, kapitan szykuje przemowę.` });
    if (od + 1 < n && czy(r, 0.45)) out.push({ zawodnikId: z.id, rodzaj: "podroz-poslubna", od: od + 1, do: od + 1, powod: "podróż poślubna", zapowiedz: `🧳 ${nazwisko(z)} w podróży poślubnej — wraca za tydzień.` });
  }
  if (z.wiek >= 24 && z.wiek <= 38 && czy(r, 0.045 * sk)) {
    const od = zakres(r, 0, n - 1);
    out.push({ zawodnikId: z.id, rodzaj: "dziecko", od, do: od, powod: "narodziny dziecka", zapowiedz: `👶 ${nazwisko(z)} został tatą! W ten weekend zostaje z rodziną — szatnia już zbiera na prezent.` });
  }
  if (z.wiek >= 19 && czy(r, 0.04 * sk)) {
    const od = zakres(r, 0, n - 3); const dl = zakres(r, 2, 5);
    out.push({ zawodnikId: z.id, rodzaj: "soboty", od, do: Math.min(n - 1, od + dl - 1), powod: wez(r, PRACA_SOBOTY), zapowiedz: "", tylkoSobota: true });
  }
  if (z.wiek >= 18 && czy(r, 0.04 * sk)) {
    const od = zakres(r, 0, n - 1);
    out.push({ zawodnikId: z.id, rodzaj: "szkolenie", od, do: od, powod: wez(r, SZKOLENIA), zapowiedz: "" });
  }
  return out;
}

/** Sprawy aktywne w kolejce `kol` dla klubu gracza (wszystkie rodzaje). */
export function sprawyKolejki(s: StanGry, kol: number, n: number): SprawaZycia[] {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom < 5) return [];
  const out: SprawaZycia[] = [];
  for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (!z) continue; for (const x of sprawyZawodnika(s, z, n)) if (kol >= x.od && kol <= x.do) out.push(x); }
  return out;
}

/** Hak przed kolejką: wpisy do s.niedostepni (nie nadpisuje innych powodów) + komunikaty dla zdarzeń zaczynających się teraz.
 *  `dzienMeczu` — 5 sobota, 6 niedziela (praca w soboty działa tylko na mecze sobotnie). */
export function zycieAmatorowKolejki(s: StanGry, n: number, dzienMeczu = 5): string[] {
  const out: string[] = [];
  for (const x of sprawyKolejki(s, s.kolejka, n)) {
    const z = s.zawodnicy[x.zawodnikId]; if (!z || s.niedostepni[z.id]) continue;
    if (x.tylkoSobota && dzienMeczu !== 5) continue;
    s.niedostepni[z.id] = x.powod;
    if (x.od === s.kolejka && x.zapowiedz) out.push(x.zapowiedz);
    else if (x.od === s.kolejka && x.rodzaj === "soboty") out.push(`🧱 ${nazwisko(z)}: ${x.powod} — w sobotnie mecze przez najbliższe tygodnie go nie będzie.`);
    else if (x.od === s.kolejka && x.rodzaj === "szkolenie") out.push(`📚 ${nazwisko(z)} opuści mecz: ${x.powod}.`);
  }
  // powroty z zagranicy — kolejka po końcu wyjazdu
  for (const x of sprawyKolejki(s, s.kolejka - 1, n)) if (x.rodzaj === "praca-zagranica" && x.do === s.kolejka - 1) {
    const z = s.zawodnicy[x.zawodnikId]; if (z) out.push(`🏠 ${nazwisko(z)} wrócił z pracy za granicą — jest do dyspozycji, choć formę trzeba będzie odbudować.`);
  }
  return out;
}
