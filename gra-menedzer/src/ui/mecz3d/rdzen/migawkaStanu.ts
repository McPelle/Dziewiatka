// Migawka stanu meczu 3D (sesja 4, dla zapisu w trakcie meczu — sesja 2): pełny stan odgrywacza (piłka z flagą siatki,
// ciała zawodników i sędziów, kolejka zadań z silnika, lot piłki, plan minuty, czasy, liczniki, generator losowy Los)
// zapisany jako graf JSON z zachowaniem współdzielonych odwołań (to samo ciało w mapie `ciala` i w drużynie AI).
// Po odtworzeniu kolejne kroki są identyczne krok w krok jak bez przerwy (test: scripts/mecz3d/kontrole.ts, sekcja 141).
// Bez funkcji i opcji (o: AI, pogoda) — te tworzy na nowo `odgrywaczMeczu` z tego samego meczu.
import { Los } from "./los";

type Wezel = { t: "o" | "a" | "m" | "s" | "los"; v: unknown };
export interface MigawkaGrafu { wersja: 1; korzen: number; wezly: Wezel[] }

/** Zapis obiektu (bez kluczy z `pomin`) jako grafu. */
export function zapiszGraf(korzen: object, pomin: ReadonlySet<string> = new Set()): MigawkaGrafu {
  const id = new Map<object, number>(), wezly: Wezel[] = [];
  const wartosc = (x: unknown): unknown => {
    if (x === null || typeof x !== "object") return typeof x === "number" && !Number.isFinite(x) ? { n: String(x) } : x;
    return { r: obiekt(x as object) };
  };
  const obiekt = (x: object, korz = false): number => {
    const z = id.get(x); if (z !== undefined) return z;
    const i = wezly.length; id.set(x, i); wezly.push({ t: "o", v: null });
    if (x instanceof Los) wezly[i] = { t: "los", v: (x as unknown as { s: number }).s };
    else if (x instanceof Map) wezly[i] = { t: "m", v: [...x].map(([k, v]) => [wartosc(k), wartosc(v)]) };
    else if (x instanceof Set) wezly[i] = { t: "s", v: [...x].map(wartosc) };
    else if (Array.isArray(x)) wezly[i] = { t: "a", v: x.map(wartosc) };
    else {
      const o: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(x)) { if (korz && pomin.has(k)) continue; if (typeof v === "function") continue; o[k] = wartosc(v); }
      wezly[i] = { t: "o", v: o };
    }
    return i;
  };
  return { wersja: 1, korzen: obiekt(korzen, true), wezly };
}

/** Odtworzenie grafu: zwraca obiekt korzenia (pola do przepisania na żywy obiekt). */
export function wczytajGraf(m: MigawkaGrafu): Record<string, unknown> {
  const gotowe: unknown[] = new Array(m.wezly.length);
  const wartosc = (x: unknown): unknown => {
    if (x && typeof x === "object") { const q = x as { r?: number; n?: string }; if (q.r !== undefined) return zbuduj(q.r); if (q.n !== undefined) return Number(q.n); }
    return x;
  };
  const zbuduj = (i: number): unknown => {
    if (gotowe[i] !== undefined) return gotowe[i];
    const w = m.wezly[i];
    if (w.t === "los") { const l = Object.create(Los.prototype) as { s: number }; l.s = w.v as number; return (gotowe[i] = l); }
    if (w.t === "m") { const mp = new Map(); gotowe[i] = mp; for (const [k, v] of w.v as [unknown, unknown][]) mp.set(wartosc(k), wartosc(v)); return mp; }
    if (w.t === "s") { const st = new Set(); gotowe[i] = st; for (const v of w.v as unknown[]) st.add(wartosc(v)); return st; }
    if (w.t === "a") { const a: unknown[] = []; gotowe[i] = a; for (const v of w.v as unknown[]) a.push(wartosc(v)); return a; }
    const o: Record<string, unknown> = {}; gotowe[i] = o;
    for (const [k, v] of Object.entries(w.v as Record<string, unknown>)) o[k] = wartosc(v);
    return o;
  };
  return zbuduj(m.korzen) as Record<string, unknown>;
}
