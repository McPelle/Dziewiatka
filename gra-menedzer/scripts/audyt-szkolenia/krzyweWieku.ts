// Audyt SZKOLENIA (sesja 5): krzywe wieku — rozwój i regres zawodników z pola i bramkarzy przez N sezonów całego świata.
//   npx tsx scripts/audyt-szkolenia/krzyweWieku.ts [--sezony 10] [--ziarno 2026] [--poziom 1] [--json plik]
// Pomiar jak w sezony10.ts: rok zawodnika = sezon + przełom (nowySezon: rozwój, wiek +1, spadek wiekowy); porównywani są ci
// sami zawodnicy na starcie i po roku (podłużnie, bez zaburzenia odejściami na emeryturę). Krzywa kohorty to suma rocznych
// zmian od 18 lat: C(18) = 0, C(a+1) = C(a) + Δ(a) — średni zawodnik danego rocznika „przeżywający” kolejne lata.
// Szczyt = środek plateau: wieki, w których C(a) ≥ max C − 0,5 OVR (krzywa płaska w granicy pół punktu to wciąż szczyt).
// MODEL odniesienia (src/engine/spadekWiekowy.README.md): pole — przyrost do ~26, plateau 26–29, regres od ~30 rosnący
// z wiekiem; bramkarze — plateau do ~32–33, regres łagodniejszy.
// Kontrole (✓/✗):
//  K1 szczyt pola w 26–29 lat;  K2 szczyt BR ≥ szczyt pola + 2 lata;
//  K3 regres pola 30–33: ujemny i umiarkowany (−2,0 ≤ Δ ≤ −0,1 OVR / rok);  K4 regres BR 30–33 łagodniejszy niż pola;
//  K5 brak przyrostu ponad potencjał (OVR ≤ potencjał + 0,5).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "1"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyniki: { kontrola: string; ok: boolean; opis: string }[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyniki.push({ kontrola: k, ok: w, opis }); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt krzywych wieku", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);

type Grupa = "pole" | "BR";
const WIEK_MIN = 16, WIEK_MAX = 40;
const suma: Record<Grupa, number[]> = { pole: [], BR: [] }, ile: Record<Grupa, number[]> = { pole: [], BR: [] };
for (const g of ["pole", "BR"] as Grupa[]) for (let a = 0; a <= WIEK_MAX; a++) { suma[g][a] = 0; ile[g][a] = 0; }
let sufitZle = 0, sufitN = 0; const przyklady: string[] = [];
const t0 = Date.now();
for (let sez = 0; sez < SEZONY; sez++) {
  if (s.zwolniony || !s.ligi[s.kluby[s.mojKlub].poziom - 1]?.kluby.includes(s.mojKlub)) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
  const a = new Map(Object.values(s.zawodnicy).filter((z) => z.klubId).map((z) => [z.id, { wiek: z.wiek, umiej: z.umiej, br: z.poz === "BR" }]));
  let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s);
  for (const [id, f] of a) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const g: Grupa = f.br ? "BR" : "pole", w = Math.min(WIEK_MAX, Math.max(WIEK_MIN, f.wiek));
    suma[g][w] += z.umiej - f.umiej; ile[g][w]++;
    sufitN++; if (z.umiej > z.potencjal + 0.5) { sufitZle++; if (przyklady.length < 5) przyklady.push(`${id} ${z.umiej.toFixed(1)}>${z.potencjal}`); }
  }
  log(`  s${s.sezon}: ${d} dni, zawodników ${Object.keys(s.zawodnicy).length} (${Math.round((Date.now() - t0) / 1000)} s)`);
}

