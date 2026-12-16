// Czapka zimowa sztabu (łatka 1.12, poprawka po przeglądzie zrzutów): klubowa czapka z dzianiny, nie czapka Mikołaja.
// Reguła (jedna dla kreatora menedżera, meczu 3D, szatni i podglądu 360°):
//  • korpus w barwie klubu — tej bardziej kolorowej (czerwono-biali: czerwony korpus), pompon w drugiej barwie,
//  • wywinięty otok ZAWSZE w barwie korpusu lub jej ciemniejszym odcieniu (nigdy biały otok na kolorowym korpusie),
//  • dzianinowy prążek (pionowe żeberka — tekstura w ubiorSztabu3d),
//  • pompon mniejszy, w barwie dodatkowej — albo bez pompona (wybór w kreatorze: „Z pomponem” / „Bez pompona”),
//  • kombinacja czerwony korpus + biały otok + biały pompon nie występuje nigdy (straż `czapkaSwiateczna`).
// Czysta logika (bez three.js) — testy: scripts/poprawki-zrzutow/tester.ts.

export interface WzorCzapkiZimowej { korpus: string; otok: string; /** null = bez pompona */ pompon: string | null; prazek: true }

const rgb = (h: string): [number, number, number] => {
  const x = h.replace("#", ""); const p = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6);
  const n = parseInt(p, 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
/** Luminancja względna (sRGB → liniowe), jak dotąd w ubiorSztabu3d (THREE.Color). */
export const jasnoscKoloru = (h: string) => { const [r, g, b] = rgb(h); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
/** Ciemniejszy odcień tej samej barwy (otok). */
export const przyciemnij = (h: string, f = 0.68) => { const [r, g, b] = rgb(h); return hex(r * f, g * f, b * f); };

function hsl(h: string): { h: number; s: number; l: number } {
  const [r, g, b] = rgb(h); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; if (hh < 0) hh += 360;
  return { h: hh, s, l };
}
/** Odcień barwy (0–360°). */
export const odcien = (h: string) => hsl(h).h;
/** Czerwień (także bordo i malina): odcień ±20° od czerwieni, wyraźnie nasycona. */
export const czerwony = (h: string) => { const c = hsl(h); return c.s > 0.4 && c.l > 0.12 && c.l < 0.75 && (c.h <= 20 || c.h >= 340); };
/** Biel / złamana biel / bardzo jasna szarość. */
export const bialy = (h: string) => { const c = hsl(h); return c.l > 0.82 && (c.s < 0.35 || c.l > 0.93); };
/** Czapka „świąteczna”: czerwony korpus + biały otok + biały pompon — zakazana kombinacja. */
export const czapkaSwiateczna = (w: WzorCzapkiZimowej) => czerwony(w.korpus) && bialy(w.otok) && w.pompon != null && bialy(w.pompon);

/** Nasycenie barwy w praktyce (chroma 0..1): czerwień, granat, zieleń wysoko; biel, czerń, szarość ≈ 0. */
const chroma = (h: string) => { const [r, g, b] = rgb(h); return Math.max(r, g, b) - Math.min(r, g, b); };

/** Wzór czapki zimowej z barw ubioru sztabu: `barwyKlubu` (gdy znane) — korpus w barwie bardziej kolorowej, pompon w drugiej;
 *  bez nich — kolor odzieży (ciemny strój formalny → barwa dodatkowa). */
export function wzorCzapkiZimowej(ub: { kolor: string; dodatek: string; barwyKlubu?: [string, string] }, pompon = true): WzorCzapkiZimowej {
  let korpus: string, druga: string | null;
  if (ub.barwyKlubu) {
    const [a, b] = ub.barwyKlubu;
    // bardziej kolorowa barwa na korpus; dwie bezbarwne (czarno-biali) — ciemniejsza, żeby czapka nie była biała z szarym otokiem
    [korpus, druga] = chroma(a) + 0.08 >= chroma(b) ? (chroma(a) < 0.15 && chroma(b) < 0.15 && jasnoscKoloru(b) < jasnoscKoloru(a) ? [b, a] : [a, b]) : [b, a];
  } else {
    korpus = jasnoscKoloru(ub.kolor) < 0.12 ? ub.dodatek : ub.kolor;
    druga = korpus.toLowerCase() !== ub.dodatek.toLowerCase() ? ub.dodatek : jasnoscKoloru(ub.kolor) >= 0.12 ? ub.kolor : null;
  }
  // otok: ciemniejszy odcień korpusu (przy bardzo ciemnym korpusie — ta sama barwa)
  const otok = jasnoscKoloru(korpus) < 0.01 ? korpus : przyciemnij(korpus);
  // pompon: druga barwa klubu (mały), a gdy zlewa się z korpusem — w barwie otoku
  const pom = !pompon ? null : druga && Math.abs(jasnoscKoloru(druga) - jasnoscKoloru(korpus)) > 0.02 ? druga : otok;
  const w: WzorCzapkiZimowej = { korpus, otok, pompon: pom, prazek: true };
  if (czapkaSwiateczna(w)) { w.otok = przyciemnij(korpus); w.pompon = pompon ? w.otok : null; } // straż (otok i tak jest ciemny)
  return w;
}
