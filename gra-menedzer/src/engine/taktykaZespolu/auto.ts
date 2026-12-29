// Taktyka zespołu (sesja 6) — #76: asystent AUTO ustawia drużynę od A do Z także w części sesji 6: nowe instrukcje
// indywidualne (te same reguły co trener AI: dobierzInstrukcje), krycie wskazanego rywala, pełny plan stałych fragmentów
// (rożne, wolne, kolejka karnych, wrzuty z autu). Wołane z generatorTaktyki/index.ts: zastosujPlan (każdy tryb AUTO,
// kariera menedżera z AUTO i trener AI w karierze zawodnika — ta sama droga ustawDruzyneAZ).
import { autoSklad } from "../mecz";
import { poziomOpcji } from "../taktyka";
import type { StanGry, Zawodnik } from "../types";
import { dobierzInstrukcje, dodajInstrukcje, KODY_ZESPOLU } from "./instrukcje";
import { planSfgAuto } from "./sfg";
import type { PlanSfg } from "./typy";

/** Zapisuje w s.taktyka część sesji 6 planu AUTO. `xiIds` — jedenastka planu, `rywal` — klub i formacja rywala. */
export function zastosujAutoZespolu(s: StanGry, xiIds: string[], rywal: { klubId: string; formacja: string } | undefined, o: { tryb?: string; kryjNajAktywne?: boolean; karne?: string[] } = {}): void {
  const t = s.taktyka;
  const xi = xiIds.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  let rywalXi: Zawodnik[] = [];
  if (rywal && s.kluby[rywal.klubId]) { try { rywalXi = autoSklad(s, rywal.klubId, rywal.formacja).map((id) => s.zawodnicy[id]).filter(Boolean); } catch { rywalXi = []; } }
  const P = poziomOpcji(s);
  const oszczedzaj = o.tryb === "rotacja" || o.tryb === "oszczedzanie";
  const { instr, kryj } = dobierzInstrukcje(xi, rywalXi, P, { oszczedzaj });
  // krycie indywidualne: jedno (dawne „kryj najgroźniejszego” z asystenta ma pierwszeństwo — nie dublujemy cienia)
  if (o.kryjNajAktywne) for (const id of Object.keys(kryj)) { delete kryj[id]; instr[id] = (instr[id] ?? []).filter((k) => k !== "kryjCzlowieka"); }
  // rola bramkarza-libero i „zostań na linii” wykluczają się — przy tej roli AUTO zostawia wyjście „normalnie”
  for (const z of xi) if (z.poz === "BR" && (t.role?.[z.id] === "rozgrywajacy" || t.role?.[z.id] === "libero_br") && instr[z.id]) instr[z.id] = instr[z.id].filter((k) => k !== "brNaLinii");
  t.instrukcjeZaw = { ...(t.instrukcjeZaw ?? {}) };
  for (const z of xi) {
    const stare = (t.instrukcjeZaw[z.id] ?? []).filter((k) => !KODY_ZESPOLU.has(k));
    const nowe = (instr[z.id] ?? []).reduce(dodajInstrukcje, stare); // wykluczające się (np. drybluj ↔ nie wdawaj się w pojedynki) — wygrywa dobór AUTO
    if (nowe.length) t.instrukcjeZaw[z.id] = nowe; else delete t.instrukcjeZaw[z.id];
  }
  const sfg: PlanSfg = planSfgAuto(s, xi, rywalXi, s.kluby[s.mojKlub]?.poziom ?? 6);
  if (o.karne?.length) sfg.karne = [...o.karne, ...sfg.karne.filter((id) => !o.karne!.includes(id))];
  const wrz = Object.entries(instr).find(([, k]) => k.includes("wykonujAuty"))?.[0];
  if (!sfg.auty.wykonawca && wrz) sfg.auty = { wykonawca: wrz, dlugie: false };
  t.zespol = { ...(t.zespol ?? {}), kryj, sfg };
  if (sfg.auty.wykonawca) s.wykonawcy = { ...(s.wykonawcy ?? {}), wrzut: sfg.auty.wykonawca };
}

/** Kontrola A–Z części sesji 6 (pusta lista = poprawnie): instrukcje tylko dla XI i pasujące do pozycji, krycie celu
 *  z drużyny rywala, plan SFG z zawodników XI, kolejka karnych bez bramkarza na czele, wykonawca autów z XI. */
export function kontrolaAutoZespolu(s: StanGry, xiIds: string[], defDla: (kod: string) => string[] | undefined): string[] {
  const t = s.taktyka, b: string[] = [], xi = new Set(xiIds);
  for (const [id, kody] of Object.entries(t.instrukcjeZaw ?? {})) for (const k of kody) {
    if (!KODY_ZESPOLU.has(k) || !xi.has(id)) continue;
    const z = s.zawodnicy[id]; const dla = defDla(k);
    if (!z || (dla && !dla.includes(z.poz))) b.push(`instrukcja ${k} nie pasuje do pozycji ${z?.poz ?? "?"}`);
  }
  for (const [kto, cel] of Object.entries(t.zespol?.kryj ?? {})) {
    if (!xi.has(kto)) b.push("kryjący spoza XI");
    const c = s.zawodnicy[cel]; if (!c || c.klubId === s.mojKlub) b.push("cel krycia nie jest zawodnikiem rywala");
  }
  const p = t.zespol?.sfg;
  if (!p) b.push("brak planu stałych fragmentów");
  else {
    if (!p.karne.length || !xi.has(p.karne[0]) || s.zawodnicy[p.karne[0]]?.poz === "BR") b.push("pierwszy do karnego: z pola i z XI");
    if (p.auty.wykonawca && !xi.has(p.auty.wykonawca)) b.push("wykonawca autów spoza XI");
    if (p.rozne.naGlowki.some((id) => !xi.has(id))) b.push("na główki zawodnik spoza XI");
  }
  return b;
}
