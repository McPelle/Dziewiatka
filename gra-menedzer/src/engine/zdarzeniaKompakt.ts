// Krótki zapis przebiegu meczu tła (Wynik.zt) — strzelcy, kartki i urazy meczów WSZYSTKICH lig piramidy (≈72 B/mecz,
// ≈130–150 KB/sezon przy 9 ligach; wyniki lig są czyszczone co sezon), które gra liczy szybkim
// modelem (bez pełnych zdarzeń). Kilkadziesiąt bajtów na mecz zamiast kilku KB: relacja w karcie meczu (terminarz ligi,
// wyniki kolejki) bez puchnięcia zapisu. Format: wpisy „<min><typ><idZawodnika>” rozdzielone przecinkami; typ:
//   g gol, k gol z karnego, s gol samobójczy (id = autor samobója), z żółta, c czerwona, u uraz; WIELKA litera = drużyna gości.
// Bez importów poza typami (wołane z engine/mecz.ts).
import type { Wynik, Zdarzenie } from "./types";

const TYP: Record<string, Zdarzenie["typ"]> = { g: "gol", k: "gol", s: "samoboj", z: "zolta", c: "czerwona", u: "kontuzja" };

/** Zdarzenia meczu → krótki napis (undefined, gdy nic do zapisania). */
export function kompaktZdarzen(zd: readonly Zdarzenie[], domId: string): string | undefined {
  const out: string[] = [];
  for (const e of zd) {
    let t: string | null = null;
    if (e.typ === "gol") t = e.opis === "rzut karny" ? "k" : "g";
    else if (e.typ === "samoboj") t = "s";
    else if (e.typ === "zolta") t = "z";
    else if (e.typ === "czerwona") t = "c";
    else if (e.typ === "kontuzja") t = "u";
    if (!t || /[,]/.test(e.zawodnikId)) continue;
    out.push(`${Math.max(0, Math.round(e.min))}${e.klubId === domId ? t : t.toUpperCase()}${e.zawodnikId}`);
  }
  return out.length ? out.join(",") : undefined;
}

/** Krótki napis → zdarzenia (do relacji). Opis samobója składa UI z nazwiska. */
export function rozkodujZdarzenia(zt: string, domId: string, goscId: string): Zdarzenie[] {
  const out: Zdarzenie[] = [];
  for (const w of zt.split(",")) {
    const m = w.match(/^(\d+)([a-zA-Z])(.*)$/); if (!m) continue;
    const t = m[2].toLowerCase(), typ = TYP[t]; if (!typ) continue;
    const klubId = m[2] === t ? domId : goscId;
    out.push({ min: +m[1], klubId, typ, zawodnikId: m[3], opis: t === "k" ? "rzut karny" : t === "s" ? "gol samobójczy" : "" });
  }
  return out.sort((a, b) => a.min - b.min);
}

/** Wynik z rozwiniętymi zdarzeniami (pełne — bez zmian; mecz tła z `zt` — rozkodowane). */
export function wynikDoRelacji(w: Wynik): Wynik {
  if (w.zdarzenia || !w.zt) return w;
  return { ...w, zdarzenia: rozkodujZdarzenia(w.zt, w.dom, w.gosc) };
}
