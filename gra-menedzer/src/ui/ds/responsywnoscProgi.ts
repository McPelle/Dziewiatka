// Progi układu (czyste, bez react-native — testowalne w Node: scripts/responsywnosc/tester.ts). Używać przez ds/responsywnosc.
const zaokr = (v: number, k = 0.05) => Math.floor(v / k + 1e-6) * k; // w dół: drobne zmiany okna nie przeskakują progu

export type TypUkladu = "telefon" | "tablet" | "desktop";
export interface Uklad {
  typ: TypUkladu;
  /** powiększenie całego interfejsu (CSS zoom); telefon i tablet 1 */
  skala: number;
  /** szerokość / wysokość w pikselach efektywnych (po skali) — w tych jednostkach liczy się cały układ */
  szer: number;
  wys: number;
  /** stały boczny pasek nawigacji zamiast dolnych zakładek (komputer, tablet poziomo) */
  boczneMenu: boolean;
  /** ile kolumn treści ma sens (1 telefon, 2 szeroki tablet/komputer, 3 bardzo szeroki) */
  kolumny: 1 | 2 | 3;
  /** maksymalna szerokość obszaru treści (px efektywne) — treść wyśrodkowana, linie tekstu nie rozjeżdżają się na 1920 px */
  maxTresc: number;
  /** szerokość bocznego paska (0 bez paska) */
  szerMenu: number;
  /** urządzenie z myszą (hover, kursor, kółko) */
  mysz: boolean;
  dotyk: boolean;
  poziomo: boolean;
}

/** Czysta funkcja progów (testowalna bez przeglądarki). Wejście: RZECZYWISTY rozmiar okna w px CSS. */
export function obliczUklad(szerR: number, wysR: number, mysz: boolean, dotyk: boolean): Uklad {
  const krotszy = Math.min(szerR, wysR);
  const typ: TypUkladu = krotszy < 560 ? "telefon" : mysz && szerR >= 1024 ? "desktop" : "tablet";
  // skala tylko na komputerze: szerokość odniesienia 1180 px i wysokość 720 px efektywnych (cały pulpit klubu mieści się bez
  // przewijania nagłówka), granice 1–1,6; zaokrąglenie w dół do 0,05 (stabilna skala przy drobnych zmianach okna)
  const skala = typ === "desktop" ? Math.max(1, Math.min(1.6, zaokr(Math.min(szerR / 1180, wysR / 720)))) : 1;
  const szer = Math.round(szerR / skala), wys = Math.round(wysR / skala);
  const boczneMenu = typ === "desktop" || (typ === "tablet" && szer >= 1000);
  const szerMenu = boczneMenu ? (typ === "desktop" ? 236 : 208) : 0;
  const tresc = szer - szerMenu;
  const kolumny: 1 | 2 | 3 = typ === "telefon" ? 1 : tresc >= 1500 ? 3 : tresc >= 880 ? 2 : 1;
  const maxTresc = typ === "telefon" ? szer : typ === "tablet" ? Math.min(tresc, 1080) : 1240;
  return { typ, skala: +skala.toFixed(2), szer, wys, boczneMenu, kolumny, maxTresc, szerMenu, mysz, dotyk, poziomo: szerR > wysR };
}

/** Wybór wartości wg typu układu: wg(u, { telefon: 14, tablet: 16, desktop: 18 }) (brak klucza → wartość telefonu). */
export function wg<T>(u: Uklad, w: { telefon: T; tablet?: T; desktop?: T }): T {
  return u.typ === "desktop" ? (w.desktop ?? w.tablet ?? w.telefon) : u.typ === "tablet" ? (w.tablet ?? w.telefon) : w.telefon;
}