const ROCZNIKI: [string, number, number][] = [["≤21", 16, 21], ["22–23", 22, 23], ["24–25", 24, 25], ["26–27", 26, 27], ["28–29", 28, 29], ["30–31", 30, 31], ["32–33", 32, 33], ["34–35", 34, 35], ["36+", 36, WIEK_MAX]];
const sredniaZakresu = (g: Grupa, lo: number, hi: number) => { let su = 0, n = 0; for (let a = lo; a <= hi; a++) { su += suma[g][a]; n += ile[g][a]; } return { d: n ? su / n : NaN, n }; };
// Krzywa kohorty od 18 lat: roczne Δ wygładzone parami lat (rocznik 2-letni — mniej szumu u nielicznych bramkarzy).
function krzywa(g: Grupa) {
  const C: Record<number, number> = { 18: 0 };
  for (let a = 18; a < 38; a++) { const lo = a % 2 ? a - 1 : a; const { d } = sredniaZakresu(g, lo, lo + 1); C[a + 1] = C[a] + (Number.isFinite(d) ? d : 0); }
  const max = Math.max(...Object.values(C));
  const plateau = Object.keys(C).map(Number).filter((a) => C[a] >= max - 0.5);
  const szczyt = (Math.min(...plateau) + Math.max(...plateau)) / 2;
  const argmax = Number(Object.keys(C).find((a) => C[Number(a)] === max));
  return { C, max, szczyt, plateau: [Math.min(...plateau), Math.max(...plateau)] as [number, number], argmax };
}
const fm = (x: number) => (Number.isFinite(x) ? `${x >= 0 ? "+" : ""}${x.toFixed(2)}` : "—");
log("\n  rocznik  | pole Δ OVR/rok (n)   | BR Δ OVR/rok (n)");
for (const [n, lo, hi] of ROCZNIKI) { const p = sredniaZakresu("pole", lo, hi), b = sredniaZakresu("BR", lo, hi); log(`  ${n.padEnd(8)} | ${fm(p.d).padStart(6)} (${String(p.n).padStart(5)})       | ${fm(b.d).padStart(6)} (${String(b.n).padStart(4)})`); }
const kp = krzywa("pole"), kb = krzywa("BR");
log(`  krzywa kohorty pole (C od 18 l.): ${[18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38].map((a) => `${a}:${kp.C[a].toFixed(1)}`).join(" ")}`);
log(`  krzywa kohorty BR   (C od 18 l.): ${[18, 20, 22, 24, 26, 28, 30, 32, 34, 36, 38].map((a) => `${a}:${kb.C[a].toFixed(1)}`).join(" ")}`);
log(`  szczyt pola ${kp.szczyt} (plateau ${kp.plateau.join("–")}, max przy ${kp.argmax}); szczyt BR ${kb.szczyt} (plateau ${kb.plateau.join("–")}, max przy ${kb.argmax})`);
const r3033p = sredniaZakresu("pole", 30, 33).d, r3033b = sredniaZakresu("BR", 30, 33).d;
ok("K1 szczyt pola 26–29", kp.szczyt >= 26 && kp.szczyt <= 29, `szczyt ${kp.szczyt} l. (plateau ${kp.plateau.join("–")})`);
ok("K2 szczyt BR ≥ szczyt pola + 2", kb.szczyt >= kp.szczyt + 2, `BR ${kb.szczyt} l. vs pole ${kp.szczyt} l.`);
ok("K3 regres pola 30–33 ujemny i umiarkowany", r3033p <= -0.1 && r3033p >= -2, `30–33: ${fm(r3033p)} OVR/rok (norma −2,0…−0,1)`);
ok("K4 regres BR 30–33 łagodniejszy", r3033b > r3033p, `BR ${fm(r3033b)} vs pole ${fm(r3033p)}`);
ok("K5 brak przyrostu ponad potencjał", sufitZle === 0, `${sufitZle}/${sufitN} zawodniko-sezonów ponad potencjałem${sufitZle ? " — np. " + przyklady.join(", ") : ""}`);
const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify({ sezony: SEZONY, ziarno: ZIARNO, roczniki: ROCZNIKI.map(([n, lo, hi]) => ({ n, pole: sredniaZakresu("pole", lo, hi), BR: sredniaZakresu("BR", lo, hi) })), pole: kp, BR: kb, wyniki }, null, 1));
log(wyniki.every((w) => w.ok) ? "OK — krzywe wieku" : `BŁĘDY: ${wyniki.filter((w) => !w.ok).length}`);
