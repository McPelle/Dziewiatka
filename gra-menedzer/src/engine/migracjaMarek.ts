// 1.6.3: zmiany nazw fikcyjnych marek w zapisach. Indeksy PRODUCENCI (sezon.ts) bez zmian — zmienia się tylko napis.
// Migracja przechodzi raz po całym stanie i zamienia dawną nazwę jako całe słowo (umowy sponsorów, oferty, wiadomości,
// historia, klucze słowników). Idempotentna: po zamianie dawnej nazwy już nie ma.
export const DAWNE_NAZWY_MAREK: Record<string, string> = {
  Pumax: "Wichura", // za blisko prawdziwej marki sportowej
};
const WZOR = new RegExp(`\\b(${Object.keys(DAWNE_NAZWY_MAREK).join("|")})\\b`, "g");
const zamien = (t: string) => t.replace(WZOR, (x) => DAWNE_NAZWY_MAREK[x] ?? x);

/** Zamienia dawne nazwy marek w całym stanie (w miejscu). Zwraca liczbę zmienionych napisów. */
export function migrujNazwyMarek(stan: unknown): number {
  let n = 0; const widziane = new WeakSet<object>();
  const idz = (o: unknown): void => {
    if (!o || typeof o !== "object" || widziane.has(o as object)) return; widziane.add(o as object);
    if (Array.isArray(o)) { for (let i = 0; i < o.length; i++) { const v = o[i]; if (typeof v === "string") { WZOR.lastIndex = 0; if (WZOR.test(v)) { o[i] = zamien(v); n++; } } else idz(v); } return; }
    const r = o as Record<string, unknown>;
    for (const k of Object.keys(r)) {
      const v = r[k];
      if (typeof v === "string") { WZOR.lastIndex = 0; if (WZOR.test(v)) { r[k] = zamien(v); n++; } } else idz(v);
      WZOR.lastIndex = 0;
      if (WZOR.test(k)) { const nk = zamien(k); if (!(nk in r)) { r[nk] = r[k]; delete r[k]; n++; } }
    }
  };
  idz(stan);
  return n;
}
