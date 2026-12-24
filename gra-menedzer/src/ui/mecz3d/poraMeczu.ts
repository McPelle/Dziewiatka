// JEDNO ŹRÓDŁO PORY DNIA meczu 3D (sesja 4): data gry + godzina meczu + miasto klubu (studio pogody i światła,
// three/pogodaSwiatlo/plan.ts: położenie słońca z daty i współrzędnych) → pora, wysokość słońca, jupitery. Z tego jednego
// wyniku biorą: niebo (czarne nocą — Gra B N4), mgła i światło sceny (stadion3d.swiatla), oświetlenie stadionu i maszty
// (zbudujStadion: noc / wieczor), ekspozycja i blask. Godzina — ta sama co w terminarzu i relacji (zywySwiat.godzinaMeczu).
// Wspólne dla hali i plaży (sesja 3): wystarczy klub gospodarza, data i godzina.
import type { Klub, StanGry } from "../../engine/types";
import { dzisiaj } from "../../engine/dzien";
import { godzinaMeczu } from "../../engine/zywySwiat";
import { maOswietlenie } from "../../engine/sezon";
import { planMeczu, type KategoriaPogody, type PlanPogodySwiatla } from "../three/pogodaSwiatlo";

export interface PoraMeczu {
  /** pora ze słońca */ pora: PlanPogodySwiatla["pora"]; /** wysokość słońca [°] */ wysSt: number;
  /** noc stadionu: czarne niebo, jupitery (słońce < −6°: koniec zmierzchu cywilnego) */ noc: boolean;
  /** zmierzch / złota godzina: niskie słońce, jupitery włączone, ciepłe niebo */ wieczor: boolean;
  jupitery: boolean; godz: string; data: Date; plan: PlanPogodySwiatla | null;
}

/** Pora meczu. `wymus` — narzędzia (harness, zrzuty): noc / dzień niezależnie od daty. */
export function poraMeczu(s: StanGry, klub: Klub, o: { data?: Date; godz?: string; pogoda?: KategoriaPogody; wymus?: "noc" | "dzien" } = {}): PoraMeczu {
  let data = o.data, godz = o.godz;
  try { data ??= dzisiaj(s).data; } catch { data ??= new Date(2026, 8, 1); }
  try { godz ??= godzinaMeczu(s, klub.id, s.kolejka, data).godz; } catch { godz ??= "18:00"; }
  let plan: PlanPogodySwiatla | null = null;
  try { plan = planMeczu(s, klub, data, godz, { pogoda: o.pogoda, noc: o.wymus === "noc" }); } catch { plan = null; }
  const oswietlenie = (() => { try { return maOswietlenie(klub); } catch { return true; } })();
  let wysSt = plan?.wysSt ?? 30, pora = plan?.pora ?? "dzien";
  if (o.wymus === "noc") { wysSt = Math.min(wysSt, -12); pora = "noc"; }
  if (o.wymus === "dzien") { wysSt = Math.max(wysSt, 30); pora = "dzien"; }
  const noc = pora === "noc" || wysSt < -6;
  const wieczor = !noc && (pora === "zmierzch" || pora === "zlota");
  return { pora, wysSt, noc, wieczor, jupitery: oswietlenie && (noc || wieczor || (plan?.jupitery.wlaczone ?? false)), godz, data, plan };
}
