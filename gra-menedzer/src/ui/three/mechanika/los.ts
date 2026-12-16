// Deterministyczny „los” mechaniki meczu 3D (łatka 1.11.1): skrót z klucza (mecz, minuta, odcinek, zawodnik) zamiast
// Math.random — ten sam mecz i ziarno dają ten sam obraz na boisku (powtórka, kariera zawodnika i menedżera widzą to samo),
// a widok 3D nie zużywa strumienia losowania silnika meczu (nie przesuwa wyników).

/** FNV-1a 32 bit + mieszanie (splitmix) — szybkie i stabilne między przeglądarką a Node. */
export function skrot(...k: (string | number | undefined)[]): number {
  let h = 2166136261;
  for (const x of k) { const t = x === undefined ? "~" : typeof x === "number" ? (Number.isInteger(x) ? String(x) : x.toFixed(3)) : x;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 0x7c; h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return h >>> 0;
}
/** Liczba [0, 1) z klucza. */
export const los01 = (...k: (string | number | undefined)[]) => skrot(...k) / 4294967296;
/** Generator strumieniowy (mulberry32) z klucza — gdy potrzeba kilku liczb w jednym miejscu. */
export function strumien(...k: (string | number | undefined)[]): () => number {
  let a = skrot(...k) || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
