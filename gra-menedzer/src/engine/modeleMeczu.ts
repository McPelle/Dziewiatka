// P52 (przeniesione z claude/agent-herby-2117 cf8cf29f6, decyzja sesji nadrzędnej; pomiar powtórzony na tej gałęzi) — różnice modelu szybkiego (zagrajMecz) i modelu na żywo. Liczby NIE są tu wpisane ręcznie: pomiarModeli.json
// zapisuje skrypt scripts/statystyki-meczu/pomiar-modeli.ts (te same pary, izolacja stanu, ziarno w pliku).
// Gra pokazuje je jako ostrzeżenie: w ustawieniu trybu meczów tła i w relacji meczu policzonego modelem szybkim.
import pomiar from "./pomiarModeli.json"; // zapisuje scripts/statystyki-meczu/pomiar-modeli.ts --zapisz

export interface MiaryModelu { mecze: number; gole: number; wygraneGosp: number; remisy: number; wygraneGosci: number; zeroZero: number; zolte: number; czerwone: number; urazy: number }
export interface PomiarModeli { wersja: 1; ziarno: number; meczeNaSzczebel: number; szczeble: { poziom: number; szybki: MiaryModelu; naZywo: MiaryModelu }[] }
export const POMIAR_MODELI = pomiar as PomiarModeli;

/** Różnica istotna statystycznie (≈95%): odsetki — test dwóch proporcji; liczby na mecz — rozkład Poissona (wariancja = średnia). */
function istotna(a: number, b: number, jedn: "na mecz" | "%", n: number): boolean {
  if (n <= 0) return false;
  if (jedn === "%") { const p = (a + b) / 200; return Math.abs(a - b) / 100 > 1.96 * Math.sqrt((2 * p * (1 - p)) / n); }
  return Math.abs(a - b) > 1.96 * Math.sqrt((a + b) / n);
}

export interface RoznicaModeli { miara: string; szybki: number; naZywo: number; jedn: "na mecz" | "%" }
/** Istotne różnice na danym szczeblu (najbliższy zmierzony, gdy szczebla nie mierzono). */
export function roznicaModeli(poziom: number): { poziom: number; mecze: number; roznice: RoznicaModeli[] } | null {
  const sz = POMIAR_MODELI.szczeble; if (!sz.length) return null;
  const x = sz.reduce((a, b) => (Math.abs(b.poziom - poziom) < Math.abs(a.poziom - poziom) ? b : a));
  const A = x.szybki, B = x.naZywo;
  const kand: [string, keyof MiaryModelu, "na mecz" | "%"][] = [
    ["gole", "gole", "na mecz"], ["wygrane gospodarzy", "wygraneGosp", "%"], ["remisy", "remisy", "%"], ["0:0", "zeroZero", "%"],
    ["żółte kartki", "zolte", "na mecz"], ["czerwone kartki", "czerwone", "na mecz"], ["urazy", "urazy", "na mecz"],
  ];
  const n = Math.min(A.mecze, B.mecze);
  return { poziom: x.poziom, mecze: n, roznice: kand.filter(([, k, j]) => istotna(A[k], B[k], j, n)).map(([miara, k, jedn]) => ({ miara, szybki: A[k], naZywo: B[k], jedn })) };
}

/** Tekst ostrzeżenia dla gracza (null — brak istotnych różnic albo brak pomiaru). */
export function ostrzezenieModelu(poziom: number): string | null {
  const r = roznicaModeli(poziom); if (!r || !r.roznice.length) return null;
  const f = (v: number, j: string) => (j === "%" ? `${v.toFixed(0)}%` : v.toFixed(2).replace(".", ","));
  return `Model szybki różni się od meczu na żywo (pomiar ${r.mecze} meczów, ${r.poziom}. szczebel): ` +
    r.roznice.map((d) => `${d.miara} ${f(d.szybki, d.jedn)} zamiast ${f(d.naZywo, d.jedn)}${d.jedn === "na mecz" ? " na mecz" : ""}`).join(", ") + ".";
}
