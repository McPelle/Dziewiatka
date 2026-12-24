// P118 (2.1.18): ustawienia dostępności — rozmiar tekstu, tryb dla daltonistów, czytnik ekranu dla komentarza tekstowego.
// Zapis w pamięci przeglądarki (jak inne ustawienia urządzenia: dźwięk, grafika) — nie w zapisie gry, więc działa tak samo
// w każdej z 4 karier. Szczegóły i źródła: README.md.
import * as RN from "react-native";
import { tekstZAliasami } from "../../data/aliasyNazwKlubow";
import { paraDruzyn, type TrybDaltonizmu } from "./kolory";

export interface UstawieniaDostepnosci { skalaTekstu: number | "system"; daltonizm: TrybDaltonizmu; czytnik: boolean }
export const SKALE_TEKSTU = [1, 1.15, 1.3, 1.5]; // presety (przyciski)
/** G2-C: suwak — zakres i krok skali tekstu. */
export const SKALA_MIN = 0.85, SKALA_MAX = 1.6, SKALA_KROK = 0.05;
const naKrok = (x: number) => Math.round(Math.min(SKALA_MAX, Math.max(SKALA_MIN, x)) / SKALA_KROK) * SKALA_KROK;
const KLUCZ = "dz_dostepnosc";
const DOMYSLNE: UstawieniaDostepnosci = { skalaTekstu: "system", daltonizm: "brak", czytnik: false }; // G2-C: domyślnie rozmiar z ustawień systemu
let ust: UstawieniaDostepnosci = (() => {
  try { const t = typeof localStorage !== "undefined" ? localStorage.getItem(KLUCZ) : null; const o = t ? JSON.parse(t) as Partial<UstawieniaDostepnosci> : {}; return normalizuj({ ...DOMYSLNE, ...o }); } catch { return { ...DOMYSLNE }; }
})();
const sluchacze = new Set<() => void>();
function normalizuj(u: UstawieniaDostepnosci): UstawieniaDostepnosci {
  return { skalaTekstu: u.skalaTekstu === "system" ? "system" : typeof u.skalaTekstu === "number" && Number.isFinite(u.skalaTekstu) ? Math.round(naKrok(u.skalaTekstu) * 100) / 100 : "system", daltonizm: (["brak", "protanopia", "deuteranopia", "tritanopia"] as const).includes(u.daltonizm) ? u.daltonizm : "brak", czytnik: !!u.czytnik };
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

/** G2-C: rozmiar tekstu z ustawień systemu. Chrome na Androidzie (146+): env(preferred-text-scale) (developer.chrome.com,
 *  „Respect Operating System Text Scale”). iOS/iPadOS Safari: czcionka systemowa `-apple-system-body` ma rozmiar wybrany
 *  w Ustawieniach → Wyświetlacz → Rozmiar tekstu (Dynamic Type; domyślnie 17 px) — skala = rozmiar / 17. Inne przeglądarki
 *  — 100%. Natywnie: systemowy rozmiar przez allowFontScaling (bez zmian). */
export function skalaSystemowa(): number {
  if (RN.Platform?.OS !== "web" || typeof document === "undefined" || !document.body) return 1;
  // Chrome na Androidzie (146+): systemowa skala tekstu jako env(preferred-text-scale) — sonda: szerokość 100 px × skala
  // (bez <meta name="text-scale">: ta skaluje tylko rem, a tekst RN-web jest w px — nie łączymy obu, żeby nie podwoić skali)
  try {
    const e = document.createElement("div"); e.style.cssText = "position:absolute;visibility:hidden;height:1px;width:calc(100px * env(preferred-text-scale, 1))";
    document.body.appendChild(e); const w = e.getBoundingClientRect().width; e.remove();
    if (w > 0 && Math.abs(w - 100) > 0.5) return Math.round(naKrok(w / 100) * 100) / 100;
  } catch { /* brak env() */ }
  try {
    if (typeof CSS === "undefined" || !CSS.supports?.("font", "-apple-system-body")) return 1; // tylko WebKit z Dynamic Type
    const el = document.createElement("span"); el.style.cssText = "font:-apple-system-body;position:absolute;visibility:hidden"; el.textContent = "A";
    document.body.appendChild(el); const px = parseFloat(getComputedStyle(el).fontSize); el.remove();
    if (!(px > 0)) return 1;
    return Math.round(naKrok(px / 17) * 100) / 100;
  } catch { return 1; }
}
/** Skala, która faktycznie obowiązuje (systemowa albo wybrana suwakiem/presetem). */
export const skalaTekstu = (): number => (ust.skalaTekstu === "system" ? skalaSystemowa() : ust.skalaTekstu);

/** Rozmiar tekstu (web): powiększenie dokumentu (CSS zoom — tekst i układ rosną razem, bez ucinania). Na telefonie
 *  natywnie gra korzysta z systemowego rozmiaru czcionki (Text: allowFontScaling). */
export function zastosujSkale() {
  if (RN.Platform?.OS !== "web" || typeof document === "undefined") return;
  const el = document.getElementById("root") ?? document.body; if (!el) return;
  const k = skalaTekstu();
  (el.style as CSSStyleDeclaration & { zoom?: string }).zoom = k === 1 ? "" : String(k);
}
zastosujSkale();

/** Kolory drużyn na boisku 2D i paskach statystyk (gospodarz, gość) — w trybie daltonisty rozróżnialne. */
export const koloryDruzyn = (dom: string, gosc: string): [string, string] => paraDruzyn(dom, gosc, ust.daltonizm);

/** Odczyt nowej linii komentarza przez czytnik ekranu (VoiceOver / TalkBack / czytnik w przeglądarce). */
export function przeczytajKomentarz(tekst: string) {
  if (!ust.czytnik) return;
  try { RN.AccessibilityInfo?.announceForAccessibility(tekstZAliasami(tekst).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").trim()); } catch { /* brak czytnika */ }
}
