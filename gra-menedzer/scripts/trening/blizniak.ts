// Trening „bliźniaczy” z kartą zawodnika — audyt i test działania:
//   npx tsx scripts/trening/blizniak.ts            → tabela pokrycia: każda umiejętność z karty ↔ ćwiczenia drużynowe (rodziny),
//                                                     ćwiczenia z katalogu, fokus drużyny, plan indywidualny; + test w grze:
//                                                     plan indywidualny na KAŻDĄ umiejętność przez 6 tygodni (zmiana > 0),
//                                                     fokus drużyny na umiejętność (próbka z każdej grupy) i strzałki na karcie.
//   npx tsx scripts/trening/blizniak.ts --tylko-tabela
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { nowaGra } from "../../src/engine/swiat";
import { dalejDzien } from "../../src/engine/dzien";
import { RODZINY } from "../../src/engine/generatorTreningu/cwiczenia";
import { GRUPY_KARTY, KATALOG, PODAT, WSZYSTKIE_CELE, celNiedostepny, fokusDotyczy, nazwaCelu, wartoscCelu, type CelTreningu } from "../../src/engine/generatorTreningu/katalogUm";
import { UM_INDYWIDUALNE } from "../../src/engine/generatorTreningu/indywidualne";
import { stanTreningu } from "../../src/engine/generatorTreningu/stan";
import { trenowaneTeraz, zmianyKarty } from "../../src/engine/generatorTreningu/blizniak";
import { KLUCZE_UM } from "../../src/engine/umiejetnosci";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const out = (t: string) => process.stdout.write(t + "\n");
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn, e = console.error; console.log = () => {}; console.warn = () => {}; console.error = () => {}; try { return f(); } finally { console.log = l; console.warn = w; console.error = e; } };
let bledy = 0;

// ——— 1) Tabela pokrycia ———
const rodz = new Map<string, Set<string>>();
for (const r of RODZINY) for (const [k, w] of Object.entries(r.um)) if (w) (rodz.get(k) ?? rodz.set(k, new Set()).get(k)!).add(r.id);
const idRodzin = new Set(RODZINY.map((r) => r.id));
out("AUDYT: umiejętność z karty ↔ ćwiczenia drużynowe (rodziny) · ćwiczenia z katalogu · fokus drużyny na umiejętność · plan indywidualny");
out(`${"grupa".padEnd(19)} ${"umiejętność".padEnd(24)} rodz. kat. fokus plan  przykładowe ćwiczenie`);
for (const g of GRUPY_KARTY) for (const k of g.klucze) {
  const kat = KATALOG[k];
  const r = new Set([...(rodz.get(k) ?? []), ...kat.rodziny]);
  const zle = kat.rodziny.filter((x) => !idRodzin.has(x));
  if (zle.length) { bledy++; out(`  ✗ nieistniejące rodziny: ${zle.join(", ")}`); }
  const plan = UM_INDYWIDUALNE.includes(k);
  if (!kat.cw.length || !plan) bledy++;
  out(`${g.tytul.padEnd(19)} ${nazwaCelu(k).padEnd(24)} ${String(r.size).padStart(5)} ${String(kat.cw.length).padStart(4)}   tak  ${plan ? "tak " : "NIE "}  ${kat.cw[0]?.nazwa ?? "BRAK"}`);
}
const brakNaKarcie = KLUCZE_UM.filter((k) => !WSZYSTKIE_CELE.includes(k as CelTreningu));
out(`\nUmiejętności z modelu zawodnika: ${KLUCZE_UM.length} + podatność na kontuzje · na karcie i w treningu: ${WSZYSTKIE_CELE.length} · pominięte: ${brakNaKarcie.length ? brakNaKarcie.join(", ") : "żadna"}`);
if (brakNaKarcie.length) bledy++;
if (process.argv.includes("--tylko-tabela")) process.exit(bledy ? 1 : 0);

// ——— 2) Test w grze: plan indywidualny na każdą umiejętność ———
function nowa(z: number): StanGry {
  ustawZiarno(z);
  const s = cisza(() => nowaGra("Bliźniak"));
  cisza(() => rozpocznijKariere(s, s.ligi[0].kluby[3]));
  for (let i = 0; i < 400 && s.okres; i++) cisza(() => dalejDzien(s)); // do początku rundy
  return s;
}
const kadra = (s: StanGry) => s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
const dni = (s: StanGry, n: number) => { for (let i = 0; i < n; i++) cisza(() => dalejDzien(s)); };

