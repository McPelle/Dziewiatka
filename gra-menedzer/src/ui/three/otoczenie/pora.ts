// Pora roku, pogoda i pora dnia → parametry wyglądu otoczenia (bez three.js — testowalne w CLI).
// Kalendarz polskiej wsi: rzepak kwitnie na przełomie kwietnia i maja, żniwa w lipcu–sierpniu, ścierniska i orka jesienią,
// oziminy zielenieją pod śniegiem; liście żółkną w październiku, w listopadzie drzewa są prawie gołe.
import { hp } from "./los";

export type Pogoda = "slonce" | "deszcz" | "snieg" | "mgla";
export type PoraRoku = "wiosna" | "lato" | "jesien" | "zima";
export interface WejscieWarunkow {
  /** 1..12 (domyślnie wrzesień) */ miesiac?: number; /** dzień miesiąca 1..31 */ dzien?: number;
  pogoda?: Pogoda; snieg?: boolean; deszcz?: boolean; noc?: boolean; wieczor?: boolean;
}
export interface Warunki {
  miesiac: number; dzien: number; pora: PoraRoku; pogoda: Pogoda;
  /** 0..1 pokrywa śniegu na dachach i polach (pełna przy pogodzie „śnieg”, resztki zimą) */ snieg: number;
  /** 0..1 mokre nawierzchnie (deszcz, roztopy, jesienna mżawka) */ mokro: number;
  /** 0..1 błoto na drogach polnych, poboczach, przy polach */ bloto: number;
  /** 0 dzień … 1 noc (zmierzch ≈ 0,6) */ ciemno: number;
  /** udział świecących okien wieczorem/nocą */ okna: number;
  /** ulistnienie drzew liściastych 0 (gołe) … 1 */ liscie: number;
  /** przebarwienie jesienne 0..1 */ jesien: number;
  /** kwitnienie drzew owocowych 0..1 */ kwiaty: number;
  /** opadłe liście na trawnikach 0..1 */ opadle: number;
  /** kolor trawy (hex) */ trawa: string;
}

const TRAWA = ["#7d8257", "#7a8456", "#7d8a50", "#6f9a45", "#5f9a3c", "#5a9438", "#6e9442", "#7a9645", "#6f9244", "#6d8a45", "#75834f", "#7a7f58"];

export function warunki(w: WejscieWarunkow, klucz = ""): Warunki {
  const m = Math.max(1, Math.min(12, Math.round(w.miesiac ?? 9))), d = Math.max(1, Math.min(31, w.dzien ?? 15));
  const pogoda: Pogoda = w.pogoda ?? (w.snieg ? "snieg" : w.deszcz ? "deszcz" : "slonce");
  const pora: PoraRoku = m >= 3 && m <= 5 ? "wiosna" : m >= 6 && m <= 8 ? "lato" : m >= 9 && m <= 11 ? "jesien" : "zima";
  const t = m + (d - 1) / 31; // ułamkowy miesiąc
  const hz = hp(m * 31 + d, klucz.length, 77);
  // śnieg: pełny przy opadach śniegu; zimą (XII–II) czasem resztki na dachach i polach (boisko odśnieżone)
  const snieg = pogoda === "snieg" ? 1 : (m === 12 || m <= 2) && hz < 0.3 ? 0.45 : m === 3 && hz < 0.12 ? 0.3 : 0;
  const deszcz = pogoda === "deszcz";
  const mokro = deszcz ? 1 : pogoda === "mgla" ? 0.5 : snieg > 0 && snieg < 1 ? 0.55 : (m === 11 || m === 3) ? 0.35 : 0;
  const bloto = Math.min(1, (deszcz ? 0.7 : 0) + (m >= 10 || m <= 4 ? 0.35 : 0) + (snieg > 0 && snieg < 1 ? 0.3 : 0));
  const ciemno = w.noc ? 1 : w.wieczor ? 0.6 : 0;
  const okna = w.noc ? 0.42 : w.wieczor ? 0.62 : 0;
  // ulistnienie: pąki w kwietniu, pełne od maja do września, opada w październiku–listopadzie
  const liscie = t < 4 ? 0.05 : t < 5 ? (t - 4) * 0.9 + 0.1 : t < 10 ? 1 : t < 11.6 ? Math.max(0.08, 1 - (t - 10) * 0.58) : 0.05;
  const jesien = t < 8.7 ? 0 : t < 10.6 ? (t - 8.7) / 1.9 : 1;
  const kwiaty = t >= 4.2 && t < 5.4 ? 1 - Math.abs(t - 4.8) / 0.6 : 0;
  const opadle = t >= 9.8 && t < 12 ? Math.min(1, (t - 9.8) * 1.2) * (snieg > 0.9 ? 0 : 1) : 0;
  return { miesiac: m, dzien: d, pora, pogoda, snieg, mokro, bloto, ciemno, okna, liscie, jesien, kwiaty, opadle, trawa: TRAWA[m - 1] };
}

export type Uprawa = "zboze" | "rzepak" | "kukurydza" | "ziemniaki" | "laka" | "ugor" | "burak";
export const UPRAWY: readonly (readonly [Uprawa, number])[] = [["zboze", 5], ["rzepak", 1.6], ["kukurydza", 2.2], ["ziemniaki", 0.8], ["laka", 2], ["ugor", 0.6], ["burak", 0.7]];

/** Kolor pola uprawnego w danym miesiącu (h — los dla wariantu: orka/ściernisko, odcień). */
export function kolorUprawy(u: Uprawa, w: Warunki, h: number): string {
  const t = w.miesiac + (w.dzien - 1) / 31;
  const orka = ["#6e5338", "#7a5d40", "#64492f"][Math.floor(h * 3)], scier = h < 0.5 ? "#c9b98a" : "#bba878";
  const ozimina = h < 0.5 ? "#6f8a45" : "#7c9050";
  switch (u) {
    case "zboze": // ozime: zielone od jesieni, kłosy złote w lipcu, potem ściernisko/orka
      if (t < 3) return ozimina; if (t < 6.2) return t < 4 ? "#71913f" : "#5f9437"; if (t < 6.8) return "#9aa548"; if (t < 8.0) return h < 0.6 ? "#d9b85a" : "#cfa94d";
      if (t < 9.3) return h < 0.6 ? scier : orka; if (t < 10.2) return orka; return h < 0.6 ? "#7b8c4f" : orka;
    case "rzepak":
      if (t < 4.0) return "#5e8040"; if (t < 5.6) return "#e8d23a"; if (t < 7.0) return "#5f7a3a"; if (t < 7.7) return "#8a7a48"; if (t < 9.5) return scier; return h < 0.5 ? "#5f8a42" : orka;
    case "kukurydza":
      if (t < 5.3) return orka; if (t < 6.0) return "#7f8a4a"; if (t < 9.0) return "#4f7f2e"; if (t < 10.8) return "#b9a26a"; return h < 0.5 ? "#9a8a64" : orka;
    case "ziemniaki":
      if (t < 4.5) return orka; if (t < 5.5) return "#7a6040"; if (t < 8.6) return "#4f8a3a"; return orka;
    case "burak":
      if (t < 5) return orka; if (t < 10.4) return "#3f7f3a"; return orka;
    case "laka":
      if (t < 3.6 || t >= 11.3) return "#7d8457"; if (t < 6.2) return "#6a9a3f"; if (t < 7.2) return "#9aa65a"; if (t < 9.5) return "#7f9a48"; return "#7a8a4f";
    case "ugor":
      return t < 4 || t >= 11 ? "#8a8a5a" : t < 7 ? "#8aa050" : "#a8a060";
  }
}
