// P91 — dotacja celowa gminy dla klubu sportowego (ustawa o sporcie, Dz.U. 2026 poz. 95, art. 27–28; ustawa o finansach
// publicznych, Dz.U. 2025 poz. 1483, art. 251–252). Jedna reguła dla wszystkich klubów i trybów.
// • Kto: klub działający na obszarze gminy i NIEdziałający w celu osiągnięcia zysku (art. 28 ust. 1) — w grze stowarzyszenie
//   i klub samorządowy. Spółka z inwestorem albo spółka miejska — dotacji nie dostaje, z miastem ma umowę promocyjną.
// • Tryb: warunki i tryb ustala uchwała rady gminy wskazująca cel publiczny (art. 27 ust. 2) — terminy naboru różnią się
//   między gminami, więc gra stosuje model: wniosek przed startem sezonu, umowa na sezon (termin wykorzystania krótszy niż
//   rok budżetowy), rozliczenie po sezonie.
// • Na co (art. 28 ust. 2): szkolenie sportowe, sprzęt, organizacja zawodów i udział w nich, korzystanie z obiektów,
//   stypendia sportowe i wynagrodzenia kadry szkoleniowej. Biuro, kary, długi i transfery do tego nie należą.
// • Zwrot: niewykorzystana część — w 15 dni po upływie terminu wykorzystania (UFP art. 251 ust. 3), po terminie z odsetkami
//   jak dla zaległości podatkowych (art. 251 ust. 5); wykorzystana niezgodnie z przeznaczeniem — zwrot z odsetkami od dnia
//   przekazania dotacji (art. 252 ust. 1 i ust. 6 pkt 1).
import type { Klub, StanGry } from "../types";
import { budzetKlubu, wlascicielKlubu } from "../generatorFinansow/budzet";
import { wplac } from "../ksiegaFinansow/ksiega";
import { finanseK } from "./finansowanie";
import { DNI_ZWROTU_DOTACJI, ODSETKI_ZALEGLOSCI } from "./stale";

export interface DotacjaKlubu { sezon: number; kwota: number; kwalifikowane: number; niezgodnie: number; stan: "umowa" | "rozliczona" | "zwrot"; zwrot?: number; odsetki?: number }
/** Kody kosztów planu, które mieszczą się w celach z art. 28 ust. 2: kadra szkoleniowa (sztab), obiekty, zawody i udział
 *  w nich (sędziowie, wyjazdy, opłaty licencyjne i związkowe), szkolenie młodzieży oraz świadczenia zawodników klubu
 *  non-profit jako stypendia sportowe / zwrot kosztów udziału w zawodach (pkt 5 i 3). Biuro i administracja — nie. */
export const KOSZTY_KWALIFIKOWANE = ["pensje", "sztab", "obiekt", "sedziowie", "wyjazdy", "mlodziez", "licencja"] as const;

export const dotacjaCelowaPrzysluguje = (k: Klub) => { const wl = wlascicielKlubu(k); return wl === "stowarzyszenie" || wl === "samorzad"; };

