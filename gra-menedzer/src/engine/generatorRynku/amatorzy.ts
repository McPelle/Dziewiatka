// Zmiana klubu przez zawodnika AMATORA (okręgówka → klasa B; w grze: kontrakt „amator”) wg przepisów PZPN.
//
// Podstawa (stan wiedzy gry; szczegóły w README):
//  • uchwała Zarządu PZPN nr VIII/124 z 14.07.2015 r. w sprawie statusu zawodników i zasad zmian przynależności klubowej
//    (t.j. z późn. zm.): amator gra na podstawie DEKLARACJI GRY AMATORA zawartej na czas określony; w czasie jej trwania
//    zmiana klubu wymaga ZGODY klubu macierzystego (potwierdzenie w Extranecie). Bez zgody — dopiero po wygaśnięciu
//    deklaracji; nowy klub można związać wcześniej, gdy do końca deklaracji zostało ≤ 6 miesięcy. Rozwiązanie deklaracji
//    w trakcie sezonu — tylko pisemnym porozumieniem klubu i zawodnika, a zmiana barw następuje w najbliższym okresie
//    transferowym. Transfer czasowy (wypożyczenie) amatora: co najmniej jedna runda, najdłużej do końca sezonu
//    i nie dłużej niż deklaracja w klubie odstępującym.
//  • uchwała PZPN nr V/88 z 23.05.2018 r. (t.j. 29.04.2021; ta sama treść w zał. 2A K-PZPN 2026/27): młody zawodnik
//    (do końca roku, w którym kończy 24 lata; 22 l. — 75%, 23 l. — 50%) — klub pozyskujący płaci ekwiwalent OSTATNIEMU
//    klubowi; przy zmianie po upływie 12 miesięcy od wygaśnięcia deklaracji / kontraktu ekwiwalent nie przysługuje
//    (art. 2 ust. 2 lit. d). 18 miesięcy to „okres karencji” (art. 1 ust. 7) — dopłata różnicy pierwotnemu klubowi, gdy
//    zawodnik w tym czasie przejdzie wyżej (w grze nie modelowana). Kwoty: sezon.ts → ekwiwalentKlubu / ekwiwalentPZPN
//    (E = L × W × M); porównanie z przepisem: engine/ekwiwalentSms.README.md.
//  • Amator NIE ma „ceny transferowej” — klub może zgodzić się albo nie; praktyka okręgówek to „porozumienie” (zwrot
//    kosztów sprzętu/badań, zwykle kilkaset złotych), które gra traktuje jako umowną kwotę za zgodę.
import { ekwiwalentKlubu } from "../sezon";
import { miejsceWKadrze } from "../rynekRealia";
import type { Rng } from "./los";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czTer } from "../audyt2026/rodzaj";

export const jestAmatorem = (z: Zawodnik) => z.kontraktTyp === "amator";

/** Deklaracja gry amatora trwa (zawodnik w klubie, termin nie minął). Deklaracja kończy się 30 czerwca roku `kontraktDo`. */
export function deklaracjaWazna(s: StanGry, z: Zawodnik): boolean {
  return jestAmatorem(z) && !!z.klubId && (z.kontraktDo ?? 0) >= s.sezon;
}
/** Ostatnie 6 miesięcy deklaracji (runda wiosenna sezonu, w którym wygasa) — wolno związać się z nowym klubem od lata. */
export function ostatniePolRoku(s: StanGry, z: Zawodnik): boolean {
  return deklaracjaWazna(s, z) && z.kontraktDo === s.sezon && !!s.zimaSezon && s.zimaSezon === s.sezon;
}

export interface DecyzjaZgody { zgoda: boolean; powod: string; porozumienie: number; ekwiwalent: number }

