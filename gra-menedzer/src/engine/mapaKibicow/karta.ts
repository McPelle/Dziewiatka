// KM1 — karta miejscowości: komu kibicuje, z kim jej klub trzyma i z kim ma kosę (z sieci relacji gry), miejscowe drużyny i ich patron, kto z przyjaciół mieszka blisko.
import { RELACJE_SIECI } from "../../data/relacjeKibicowSiec";
import { barwyKlubu } from "../../data/barwy";
import { polozenieMiejsca, miejscaMapy, miejsceMapy, patronKlubu, uproscNazwe, kmDoMiejsca } from "./index";
import type { MiejsceKibicow, StanMiejsca } from "../../data/mapaKibicow";

export interface RelacjeMiejsca { klub: string; zgody: string[]; uklady: string[]; kosy: string[]; dawne: string[] }
export interface KartaMiejsca { miejsce: string; woj?: string; stan: StanMiejsca | "brak"; kluby: string[]; fankluby: string[]; flaga?: string; relacje: RelacjeMiejsca[]; /** drużyny z tej miejscowości */ miejscowe: { klub: string; patron?: string }[]; /** najbliższe miejscowości przyjaciół */ przyjacieleBlisko: { klub: string; miejsce: string; km: number }[] }
const bez = <T,>(l: T[]) => [...new Set(l)].sort();
/** Relacje klubu: aktualne i dawne. Niepotwierdzone zostają pominięte. */
export function relacjeKlubuMapy(klub: string): RelacjeMiejsca { const o: RelacjeMiejsca = { klub, zgody: [], uklady: [], kosy: [], dawne: [] };
  for (const r of RELACJE_SIECI) { if ((r.a !== klub && r.b !== klub) || r.niepotwierdzona) continue; const x = r.a === klub ? r.b : r.a; if (r.stan === "byla") { if (r.typ !== "kosa") o.dawne.push(x); } else (r.typ === "zgoda" ? o.zgody : r.typ === "uklad" ? o.uklady : o.kosy).push(x); }
  return { klub, zgody: bez(o.zgody), uklady: bez(o.uklady), kosy: bez(o.kosy), dawne: bez(o.dawne).filter((x) => !o.zgody.includes(x) && !o.uklady.includes(x)) }; }
/** `miejscowe` — nazwy drużyn z tej miejscowości znane grze. */
export function kartaMiejsca(miejsce: string, woj: string | undefined, miejscowe: string[] = []): KartaMiejsca {
  const w: MiejsceKibicow | undefined = miejsceMapy(miejsce, woj), relacje = (w?.kluby ?? []).slice(0, 4).map(relacjeKlubuMapy), bl: KartaMiejsca["przyjacieleBlisko"] = [];
  if (w && polozenieMiejsca(w)) for (const p of bez(relacje.flatMap((r) => [...r.zgody, ...r.uklady]))) { let o: { miejsce: string; km: number } | null = null; for (const x of miejscaMapy()) if (x.kluby.includes(p) && uproscNazwe(x.miejsce) !== uproscNazwe(miejsce)) { const d = kmDoMiejsca(x, w.miejsce, w.woj); if (d !== undefined && d <= 60 && (!o || d < o.km)) o = { miejsce: x.miejsce, km: d }; } if (o) bl.push({ klub: p, ...o }); }
  return { miejsce: w?.miejsce ?? miejsce, woj: w?.woj ?? woj, stan: w?.stan ?? "brak", kluby: w?.kluby ?? [], fankluby: w?.fankluby ?? [], ...(w?.flaga ? { flaga: w.flaga } : {}), relacje, miejscowe: bez(miejscowe).map((klub) => ({ klub, ...(patronKlubu(klub) ? { patron: patronKlubu(klub) } : {}) })), przyjacieleBlisko: bl.sort((a, b) => a.km - b.km).slice(0, 5) };
}
export const kolorMiejsca = (m: Pick<MiejsceKibicow, "stan" | "kluby">): string[] => (m.stan === "neutralne" ? ["#9fb3c8"] : m.kluby.slice(0, 3).map((k) => barwyKlubu(k)[0]));
