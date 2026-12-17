// Paczka P11 (pkt 42c) — wspólne: ścieżki pamięci narzędzia (poza repozytorium) i pomiar proporcji twarzy z punktów.
// Proporcje liczone tak samo na zdjęciu-wzorze i na renderze NASZEJ głowy (ten sam detektor) — błąd dopasowania = różnica.
import path from "node:path";
import { SCR, KATALOG_DOMYSLNY } from "../paczka-p8/osoby";

export const KAT = KATALOG_DOMYSLNY;
export const P11 = path.join(SCR, "p11_cache");
export const PLIK_PUNKTOW = path.join(P11, "punkty.json");
export const KADRY = path.join(P11, "kadry");

export interface ZapisPunktow { bajty: number; ok: boolean; powod?: string; r?: number; pk?: number[]; yaw?: number; mim?: Record<string, number> }

/** Punkty zapisane ×10 (int) → px. */
export const punktyZapisu = (z: ZapisPunktow): number[] => (z.pk ?? []).map((x) => x / 10);

/** Proporcje twarzy (bez jednostek, niezależne od skali kadru) z 478 punktów detektora (x, y, z co 3).
 *  Nazwa → wartość. Mierzone en face; przy obrocie głowy szerokości mnożymy przez 1/cos(yaw) (przybliżenie). */
export const NAZWY_PROPORCJI = [
  "dl_twarzy", // wysokość (czoło 10 → podbródek 152) / szerokość kości policzkowych (234–454)
  "szczeka", // szerokość żuchwy (kąty 172–397) / szer. policzkowa
  "zuchwa_dol", // szerokość dolnej żuchwy (136–365) / szer. policzkowa
  "broda_szer", // szerokość podbródka (148–377) / szer. policzkowa
  "broda_dl", // wargi dolne (17) → podbródek (152) / wysokość twarzy
  "skronie", // szerokość skroni (71–301) / szer. policzkowa
  "nos_dl", // nasada (168) → podstawa nosa (2) / wysokość twarzy
  "nos_szer", // skrzydełka (64–294) / rozstaw wewnętrznych kącików oczu (133–362)
  "usta_szer", // kąciki ust (61–291) / szer. policzkowa
  "usta_wys", // czerwień warg: (0→17) / wysokość twarzy
  "oczy_rozstaw", // wewnętrzne kąciki (133–362) / zewnętrzne (33–263)
  "oczy_wys", // otwarcie oczu (159–145, 386–374) / szerokość oka
  "brwi_wys", // brew (105, 334) → oko (159, 386) / wysokość twarzy
  "czolo", // czoło (10) → linia brwi (9) / wysokość twarzy
  "srodek", // linia brwi (9) → podstawa nosa (2) / wysokość twarzy
  "policzki", // szerokość na wysokości ust (58–288 ... ) / szer. policzkowa (pełność dolnej części)
] as const;
export type Proporcje = Record<(typeof NAZWY_PROPORCJI)[number], number>;

export function proporcje(p: ArrayLike<number>): Proporcje {
  const P = (i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
  const d2 = (a: number, b: number) => { const A = P(a), B = P(b); return Math.hypot(A[0] - B[0], A[1] - B[1]); };
  // obrót: z punktów — szerokość pozioma jest skrócona o cos(yaw); długość pionowa nie
  const A = P(234), B = P(454), dz = B[2] - A[2], dx = B[0] - A[0];
  const cos = Math.max(0.6, Math.abs(dx) / Math.max(1e-6, Math.hypot(dx, dz)));
  const sz = (a: number, b: number) => d2(a, b) / cos;
  const W = sz(234, 454), H = d2(10, 152);
  const okoW = (sz(33, 133) + sz(263, 362)) / 2, okoH = (d2(159, 145) + d2(386, 374)) / 2;
  return {
    dl_twarzy: H / W, szczeka: sz(172, 397) / W, zuchwa_dol: sz(136, 365) / W, broda_szer: sz(148, 377) / W, broda_dl: d2(17, 152) / H,
    skronie: sz(71, 301) / W, nos_dl: d2(168, 2) / H, nos_szer: sz(64, 294) / sz(133, 362), usta_szer: sz(61, 291) / W, usta_wys: d2(0, 17) / H,
    oczy_rozstaw: sz(133, 362) / sz(33, 263), oczy_wys: okoH / okoW, brwi_wys: ((d2(105, 159) + d2(334, 386)) / 2) / H,
    czolo: d2(10, 9) / H, srodek: d2(9, 2) / H, policzki: sz(58, 288) / W,
  };
}
