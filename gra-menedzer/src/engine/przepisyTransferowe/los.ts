// Los przepisów transferowych: deterministyczny z ziarna świata i klucza sprawy (te same wyniki w obu trybach kariery).
import type { StanGry } from "../types";
import { rng, type Rng } from "../generatorWydarzen/los";
import { stanSwiata } from "../generatorSwiata/stan";

export const losPT = (s: StanGry, ...cz: (string | number)[]): Rng => {
  let z = 0; try { z = stanSwiata(s).ziarno; } catch { /* świat bez kroniki */ }
  return rng(`przepisyTr|${z}|${cz.join("|")}`);
};
