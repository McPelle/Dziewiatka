// Trzy komplety z pola KAŻDEJ kadry (paczka 3, #809–812): młodzieżówka z własnymi, ale niepełnymi strojami dostaje brakujący
// rodzaj z kadry A (ta sama federacja i producent), ale tylko gdy odróżnia się od jej własnych kompletów (prawidło 4 Przepisów gry:
// barwy obu drużyn muszą się różnić — trzeci komplet istnieje właśnie po to). Gdy żaden komplet kadry A nie pasuje — komplet
// rezerwowy z klasycznych barw rezerwowych kadr (granat, czerń, antracyt, bordo, butelkowa zieleń, ecru, błękit), deterministycznie.
// Bez importów z UI (silnik). Używają: index.ts (kompletyZ — podgląd, mecz świata) i stroje.ts (generator reprezentacji — mecze Polski).

export type RodzajK = "domowy" | "wyjazdowy" | "trzeci";
export interface KompletZ { koszulka: string; spodenki: string; getry: string; kolor2?: string; wzor?: string; kolnierz?: string; rekawy?: string; rodzaj?: RodzajK; generowany?: boolean; sezon?: string; zBarwNarodowych?: boolean }

const rgb = (h: string) => { const n = parseInt(h.replace("#", "").slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
/** Odległość barw (redmean) — ta sama skala co ui/strojeDane.roznicaKolorow i buduj.py (roznica). */
export function roznicaZ(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b); const rm = (r1 + r2) / 2;
  return Math.sqrt((2 + rm / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rm) / 256) * (b1 - b2) ** 2);
}
export const PROG_ROZNICY = 130;
const REZ = ["#14213d", "#151515", "#3d4149", "#6b1a2a", "#0f4d33", "#ece4cf", "#6fa8dc"];
const hasz = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const ciemny = (h: string) => { const [r, g, b] = rgb(h); return r * 0.299 + g * 0.587 + b * 0.114 < 128; };

/** Uzupełnia listę własnych kompletów kadry do 3 (domowy, wyjazdowy, trzeci): z kadry A (rozróżnialny), inaczej rezerwowy.
 *  Zwraca komplety w kolejności rodzajów, z `zA` (z kadry A) albo `generowany` (rezerwowy gry). */
export function uzupelnijDo3<T extends KompletZ>(kraj: string, wlasne: T[], a: T[]): (T & { zA?: boolean })[] {
  const out: (T & { zA?: boolean })[] = wlasne.map((c, i) => ({ ...c, rodzaj: c.rodzaj ?? (["domowy", "wyjazdowy", "trzeci"] as const)[i] }));
  const rodzaje: RodzajK[] = ["domowy", "wyjazdowy", "trzeci"];
  const rozna = (k: string) => out.every((o) => roznicaZ(k, o.koszulka) >= PROG_ROZNICY);
  for (const r of rodzaje) {
    if (out.some((o) => o.rodzaj === r)) continue;
    const zA = [a.find((x) => x.rodzaj === r), ...a].filter((x): x is T => !!x && rozna(x.koszulka))[0];
    if (zA) { out.push({ ...zA, rodzaj: r, zA: true }); continue; }
    const h = hasz(kraj + r);
    const kos = [...REZ.slice(h % REZ.length), ...REZ.slice(0, h % REZ.length)].find(rozna);
    if (!kos) continue;
    out.push({ koszulka: kos, spodenki: kos, getry: kos, kolor2: ciemny(kos) ? "#ffffff" : "#151515", rodzaj: r, generowany: true } as unknown as T & { zA?: boolean });
  }
  return out.sort((x, y) => rodzaje.indexOf(x.rodzaj!) - rodzaje.indexOf(y.rodzaj!));
}
