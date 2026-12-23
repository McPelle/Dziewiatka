// P118 (2.1.18): ustawienia dostępności — rozmiar tekstu, tryb dla daltonistów, czytnik ekranu dla komentarza tekstowego.
// Zapis w pamięci przeglądarki (jak inne ustawienia urządzenia: dźwięk, grafika) — nie w zapisie gry, więc działa tak samo
// w każdej z 4 karier. Szczegóły i źródła: README.md.
import * as RN from "react-native";
import { paraDruzyn, type TrybDaltonizmu } from "./kolory";

export interface UstawieniaDostepnosci { skalaTekstu: number; daltonizm: TrybDaltonizmu; czytnik: boolean }
export const SKALE_TEKSTU = [1, 1.15, 1.3, 1.5];
const KLUCZ = "dz_dostepnosc";
const DOMYSLNE: UstawieniaDostepnosci = { skalaTekstu: 1, daltonizm: "brak", czytnik: false };
let ust: UstawieniaDostepnosci = (() => {
  try { const t = typeof localStorage !== "undefined" ? localStorage.getItem(KLUCZ) : null; const o = t ? JSON.parse(t) as Partial<UstawieniaDostepnosci> : {}; return normalizuj({ ...DOMYSLNE, ...o }); } catch { return { ...DOMYSLNE }; }
})();
const sluchacze = new Set<() => void>();
function normalizuj(u: UstawieniaDostepnosci): UstawieniaDostepnosci {
  return { skalaTekstu: SKALE_TEKSTU.includes(u.skalaTekstu) ? u.skalaTekstu : 1, daltonizm: (["brak", "protanopia", "deuteranopia", "tritanopia"] as const).includes(u.daltonizm) ? u.daltonizm : "brak", czytnik: !!u.czytnik };
}
export const dostepnosc = (): UstawieniaDostepnosci => ust;
export const trybDaltonizmu = (): TrybDaltonizmu => ust.daltonizm;
export const czytnikKomentarza = (): boolean => ust.czytnik;
export function ustawDostepnosc(z: Partial<UstawieniaDostepnosci>) {
  ust = normalizuj({ ...ust, ...z });
  try { if (typeof localStorage !== "undefined") localStorage.setItem(KLUCZ, JSON.stringify(ust)); } catch { /* tryb prywatny */ }
  zastosujSkale(); for (const f of sluchacze) f();
}
export function sluchajDostepnosci(f: () => void): () => void { sluchacze.add(f); return () => { sluchacze.delete(f); }; }

/** Rozmiar tekstu (web): powiększenie dokumentu (CSS zoom — tekst i układ rosną razem, bez ucinania). Na telefonie
 *  natywnie gra korzysta z systemowego rozmiaru czcionki (Text: allowFontScaling). */
export function zastosujSkale() {
  if (RN.Platform?.OS !== "web" || typeof document === "undefined") return;
  const el = document.getElementById("root") ?? document.body; if (!el) return;
  (el.style as CSSStyleDeclaration & { zoom?: string }).zoom = ust.skalaTekstu === 1 ? "" : String(ust.skalaTekstu);
}
zastosujSkale();

/** Kolory drużyn na boisku 2D i paskach statystyk (gospodarz, gość) — w trybie daltonisty rozróżnialne. */
export const koloryDruzyn = (dom: string, gosc: string): [string, string] => paraDruzyn(dom, gosc, ust.daltonizm);

/** Odczyt nowej linii komentarza przez czytnik ekranu (VoiceOver / TalkBack / czytnik w przeglądarce). */
export function przeczytajKomentarz(tekst: string) {
  if (!ust.czytnik) return;
  try { RN.AccessibilityInfo?.announceForAccessibility(tekst.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim()); } catch { /* brak czytnika */ }
}
