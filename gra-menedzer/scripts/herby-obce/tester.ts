// Tester ORYGINALNYCH herbów obcych klubów (data/herbyObce.ts) — pokrycie PRZED (bez herbów obcych) i PO, przez tę samą drogę co UI
// (ui/herbZNazwy.ts → HerbKlubuNazwa / HerbEuro). Liczy różne kluby i wiersze w: kadrach reprezentacji (rywale Polski 2026/27,
// wszystkie reprezentacje i kategorie), rejestrze transferów (nowa gra), karierach (baza prawdziwa + zawodnicy świata), klubach
// europejskich (baza pucharów, kariery, wypożyczenia), sparingach z rywalami zagranicznymi i historiach trenerów.
//   npx tsx scripts/herby-obce/tester.ts [--lista] [--przed]   (--przed: wewnętrznie — przebieg bez herbów obcych)
// Kod 1: klucz herbu obcego bez pliku PNG, plik bez alfy, albo nazwa z HERB_OBCE_NAZWY, która nie trafia w swój herb.
import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { execFileSync } from "child_process";
import { existsSync } from "fs";
import { join } from "path";
import { HERBY_OBCE, HERB_OBCE_NAZWY, HERB_OBCE_NAZWY_KRAJ } from "../../src/data/herbyObce";
const PRZED = process.argv.includes("--przed");
if (PRZED) for (const m of [HERB_OBCE_NAZWY, HERB_OBCE_NAZWY_KRAJ] as Record<string, unknown>[]) for (const k of Object.keys(m)) delete m[k]; // stan sprzed herbów obcych
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { KLUBY_BAZA } from "../../src/data/kluby-europejskie/baza";
import { HISTORIA } from "../../src/data/kluby-europejskie/historia";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { KARIERY_REALNE } from "../../src/data/karieryRealne";
import { TRENERZY } from "../../src/data/trenerzy";
import { KLUBY_ZAGR } from "../../src/engine/generatorOkresuPrzygotowawczego/rywaleZagraniczni";
import { MECZE_2026, U21_GRUPA_E_START } from "../../src/engine/generatorReprezentacji/dane";
import { nowaGra } from "../../src/engine/swiat";
import { wpisyTransferow, zasiejRejestr } from "../../src/engine/rejestrTransferow";
import { herbDlaNazwy } from "../../src/ui/herbZNazwy";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const LISTA = process.argv.includes("--lista");

const s = nowaGra("Tester herbów obcych"); zasiejRejestr(s);
type Zb = { nazwy: Map<string, string>; wiersze: number; oryg: number };
const zbiory = new Map<string, Zb>();
function licz(grupa: string, nazwa: string | undefined | null, kraj?: string) {
  if (!nazwa) return;
  const h = herbDlaNazwy(s, nazwa, undefined, kraj);
  if (h.typ === "bez" || h.typ === "klub") return;                                  // brak klubu / klub świata gry (polski)
  if (h.typ === "plik" && !h.klucz.startsWith("obcy-")) return;                    // polski herb z pliku
  if (h.typ === "barwy" && (!h.zagraniczny || h.fikcyjny)) return;                // polski klub bez pliku / klub z generatora
  let z = zbiory.get(grupa); if (!z) zbiory.set(grupa, (z = { nazwy: new Map(), wiersze: 0, oryg: 0 }));
  z.wiersze++; const typ = h.typ === "plik" ? "oryginał" : h.typ === "barwy" ? "emblemat w barwach" : "emblemat z nazwy";
  if (h.typ === "plik") z.oryg++;
  z.nazwy.set(nazwa, typ);
}
const RYWALE = new Set<string>([...MECZE_2026.flatMap((m) => [m[3], m[4]]), ...U21_GRUPA_E_START.map((x) => x[0])].filter((k) => k !== "Polska"));
for (const [kraj, kat] of Object.entries(KADRY_Z)) for (const [k, w] of Object.entries(kat)) for (const z of w ?? []) {
  const klub = z[5] as string, kk = (z[6] as string) || undefined; if (!klub || /^(unattached|free agent)$/i.test(klub)) continue;
  if (RYWALE.has(kraj)) licz("1. kadry rywali Polski 2026/27", klub, kk);
  licz("2. kadry wszystkich reprezentacji", klub, kk);
  if (k === "A") licz("2a. kadry A", klub, kk); else licz("2b. kadry młodzieżowe (U-15…U-21)", klub, kk);
}
for (const w of wpisyTransferow(s)) { licz("3. rejestr transferów (nowa gra)", w.od); licz("3. rejestr transferów (nowa gra)", w.do); }
for (const d of Object.values(KARIERY_REALNE)) { for (const e of d.e ?? []) { licz("4. kariery (baza prawdziwa)", e.k); licz("4. kariery (baza prawdziwa)", e.z); } for (const j of d.j ?? []) licz("4. kariery (baza prawdziwa)", j[0]); }
for (const z of Object.values(s.zawodnicy)) for (const k of z.kariera ?? []) licz("5. kariery zawodników świata", k.klub);
for (const b of KLUBY_BAZA) licz("6. kluby europejskie (puchary)", b[1], b[3]);
for (const h of Object.values(HISTORIA)) for (const w of h.h) licz("7. kluby europejskie: kariery i wypożyczenia", w[0] as string);
for (const d of Object.values(SZCZEGOLY)) for (const u of Object.values(d.uwagiKadry ?? {})) licz("7. kluby europejskie: kariery i wypożyczenia", u.wypozyczonyZ);
for (const z of KLUBY_ZAGR) licz("8. sparingi z rywalami zagranicznymi", z.n);
for (const t of Object.values(TRENERZY)) for (const h of t.historia ?? []) licz("9. historia trenerów", h.klub);

