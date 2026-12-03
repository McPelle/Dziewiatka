// Leniwe ładowanie dźwięku przestrzennego meczu (src/ui/dzwiek/przestrzen/*): osobny kawałek JS pobierany dopiero
// na starcie meczu. Paczka startowa ma tylko ten mały moduł (bez Web Audio grafu, bez generatorów otoczenia OSM).
import type { StanGry } from "../../engine/types";
import type * as Przestrzen from "../dzwiek/przestrzen";
import { przestrzenWlaczona } from "../dzwiek/przestrzen/ustawienia";

type Mod = typeof Przestrzen;
let mod: Mod | null = null, ladowanie: Promise<Mod> | null = null;
let kamera: { poz: [number, number, number]; cel: [number, number, number] } | null = null;

/** Wołać zaraz po dzwiekMeczu.start(...) (MeczNaZywo). */
export function wlaczDzwiekPrzestrzenny(s: StanGry, m: Parameters<Mod["uruchom"]>[1], o: { widzow: number; pogoda?: string; godz?: string; noc?: boolean; wid3D?: boolean }) {
  if (!przestrzenWlaczona()) return;
  ladowanie ??= import("../dzwiek/przestrzen").then((x) => (mod = x));
  void ladowanie.then((x) => x.uruchom(s, m, o)).then(() => { if (kamera) mod?.ustawKamere(kamera.poz, kamera.cel); }).catch(() => undefined);
}
/** Kamera widoku 3D (pozycja, punkt patrzenia; układ boiska) — tanie, można wołać co klatkę. */
export function ustawKamereDzwieku(poz: [number, number, number], cel: [number, number, number]) { kamera = { poz, cel }; mod?.ustawKamere(poz, cel); }
/** Komentarz/lektor spoza speechSynthesis: przyciszanie trybun na czas mówienia. */
export function mowienieKomentatora(wl: boolean) { mod?.mowienie(wl); }
export function wylaczDzwiekPrzestrzenny() { mod?.zatrzymaj(); }
