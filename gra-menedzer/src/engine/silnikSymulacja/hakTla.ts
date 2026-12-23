// Hak „mecze tła tym samym modelem co mecz na żywo” — moduł BEZ importów silnika (sezon.ts woła go bez cyklu importów;
// implementację rejestruje engine/silnikSymulacja/index.ts przy ładowaniu).
import type { Nastawienie, StanGry, Wynik } from "../types";

/** Jak liczyć mecze, których gracz nie ogląda:
 *  • "szybki" — dotychczasowy model kolejki (zagrajMecz, Poisson z siły składów);
 *  • "liga" — mecze ligi gracza minutowym modelem meczu na żywo (spójna tabela, strzelcy, kartki), reszta szybko;
 *  • "wszystko" — wszystkie mecze ligowe modelem na żywo (wolniej). */
export type TrybTla = "szybki" | "liga" | "wszystko";
export const NAZWA_TRYBU_TLA: Record<TrybTla, { nazwa: string; opis: string }> = {
  szybki: { nazwa: "Szybki", opis: "Mecze innych drużyn liczone uproszczonym modelem — najszybsze przewijanie tygodnia." },
  liga: { nazwa: "Twoja liga minuta po minucie", opis: "Mecze Twojej ligi liczone tym samym silnikiem co mecz na żywo (spójne statystyki rywali), pozostałe ligi szybko." },
  wszystko: { nazwa: "Wszystkie ligi minuta po minucie", opis: "Każdy mecz ligowy liczony silnikiem meczu na żywo — najbardziej spójnie, ale wolniej." },
};
export interface DruzynaTla { klubId: string; sklad: string[]; formacja: string; nastawienie: Nastawienie }
export interface OpcjeTla { domAtut?: number; pogoda?: number; derby?: boolean; /** mecz drużyny gracza: zmiany robi asystent (plany na wynik gracza zostają) */ asystent?: boolean }
type Fn = (s: StanGry, dom: DruzynaTla, gosc: DruzynaTla, o: OpcjeTla) => Wynik;

let HAK: Fn | null = null;
let WYMUS: TrybTla | null = null;
export function ustawHakTla(f: Fn) { HAK = f; }
/** Wymuszenie trybu (testery, laboratorium) — null = ustawienie z zapisu. */
export function wymusTrybTla(t: TrybTla | null) { WYMUS = t; }
export const trybTla = (s: StanGry): TrybTla => WYMUS ?? ((s as unknown as { silnikTla?: TrybTla }).silnikTla ?? "liga");
export function ustawTrybTla(s: StanGry, t: TrybTla) { (s as unknown as { silnikTla?: TrybTla }).silnikTla = t; }

/** Wynik meczu tła modelem na żywo albo null (wtedy sezon liczy go szybkim modelem). */
export function meczTlaModelemNaZywo(s: StanGry, ligaGracza: boolean, dom: DruzynaTla, gosc: DruzynaTla, o: OpcjeTla): Wynik | null {
  const t = trybTla(s);
  if (!HAK || t === "szybki" || (t === "liga" && !ligaGracza)) return null;
  if (dom.klubId === s.mojKlub || gosc.klubId === s.mojKlub) return null; // mecz gracza: na żywo albo jego własna symulacja
  if (dom.sklad.length < 7 || gosc.sklad.length < 7) return null; // braki kadrowe — reguły walkowera zostają w modelu kolejki
  try { return HAK(s, dom, gosc, o); } catch { return null; }
}

/** Mecz symulowany drużyny gracza modelem meczu na żywo w tle (2.1.19, zgłoszenie sesji 2 P45/P47): te same skutki treningu,
 *  przygotowania, motywacji i taktyki co w meczu symulowanym, a do tego tor piłki — statystyki zawodników, strzały, oceny.
 *  null — brak silnika albo braki kadrowe (wtedy sezon liczy mecz modelem kolejki). */
export function meczGraczaModelemNaZywo(s: StanGry, dom: DruzynaTla, gosc: DruzynaTla, o: OpcjeTla): Wynik | null {
  if (!HAK || trybTla(s) === "szybki") return null;
  if (dom.sklad.length < 7 || gosc.sklad.length < 7) return null;
  try { return HAK(s, dom, gosc, { ...o, asystent: true }); } catch { return null; }
}
