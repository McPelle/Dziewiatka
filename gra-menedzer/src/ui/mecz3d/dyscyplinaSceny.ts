// Futsal i piłka plażowa w tej samej scenie meczu (MeczGrany3D) co 11 × 11 — jeden pipeline (WSPOLNE_ZASADY): ludzie, kamera,
// światło, fizyka, sędziowie i powtórki bez osobnej uproszczonej wersji. Różnice tylko z profilu dyscypliny sesji 3
// (ui/futsalPlaza/profilDyscypliny3d: Przepisy Gry w Futsal FIFA 2025/26, Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25).
// Ten plik to strukturalny opis profilu po stronie sceny (bez importu modułów sesji 3 — profil podaje wywołujący) i przeliczenie
// na wymiary rdzenia (rdzen/stale.ustawDyscypline) oraz nawierzchnię piłki (rdzen/pilka: e, mu, crr).
import type { WymiaryDyscypliny, Nawierzchnia } from "./rdzen/stale";
import type { Stadion3D } from "../three/stadion3d";

/** Kształt zgodny z ProfilDyscypliny3D sesji 3 (pola, których używa scena). */
export interface ProfilSceny {
  dyscyplina: "futsal" | "plaza";
  boisko: { dl: number; sz: number };
  bramka: { szer: number; wys: number; glebokosc: number; slupek: number };
  /** zawodników na boisku na drużynę (z bramkarzem) */ naStrone: number;
  pilka: { r: number; masa: number; e: number; mu: number; crr: number };
  sedziowie: { id: string; rola: string }[];
  /** hala / arena w kształcie Stadion3D (sesja 3: stadionFP) */ obiekt: (lekka: boolean) => Stadion3D;
  gestSedziego?: (wpis: unknown) => string | undefined;
  /** opcje postaci z Przepisu 4 (sesja 3): plaża { boso }, futsal { korki: "IC" } */ modelPostaci?: { boso?: true; korki?: "IC" };
  kamera: { wys: number; odl: number; fovPoz: number; wysPrzyBramce: number; odlPrzyBramce: number; fovPrzyBramce: number };
}

/** Wymiary rdzenia z profilu: boisko, bramka, piłka (obwód z promienia). Linie 11 × 11 nie dotyczą — pole karne hali liczy AI sesji 6. */
export function wymiaryZProfilu(p: ProfilSceny): WymiaryDyscypliny {
  return { boisko: { dl: p.boisko.dl, sz: p.boisko.sz }, bramka: { szer: p.bramka.szer, wys: p.bramka.wys, slupek: p.bramka.slupek, glebokosc: p.bramka.glebokosc },
    pilka: { obwod: 2 * Math.PI * p.pilka.r, masa: p.pilka.masa } };
}
/** Nawierzchnia piłki z profilu (parkiet: e z badania odbicia z Przepisu 2; piasek: MODEL sesji 3). */
export const podlozeZProfilu = (p: ProfilSceny): Nawierzchnia => ({ e: p.pilka.e, mu: p.pilka.mu, crr: p.pilka.crr });
