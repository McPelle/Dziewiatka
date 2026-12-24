// Audyt SZKOLENIA (sesja 5, 2.1.20): rozwój zawodników przez N sezonów całego świata + trening 1:1 z kartą zawodnika.
//   npx tsx scripts/audyt-szkolenia/sezony10.ts [--sezony 10] [--ziarno 2026] [--poziom 1] [--json plik]
// Pomiar: rok zawodnika = sezon + przełom sezonu (nowySezon: starzenie, wiek +1), ci sami zawodnicy na starcie i po roku.
// Kontrole (✓/✗):
//  A. 1:1 z kartą: każda umiejętność widoczna na karcie (techniczne, mentalne, fizyczne, bramkarskie), ukryta, słabsza noga
//     i podatność na kontuzje ma cel treningu w KATALOGU; rozwinCel(k) zmienia TYLKO umiejętność k (reszta bez zmian).
//  B. zakres: każda umiejętność 1–99 (słabsza noga 1–5), OVR 1–100, potencjał 1–100 — 0 wartości poza zakresem co sezon.
//  C. krzywa wieku (zmiana OVR tych samych zawodników przez sezon): rośnie do 25, szczyt 26–30 (blisko zera), spadek od 31.
//  D. sufit: OVR nie przekracza potencjału (tolerancja 0,5).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { GRUPY_WIDOCZNE, KLUCZE_UKRYTE, KLUCZE_UM, um, type KluczUm } from "../../src/engine/umiejetnosci";
import { KATALOG, PODAT, rozwinCel } from "../../src/engine/generatorTreningu/katalogUm";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const SEZONY = Number(arg("--sezony", "10")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "1"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyniki: { kontrola: string; ok: boolean; opis: string }[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyniki.push({ kontrola: k, ok: w, opis }); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };

ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt szkolenia", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga.kluby].sort()[ZIARNO % liga.kluby.length]);

// ——— A. trening 1:1 z kartą ———
{
  const naKarcie = new Set<string>([...GRUPY_WIDOCZNE.flatMap((g) => g.klucze), ...KLUCZE_UKRYTE, "slabN"]);
  const brak = [...naKarcie, PODAT].filter((k) => !(k in KATALOG));
  const nadmiar = Object.keys(KATALOG).filter((k) => k !== PODAT && !naKarcie.has(k));
  const poza = KLUCZE_UM.filter((k) => !naKarcie.has(k));
  ok("A1 katalog = karta", !brak.length && !nadmiar.length && !poza.length,
    `celów ${Object.keys(KATALOG).length}, na karcie ${naKarcie.size} + podatność; brak: ${brak.join(",") || "—"}, nadmiar: ${nadmiar.join(",") || "—"}, poza kartą: ${poza.join(",") || "—"}`);
  const wzor = Object.values(s.zawodnicy).find((z) => z.klubId && z.wiek >= 20 && z.wiek <= 24 && z.poz !== "BR")!;
  const bledne: string[] = [];
  for (const k of KLUCZE_UM) {
    const z = JSON.parse(JSON.stringify(wzor)) as Zawodnik;
    const przed = KLUCZE_UM.map((q) => um(z, q));
    const d = rozwinCel(z, k, k === "slabN" ? 0.5 : 2);
    const po = KLUCZE_UM.map((q) => um(z, q));
    const inne = KLUCZE_UM.filter((q, i) => q !== k && Math.abs(po[i] - przed[i]) > 1e-6);
    const i = KLUCZE_UM.indexOf(k);
    const sufit = przed[i] >= (k === "slabN" ? 5 : 99) - 1e-6;
    if (inne.length || (!sufit && !(po[i] > przed[i]))) bledne.push(`${k}${inne.length ? ` (zmienia też ${inne.join(",")})` : ""}${!sufit && !(po[i] > przed[i]) ? ` (bez wzrostu, d=${d})` : ""}`);
  }
  ok("A2 trening zmienia tylko swoją umiejętność", !bledne.length, bledne.length ? bledne.join("; ") : `${KLUCZE_UM.length} umiejętności, każda rośnie sama`);
}

// ——— B–D. sezony świata ———
type Fot = { wiek: number; umiej: number; pot: number };
const fot = (): Map<string, Fot> => new Map(Object.values(s.zawodnicy).filter((z) => z.klubId).map((z) => [z.id, { wiek: z.wiek, umiej: z.umiej, pot: z.potencjal }]));
const zakres = (): string[] => {
  const zle: string[] = [];
  for (const z of Object.values(s.zawodnicy)) {
    for (const k of KLUCZE_UM) { const v = um(z, k), mx = k === "slabN" ? 5 : 99; if (!(v >= 1 - 1e-6 && v <= mx + 1e-6)) zle.push(`${z.id}.${k}=${v.toFixed(2)}`); }
    if (!(z.umiej >= 1 && z.umiej <= 100)) zle.push(`${z.id}.umiej=${z.umiej.toFixed(2)}`);
    if (!(z.potencjal >= 1 && z.potencjal <= 100)) zle.push(`${z.id}.pot=${z.potencjal}`);
  }
  return zle;
};
const KOSZE: [string, number, number][] = [["16–21", 16, 21], ["22–25", 22, 25], ["26–30", 26, 30], ["31–33", 31, 33], ["34+", 34, 99]];
const kosze = KOSZE.map(([n]) => ({ n, sum: 0, cnt: 0, proc: 0 }));
let sufitZle = 0, sufitN = 0, zakresZle = 0; const przyklady: string[] = [];
const t0 = Date.now();
for (let sez = 0; sez < SEZONY; sez++) {
  if (s.zwolniony || !s.ligi[s.kluby[s.mojKlub].poziom - 1]?.kluby.includes(s.mojKlub)) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
  const a = fot(); let d = 0;
  while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
  nowySezon(s); // pełny rok zawodnika: sezon + przełom (starzenie, rozwój juniorów, wiek +1)
  for (const [id, f] of a) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const dU = z.umiej - f.umiej, kb = KOSZE.findIndex(([, lo, hi]) => f.wiek >= lo && f.wiek <= hi);
    if (kb >= 0) { kosze[kb].sum += dU; kosze[kb].cnt++; kosze[kb].proc += (100 * dU) / Math.max(1, f.umiej); }
    sufitN++; if (z.umiej > z.potencjal + 0.5) { sufitZle++; if (przyklady.length < 5) przyklady.push(`${id} ${z.umiej.toFixed(1)}>${z.potencjal}`); }
  }
  const zl = zakres(); zakresZle += zl.length; if (zl.length && przyklady.length < 8) przyklady.push(...zl.slice(0, 3));
  log(`  s${s.sezon}: ${d} dni, zawodników ${Object.keys(s.zawodnicy).length}, poza zakresem ${zl.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
}
const sr = kosze.map((k) => ({ n: k.n, d: k.cnt ? k.sum / k.cnt : NaN, p: k.cnt ? k.proc / k.cnt : NaN, cnt: k.cnt }));
log("  krzywa wieku (średnia zmiana OVR przez sezon): " + sr.map((k) => `${k.n}: ${k.d >= 0 ? "+" : ""}${k.d.toFixed(2)} (n=${k.cnt})`).join(" | "));
ok("B zakres umiejętności, OVR i potencjału", zakresZle === 0, `${zakresZle} wartości poza zakresem przez ${SEZONY} sezonów${zakresZle ? " — np. " + przyklady.slice(-3).join(", ") : ""}`);
ok("C1 rozwój młodych (16–21, 22–25 rosną)", sr[0].d > 0.3 && sr[1].d > 0, `16–21 ${sr[0].d.toFixed(2)}, 22–25 ${sr[1].d.toFixed(2)}`);
ok("C2 szczyt 26–30 (|Δ| ≤ 0,6)", Math.abs(sr[2].d) <= 0.6, `26–30 ${sr[2].d.toFixed(2)}`);
// C3 w % OVR (2.1.22): model starzenia liczy spadek procentowo (kalibracja.spadekWiekowyProc), a 34+ grają częściej w niższych
// ligach przy niższym OVR — bezwzględne Δ 34+ bywa mniejsze niż 31–33 przy większym spadku względnym (krzywe wieku, sesja 5)
ok("C3 spadek od 31 (31–33 < 0; 34+ szybszy w % OVR)", sr[3].d < 0 && sr[4].p < sr[3].p, `31–33 ${sr[3].d.toFixed(2)} (${sr[3].p.toFixed(2)}%), 34+ ${sr[4].d.toFixed(2)} (${sr[4].p.toFixed(2)}%)`);
ok("D sufit potencjału", sufitZle === 0, `${sufitZle}/${sufitN} zawodniko-sezonów ponad potencjałem${sufitZle ? " — np. " + przyklady.slice(0, 3).join(", ") : ""}`);
const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify({ sezony: SEZONY, ziarno: ZIARNO, krzywa: sr, wyniki }, null, 1));
log(wyniki.every((w) => w.ok) ? "OK — audyt szkolenia" : `BŁĘDY: ${wyniki.filter((w) => !w.ok).length}`);
