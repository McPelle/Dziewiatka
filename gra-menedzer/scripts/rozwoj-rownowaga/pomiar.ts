// Pomiar równowagi ROZWOJU zawodników: klub gracza bez decyzji (tylko „Dalej”) vs kluby AI tej samej ligi.
//   npx tsx scripts/rozwoj-rownowaga/pomiar.ts [--poziomy 1,2,4,9] [--ziarna 2026,7] [--sezony 1] [--inflacja]
// Wynik na sezon: Δumiej tych samych zawodników (top 14 klubu na starcie) — gracz vs średnia AI, z podziałem na okres
// przygotowawczy (lato/zima) i rundy. --inflacja: średnie umiej top 14 klubów ligi na starcie każdego sezonu (dryf OVR),
// liczone dla wszystkich lig ścieżki (poziomy 1, 2, 4, 6, 9) — rozkład nie może systematycznie rosnąć.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego, zakresTreningow } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const poziomy = arg("--poziomy", "1,2,4,9").split(",").map(Number);
const ziarna = arg("--ziarna", "2026,7").split(",").map(Number);
const sezony = Number(arg("--sezony", "1"));
const inflacja = process.argv.includes("--inflacja");
// --aktywny: gracz podejmuje decyzje treningowe (intensywny trening, maksymalna liczba jednostek w tygodniu) — przewaga ma być
// realna, ale umiarkowana (koszt: zmęczenie i urazy)
const aktywny = process.argv.includes("--aktywny");
console.warn = () => {}; const log = console.log; console.log = () => {};
const f2 = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(2);

/** Średnie umiej 14 najlepszych zawodników klubów ligi (bez rezerw). */
function poziomLigi(s: StanGry, i: number): number {
  const l = s.ligi[i]; if (!l) return NaN;
  const kl = l.kluby.map((id) => s.kluby[id]).filter((k) => k && !k.rezerwaDla);
  const v = kl.map((k) => { const u = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 14); return u.reduce((a, x) => a + x, 0) / Math.max(1, u.length); });
  return v.reduce((a, x) => a + x, 0) / Math.max(1, v.length);
}

const suma = { g: 0, ai: 0, n: 0, gP: 0, aiP: 0, nP: 0 };
for (const p of poziomy) for (const zr of ziarna) {
  ustawZiarno(zr);
  const s = nowaGra("Pomiar", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const liga = s.ligi[p - 1]; const id = [...liga.kluby].sort()[zr % liga.kluby.length]; rozpocznijKariere(s, id);
  if (aktywny) { s.treningIntensywnosc = "intensywny"; s.treningiTydzien = zakresTreningow(p)[1]; }
  const infl: string[] = [];
  const zapiszInfl = () => { if (inflacja) infl.push(`s${s.sezon}: ` + [1, 2, 4, 6, 9].map((q) => `${q}:${poziomLigi(s, q - 1).toFixed(2)}`).join(" ")); };
  zapiszInfl();
  for (let sez = 0; sez < sezony; sez++) {
    // zwolnienie / wypadnięcie klubu z piramidy na przełomie sezonu — gracz bierze klub z listy (jak sezon-bez-bota)
    if (s.zwolniony || !s.ligi[s.kluby[s.mojKlub].poziom - 1]?.kluby.includes(s.mojKlub)) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
    const kl = s.ligi[s.kluby[s.mojKlub].poziom - 1]; const moj = s.mojKlub;
    const um0 = new Map<string, number>();
    for (const k of kl.kluby) for (const z of s.kluby[k].zawodnicy) um0.set(z, s.zawodnicy[z].umiej);
    const top = (k: string) => s.kluby[k].zawodnicy.filter((z) => um0.has(z)).sort((a, b) => um0.get(b)! - um0.get(a)!).slice(0, 14);
    const topy = new Map(kl.kluby.map((k) => [k, top(k)]));
    const dTop = (k: string) => { const ids = (topy.get(k) ?? []).filter((z) => s.zawodnicy[z]); return ids.reduce((a, z) => a + s.zawodnicy[z].umiej - um0.get(z)!, 0) / Math.max(1, ids.length); };
    const ai = kl.kluby.filter((k) => k !== moj && !s.kluby[k].rezerwaDla);
    const srAI = () => ai.reduce((a, k) => a + dTop(k), 0) / ai.length;
    // zapas rozwoju (potencjał − umiej top 14 na starcie): kluby blisko sufitu nie mają gdzie rosnąć — porównanie także
    // z klubami AI o podobnym zapasie (±1,5)
    const zapas = (k: string) => { const ids = topy.get(k)!; return ids.reduce((a, z) => a + Math.max(0, s.zawodnicy[z].potencjal - um0.get(z)!), 0) / Math.max(1, ids.length); };
    const zap = new Map(kl.kluby.map((k) => [k, zapas(k)]));
    const podobne = ai.filter((k) => Math.abs(zap.get(k)! - zap.get(moj)!) <= 1.5);
    let wOkr = { g: 0, ai: 0 }, pOkr: { g: number; ai: number } | null = null;
    let d = 0;
    while (!s.koniecSezonu && d < 520) {
      const okr = !!s.okres;
      if (okr && !pOkr) pOkr = { g: dTop(moj), ai: srAI() };
      dalejDzien(s); d++;
      if (!s.okres && pOkr) { wOkr = { g: wOkr.g + dTop(moj) - pOkr.g, ai: wOkr.ai + srAI() - pOkr.ai }; pOkr = null; }
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
    }
    const g = dTop(moj), a = srAI();
    const aP = podobne.length ? podobne.reduce((x, k) => x + dTop(k), 0) / podobne.length : NaN;
    suma.g += g; suma.ai += a; suma.n++; if (podobne.length) { suma.gP += g; suma.aiP += aP; suma.nP++; }
    log(`poziom ${p} ziarno ${zr} s${s.sezon} ${s.kluby[moj].nazwa}${s.mojKlub !== moj ? " (zwolniony)" : ""}: Δumiej top14 gracz ${f2(g)} vs AI ${f2(a)} (×${(g / Math.max(0.05, a)).toFixed(1)}); zapas gracza ${zap.get(moj)!.toFixed(1)}, AI o podobnym zapasie (${podobne.length}) ${podobne.length ? f2(aP) : "—"} | w okresach przygot.: gracz ${f2(wOkr.g)} vs AI ${f2(wOkr.ai)}`);
    if (sez < sezony - 1) { nowySezon(s); zapiszInfl(); }
  }
  for (const x of infl) log(`  inflacja ${x}`);
}
log(`ŚREDNIO: gracz ${f2(suma.g / suma.n)} vs AI ${f2(suma.ai / suma.n)} (×${(suma.g / Math.max(0.05, suma.ai)).toFixed(2)}); vs AI o podobnym zapasie: gracz ${f2(suma.gP / Math.max(1, suma.nP))} vs AI ${f2(suma.aiP / Math.max(1, suma.nP))} (×${(suma.gP / Math.max(0.05, suma.aiP)).toFixed(2)}, ${suma.nP} przypadków)`);
