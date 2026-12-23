// P93 — ostatnie kryterium kolejności w tabeli ligowej: LOSOWANIE przeprowadzone przez organ prowadzący rozgrywki. Uchwała PZPN
// IX/140 § 16 ust. 3 (brzmienie z 25.06.2020, komunikat Zarządu PZPN V/2020) i Regulamin 1./2./3. Ligi 2025/26 art. 10 ust. 3
// kończą się na zwycięstwach na wyjeździe — dalszego kryterium nie podają; tam, gdzie regulaminy PZPN je podają (np. Regulamin
// Ekstraligi, I i II ligi kobiet, kryterium „h”), jest to losowanie przeprowadzone przez organ. Dotąd gra układała takie
// drużyny alfabetycznie. Losowanie jest deterministyczne (sezon + liga + drużyna), więc ta sama tabela wychodzi w każdej
// karierze i przy każdym przeliczeniu; wynik losowania trafia do skrzynki (raz na sezon, liga gracza). Źródła — README.md tutaj.
// Dodatkowy mecz (baraż): był w IX/140 § 16 ust. 3 pkt 1 lit. f do 2020 r., zmiana z 2020 go usunęła — nie dodajemy go.
import type { Liga, StanGry } from "../types";

const hS = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; return (h ^ (h >>> 15)) >>> 0; };
/** Los drużyny w losowaniu organu (mniejszy = wyżej w tabeli). */
export const losTabeli = (sezon: number, liga: string, druzyna: string): number => hS(`${sezon}|${liga}|${druzyna}|losowanie`);

/** Pary drużyn (wyżej, niżej), których kolejność w ostatniej obliczonej tabeli rozstrzygnęło losowanie. */
const LOSOWANIA = new WeakMap<object, [string, string][]>();
export function zapiszLosowania(tabela: object, pary: [string, string][]): void { if (pary.length) LOSOWANIA.set(tabela, pary); }
export const losowaniaTabeli = (tabela: object): [string, string][] => LOSOWANIA.get(tabela) ?? [];

/** Wiadomość po ostatniej kolejce: drużyny w lidze gracza, których miejsce rozstrzygnęło losowanie (raz na sezon). */
export function ogloszenieLosowania(s: StanGry, tabela: (s: StanGry, l: Liga) => { klubId: string }[]): string | null {
  const ss = s as StanGry & { losowanieTabeliOgl?: number };
  if (ss.losowanieTabeliOgl === s.sezon) return null;
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub)); if (!liga) return null;
  const rozegrane = liga.wyniki.filter((k) => k && k.length).length;
  if (!s.koniecSezonu && rozegrane < liga.terminarz.length) return null;
  ss.losowanieTabeliOgl = s.sezon;
  const t = tabela(s, liga), pary = losowaniaTabeli(t); if (!pary.length) return null;
  const msc = (id: string) => t.findIndex((w) => w.klubId === id) + 1, n = (id: string) => s.kluby[id]?.nazwa ?? "?";
  const opis = pary.map(([a, b]) => `${n(a)} (${msc(a)}.) przed ${n(b)} (${msc(b)}.)`).join("; ");
  return `🎲 ${liga.nazwa}: drużyny zakończyły sezon z identycznym dorobkiem we wszystkich kryteriach regulaminu — o kolejności zdecydowało losowanie przeprowadzone przez organ prowadzący rozgrywki: ${opis}.`;
}
