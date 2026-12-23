// Dane koszulki zawodnika na grafice TV (czysty TS, bez React Native — działa w testerze): komplet, nadruk, numer.
// Rysunek: KoszulkaZawodnikaTV.tsx. Zasady i źródła: komentarz w KoszulkaZawodnikaTV.tsx.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { napisZawodnika } from "../../engine/napisKoszulki";
import type { OsobaPlanszy } from "../../engine/realizmMeczu/planszeTV";
import { dobierzStroje, type Kit } from "../strojeDane";

/** Komplet meczowy zawodnika (pole albo bramkarski) — dobór strojów meczu. */
export function kompletZawodnikaTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "moja">, os: Pick<OsobaPlanszy, "id" | "strona">): Kit | undefined {
  try {
    const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return undefined;
    const st = dobierzStroje(kd, kg, m.moja)[os.strona]; return s.zawodnicy[os.id]?.poz === "BR" ? st.br : st.pole;
  } catch { return undefined; }
}

/** Dane koszulki (do testów i do rysunku): komplet, napis na plecach, numer. */
export function koszulkaZawodnikaTV(s: StanGry, m: Pick<MeczLive, "dom" | "gosc" | "moja">, os: OsobaPlanszy, uefa?: boolean): { kit: Kit; napis?: string; numer?: number; bramkarz: boolean } | null {
  const kit = kompletZawodnikaTV(s, m, os); const z = s.zawodnicy[os.id]; if (!kit || !z) return null;
  return { kit, napis: napisZawodnika(s, z, { uefa }), numer: os.nr, bramkarz: z.poz === "BR" };
}

