// Środowisko testów headless: zaślepki modułów natywnych (react-native, AsyncStorage) i deterministyczna losowość.
// MUSI być importowane jako pierwsze (przed silnikiem i src/ui/zapis.ts).
import Module from "node:module";
import path from "node:path";

const ZASLEPKI: Record<string, string> = {
  "react-native": path.join(__dirname, "zaslepki", "react-native.js"),
  "@react-native-async-storage/async-storage": path.join(__dirname, "zaslepki", "async-storage.js"),
};
const M = Module as unknown as { _resolveFilename: (req: string, ...r: unknown[]) => string };
const oryg = M._resolveFilename;
M._resolveFilename = function (req: string, ...r: unknown[]) { return ZASLEPKI[req] ?? oryg.call(this, req, ...r); };

/** mulberry32 — szybki PRNG z 32-bitowego ziarna. */
export function prng(ziarno: number): () => number {
  let a = ziarno >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const losOryg = Math.random;
const teraz0 = Date.now;
/** Podmienia Math.random i Date.now na deterministyczne (ziarno kariery) — ten sam przebieg da się odtworzyć. */
export function ustawZiarno(ziarno: number) {
  Math.random = prng(ziarno);
  let zegar = Date.UTC(2026, 6, 1) + (ziarno % 1000) * 1000;
  Date.now = () => (zegar += 7);
}
export function przywrocLosowosc() { Math.random = losOryg; Date.now = teraz0; }
/** Hash tekstu → 32 bity (ziarna pochodne). */
export function hash(t: string): number { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
