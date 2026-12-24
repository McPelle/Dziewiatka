// [rozgrywki] 2.1.22 (d2, etap 1): zaległe mecze ligowe — mecz odwołany (decyzja sędziego: boisko niezdatne do gry, mgła, wichura,
// burza) nie ma wyniku w kolejce: rozgrywa się go w terminie zastępczym (pierwsza środa po kolejce; po ostatniej kolejce jesieni — środa
// przed pierwszą kolejką wiosny). Do tego czasu mecz nie ma wpisu w liga.wyniki[kolejka] (w tabeli i statystykach — mecz nierozegrany).
// Regulaminy: o przydatności boiska rozstrzyga sędzia w dniu zawodów, nowy termin wyznacza organ prowadzący rozgrywki (Uchwała PZPN
// IX/140; regulamin 1., 2. i 3. Ligi 2026/27) — termin w środku tygodnia: MODEL. Mecz klubu gracza (etap 1B): środa (czwartek /
// wtorek, gdy środa zajęta) tygodnia następnej kolejki — osobny dzień meczowy w planie tygodnia, do rozegrania także na żywo; po
// ostatniej kolejce rundy jesiennej — tydzień pierwszej kolejki wiosny. Stare zapisy: od nowego sezonu (s.przelozeniaWersja ustawiane w nowej grze i w nowySezon).
import type { StanGry, Liga } from "./types";
import { dateKolejki, kalendarzSzczebla, kolejekJesieni, poniedzialekTygodnia } from "./kalendarz";

export interface ZaleglyMecz { liga: string; kolejka: number; dom: string; gosc: string; data: string; powod: string; sezon: number }
type StanZ = StanGry & { zalegle?: ZaleglyMecz[]; przelozeniaWersja?: number };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Przełożenia meczów AI z terminem zastępczym — aktywne w nowej grze i od nowego sezonu starego zapisu. */
export const przelozeniaAktywne = (s: StanGry) => ((s as StanZ).przelozeniaWersja ?? 0) >= 1;
export const wlaczPrzelozenia = (s: StanGry) => { (s as StanZ).przelozeniaWersja = 1; };
export const zalegle = (s: StanGry): ZaleglyMecz[] => ((s as StanZ).zalegle ??= []);

/** Termin zastępczy meczu kolejki `r`: środa tygodnia po kolejce; ostatnia kolejka jesieni — środa przed pierwszą kolejką wiosny. */
export function terminZastepczy(s: StanGry, liga: Liga, r: number): Date {
  const n = liga.terminarz.length, kal = kalendarzSzczebla(liga.nazwa, liga.poziom), pol = kolejekJesieni(s.sezon, n, kal);
  const pon = poniedzialekTygodnia(dateKolejki(s.sezon, n, r, kal));
  if (r === pol - 1 && r + 1 < n) { const w = poniedzialekTygodnia(dateKolejki(s.sezon, n, r + 1, kal)); w.setDate(w.getDate() - 5); return w; } // środa przed wiosną
  pon.setDate(pon.getDate() + 9); return pon; // środa następnego tygodnia
}
/** Termin zastępczy meczu klubu gracza: środa tygodnia następnej kolejki (dzień w planie tygodnia — planTygodnia). */
export function terminZastepczyGracza(s: StanGry, liga: Liga, r: number): Date {
  const n = liga.terminarz.length, kal = kalendarzSzczebla(liga.nazwa, liga.poziom);
  const pon = poniedzialekTygodnia(dateKolejki(s.sezon, n, Math.min(n - 1, r + 1), kal)); pon.setDate(pon.getDate() + 2); return pon;
}
/** Zapisuje mecz jako zaległy (bez wyniku w kolejce). */
export function zaplanujZalegly(s: StanGry, liga: Liga, r: number, dom: string, gosc: string, powod: string): ZaleglyMecz {
  const gracz = dom === s.mojKlub || gosc === s.mojKlub;
  const z: ZaleglyMecz = { liga: liga.nazwa, kolejka: r, dom, gosc, data: iso(gracz ? terminZastepczyGracza(s, liga, r) : terminZastepczy(s, liga, r)), powod, sezon: s.sezon };
  zalegle(s).push(z); return z;
}
export const meczGracza = (s: StanGry, z: ZaleglyMecz) => z.dom === s.mojKlub || z.gosc === s.mojKlub;
/** Zaległe mecze do rozegrania w tle do daty `dzis` włącznie (wszystkie, gdy `dzis` = null). Mecz klubu gracza ma swój dzień
 *  w planie tygodnia — w tle tylko, gdy jego tydzień minął (zmiana klubu, przerwa, kolizja terminów; prowadzi asystent). */
export function zalegleDo(s: StanGry, dzis: Date | null): ZaleglyMecz[] {
  const d = dzis ? iso(dzis) : "9999";
  const poTygodniu = (z: ZaleglyMecz) => { if (!dzis) return true; const t = new Date(`${z.data}T12:00:00`); t.setDate(t.getDate() + 4); return iso(t) <= d; };
  return zalegle(s).filter((z) => z.sezon === s.sezon && z.data <= d && (!meczGracza(s, z) || poTygodniu(z)));
}
/** Zaległy mecz klubu gracza z terminem w tygodniu od poniedziałku `pon`. */
export function zaleglyGraczaWTygodniu(s: StanGry, pon: Date): ZaleglyMecz | undefined {
  if (!przelozeniaAktywne(s)) return undefined;
  const a = iso(pon), k = new Date(pon); k.setDate(k.getDate() + 6); const b = iso(k);
  return zalegle(s).find((z) => z.sezon === s.sezon && meczGracza(s, z) && z.data >= a && z.data <= b);
}
export function usunZalegly(s: StanGry, z: ZaleglyMecz) { const l = zalegle(s); const i = l.indexOf(z); if (i >= 0) l.splice(i, 1); }
