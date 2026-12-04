// Opis planu finansowego klubu (tester CLI, ekran Finanse, profil rywala).
import type { Klub, StanGry } from "../types";
import { odm } from "../losuj";
import { budzetKlubu, kolejekKlubu } from "./budzet";

const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
const proc = (x: number, z: number) => `${Math.round((100 * x) / Math.max(1, z))}%`;

/** Jednozdaniowa charakterystyka finansów klubu („na czym stoi klub”). */
export function charakterystykaFinansow(s: StanGry, k: Klub): string {
  const b = budzetKlubu(s, k);
  const top = [...b.przychody].filter((x) => x.kwota > 0).sort((a, c) => c.kwota - a.kwota)[0];
  const zam = b.zamoznosc >= 1.2 ? "zamożny jak na swój szczebel" : b.zamoznosc <= 0.85 ? "biedny jak na swój szczebel" : "przeciętny budżet szczebla";
  const kasa = k.kasa < 0 ? `, zadłużony na ${zl(-k.kasa)}` : "";
  return `${b.opisWlasciciela}; ${zam}; główne źródło: ${top ? top.nazwa.charAt(0).toLowerCase() + top.nazwa.slice(1) : "—"} (${top ? proc(top.kwota, b.przychodyRazem) : "—"})${kasa}.`;
}

/** Pełny plan budżetu jako wiersze tekstu. */
export function opisBudzetu(s: StanGry, k: Klub): string[] {
  const b = budzetKlubu(s, k);
  const n = kolejekKlubu(s, k);
  const o: string[] = [];
  const liga = s.ligi[k.poziom - 1]?.nazwa ?? `${k.poziom}. poziom`;
  o.push(`■ ${k.nazwa} (${k.miasto}, ${liga}) — ${b.opisWlasciciela}`);
  o.push(`  ${b.gmina.znana ? `${b.gmina.nazwa}: ok. ${b.gmina.tys.toLocaleString("pl-PL")} tys. mieszkańców` : `gmina ok. ${b.gmina.tys.toLocaleString("pl-PL")} tys. mieszkańców (szacunek)`} · zamożność ${b.zamoznosc.toFixed(2).replace(".", ",")} · kasa ${zl(k.kasa)}`);
  o.push(`  PRZYCHODY (plan ${zl(b.przychodyRazem)}):`);
  for (const x of b.przychody) o.push(`    ${x.nazwa.padEnd(48)} ${x.kwota ? `${zl(x.kwota).padStart(16)}  ${proc(x.kwota, b.przychodyRazem).padStart(4)}` : "       wg wyników".padStart(22)}${x.opis ? `  (${x.opis})` : ""}`);
  for (const sp of b.sponsorzy) o.push(`      · ${sp.nazwa} — ${sp.branza}, ${sp.rola}: ${zl(sp.kwota)} (umowa do ${sp.doSezonu})`);
  o.push(`  KOSZTY (plan ${zl(b.kosztyRazem)}):`);
  for (const x of b.koszty) o.push(`    ${x.nazwa.padEnd(48)} ${zl(x.kwota).padStart(16)}  ${proc(x.kwota, b.kosztyRazem).padStart(4)}`);
  const pensje = b.koszty[0].kwota;
  const ile = k.zawodnicy.length || 1;
  o.push(`  Pensje: śr. ${zl(pensje / ile / 12)}/mies. na zawodnika (${ile} w kadrze, ${odm(n, "kolejka", "kolejki", "kolejek")}) · wynik planu ${b.przychodyRazem - b.kosztyRazem >= 0 ? "+" : "−"}${zl(Math.abs(b.przychodyRazem - b.kosztyRazem))}`);
  return o;
}
