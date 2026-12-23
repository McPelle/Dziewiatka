// H35 (sesja 3) — frekwencja, bilety i transmisje meczów hali i plaży — MODEL GRY (brak źródeł z liczbami: frekwencji, cen biletów i umów
// transmisyjnych Futsal Ekstraklasy / I ligi nie wpisujemy). Los: losFP "frekwencjaFP". Liczby wyłącznie z silnika: pojemność obiektu
// (obiekty.ts), miejsce w tabeli, derby województwa, etap sezonu. Sektor gości ≥ 5% (min. 15) — Przepisy Licencyjne futsalu I.03 (PZPN V/85).
// Model: wypełnienie hali 25–95% (wyżej przy czołówce, derby i końcówce sezonu), bilet wg szczebla, transmisja: Futsal Ekstraklasa — każdy mecz
// w internecie, wybrane w TV; I liga — część w internecie; niżej — brak (model); plaża — turnieje finałowe w internecie.
import type { StanGry } from "../types";
import { losFP } from "./stan";
import { obiektDruzyny } from "./obiekty";
import { tabelaFP } from "./liga";
import type { LigaFP } from "./typy";

export const BILET: Record<number, [number, number]> = { 1: [15, 30], 2: [10, 20], 3: [0, 10], 4: [0, 5], 5: [0, 0] };
export interface FrekwencjaFP { widzowie: number; pojemnosc: number; goscie: number; bilet: number; przychod: number; transmisja: "TV i internet" | "internet" | "brak" }

export function frekwencjaMeczu(s: StanGry, L: LigaFP, kol: number, a: number, b: number): FrekwencjaFP {
  const r = losFP(s, "frekwencjaFP", L.key, kol, a, b); const gosp = L.druzyny[a], gosc = L.druzyny[b];
  const ob = obiektDruzyny(s, gosp.nazwa, gosp.miasto, L.dysc, L.poziom);
  const tab = L.wyniki.slice(0, kol).some(Boolean) ? tabelaFP(L) : []; const poz = (i: number) => (tab.findIndex((w) => w.i === i) + 1) || Math.ceil(L.druzyny.length / 2);
  const czolowka = (poz(a) <= 3 ? 0.15 : 0) + (poz(b) <= 3 ? 0.1 : 0); const koniec = kol >= L.terminarz.length - 3 ? 0.1 : 0; const derby = gosp.miasto && gosp.miasto === gosc.miasto ? 0.15 : 0;
  const wyp = Math.max(0.25, Math.min(0.95, 0.35 + czolowka + koniec + derby + (r.f() - 0.5) * 0.25));
  const widzowie = Math.round(ob.pojemnosc * wyp); const [bMin, bMax] = BILET[Math.max(1, Math.min(5, L.poziom + (L.dysc === "plaza" ? 1 : 0)))];
  const bilet = Math.round((bMin + r.f() * (bMax - bMin)) / 5) * 5; const goscie = Math.min(ob.sektorGosci, Math.round(widzowie * 0.04 * r.f() * 2));
  const transmisja = L.kod === "fEkstra" ? (r.szansa(0.25) ? "TV i internet" : "internet") : L.kod === "fI" || L.kod === "pEkstra" ? (r.szansa(0.5) ? "internet" : "brak") : "brak";
  return { widzowie, pojemnosc: ob.pojemnosc, goscie, bilet, przychod: widzowie * bilet, transmisja };
}
/** Bilans frekwencji drużyny w rozegranych meczach domowych sezonu. */
export function frekwencjaDruzyny(s: StanGry, L: LigaFP, druzyna: string) {
  const idx = L.druzyny.findIndex((d) => d.nazwa === druzyna); if (idx < 0 || L.dysc === "plaza") return undefined;
  const mecze = L.terminarz.flatMap((k, ki) => (L.wyniki[ki] ? k.filter(([a]) => a === idx).map(([a, b]) => frekwencjaMeczu(s, L, ki, a, b)) : []));
  if (!mecze.length) return { mecze: 0, srednia: 0, rekord: 0, przychod: 0, transmisje: 0 };
  return { mecze: mecze.length, srednia: Math.round(mecze.reduce((x, m) => x + m.widzowie, 0) / mecze.length), rekord: Math.max(...mecze.map((m) => m.widzowie)), przychod: mecze.reduce((x, m) => x + m.przychod, 0), transmisje: mecze.filter((m) => m.transmisja !== "brak").length };
}