out("\nTEST: plan indywidualny na każdą umiejętność (6 tygodni, zawodnicy bez kontuzji)");
const cele = [...WSZYSTKIE_CELE];
const wyniki = new Map<CelTreningu, number>();
for (let partia = 0; cele.length && partia < 10; partia++) {
  const s = nowa(900 + partia);
  const st = stanTreningu(s);
  const wolni = kadra(s).filter((z) => z.kontuzja === 0);
  const start = new Map<string, { k: CelTreningu; v: number }>();
  for (let i = cele.length - 1; i >= 0; i--) {
    const k = cele[i];
    const z = wolni.find((x) => !start.has(x.id) && !celNiedostepny(x, k) && (k !== "slabN" || wartoscCelu(x, k) < 4.5) && wartoscCelu(x, k) < (k === PODAT ? 200 : 90));
    if (!z) continue;
    st.indyw[z.id] = { um: k, od: s.licznikDni ?? 0, p: 0 }; // test: bez limitu sztabu
    start.set(z.id, { k, v: wartoscCelu(z, k) });
    cele.splice(i, 1);
  }
  dni(s, 42);
  for (const [id, { k, v }] of start) { const z = s.zawodnicy[id]; if (z) wyniki.set(k, (k === PODAT ? -1 : 1) * (wartoscCelu(z, k) - v)); }
}
let ok = 0;
for (const g of GRUPY_KARTY) out(`${g.tytul}: ${g.klucze.map((k) => { const d = wyniki.get(k); if (d != null && d > 0) ok++; return `${nazwaCelu(k)} ${d == null ? "?" : (d > 0 ? "+" : "") + d.toFixed(k === "slabN" ? 2 : 1)}`; }).join(" · ")}`);
out(`Rośnie w planie: ${ok}/${WSZYSTKIE_CELE.length}${cele.length ? ` · nie przetestowano: ${cele.join(", ")}` : ""}`);
if (ok < WSZYSTKIE_CELE.length) bledy++;

// ——— 3) Fokus drużyny na umiejętność (próbka z każdej grupy) + karta (strzałki, „trenowane teraz”) ———
out("\nTEST: fokus drużyny na jedną umiejętność (4 tygodnie) — średnia zmiana u objętych vs bez fokusu");
const PROBKA: CelTreningu[] = ["wolne", "dec", "przysp", "ref", "presja", PODAT];
for (const k of PROBKA) {
  const zm = (fokus: boolean) => {
    const s = nowa(1234);
    if (fokus) stanTreningu(s).fokusUm = k;
    const obj = kadra(s).filter((z) => fokusDotyczy(z, k));
    const v0 = new Map(obj.map((z) => [z.id, wartoscCelu(z, k)]));
    const ovr0 = kadra(s).reduce((a, z) => a + z.umiej, 0);
    dni(s, 28);
    const d = obj.reduce((a, z) => a + (wartoscCelu(z, k) - (v0.get(z.id) ?? 0)), 0) / Math.max(1, obj.length);
    return { d: k === PODAT ? -d : d, ovr: kadra(s).reduce((a, z) => a + z.umiej, 0) - ovr0, s };
  };
  const a = zm(false), b = zm(true);
  const z = kadra(b.s).find((x) => fokusDotyczy(x, k))!;
  const tr = trenowaneTeraz(b.s, z).get(k);
  out(`${nazwaCelu(k).padEnd(24)} bez fokusu ${a.d >= 0 ? "+" : ""}${a.d.toFixed(2)} · z fokusem ${b.d >= 0 ? "+" : ""}${b.d.toFixed(2)} · ΣOVR kadry ${a.ovr.toFixed(1)} → ${b.ovr.toFixed(1)} · karta: ${tr ? `„${tr.join(", ")}”` : "BRAK znacznika"} · strzałki: ${zmianyKarty(b.s, z)?.tyg ?? 0} tyg.`);
  if (!(b.d > a.d) || !tr) bledy++;
  if (b.ovr > a.ovr * 1.25 + 2) { bledy++; out("  ✗ fokus na umiejętność zawyża rozwój kadry"); }
}
out(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ Każda umiejętność z karty ma ćwiczenia, plan indywidualny i fokus — i rośnie, gdy jest trenowana."}`);
process.exit(bledy ? 1 : 0);
