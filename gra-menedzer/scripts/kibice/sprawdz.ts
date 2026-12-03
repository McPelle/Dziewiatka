// Kontrola relacji kibicowskich po scaleniu (scripts/kibice): symetria, nazwy klubów, sprzeczności, przykłady.
// npx tsx scripts/kibice/sprawdz.ts [Klub A] [Klub B] ...   (bez argumentów: Legia, Lech, Wisła Kraków, Widzew + 3 kluby klas A/B)
import { SCIEZKI } from "../../src/data/sciezki";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { DERBY, PRZYJAZNIE } from "../../src/data/derby";
import { RELACJE_SIECI, RELACJE_BYLE, RELACJE_ZAGRANICZNE } from "../../src/data/kibiceSiec";

const kluby = new Map<string, number>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { for (const k of l.kluby) if (!kluby.has(k.nazwa) || kluby.get(k.nazwa)! > i + 1) kluby.set(k.nazwa, i + 1); });
const para = (a: string, b: string) => (a < b ? a + "\n" + b : b + "\n" + a);
const bledy: string[] = [];
const spoza = new Set<string>(); // polskie kluby spoza lig gry w dawnych danych (np. rozwiązane) — informacyjnie
const typPary = new Map<string, Set<string>>();
for (const r of RELACJE_KIBICOW) {
  if (r.a === r.b) bledy.push(`relacja z samym sobą: ${r.a}`);
  for (const n of [r.a, r.b]) if (!kluby.has(n)) spoza.add(n);
  const k = para(r.a, r.b); (typPary.get(k) ?? typPary.set(k, new Set()).get(k)!).add(r.typ);
}
for (const [k, t] of typPary) if (t.has("kosa") && t.size > 1) bledy.push(`sprzeczność (kosa i zgoda/układ): ${k.replace("\n", " – ")}`);
for (const r of RELACJE_SIECI) for (const n of [r.a, r.b]) if (!kluby.has(n)) bledy.push(`RELACJE_SIECI: „${n}” nie jest klubem gry`);
// symetria list GRUPY_KIBICOW (tylko gdy obie strony mają wpis)
let asym = 0;
for (const [n, g] of Object.entries(GRUPY_KIBICOW)) for (const pole of ["zgody", "kosy"] as const) for (const x0 of g[pole] ?? []) {
  const x = x0.replace(/\s*\(.*?\)\s*$/, "").trim(), gb = GRUPY_KIBICOW[x];
  if (!gb || x === n) continue;
  if (![...(gb.zgody ?? []), ...(gb.kosy ?? [])].some((y) => y.replace(/\s*\(.*?\)\s*$/, "").trim() === n)) { asym++; if (asym <= 15) bledy.push(`asymetria list (${pole}): ${n} → ${x}, brak zwrotnej`); }
}
for (const p of PRZYJAZNIE) if ((typPary.get(para(p.a, p.b)) ?? new Set()).has("kosa")) bledy.push(`przyjaźń i kosa naraz: ${p.a} – ${p.b}`);

const opis = (n: string) => {
  const z: string[] = [], u: string[] = [], ko: string[] = [];
  for (const r of RELACJE_KIBICOW) if (r.a === n || r.b === n) (r.typ === "kosa" ? ko : r.typ === "uklad" ? u : z).push(r.a === n ? r.b : r.a);
  const d = DERBY.filter((x) => x.a === n || x.b === n).map((x) => (x.a === n ? x.b : x.a));
  const by = RELACJE_BYLE.filter((r) => r.a === n || r.b === n).map((r) => `${r.a === n ? r.b : r.a} (${r.niepotwierdzona ? "dawna " + r.typ + ", niepotwierdzona 2026" : "była " + r.typ}${r.do ? " do " + r.do : ""})`);
  const zg = (RELACJE_ZAGRANICZNE[n] ?? []).map((x) => `${x.klub} (${x.kraj}, ${x.typ})`);
  return `■ ${n} [poziom ${kluby.get(n) ?? "?"}]\n   zgody: ${z.join(", ") || "—"}\n   układy: ${u.join(", ") || "—"}\n   kosy: ${ko.join(", ") || "—"}\n   derby: ${d.join(", ") || "—"}\n   byłe: ${by.join(", ") || "—"}\n   zagraniczne: ${zg.join(", ") || "—"}`;
};
let przyklady = process.argv.slice(2);
if (!przyklady.length) {
  przyklady = ["Legia Warszawa", "Lech Poznań", "Wisła Kraków", "Widzew Łódź"];
  const ab = RELACJE_SIECI.filter((r) => r.stan === "aktualna").flatMap((r) => [r.a, r.b]).filter((n) => (kluby.get(n) ?? 0) >= 7);
  przyklady.push(...[...new Set(ab)].slice(0, 3));
}
for (const n of przyklady) console.log(opis(n));
console.log(`\nrelacji w grze: ${RELACJE_KIBICOW.length} (z sieci: ${RELACJE_SIECI.filter((r) => r.stan === "aktualna").length} aktualnych, ${RELACJE_BYLE.length} byłych), derby: ${DERBY.length}, przyjaźnie: ${PRZYJAZNIE.length}, asymetrie list: ${asym}`);
console.log(`kluby spoza gry w relacjach (informacyjnie, nie wpływają na mecze): ${spoza.size}${spoza.size ? " — " + [...spoza].slice(0, 12).join(", ") : ""}`);
console.log(bledy.length ? `BŁĘDY (${bledy.length}):\n` + bledy.slice(0, 40).join("\n") : "OK — brak błędów");
process.exitCode = bledy.some((b) => !b.startsWith("asymetria")) ? 1 : 0;