/** Czy klub macierzysty amatora wyrazi zgodę na odejście do `nowy` (i na jakich warunkach). */
export function zgodaNaZmiane(s: StanGry, z: Zawodnik, nowy: Klub, r: Rng): DecyzjaZgody {
  const stary = z.klubId ? s.kluby[z.klubId] : undefined;
  const ekw = z.wiek <= 23 ? ekwiwalentKlubu(s, z, nowy) : 0;
  if (!stary || !deklaracjaWazna(s, z)) return { zgoda: true, powod: "deklaracja gry wygasła — zawodnik może zmienić klub bez zgody", porozumienie: 0, ekwiwalent: ekw };
  const miejsce = miejsceWKadrze(s, z);
  const kluczowy = miejsce <= ({ BR: 1, OBR: 3, POM: 3, NAP: 2 } as Record<string, number>)[z.poz];
  const sasiad = (stary.woj ?? "") === (nowy.woj ?? "") && stary.poziom === nowy.poziom; // rywal z tej samej grupy
  const wyzej = nowy.poziom < stary.poziom;
  let p = kluczowy ? 0.25 : 0.75;
  if (z.prosiOTransfer || z.morale < 40) p += 0.25;           // „nie będziemy trzymać na siłę”
  if (wyzej) p += 0.2;                                         // „chłopak idzie wyżej — nie blokujemy”
  if (sasiad) p -= 0.3;                                        // do rywala z grupy? „po moim trupie”
  if (ostatniePolRoku(s, z)) p += 0.3;                         // i tak odejdzie za darmo latem
  p = Math.max(0.05, Math.min(0.97, p));
  if (!r.szansa(p)) {
    return { zgoda: false, porozumienie: 0, ekwiwalent: ekw, powod: sasiad
      ? `${stary.nazwa} ${czTer(stary.nazwa, "nie zgadza", "nie zgadzają")} się na przejście do rywala z tej samej grupy — deklaracja gry obowiązuje do 30.06.${(z.kontraktDo ?? s.sezon) + 1}`
      : `${stary.nazwa} ${czTer(stary.nazwa, "nie wyraża", "nie wyrażają")} zgody (${kluczowy ? "podstawowy zawodnik" : "potrzebny w kadrze"}) — po wygaśnięciu deklaracji (30.06.${(z.kontraktDo ?? s.sezon) + 1}) odejdzie bez zgody` };
  }
  // „Porozumienie” za zgodę: symboliczne, zależne od roli; dla młodych zamiast tego ekwiwalent (nie łączymy obu).
  const porozumienie = ekw > 0 ? 0 : Math.round(((kluczowy ? r.int(4, 15) : r.int(0, 6)) * 100) * (stary.poziom <= 6 ? 1.5 : 1) / 100) * 100;
  return { zgoda: true, porozumienie, ekwiwalent: ekw, powod: porozumienie > 0 ? `zgoda za porozumieniem (zwrot kosztów: ${porozumienie} zł)` : ekw > 0 ? "zgoda — klub pozyskujący zapłaci ekwiwalent za wyszkolenie" : "zgoda bez warunków" };
}

/** Wypożyczenie (transfer czasowy) amatora jest dopuszczalne: min. jedna runda, max do końca sezonu i nie dłużej niż deklaracja. */
export function wypozyczenieAmatoraDozwolone(s: StanGry, z: Zawodnik): boolean {
  return !jestAmatorem(z) || ((z.kontraktDo ?? 0) >= s.sezon);
}

export const ZASADY_AMATORA = [
  "Amator gra na podstawie deklaracji gry (czas określony). W trakcie deklaracji zmiana klubu tylko za zgodą klubu macierzystego (potwierdzenie w Extranecie).",
  "Bez zgody — po wygaśnięciu deklaracji (30 czerwca). Nowy klub można związać wcześniej, gdy do końca deklaracji zostało najwyżej 6 miesięcy.",
  "Rozwiązanie deklaracji w trakcie sezonu — tylko pisemnym porozumieniem klubu i zawodnika; zmiana barw w najbliższym okresie transferowym.",
  "Za amatora nie płaci się kwoty transferowej. Za zawodnika do 23 lat klub pozyskujący płaci ekwiwalent za wyszkolenie — chyba że od wygaśnięcia deklaracji gry lub kontraktu minęło ponad 12 miesięcy.",
  "Wypożyczenie amatora: co najmniej jedna runda, najdłużej do końca sezonu i nie dłużej niż jego deklaracja.",
];
