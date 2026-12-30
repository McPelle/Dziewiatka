// 2.2.0: cieszynka strzelca (wybór zawodnika + sytuacja meczu) — osobno od realiaMeczu, bo woła ją rdzeń meczu (most.ts), który działa
// i jest testowany bez ekranu: tu NIE wolno importować modułów UI (react-native, naszywkiObraz).
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { jestDerby } from "../../engine/derby";
import { cieszynkaMeczu } from "../../engine/szatnia/cieszynki";
import { cieszynkaNaGol } from "../../engine/kreatorZawodnika/api3d";
import { planCieszynki, type PlanCieszynki } from "../three/realizm3d/cieszynki";

export function derbyMeczu(s: StanGry, m: MeczLive): string | null { try { return jestDerby(s, m.dom.klubId, m.gosc.klubId); } catch { return null; } }
/** Plan cieszynki strzelca. `klucz` — klucz zagrania odgrywacza („dom|gość|połowa|minuta|nr”): minuta i bilans liczone z niego i z listy
 *  goli do tej minuty, nie z żywego stanu — odtwarzanie z migawki i powtórki dają to samo. */
export function planCieszynkiGola(s: StanGry, m: MeczLive, kto: string, klucz: string): PlanCieszynki {
  const z = s.zawodnicy[kto]; if (!z) return { typ: 0, wariant: "brak", koledzy: true };
  const cz = klucz.split("|"), pol = Number(cz[2]), min = Number(cz[3]), dom = z.klubId === m.dom.klubId || m.dom.naBoisku.includes(kto);
  let firmowa: number | undefined; try { firmowa = cieszynkaNaGol(z, { wazny: false, klucz: `${m.dom.klubId}|${m.gosc.klubId}|${klucz}` }).id3d; } catch { /* z DNA */ }
  try { firmowa = cieszynkaMeczu(s, z, firmowa); } catch { /* z profilu */ }
  if (!Number.isFinite(min)) return { typ: Math.max(0, Math.min(5, firmowa ?? 0)) as PlanCieszynki["typ"], wariant: "brak", koledzy: true };
  let bilans = 0; for (const g of m.gole) if ((g.pol ?? pol) < pol || ((g.pol ?? pol) === pol && g.min <= min)) bilans += (g.klubId === m.dom.klubId) === dom ? 1 : -1;
  return planCieszynki({ klucz: kto, firmowa, wyjazd: !dom, derby: !!derbyMeczu(s, m), minuta: min, bilans, karne: !!m.karne });
}
