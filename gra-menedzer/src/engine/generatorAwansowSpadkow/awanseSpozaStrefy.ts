// generatorAwansowSpadkow — awanse SPOZA regulaminowej strefy tabeli, które są zgodne z regulaminem, i wiadomość dla gracza.
// Typowe przypadki w klasach A/B/C (realne regulaminy ZPN 2026/27):
//   • rezerwy: drużyna rezerw nie może grać w klasie pierwszego zespołu ani wyżej (PZPN IX/140 § 2 ust. 7–8) — prawo awansu
//     i udziału w barażach przechodzi na kolejne drużyny tabeli. W grupach, w których połowa drużyn to rezerwy (np. klasa B
//     podokręgu Bielsko-Biała: 7 z 11), awans albo baraż może przypaść drużynie z dolnej połowy tabeli;
//   • uzupełnienie: z ligi wyżej spadło mniej drużyn z okręgu, niż z niej awansowało (spadki zależne) — wolne miejsca w lidze
//     o stałej liczebności uzupełniają kolejne drużyny tabeli klasy niższej (PZPN XII/183; K-PZPN zał. 7 pkt 2–5, WMZPN zał. 7
//     pkt 8, LZPN § 21);
//   • wycofanie/fuzja i brak licencji — silnik ma już własne komunikaty (sezon.ts).
// Rejestr `AWANSE_SPOZA_STREFY` (tylko w pamięci, nie w zapisie) czyta kontrola testów gry (scripts/testy-gry/inwarianty.ts,
// „awanse-spadki”), żeby odróżnić awans zgodny z regulaminem od błędu silnika. Tekst dla gracza bez źródeł (polecenie użytkownika).
import type { StanGry } from "../types";
import { dopLigi } from "./tekst";
import { czKlubu, czTer } from "../audyt2026/rodzaj"; // audyt r7: zgodność czasownika z nazwą (Czarni wywalczyli, dwie drużyny awansują)

export type PowodAwansuSpozaStrefy = "rezerwy" | "uzupelnienie" | "wycofanie" | "licencja" | "degradacja"; // degradacja: łańcuch uzupełnień po degradacji o dwie klasy (przepisyKadrowe/wycofanie.ts)

export interface AwansSpozaStrefy {
  sezon: number;
  /** Granica s.ligi[i] (wyżej) ↔ s.ligi[i+1] (niżej, skąd awans). */
  i: number;
  liga: string;
  ligaWyzej: string;
  id: string;
  nazwa: string;
  /** Miejsce w końcowej tabeli ligi niżej (1 = mistrz). */
  miejsce: number;
  druzyn: number;
  /** Ostatnie miejsce strefy regulaminowej (awans bezpośredni + baraże) liczone po tabeli bez wykluczeń. */
  strefa: number;
  powod: PowodAwansuSpozaStrefy;
  /** Wyżej sklasyfikowane drużyny rezerw bez prawa awansu (id). */
  pominieteRezerwy: string[];
  /** Wyjaśnienie wysłane graczowi (gdy gra w jednej z lig granicy); "silnik" — własny komunikat sezon.ts (wycofanie, licencja,
   *  dodatkowy awans klubu gracza). Brak — gracz nie gra w żadnej z tych lig. */
  wyjasnienie?: string;
}

/** Awanse spoza strefy w OSTATNIM przejściu sezonu (nowySezon) — rejestr dla testów; czyszczony na początku przejścia. */
export const AWANSE_SPOZA_STREFY: { sezon: number; wpisy: AwansSpozaStrefy[] } = { sezon: 0, wpisy: [] };

export function wyczyscAwanseSpozaStrefy(sezon: number): void {
  AWANSE_SPOZA_STREFY.sezon = sezon; AWANSE_SPOZA_STREFY.wpisy = [];
}

/** Ostatnie miejsce regulaminowej strefy awansu (bez przesunięć za rezerwy): awans bezpośredni + uczestnicy baraży z tej grupy. */
export function strefaRegulaminowa(i: number, bezposrednio: number, barazDo: number, barazyOgolne: number): number {
  const centralna = i === 2 || i === 3 ? 2 : 0; // 3. Liga → 2. Liga i IV liga → 3. Liga: mistrz + wicemistrz w barażach PZPN
  return Math.max(bezposrednio + 4 * barazyOgolne, barazDo, centralna);
}

/** Rozlicza awanse granicy `i`: każdy awans spoza strefy regulaminowej dostaje przyczynę (rejestr) i — gdy gracz gra w jednej
 *  z dwóch lig granicy — wiadomość z wyjaśnieniem. Zwraca teksty wiadomości (wysyła je sezon.ts). */
