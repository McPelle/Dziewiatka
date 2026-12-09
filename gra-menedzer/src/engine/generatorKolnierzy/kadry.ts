// Kołnierze reprezentacji: Polska (KOMPLETY_2026 — opis kroju z prezentacji jako podpowiedź) i rywale (strojeRywala).
import { kolnierzeDruzyny, type KompletWe } from "./generator";
import { druzynaKadry } from "./rejestr";

/** Podpowiedź rodziny kroju z opisu słownego kompletu („czerwony dekolt w serek (V)”, „okrągły”, „polo”). */
export function wskazowkaZOpisu(opis: string | undefined): string | undefined {
  const x = (opis ?? "").toLowerCase();
  return /serek|\bv\b|\(v\)/.test(x) ? "v" : /polo/.test(x) ? "polo" : /stójk|stojk/.test(x) ? "stojka" : /okrąg|okrag/.test(x) ? "okragly" : undefined;
}
const ROLA: Record<string, KompletWe["rola"]> = { domowy: "dom", wyjazdowy: "wyj", trzeci: "trzeci", dom: "dom", wyj: "wyj" };
/** Kody kołnierzy kompletów kadry (w kolejności wejścia; `rola`: domowy/wyjazdowy/trzeci/bramkarzN lub dom/wyj/trzeci/br). */
export function kolnierzeKadry(kraj: string, kat: string, komplety: { rola: string; baza: string; dodatek?: string; spodenki?: string; kolnierz?: string }[]): string[] {
  return kolnierzeDruzyny(druzynaKadry(kraj, kat), komplety.map((k) => ({ rola: ROLA[k.rola] ?? "br", baza: k.baza, dodatek: k.dodatek ?? k.spodenki ?? "#ffffff", wskazowka: wskazowkaZOpisu(k.kolnierz) ?? k.kolnierz })));
}
