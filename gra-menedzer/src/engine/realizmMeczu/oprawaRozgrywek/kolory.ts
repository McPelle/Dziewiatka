// Narzędzia barw oprawy (bez zależności): mieszanie, luminancja i kontrast WCAG, budowa palety belki z barw emblematu.
import type { PaletaOprawy } from "./typy";

const rgb = (h: string): [number, number, number] => {
  const x = h.replace("#", ""); const p = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6);
  return [parseInt(p.slice(0, 2), 16) || 0, parseInt(p.slice(2, 4), 16) || 0, parseInt(p.slice(4, 6), 16) || 0];
};
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** a → b w proporcji t (0 = a, 1 = b). */
export function miesz(a: string, b: string, t: number): string { const x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
const lin = (v: number) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export function luminancja(h: string): number { const [r, g, b] = rgb(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); }
export function kontrast(a: string, b: string): number { const x = luminancja(a), y = luminancja(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
/** Napis (biały/ciemny) czytelniejszy na tle. */
export const napisNa = (tlo: string) => (kontrast("#ffffff", tlo) >= kontrast("#0b0f18", tlo) ? "#ffffff" : "#0b0f18");
/** Rozjaśnia barwę, aż osiągnie kontrast `k` z tłem (zachowuje odcień). */
export function czytelna(kol: string, tlo: string, k = 3): string {
  let c = kol; for (let i = 0; i < 12 && kontrast(c, tlo) < k; i++) c = miesz(c, "#ffffff", 0.18); return c;
}
/** Przyciemnia barwę, aż osiągnie kontrast `k` z bielą (do cyfr wyniku na białym polu). */
export function ciemnaNaBialym(kol: string, k = 4.5): string {
  let c = kol; for (let i = 0; i < 14 && kontrast(c, "#ffffff") < k; i++) c = miesz(c, "#000000", 0.16); return c;
}
export const rgba = (h: string, a: number) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${a})`; };

/** Paleta belki z barw identyfikacji: tło — przyciemniona barwa główna, akcent — barwa główna/druga czytelna na tle. */
export function paletaZBarw(glowna: string, druga?: string, o: { ciemnosc?: number; akcentZDrugiej?: boolean } = {}): PaletaOprawy {
  const ciem = o.ciemnosc ?? 0.74;
  const tlo = miesz(glowna, "#05070d", ciem), tlo2 = miesz(glowna, "#05070d", Math.max(0.3, ciem - 0.2));
  const baza = o.akcentZDrugiej && druga ? druga : glowna;
  const akcent = czytelna(baza, tlo, 3);
  const akcent2 = druga && !o.akcentZDrugiej ? czytelna(druga, tlo, 2.4) : o.akcentZDrugiej ? czytelna(glowna, tlo, 2.4) : "#ffffff";
  return { tlo, tlo2, akcent, akcent2, tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: ciemnaNaBialym(glowna), zegarTlo: akcent, zegarTekst: napisNa(akcent), linia: rgba(akcent, 0.55) };
}
