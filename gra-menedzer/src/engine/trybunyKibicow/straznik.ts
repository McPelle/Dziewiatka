// Łatka 1.10 — strażnik unikalności opraw W CAŁEJ GRZE: hasz projektu (to, co widać na trybunie: rodzaj, warstwy płótna,
// barwy, hasło, pas dolny, motyw, pirotechnika; herb — tylko z nazwą klubu, bo herb każdego klubu jest inny) zapisany
// w s.trybunyKibicow.hasze. Generator odrzuca projekt, którego hasz już jest — dwie identyczne oprawy nie pojawią się
// nigdzie w świecie gry (także u dwóch różnych klubów o tych samych barwach).
import type { StanGry } from "../types";
import type { OprawaRender } from "../generatorKibicow/typy";
import { zapewnijTrybuny } from "./stan";

/** FNV-1a 32-bit z zadanym ziarnem. */
function fnv(t: string, h0: number): number {
  let h = h0 >>> 0;
  for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/** Hasz 64-bitowy (dwa niezależne FNV) jako tekst base36 — krótki w zapisie, kolizje praktycznie wykluczone. */
export const hasz64 = (t: string) => fnv(t, 2166136261).toString(36) + fnv(t, 0x9747b28c).toString(36);

export interface ProjektOprawy { rodzaj: string; motyw: string; haslo: string; uklad: string; kolory: string[]; pasDolny?: string; render?: OprawaRender; herbKlubu?: string; pirotechnika: boolean; wedrujaca?: string; elementy?: string[] }

/** Postać kanoniczna projektu (bez czasu pokazu, minuty, podpisu, rozmiaru płótna, liczby rac i pól opisowych — ten sam
 *  projekt w innym rozmiarze to nadal ta sama oprawa). Liczba flag/kartonów w warstwach zależy od liczby kibiców — zaokrąglamy. */
export function haszProjektu(p: ProjektOprawy): string {
  const r = p.render;
  const warstwy = r ? JSON.stringify(r.warstwy, (k, v) => (k === "opis" ? undefined : k === "ile" || k === "kolumny" || k === "wiersze" ? Math.round(v / 10) : typeof v === "number" ? Math.round(v * 100) / 100 : v)) : "";
  const kanon = [p.rodzaj, p.motyw, p.haslo, p.uklad, p.kolory.join(","), p.pasDolny ?? "", warstwy, r?.miejsce ?? "",
    r?.pirotechnika ? `p${r.pirotechnika.stroboskopy ? "s" : ""}${r.pirotechnika.dym ?? ""}` : p.pirotechnika ? "p" : "", p.herbKlubu ?? "", p.wedrujaca ?? "", (p.elementy ?? []).join("+")].join("|");
  return hasz64(kanon);
}

const _zbior = new WeakMap<string[], { n: number; set: Set<string> }>();
function zbior(s: StanGry): Set<string> {
  const l = zapewnijTrybuny(s).hasze; let c = _zbior.get(l);
  if (!c || c.n !== l.length) { c = { n: l.length, set: new Set(l) }; _zbior.set(l, c); }
  return c.set;
}
/** Czy taki projekt już był gdziekolwiek w grze. */
export const projektZajety = (s: StanGry, h: string) => zbior(s).has(h);
/** Rezerwuje projekt (po pokazaniu). Zwraca false, gdy już był. */
export function zarezerwujProjekt(s: StanGry, h: string): boolean {
  const set = zbior(s); if (set.has(h)) return false;
  const l = zapewnijTrybuny(s).hasze; l.push(h); set.add(h); _zbior.set(l, { n: l.length, set });
  return true;
}
/** Liczba pokazanych (unikalnych) projektów w całej grze. */
export const liczbaProjektow = (s: StanGry) => zapewnijTrybuny(s).hasze.length;
