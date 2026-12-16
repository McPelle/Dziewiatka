// Smaczki (2.0.6) — mecz osoby z dnia (różnica liczników kariery) i jego wynik: wspólne wejście dla rekordów, premii,
// kontroli antydopingowych, lokalnych mediów, rodziny na trybunach i dojazdów na wyjazd. Ta sama funkcja w obu trybach.
import type { StanGry, Wynik, Zawodnik } from "../types";
import type { OsobaS } from "./typy";

export interface MeczS { dom: boolean; rywalId: string; rywal: string; wynik: string; rez: "W" | "R" | "P"; gole: number; nota: number | null; klubId: string }

/** Wynik drużyny seniorów klubu z dzisiejszego dnia (puchar z dziś albo ostatnia rozegrana kolejka ligi). */
function wynikKlubuDzis(s: StanGry, klubId: string): Wynik | null {
  const rp = s.relacjaPuchar;
  if (rp && rp.licznik === s.licznikDni && (rp.w.dom === klubId || rp.w.gosc === klubId)) return rp.w;
  const l = s.ligi.find((x) => x.kluby.includes(klubId));
  if (!l) return null;
  for (let k = Math.max(0, s.kolejka - 1); k >= Math.max(0, s.kolejka - 2); k--) { const w = l.wyniki[k]?.find((x) => x.dom === klubId || x.gosc === klubId); if (w) return w; }
  return null;
}

/** Czy osoba zagrała dziś mecz (licznik meczów kariery wzrósł). Aktualizuje migawkę liczników osoby. */
export function meczOsobyDzis(s: StanGry, z: Zawodnik, o: OsobaS): MeczS | null {
  const mk = z.meczeKariera ?? 0, gk = z.goleKariera ?? 0;
  const zagral = mk > o.mig.mk; const dG = Math.max(0, gk - o.mig.gk);
  o.mig.mk = mk; o.mig.gk = gk;
  if (!zagral || !z.klubId) return null;
  const w = wynikKlubuDzis(s, z.klubId); if (!w) return null;
  const dom = w.dom === z.klubId; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  const rywalId = dom ? w.gosc : w.dom;
  const nota = w.oceny?.find((x) => x.id === z.id)?.ocena ?? z.ocenaMeczu ?? null;
  return { dom, rywalId, rywal: s.kluby[rywalId]?.nazwa ?? "rywal", wynik: `${my}:${oni}`, rez: my > oni ? "W" : my < oni ? "P" : "R", gole: dG, nota: nota != null ? Math.round(nota * 10) / 10 : null, klubId: z.klubId };
}