/** Umowa dotacji na sezon (raz na sezon — przy pierwszej kolejce): kwota z planu budżetu, koszty kwalifikowane z planu. */
export function umowaDotacji(s: StanGry, k: Klub): DotacjaKlubu | undefined {
  if (!dotacjaCelowaPrzysluguje(k)) return undefined;
  const f = finanseK(k);
  if (f.dotacja?.sezon === s.sezon) return f.dotacja;
  const b = budzetKlubu(s, k);
  const kwota = b.stale.dotacja; if (kwota <= 0) return undefined;
  const kwalifikowane = b.koszty.filter((x) => (KOSZTY_KWALIFIKOWANE as readonly string[]).includes(x.kod)).reduce((a, x) => a + x.kwota, 0);
  f.dotacja = { sezon: s.sezon, kwota, kwalifikowane, niezgodnie: 0, stan: "umowa" };
  return f.dotacja;
}
/** Wydatek z dotacji na cel spoza art. 28 ust. 2 (np. kara, spłata długu, kwota transferu) — decyzja klubu; rozliczenie wykaże zwrot z odsetkami. */
export function wydatekNiezgodny(s: StanGry, k: Klub, kwota: number): void {
  const d = umowaDotacji(s, k); if (d && d.stan === "umowa") d.niezgodnie += Math.max(0, kwota);
}
export interface RozliczenieDotacji { niewykorzystana: number; niezgodnie: number; odsetki: number; zwrot: number; poTerminie: boolean; tekst: string }
/** Rozliczenie po sezonie. `dni` — ile dni po upływie terminu wykorzystania klub zwraca (gdy brak pieniędzy — zwłoka). */
export function rozliczDotacje(s: StanGry, k: Klub): RozliczenieDotacji | undefined {
  const d = finanseK(k).dotacja; if (!d || d.stan !== "umowa") return undefined;
  const niezgodnie = Math.min(d.kwota, d.niezgodnie);
  const niewykorzystana = Math.max(0, Math.min(d.kwota - niezgodnie, d.kwota - niezgodnie - d.kwalifikowane));
  // odsetki od części wydanej niezgodnie z przeznaczeniem — od dnia przekazania (średnio pół sezonu = ok. 182 dni)
  let odsetki = niezgodnie * ODSETKI_ZALEGLOSCI * (182 / 365);
  const zwrotBez = niezgodnie + niewykorzystana;
  // brak pieniędzy w terminie 15 dni → zwrot ze zwłoką (model: 30 dni po terminie) i odsetki od części niewykorzystanej
  const poTerminie = zwrotBez > 0 && k.kasa < zwrotBez;
  if (poTerminie) odsetki += niewykorzystana * ODSETKI_ZALEGLOSCI * (30 / 365);
  const zwrot = Math.round(zwrotBez + odsetki);
  d.stan = zwrot > 0 ? "zwrot" : "rozliczona"; d.zwrot = zwrot; d.odsetki = Math.round(odsetki);
  if (zwrot > 0) wplac(s, k.id, -zwrot, "dotacje");
  const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
  const tekst = zwrot <= 0
    ? `🏛 Dotacja gminy (${zl(d.kwota)}) rozliczona — wydatki na szkolenie, obiekty, zawody i kadrę szkoleniową pokryły całą kwotę.`
    : `🏛 Rozliczenie dotacji gminy (${zl(d.kwota)}): ${niewykorzystana > 0 ? `niewykorzystane ${zl(niewykorzystana)}` : ""}${niewykorzystana > 0 && niezgodnie > 0 ? ", " : ""}${niezgodnie > 0 ? `wydane niezgodnie z przeznaczeniem ${zl(niezgodnie)}` : ""} — zwrot do budżetu gminy ${zl(zwrot)}${odsetki > 0 ? ` (w tym odsetki ${zl(odsetki)})` : ""}${poTerminie ? `, po terminie ${DNI_ZWROTU_DOTACJI} dni` : ` w terminie ${DNI_ZWROTU_DOTACJI} dni`}.`;
  return { niewykorzystana: Math.round(niewykorzystana), niezgodnie: Math.round(niezgodnie), odsetki: Math.round(odsetki), zwrot, poTerminie, tekst };
}
/** Opis procesu (UI): wniosek, umowa, rozliczenie. */
export function opisDotacji(s: StanGry, k: Klub): string[] {
  if (!dotacjaCelowaPrzysluguje(k)) return ["Klub działa jako spółka dla zysku — dotacji celowej gminy nie dostaje (ustawa o sporcie); z miastem może mieć umowę promocyjną."];
  const d = (k as Klub & { finR?: { dotacja?: DotacjaKlubu } }).finR?.dotacja;
  const zl = (x: number) => `${Math.round(x).toLocaleString("pl-PL")} zł`;
  if (!d || d.sezon !== s.sezon) return ["Wniosek o dotację celową składa się w naborze gminy przed sezonem; umowa obowiązuje do końca sezonu."];
  return [
    `Umowa dotacji na sezon: ${zl(d.kwota)} — na szkolenie, sprzęt, zawody, obiekty i kadrę szkoleniową.`,
    `Koszty kwalifikowane w planie: ${zl(d.kwalifikowane)}${d.kwalifikowane < d.kwota ? ` — niewykorzystane ${zl(d.kwota - d.kwalifikowane)} trzeba będzie zwrócić w 15 dni po sezonie` : ""}.`,
    ...(d.niezgodnie > 0 ? [`Wydane niezgodnie z przeznaczeniem: ${zl(d.niezgodnie)} — zwrot z odsetkami.`] : []),
  ];
}
