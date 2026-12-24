// Pkt 47 cz. 2 (sesja 2): kwestia osoby bez powtórek — ta sama osoba (klucz: rola + klub/kategoria/imię) nie powtarza tej samej
// kwestii, dopóki ma w puli inne. Pamięć: strażnik unikalności zapisu (generatorRozmow/unikat) — hasz pary (osoba, kwestia),
// więc dwie RÓŻNE osoby mogą powiedzieć to samo. Deterministyczne (bez losowania) — sim = live.
import type { StanGry } from "../types";
import { haszDna } from "../dna";
import { unikalnie } from "./unikat";

export function kwestiaOsoby(s: StanGry, klucz: string, pula: readonly string[]): string {
  if (pula.length <= 1) return pula[0] ?? "";
  const h = haszDna(klucz) >>> 0, n = pula.length;
  return unikalnie(s, (p) => pula[(h + p) % n], (w) => `«${klucz}» ${w}`, { max: n }).wynik;
}