export function rozliczAwanseSpozaStrefy(s: StanGry, i: number, o: {
  dolna: string[]; dolnaE: string[]; awansuja: string[]; strefa: number;
  dodatkowi: string[]; zastepcy: Iterable<string>; zLicencji?: Iterable<string>;
}): string[] {
  const ligaD = s.ligi[i + 1]?.nazwa ?? "", ligaG = s.ligi[i]?.nazwa ?? "";
  const zastepcy = new Set(o.zastepcy), zLicencji = new Set(o.zLicencji ?? []);
  const bezPrzyczyny = new Set<string>(); // B4: brak rozpoznanej przyczyny — „uzupelnienie” z ogólnym tekstem, bez fałszywego tekstu o rezerwach
  const nowe: AwansSpozaStrefy[] = [];
  for (const id of o.awansuja) {
    const miejsce = o.dolna.indexOf(id) + 1;
    if (miejsce <= o.strefa || miejsce <= 0) continue;
    const pominieteRezerwy = o.dolna.slice(0, miejsce - 1).filter((x) => !o.dolnaE.includes(x) && !!s.kluby[x]?.rezerwaDla);
    const powod: PowodAwansuSpozaStrefy = zastepcy.has(id) ? "wycofanie" : zLicencji.has(id) ? "licencja" : o.dodatkowi.includes(id) ? "uzupelnienie" : pominieteRezerwy.length ? "rezerwy" : "uzupelnienie";
    if (powod === "uzupelnienie" && !o.dodatkowi.includes(id)) bezPrzyczyny.add(id);
    nowe.push({ sezon: s.sezon, i, liga: ligaD, ligaWyzej: ligaG, id, nazwa: s.kluby[id]?.nazwa ?? id, miejsce, druzyn: o.dolna.length, strefa: o.strefa, powod, pominieteRezerwy });
  }
  if (AWANSE_SPOZA_STREFY.sezon !== s.sezon) wyczyscAwanseSpozaStrefy(s.sezon);
  AWANSE_SPOZA_STREFY.wpisy.push(...nowe);
  // Wiadomość tylko, gdy gracz gra w jednej z lig tej granicy (wycofanie i licencja mają już własne komunikaty).
  const gracz = !!s.mojKlub && (s.ligi[i]?.kluby.includes(s.mojKlub) || s.ligi[i + 1]?.kluby.includes(s.mojKlub));
  if (!gracz) return [];
  const out: string[] = [];
  for (const w of nowe) if (w.powod === "wycofanie" || w.powod === "licencja" || (w.powod === "uzupelnienie" && w.id === s.mojKlub)) w.wyjasnienie = "silnik";
  const nazwa = (id: string) => s.kluby[id]?.nazwa ?? id;
  const rez = nowe.filter((w) => w.powod === "rezerwy");
  if (rez.length) {
    const rezerwy = [...new Set(rez.flatMap((w) => w.pominieteRezerwy))].map(nazwa);
    const kto = rez.map((w) => `${w.id === s.mojKlub ? "Twój klub" : w.nazwa} (${w.miejsce}. miejsce)`).join(", ");
    const ja = rez.some((w) => w.id === s.mojKlub);
    out.push(`${ja ? "🎉" : "📋"} ${ligaD}: awans do ${dopLigi(ligaG)} ${rez.length > 1 ? "wywalczyły" : rez[0].id === s.mojKlub ? "wywalczył" : czKlubu(rez[0].nazwa, "wywalczył", "wywalczyli")} ${kto}. Wyżej w tabeli ${rezerwy.length > 1 ? "były drużyny rezerw" : "była drużyna rezerw"} (${rezerwy.join(", ")}), a ${i + 1 <= 2 ? "drużyny rezerw nie mogą grać wyżej niż w 2. Lidze" : "rezerwy nie mogą grać w tej samej lidze co pierwszy zespół ani wyżej"} — prawo awansu i gry w barażach przeszło na kolejne drużyny tabeli.`);
    for (const w of rez) w.wyjasnienie = out[out.length - 1];
  }
  const inni = nowe.filter((w) => bezPrzyczyny.has(w.id));
  if (inni.length) {
    const kto = inni.map((w) => `${w.id === s.mojKlub ? "Twój klub" : w.nazwa} (${w.miejsce}. miejsce)`).join(", ");
    out.push(`📋 ${ligaD}: do ${dopLigi(ligaG)} ${inni.length > 1 ? "awansują" : czTer(inni[0].nazwa, "awansuje", "awansują")} także ${kto} — prawo awansu przeszło na kolejne drużyny tabeli.`);
    for (const w of inni) w.wyjasnienie = out[out.length - 1];
  }
  const uz = nowe.filter((w) => w.powod === "uzupelnienie" && w.id !== s.mojKlub && !bezPrzyczyny.has(w.id)); // klub gracza dostaje osobną wiadomość (sezon.ts)
  if (uz.length) {
    const kto = uz.map((w) => `${w.nazwa} (${w.miejsce}. miejsce)`).join(", ");
    out.push(`📋 ${ligaD}: do ${dopLigi(ligaG)} ${uz.length > 1 ? "awansują" : czTer(uz[0].nazwa, "awansuje", "awansują")} także ${kto}. Z ligi wyżej spadło mniej drużyn z okręgu, niż z niej awansowało, a liczba drużyn w grupie jest stała — wolne miejsca uzupełniają kolejne drużyny tabeli klasy niższej.`);
    for (const w of uz) w.wyjasnienie = out[out.length - 1];
  }
  return out;
}
