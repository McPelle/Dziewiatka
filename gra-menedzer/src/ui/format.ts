// Jednolite formatowanie liczb w UI (polski zapis): spacja jako separator tysięcy (także dla 4 cyfr: „1 300”),
// przecinek dziesiętny („2,4”) i typograficzny minus „−” dla wartości ujemnych.
// Nie używamy toLocaleString("pl") — silniki JS nie grupują w nim liczb 4-cyfrowych („1300”) i różnią się separatorem.

const MINUS = "−";

// Audyt 2026: spacja niełamliwa (U+00A0) — kwota nie rozpada się na dwa wiersze („130 / 786 zł”) na wąskich ekranach
const grupuj = (calk: string) => calk.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

/** Liczba ze stałą liczbą miejsc po przecinku (zamiennik toFixed do wyświetlania): dec(2.44, 1) → „2,4”, dec(-0.5, 1) → „−0,5”. */
export function dec(n: number, cyfry = 1): string {
  const t = Math.abs(n).toFixed(cyfry);
  const [calk, ulamek] = t.split(".");
  const ujemna = n < 0 && Number(t) !== 0;
  return `${ujemna ? MINUS : ""}${grupuj(calk)}${ulamek ? `,${ulamek}` : ""}`;
}

/** Liczba z separatorem tysięcy; maksFrac > 0 = najwyżej tyle miejsc po przecinku (bez końcowych zer): liczba(1300) → „1 300”. */
export function liczba(n: number, maksFrac = 0): string {
  const s = dec(n, maksFrac);
  return maksFrac > 0 && s.includes(",") ? s.replace(/,?0+$/, "") : s;
}

/** Kwota w złotych, zaokrąglona do pełnych: zl(-1300) → „−1 300 zł”. */
export const zl = (n: number) => `${liczba(Math.round(n))}\u00a0zł`;

/** Sezon w zapisie „2026/27”. */
export const sezonTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

/** OVR/umiejętność/potencjał do wyświetlenia — zasada gry: OBCINANIE (24,7 → 24), jak karta OcenaOVR.
 *  Jedno miejsce dla całego UI (łatka 2.1.9: belka kariery pokazywała 25, karta 24). */
export function ovrInt(v: number): number { return Math.floor(Number.isFinite(v) ? v : 0); }
export function ovrTxt(v: number): string { return String(ovrInt(v)); }