const proc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "—");
const wynik: Record<string, [number, number, number, number]> = {};
for (const [g, z] of [...zbiory].sort()) {
  const kl = [...z.nazwy.values()]; const o = kl.filter((t) => t === "oryginał").length;
  wynik[g] = [o, kl.length, z.oryg, z.wiersze];
}
if (PRZED) { process.stdout.write(JSON.stringify(wynik)); process.exit(0); }

const przed: typeof wynik = JSON.parse(execFileSync("npx", ["tsx", __filename, "--przed"], { encoding: "utf8", maxBuffer: 1 << 26 }).trim().split("\n").pop()!);
out(`ORYGINALNE HERBY OBCYCH KLUBÓW — pokrycie (kluby: różne nazwy; wiersze: każde wystąpienie)`);
out(`${"zbiór".padEnd(46)} ${"PRZED kluby".padStart(18)} ${"PO kluby".padStart(18)} ${"PO wiersze".padStart(20)}`);
for (const [g, [o, n, ow, nw]] of Object.entries(wynik)) {
  const p = przed[g] ?? [0, n, 0, nw];
  out(`${g.padEnd(46)} ${`${p[0]}/${p[1]} ${proc(p[0], p[1])}`.padStart(18)} ${`${o}/${n} ${proc(o, n)}`.padStart(18)} ${`${ow}/${nw} ${proc(ow, nw)}`.padStart(20)}`);
}
if (LISTA) for (const [g, z] of zbiory) {
  const bez = [...z.nazwy].filter(([, t]) => t !== "oryginał").map(([n]) => n);
  out(`\n— ${g}: bez oryginału (${bez.length}): ${bez.slice(0, 400).join(" · ")}`);
}
// spójność danych
let bledy = 0;
for (const [k, v] of Object.entries(HERBY_OBCE)) { const f = (v as { uri?: string }).uri; if (!f || !existsSync(f)) { out(`BŁĄD: ${k} bez pliku`); bledy++; } }
for (const [n, k] of Object.entries(HERB_OBCE_NAZWY)) {
  if (!HERBY_OBCE[k]) { out(`BŁĄD: nazwa „${n}” → nieistniejący klucz ${k}`); bledy++; continue; }
  const h = herbDlaNazwy(undefined, n);
  if (h.typ !== "plik") { out(`UWAGA: „${n}” nie trafia w herb obcy (${h.typ}${h.typ === "barwy" ? "" : ""}) — pierwszeństwo ma inny wpis`); }
}
const pliki = join(__dirname, "../../assets/herby/obce");
out(`\nHerbów obcych: ${Object.keys(HERBY_OBCE).length} · nazw: ${Object.keys(HERB_OBCE_NAZWY).length} · katalog ${pliki}`);
out(bledy ? `BŁĘDÓW: ${bledy}` : "OK");
process.exit(bledy ? 1 : 0);
