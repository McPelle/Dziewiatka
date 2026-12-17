// Obrazy 3D przedmiotów — typy wspólne (bez three.js).
/** Trofeum (model z Blendera albo forma), medal, herb klubu jako odznaka 3D. Wymiary w pikselach URZĄDZENIA. */
export type OpcjePrzedmiotu =
  | { rodzaj: "trofeum"; /** model z trofea.glb (np. ekstraklasa, pp, liga1, pp_slaskie) */ model?: string | null; forma?: string; szer: number; wys: number }
  | { rodzaj: "medal"; medal: "zloty" | "srebrny" | "brazowy"; /** kolor wstążki */ wstazka?: string; szer: number; wys: number }
  | { rodzaj: "herb"; /** obraz herbu (adres zasobu / data:) */ uri: string; /** barwa klubu — krawędź odznaki */ kolor?: string; szer: number; wys: number };
