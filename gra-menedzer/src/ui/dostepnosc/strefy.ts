// P118 (2.1.18): kolory stref tabeli (awans, puchary, baraże, spadek) — podstawowe i w trybie dla daltonistów (Okabe–Ito).
// Czysty moduł (bez komponentów) — wspólny dla wiersza tabeli, legendy i testera.
import MOTYW from "../motywGry.json"; // te same kolory co styl.ts (K = MOTYW.kolory) — bez react-native, moduł czysty
const K = MOTYW.kolory;
import { trybDaltonizmu } from "./index";
import { OKABE_ITO } from "./kolory";

const STREFY_BAZA = { awans: K.zielony, lm: "#5aa9ff", le: "#ff9f43", lk: "#2ed3b7", barazA: "#7fd0ff", barazU: "#ffb347", spadek: K.czerwony } as const; // P6: + miejsca pucharowe (jak ds/ekrany)
/** P118: tryb dla daltonistów — paleta Okabe–Ito (awans niebieski, spadek cynober — rozróżnialne przy każdym typie). */
export const STREFY_DALTONIZM: Record<keyof typeof STREFY_BAZA, string> = { awans: OKABE_ITO.niebieski, lm: OKABE_ITO.niebo, le: OKABE_ITO.pomaranczowy, lk: OKABE_ITO.zielony, barazA: OKABE_ITO.niebo, barazU: OKABE_ITO.zolty, spadek: OKABE_ITO.cynober };
/** Kolory stref tabeli — wspólne dla wiersza i legendy (odczyt zależy od trybu dla daltonistów, P118). */
export const KOLOR_STREFY = Object.defineProperties({}, Object.fromEntries((Object.keys(STREFY_BAZA) as (keyof typeof STREFY_BAZA)[]).map((k) => [k, { enumerable: true, get: () => (trybDaltonizmu() === "brak" ? STREFY_BAZA[k] : STREFY_DALTONIZM[k]) }]))) as { readonly [K in keyof typeof STREFY_BAZA]: string };
/** P118: znak strefy (nie tylko kolor — WCAG 2.1, kryterium 1.4.1) w trybie dla daltonistów. */
export const ZNAK_STREFY: Record<keyof typeof STREFY_BAZA, string> = { awans: "▲", lm: "★", le: "☆", lk: "☆", barazA: "△", barazU: "▽", spadek: "▼" };
export type Strefa = keyof typeof STREFY_BAZA;

/** Strefa miejsca (0-based i) wg stref ligi — wspólne dla zakładki Tabela i kafla „Tabela wokół Ciebie” (przeniesione z WierszTabeli, Z16). */
export function strefaMiejsca(i: number, n: number, z: { awans: number; spadek: number; barazA: [number, number] | null; barazU: [number, number] | null; pomin?: number[] }): Strefa | null {
  // `pomin` — miejsca drużyn bez prawa awansu (rezerwy): strefa awansu i baraży przesuwa się na kolejne drużyny tabeli
  const pom = z.pomin ?? [];
  const skok = pom.filter((m) => m <= i).length; // pominięte drużyny powyżej
  const bez = pom.includes(i + 1);
  const j = i - skok; // miejsce wśród drużyn uprawnionych do awansu (0-based)
  const w = (r: [number, number] | null, x: number) => !!r && x + 1 >= r[0] && x + 1 <= r[1];
  if (!bez && j < z.awans) return "awans";
  if (i >= n - z.spadek) return "spadek";
  if (!bez && w(z.barazA, j)) return "barazA";
  return w(z.barazU, i) ? "barazU" : null;
}
