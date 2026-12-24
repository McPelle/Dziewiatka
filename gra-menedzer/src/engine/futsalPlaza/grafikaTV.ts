// H47 (sesja 3) — grafiki TV i plansze rozgrywek hali i plaży (własne, bez logo i znaków rozgrywek; dane wyłącznie z silnika).
// Tablica wyniku wg przepisów: futsal — czas czystej gry 2 × 20 min, licznik fauli akumulowanych drużyny w połowie (5 bez kary, od 6. — 10 m)
// i time-out (1 na połowę) (Przepisy Gry w Futsal FIFA 2025/26, 7.1, 7.3, 13.4–13.5); plaża — 3 tercje po 12 min (Przepisy Gry w Piłkę Nożną
// Plażową FIFA 2024/25, 7.1). Plansza rozgrywek: tabela ligi ze strefami, drabinka (pary i wyniki ostatniego etapu) z rozgrywek w tle.
// MODEL GRY: wygląd (kolory, układ), skróty drużyn (pierwsze 3 litery nazwy, wielkie).
import type { LigaFP } from "./typy";
import { RE_PRZERWY_NA_ZADANIE, type WpisRelacji } from "./relacja";
import { tabelaFP } from "./liga";
import { strefa, NAZWA_STREFY } from "./piramida";

export const skrotTV = (nazwa: string) => nazwa.replace(/[^A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż ]/g, "").split(/\s+/).filter((w) => w.length > 2 && !/^(Futsal|Club|FC|KS|AZS|UKS|BSF|GKS)$/i.test(w))[0]?.slice(0, 3).toUpperCase() ?? nazwa.slice(0, 3).toUpperCase();
export interface TablicaTV { dysc: "futsal" | "plaza"; a: string; b: string; /** pełne nazwy z tabeli ligi (oprawa UI szuka po nich znaku klubu) */ nazwaA?: string; nazwaB?: string; ga: number; gb: number; okres: string; czas: string; faule?: [number, number]; timeout?: [boolean, boolean] }
/** Tablica wyniku w chwili wpisu `n` relacji (H46): wynik, okres, czas, faule akumulowane i time-outy w bieżącej połowie. */
export function tablicaTV(L: LigaFP, a: number, b: number, wpisy: WpisRelacji[], n: number): TablicaTV {
  const A = L.druzyny[a].nazwa, B = L.druzyny[b].nazwa; const fut = L.dysc === "futsal"; const W = wpisy.slice(0, Math.max(1, n));
  let ga = 0, gb = 0; for (const w of W) if (w.gol) { const m = /(\d+):(\d+)\.$/.exec(w.tekst); if (m) { ga = +m[1]; gb = +m[2]; } }
  const ost = W[W.length - 1]; const [mm] = ost.min.split(":").map(Number); const dl = fut ? 20 : 12; const okresNr = Math.min(fut ? 2 : 3, Math.floor(mm / dl) + 1);
  const wOkresie = W.filter((w) => Math.min(fut ? 2 : 3, Math.floor(Number(w.min.split(":")[0]) / dl) + 1) === okresNr);
  const faule: [number, number] = [wOkresie.filter((w) => w.tekst.startsWith(`${A}:`) && /faul akumulowany/.test(w.tekst)).length ? 5 : 0, wOkresie.filter((w) => w.tekst.startsWith(`${B}:`) && /faul akumulowany/.test(w.tekst)).length ? 5 : 0];
  return { dysc: L.dysc, a: skrotTV(A), b: skrotTV(B), nazwaA: A, nazwaB: B, ga, gb, okres: fut ? `${okresNr}. połowa` : `${okresNr}. tercja`, czas: ost.min,
    ...(fut ? { faule, timeout: [wOkresie.some((w) => RE_PRZERWY_NA_ZADANIE.exec(w.tekst)?.[1] === A), wOkresie.some((w) => RE_PRZERWY_NA_ZADANIE.exec(w.tekst)?.[1] === B)] as [boolean, boolean] } : {}) };
}
/** Plansza tabeli ligi (TV): pozycja, skrót, punkty, strefa. */
export function planszaTabeliTV(L: LigaFP) {
  const t = tabelaFP(L); return t.map((w, i) => { const sf = strefa(L.kod, i + 1, t.length); return { poz: i + 1, skrot: skrotTV(w.nazwa), nazwa: w.nazwa, pkt: w.pkt, strefa: sf ? NAZWA_STREFY[sf] : undefined }; });
}
