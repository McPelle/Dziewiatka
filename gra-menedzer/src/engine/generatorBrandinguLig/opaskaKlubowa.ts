// OPASKI KAPITANA KLUBOWE (łatka 2.1.18, prośba gracza 19.12): każda drużyna w grze — kluby Ekstraklasa→klasa C, rezerwy,
// juniorzy, kluby UEFA, reprezentacje (każda kategoria wiekowa) — ma WŁASNĄ opaskę w barwach, z jednego generatora:
//   • jeden kolor na całej opasce (życzenie gracza: bez lamówki i pasków), „C” haftowane;
//   • znak wodny TON W TON (subtelny, tylko z bliska): monogram drużyny + wzór splotu (pasy ukośne, jodełka, romby, fale,
//     kratka, promienie) wybrany stale z identyfikatora drużyny — rysunek nasz, bez prawdziwych herbów i logo;
//   • kolor: drugi kolor klubu (jak dotąd), biały → pierwszy kolor klubu; kontrast do rękawa pilnuje dalej opaskaNaRekaw
//     (obwódka = drugi kolor klubu, więc zamiana zostaje w barwach klubu, zanim sięgnie po żółć/czerń).
// Przepisy (KROK 0, src/ui/jakosc4k/README.md, sekcja „Opaski kapitana”): IFAB Przepis 4 pkt 5 — bez haseł politycznych/religijnych/osobistych
// (monogram i wzór — neutralne); UEFA Equipment Regulations 42.01h — w meczach UEFA tylko „C”, bez ozdób (znak wodny
// wyłączony), w fazie ligowej opaska kampanii UEFA; Ekstraklasa — opaska ligowa (praktyka ligi). Czyste funkcje, bez UI.

import { KOMPLETY_2026 } from "../generatorReprezentacji/stroje";
import { STROJE_RYWALI } from "../../data/reprezentacje-zagraniczne/stroje";
import { nazwaRz } from "../generatorSwiataReprezentacji/kraje";

export interface ZnakWodnyOpaski {
  /** monogram drużyny (1–3 litery, wersaliki z polskimi znakami) */ monogram: string;
  /** wzór splotu 0–5: pasy ukośne, jodełka, romby, fale, kratka, promienie */ wzor: number;
  /** kolor znaku: ton w ton (kolor opaski rozjaśniony albo przyciemniony o ~10%) */ kolor: string;
}
export interface DruzynaOpaski { id: string; nazwa: string; /** reprezentacja: kraj (np. „Niemcy”); Polska = biało-czerwona */ kraj?: string; kategoria?: string }

const h32 = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rgb = (h: string): [number, number, number] => { const x = h.replace("#", ""); const n = parseInt(x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const jasnoscOpaski = (h: string) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
/** Ton w ton: jasne kolory przyciemnione, ciemne rozjaśnione (o `o`). */
export function tonWTon(h: string, o = 0.1): string {
  const [r, g, b] = rgb(h), j = jasnoscOpaski(h);
  return j > 0.55 ? hex(r * (1 - o), g * (1 - o), b * (1 - o)) : hex(r + (255 - r) * o, g + (255 - g) * o, b + (255 - b) * o);
}

// słowa pomijane w monogramie (formy prawne, „klub”, kategorie, cyfry rezerw) — monogram z nazwy właściwej
const POMIN = new Set(["KS", "MKS", "GKS", "LKS", "GLKS", "TS", "SKS", "UKS", "KP", "MZKS", "ZKS", "RKS", "WKS", "OKS", "FC", "CF", "SC", "AC", "SV", "FK", "NK", "SK", "AS", "US", "SS", "SSC", "RC", "CD", "UD", "CA", "AFC", "BK", "IF", "SA", "SP", "Z", "O", "OO", "II", "III", "IV", "U", "1.", "KLUB", "SPORTOWY", "CLUB"]);
/** Monogram drużyny: pierwsze litery słów nazwy właściwej (2–3), np. „Lech Poznań” → „LP”, „Wisła Kraków II” → „WK”. */
export function monogramDruzyny(nazwa: string): string {
  const slowa = nazwa.replace(/[„”"().,]/g, " ").split(/[\s-]+/).filter(Boolean).map((s) => s.toLocaleUpperCase("pl-PL"))
    .filter((s) => !POMIN.has(s) && !/^U-?\d+$/.test(s) && !/^\d+$/.test(s));
  if (!slowa.length) return (nazwa.trim()[0] ?? "C").toLocaleUpperCase("pl-PL");
  if (slowa.length === 1) return slowa[0].slice(0, 2);
  return slowa.slice(0, 3).map((s) => s[0]).join("");
}

/** Opaska klubowa drużyny (zwykłe mecze: liga od 1. Ligi w dół, puchar, sparingi, juniorzy, rezerwy; reprezentacje spoza Polski). */
export function projektOpaskiKlubowej(d: DruzynaOpaski, barwy: [string, string] | undefined): { kolor: string; napis: string; obwodka: string; znak: ZnakWodnyOpaski;
  /** G41 (wzór gracza 25.12): obie barwy drużyny — tło opaski (pasy); kolejność ustala dopiero rękaw (rekawy.opaskaNaRekaw) */ barwy: [string, string] } {
  const [b0, b1] = barwy ?? ["#ffd200", "#111111"];
  const bialy = (h: string) => h.toLowerCase() === "#ffffff" || jasnoscOpaski(h) > 0.97;
  const kolor = b1 && !bialy(b1) ? b1 : !bialy(b0) ? b0 : "#ffd200";
  const obwodka = kolor.toLowerCase() === b0.toLowerCase() ? b1 : b0;
  const h = h32(`opaska:${d.id}`);
  return { kolor, napis: "C", obwodka, barwy: [b0, b1 ?? b0], znak: { monogram: d.kraj ? d.kraj.toLocaleUpperCase("pl-PL").slice(0, 3) : monogramDruzyny(d.nazwa), wzor: h % 6, kolor: tonWTon(kolor, 0.1) } };
}

/** G41: barwy narodowe kadry (kod FIFA) — Polska: komplet domowy 2026 (biel + czerwień), inne: komplet domowy kadry A z danych
 *  reprezentacji zagranicznych (koszulka + drugi kolor). Brak danych — undefined (zapas: kolory kompletu). */
export function barwyNarodowe(kod: string): [string, string] | undefined {
  if (/^(POL|polska)$/i.test(kod)) { const d = KOMPLETY_2026.find((x) => x.rola === "domowy" && !x.bramkarz) ?? KOMPLETY_2026[0]; return [d.baza, d.spodenki ?? d.dodatek]; }
  const A = STROJE_RYWALI[nazwaRz(kod)]?.A; const k = A?.[0]; if (!k) return undefined;
  // G53 (sesja 7): „inny” kolor = wyraźnie różny (#fafdfd i #ffffff to ta sama biel) — komplet domowy cały w jednej barwie (Izrael, Irak,
  // Jordania, Senegal: cały biały) → druga barwa narodowa z kompletu wyjazdowego tych samych danych (Izrael biel + błękit itd.)
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const inny = (h: string | undefined): h is string => !!h && /^#[0-9a-f]{6}$/i.test(h) && rgb(h).reduce((a, v, i) => a + Math.abs(v - rgb(k.koszulka)[i]), 0) > 36;
  const b = [k.kolor2, k.spodenki, k.getry, A?.[1]?.koszulka, A?.[1]?.kolor2].find(inny) ?? k.getry ?? k.koszulka;
  return [k.koszulka, b];
}
