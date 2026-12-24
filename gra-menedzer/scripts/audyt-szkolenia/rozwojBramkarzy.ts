// Audyt TRENERA BRAMKARZY: rozwój bramkarzy osobno — MODEL GRY (opis: src/engine/rozwojBramkarzy.README.md).
// Wzory: rownowaga/rozwoj.ts (mnoznikRozwojuKlubu — trener bramkarzy względem standardu szczebla, tylko poz „BR”),
// rownowaga/index.ts (czynnikTreneraBR — jedno źródło wzoru rozwoju BR, mnoznikObronySztabu — gole tracone),
// generatorTreningu/rozliczenie.ts (blok bramkarski ×2,5 → umiejętności bramkarskie), indywidualne.ts (plan BR: +10%/poziom).
//
//   npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts                         — tylko testy jednostkowe (sekundy)
//   npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts --br 5 --sezony 4 --json /ścieżka/br5.json
//                                                                               — przebieg wielosezonowy jednego wariantu
//   npx tsx scripts/audyt-szkolenia/rozwojBramkarzy.ts --porownaj br0.json br5.json
//                                                                               — tabela wg wieku i kontrole S1–S3
// Opcje: --ziarno 2026, --poziom 2 (szczebel startowy klubu gracza).
// Wariant: k.sztab.bramkarzy = nowyPracownik(s, "bramkarzy", k.poziom), p.poziom = X, p.kraj = "Polska"; s.personel.bonus = {}
// (X = 0 → wakat). Pozostały sztab bez zmian (ten sam świat z ziarna). Miara: roczna zmiana OVR i średniej 11 umiejętności
// bramkarskich zawodników klubu gracza (cały rok w klubie) MINUS ta sama zmiana dla klubów AI ligi — osobno BR i gracze z pola.
// Kontrole (✓/✗):
//  U1 jedno źródło: czynnik BR w mnoznikRozwojuKlubu = czynnikTreneraBR (rownowaga/index.ts); martwy sztab.ts: modRozwojBR usunięty.
//  U2 czynnik trenera bramkarzy rośnie ściśle z poziomem: wakat 0,80 < poziom 1 0,85 (granica 0,80 / 0,85 / +0,02 na poziom),
//     w polu ×1 (tylko BR).
//  U3 szczebel ≥6: nachylenie czynnika na poziom trenera = połowa nachylenia z I ligi (0,04 vs 0,08).
//  U4 kluby AI: ten sam wzór dla ich bramkarzy (względem standardu szczebla); sztab gracza nie zmienia AI.
//  U5 gole tracone: trener bramkarzy 0 → 5 to −8…−12% (mnoznikObronySztabu), od szczebla 6 połowa efektu, klub AI bez zmian.
//  S1 (porównanie) efekt netto BR (wariant 5 − wariant 0, gracz − AI) dodatni dla OVR.
//  S2 (porównanie) efekt w polu ≈ 0: |Δ pole| < połowa Δ BR albo < 0,3 OVR/rok.
//  S3 (porównanie) widełki: efekt BR 0 < Δ OVR ≤ 3/rok (bez inflacji).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, przejmijKlub, rozpocznijKariere, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nowyPracownik } from "../../src/engine/sztab";
import { czynnikTreneraBR, granicaTreneraBR, mnoznikObronySztabu, poziomSztabuKlubu, standardSztabu } from "../../src/engine/rownowaga";
import { mnoznikRozwojuKlubu } from "../../src/engine/rownowaga/rozwoj";
import { um, type KluczUm } from "../../src/engine/umiejetnosci";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import fs from "node:fs";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const BR = Number(arg("--br", "-1")), SEZONY = Number(arg("--sezony", "0")), ZIARNO = Number(arg("--ziarno", "2026")), POZIOM = Number(arg("--poziom", "2"));
console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const f2 = (x: number) => (Number.isFinite(x) ? x.toFixed(2).replace(".", ",") : "—");
const zn = (x: number) => (Number.isFinite(x) ? (x >= 0 ? "+" : "") + f2(x) : "—");
const UM_BR: KluczUm[] = ["ref", "przed", "reka", "nogi", "wybic", "wyrz", "jeden", "kom", "ekscen", "chwyt", "piast"];
const umBR = (z: Zawodnik) => UM_BR.reduce((a, k) => a + um(z, k), 0) / UM_BR.length;
const KOSZE: [string, number, number][] = [["≤21", 0, 21], ["22–25", 22, 25], ["26–30", 26, 30], ["31+", 31, 99]];
type Rek = { sez: number; id: string; wiek: number; br: boolean; gracz: boolean; dOvr: number; dUm: number };
type Plik = { br: number; sezony: number; ziarno: number; rek: Rek[]; gole: { sez: number; gracz: number; liga: number }[] };

// ——————————————————————— tryb porównania dwóch przebiegów ———————————————————————
const porownaj = process.argv.indexOf("--porownaj");
if (porownaj > 0) {
  const [A, B] = [process.argv[porownaj + 1], process.argv[porownaj + 2]].map((f) => JSON.parse(fs.readFileSync(f, "utf8")) as Plik);
  const sr = (r: Rek[], f: (x: Rek) => number) => (r.length ? r.reduce((a, x) => a + f(x), 0) / r.length : NaN);
  /** Netto = średnia gracza − średnia AI (ta sama liga, ten sam sezon, ten sam koszyk wieku). */
  const netto = (p: Plik, br: boolean, lo: number, hi: number, f: (x: Rek) => number) => {
    const r = p.rek.filter((x) => x.br === br && x.wiek >= lo && x.wiek <= hi);
    const g = r.filter((x) => x.gracz), a = r.filter((x) => !x.gracz);
    return { n: sr(g, f) - sr(a, f), nG: g.length, gracz: sr(g, f), ai: sr(a, f) };
  };
  log(`Porównanie: trener bramkarzy ${A.br} (${A.sezony} sez.) vs ${B.br} (${B.sezony} sez.), ziarno ${A.ziarno}/${B.ziarno}`);
  log(`| wiek | BR ΔOVR gracz−AI (${A.br}) | BR ΔOVR gracz−AI (${B.br}) | efekt BR OVR | BR Δum.br (${A.br}) | BR Δum.br (${B.br}) | efekt BR um. | pole ΔOVR (${A.br}) | pole ΔOVR (${B.br}) | efekt pole | n BR gracza |`);
  log(`|---|---|---|---|---|---|---|---|---|---|---|`);
  const efekty: { wiek: string; br: number; um: number; pole: number }[] = [];
  // „wszyscy” = średnia koszyków ważona liczbą zawodników gracza w obu wariantach (standaryzacja wieku: warianty mają różny
  // skład wiekowy bramkarzy, a surowa średnia mieszałaby efekt trenera z efektem wieku)
  const wazone: Record<"br" | "um" | "pole", { s: number; w: number }> = { br: { s: 0, w: 0 }, um: { s: 0, w: 0 }, pole: { s: 0, w: 0 } };
  const dodaj = (k: keyof typeof wazone, x: number, w: number) => { if (Number.isFinite(x) && w > 0) { wazone[k].s += x * w; wazone[k].w += w; } };
  for (const [nazwa, lo, hi] of KOSZE) {
    const a = netto(A, true, lo, hi, (x) => x.dOvr), b = netto(B, true, lo, hi, (x) => x.dOvr);
    const au = netto(A, true, lo, hi, (x) => x.dUm), bu = netto(B, true, lo, hi, (x) => x.dUm);
    const ap = netto(A, false, lo, hi, (x) => x.dOvr), bp = netto(B, false, lo, hi, (x) => x.dOvr);
    efekty.push({ wiek: nazwa, br: b.n - a.n, um: bu.n - au.n, pole: bp.n - ap.n });
    dodaj("br", b.n - a.n, a.nG + b.nG); dodaj("um", bu.n - au.n, a.nG + b.nG); dodaj("pole", bp.n - ap.n, ap.nG + bp.nG);
    log(`| ${nazwa} | ${zn(a.n)} | ${zn(b.n)} | **${zn(b.n - a.n)}** | ${zn(au.n)} | ${zn(bu.n)} | **${zn(bu.n - au.n)}** | ${zn(ap.n)} | ${zn(bp.n)} | ${zn(bp.n - ap.n)} | ${a.nG}/${b.nG} |`);
  }
  const sw = (k: keyof typeof wazone) => wazone[k].s / Math.max(1e-9, wazone[k].w);
  efekty.push({ wiek: "wszyscy", br: sw("br"), um: sw("um"), pole: sw("pole") });
  log(`| wszyscy (ważone wg wieku) | | | **${zn(sw("br"))}** | | | **${zn(sw("um"))}** | | | ${zn(sw("pole"))} | ${A.rek.filter((x) => x.br && x.gracz).length}/${B.rek.filter((x) => x.br && x.gracz).length} |`);
  const gol = (p: Plik) => { const g = p.gole.reduce((x, y) => x + y.gracz, 0) / Math.max(1, p.gole.length), l = p.gole.reduce((x, y) => x + y.liga, 0) / Math.max(1, p.gole.length); return { g, l }; };
  const ga = gol(A), gb = gol(B);
  log(`  gole tracone / mecz (gracz | średnia ligi): ${A.br}: ${f2(ga.g)} | ${f2(ga.l)} · ${B.br}: ${f2(gb.g)} | ${f2(gb.l)} — informacyjnie (mała próba, inne wyniki drużyny)`);
  const w = efekty[efekty.length - 1];
  ok("S1 efekt netto BR (OVR) dodatni", w.br > 0, `${zn(w.br)} OVR/rok (umiejętności bramkarskie ${zn(w.um)}/rok)`);
  ok("S2 efekt w polu ≈ 0 (tylko BR)", Math.abs(w.pole) < Math.max(0.3, Math.abs(w.br) / 2), `pole ${zn(w.pole)} vs BR ${zn(w.br)} OVR/rok`);
  ok("S3 widełki efektu BR: 0 < Δ ≤ 3 OVR/rok", w.br > 0 && w.br <= 3, `${zn(w.br)}`);
  log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
  process.exit(wyn.every(Boolean) ? 0 : 1);
}

// ——————————————————————— świat i wariant ———————————————————————
ustawZiarno(ZIARNO);
const s: StanGry = nowaGra("Audyt trenera bramkarzy", SCIEZKI.find((x) => x.id === "krakow-i")!);
const liga0 = s.ligi[POZIOM - 1]; rozpocznijKariere(s, [...liga0.kluby].sort()[ZIARNO % liga0.kluby.length]);
const ustawBR = (poziom: number) => {
  const k = s.kluby[s.mojKlub]; if (s.personel) s.personel.bonus = {};
  if (poziom > 0) { const p = k.sztab?.bramkarzy ?? nowyPracownik(s, "bramkarzy", k.poziom); p.poziom = poziom; p.kraj = "Polska"; p.kontraktDo = s.sezon + 2; k.sztab = { ...(k.sztab ?? {}), bramkarzy: p }; }
  else if (k.sztab) delete k.sztab.bramkarzy;
};

// ——————————————————————— testy jednostkowe (zawsze) ———————————————————————
{
  const k = s.kluby[s.mojKlub], pozOrg = k.poziom;
  const gk = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z?.poz === "BR")!;
  const pole = k.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && z.poz !== "BR")!;
  /** Czynnik trenera bramkarzy wyizolowany: mnożnik BR / mnożnik tego samego zawodnika „jako obrońca” (reszta wzoru identyczna). */
  const czynnik = (z: Zawodnik) => { const m = mnoznikRozwojuKlubu(s, z, { maWeterana: false }); const p0 = z.poz; z.poz = "OBR"; const m0 = mnoznikRozwojuKlubu(s, z, { maWeterana: false }); z.poz = p0; return m / m0; };
  const P = [0, 1, 2, 3, 4, 5];
  // U1
  const zgodne = [pozOrg, 6].every((szcz) => { k.poziom = szcz; const w = P.every((p) => { ustawBR(p); return Math.abs(czynnik(gk) - czynnikTreneraBR(s, k.id)) < 1e-9; }); k.poziom = pozOrg; return w; });
  const sztabTs = fs.readFileSync(new URL("../../src/engine/sztab.ts", import.meta.url), "utf8");
  ok("U1 jedno źródło: rozwój BR = czynnikTreneraBR, bez modRozwojBR", zgodne && !/modRozwojBR/.test(sztabTs),
    `szczebel ${pozOrg} i 6, poziomy 0–5: czynnik w mnoznikRozwojuKlubu = czynnikTreneraBR; sztab.ts bez martwego wzoru`);
  // U2
  const std = standardSztabu(s, k.poziom, "bramkarzy");
  const cz = P.map((p) => { ustawBR(p); return czynnik(gk); });
  const czPole = P.map((p) => { ustawBR(p); return mnoznikRozwojuKlubu(s, pole, { maWeterana: false }); });
  log(`  ${k.nazwa} (szczebel ${k.poziom}); standard trenera bramkarzy w lidze ${f2(std)}`);
  log(`  czynnik rozwoju BR: ${P.map((p, i) => `${p}: ×${f2(cz[i])}`).join(" | ")}`);
  const gr = (p: number) => (p === 0 ? 0.8 : 0.85 + 0.02 * (p - 1));
  const oczek = P.map((p) => Math.max(gr(p), 1 + (p - std) * 0.08 * (k.poziom >= 6 ? 0.5 : 1)));
  // ścisły wzrost z poziomem także tam, gdzie wiąże granica (wysoki standard: Ekstraklasa) — sprawdzane na sztucznym standardzie 5
  const scisle = [0, 1, 2, 3, 4, 5].map((p) => Math.max(granicaTreneraBR(p), 1 + (p - 5) * 0.08)).every((x, i, a) => i === 0 || x > a[i - 1]);
  ok("U2 czynnik BR: wakat 0,80 < poziom 1 0,85, rośnie ściśle, pole ×1", cz.every((x, i) => Math.abs(x - oczek[i]) < 1e-9) && Math.abs(cz[0] - 0.8) < 1e-9 && Math.abs(cz[1] - 0.85) < 1e-9
    && cz.every((x, i) => i === 0 || x > cz[i - 1]) && scisle && P.every((p) => Math.abs(granicaTreneraBR(p) - gr(p)) < 1e-12) && czPole.every((x) => Math.abs(x - czPole[0]) < 1e-12),
    `BR 0 → 5: ×${f2(cz[0])} → ×${f2(cz[5])} (stosunek ×${f2(cz[5] / cz[0])}); granica ${P.map((p) => f2(granicaTreneraBR(p))).join("/")}; pole stałe ×${f2(czPole[0])}`);
  // U3 — szczebel 6: nachylenie (poziomy powyżej standardu, by ominąć dolną granicę 0,85)
  const nach = (szczebel: number) => { k.poziom = szczebel; ustawBR(4); const a = czynnik(gk); ustawBR(5); const b = czynnik(gk); k.poziom = pozOrg; return b - a; };
  const n2 = nach(2), n6 = nach(6);
  ok("U3 szczebel ≥6: połowa efektu na poziom", Math.abs(n2 - 0.08) < 1e-9 && Math.abs(n6 - 0.04) < 1e-9, `nachylenie I liga ${f2(n2)}, szczebel 6 ${f2(n6)} na poziom trenera`);
  // U4 — klub AI tej samej ligi
  ustawBR(0);
  const aiK = Object.values(s.kluby).find((x) => x.id !== k.id && x.poziom === k.poziom && x.zawodnicy.some((id) => s.zawodnicy[id]?.poz === "BR"))!;
  const aiGk = aiK.zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z?.poz === "BR")!;
  const aiCz0 = czynnik(aiGk); ustawBR(5); const aiCz5 = czynnik(aiGk);
  const aiN = poziomSztabuKlubu(s, aiK.id, "bramkarzy");
  const aiOcz = Math.max(granicaTreneraBR(aiN), 1 + (aiN - std) * 0.08 * (aiK.poziom >= 6 ? 0.5 : 1));
  ok("U4 kluby AI: ten sam wzór, niezależny od sztabu gracza", Math.abs(aiCz0 - aiOcz) < 1e-9 && aiCz0 === aiCz5,
    `${aiK.nazwa}: trener bramkarzy ${poziomSztabuKlubu(s, aiK.id, "bramkarzy")} → ×${f2(aiCz0)}`);
  // U5 — gole tracone
  const aiO0 = mnoznikObronySztabu(s, aiK.id);
  const ob = P.map((p) => { ustawBR(p); return mnoznikObronySztabu(s, k.id); });
  const spadek = 1 - ob[5] / ob[0];
  log(`  mnożnik goli traconych: ${P.map((p, i) => `${p}: ×${f2(ob[i])}`).join(" | ")}`);
  // szczebel 6: połowa efektu trenera bramkarzy (jak w rozwoju) — przy analityku 0, żeby porównać sam wkład BR
  const anOrg = k.sztab?.analityk; if (k.sztab) delete k.sztab.analityk;
  const spadekW = (szcz: number) => { k.poziom = szcz; ustawBR(0); const a = mnoznikObronySztabu(s, k.id); ustawBR(5); const b = mnoznikObronySztabu(s, k.id); k.poziom = pozOrg; return { a, b, sp: 1 - b / a }; };
  const g5 = spadekW(5), g6 = spadekW(6);
  if (anOrg && k.sztab) k.sztab.analityk = anOrg;
  // standard się skraca (mnożnik 5 / mnożnik 0 = f(5) / f(0)): bez analityka 1 − 0,02·5 = −10% (szczebel ≤5), od 6 −5%
  const pol = Math.abs(g5.sp - 0.1) < 1e-9 && Math.abs(g6.sp - 0.05) < 1e-9;
  log(`  szczebel 5: 0 → 5 −${(g5.sp * 100).toFixed(1).replace(".", ",")}% · szczebel 6: −${(g6.sp * 100).toFixed(1).replace(".", ",")}% (połowa wkładu trenera)`);
  ok("U5 gole tracone 0 → 5: −8…−12%, od szczebla 6 połowa, AI bez zmian", ob.every((x, i) => i === 0 || x < ob[i - 1]) && spadek >= 0.08 && spadek <= 0.12 && pol && g6.sp > 0 && g6.sp < g5.sp && mnoznikObronySztabu(s, aiK.id) === aiO0,
    `−${(spadek * 100).toFixed(1).replace(".", ",")}% (szczebel ${pozOrg}); szczebel 6 −${(g6.sp * 100).toFixed(1).replace(".", ",")}%; ${aiK.nazwa} ×${f2(aiO0)}`);
}

// ——————————————————————— przebieg wielosezonowy (jeden wariant) ———————————————————————
if (BR >= 0 && SEZONY > 0) {
  const rek: Rek[] = [], gole: Plik["gole"] = [];
  for (let sez = 0; sez < SEZONY; sez++) {
    if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) przejmijKlub(s, w[0]); }
    ustawBR(BR);
    const pozL = s.kluby[s.mojKlub].poziom, kl = s.ligi[pozL - 1];
    const start = new Map<string, { wiek: number; umiej: number; um: number; klub: string; br: boolean }>();
    for (const kid of kl.kluby) for (const id of s.kluby[kid].zawodnicy) { const z = s.zawodnicy[id]; if (z) start.set(id, { wiek: z.wiek, umiej: z.umiej, um: umBR(z), klub: kid, br: z.poz === "BR" }); }
    let d = 0;
    while (!s.koniecSezonu && d < 520) {
      dalejDzien(s); d++;
      ustawBR(BR); // dyrektor sportowy / rynek sztabu nie zmienia wariantu
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
    }
    // gole tracone (przed nowySezon — wyniki ligi)
    const wy = (s.ligi[pozL - 1]?.wyniki ?? []).flat().filter((x) => x && !x.anulowany);
    const moje = wy.filter((x) => x.dom === s.mojKlub || x.gosc === s.mojKlub);
    const gpMoje = moje.reduce((a, x) => a + (x.dom === s.mojKlub ? x.gg : x.gd), 0) / Math.max(1, moje.length);
    const gpLiga = wy.reduce((a, x) => a + x.gd + x.gg, 0) / Math.max(1, 2 * wy.length);
    gole.push({ sez: s.sezon, gracz: gpMoje, liga: gpLiga });
    const mojKlubRoku = s.mojKlub;
    nowySezon(s);
    for (const [id, a] of start) {
      const z = s.zawodnicy[id]; if (!z || z.klubId !== a.klub || (z.poz === "BR") !== a.br) continue;
      rek.push({ sez: s.sezon - 1, id, wiek: a.wiek, br: a.br, gracz: a.klub === mojKlubRoku, dOvr: z.umiej - a.umiej, dUm: umBR(z) - a.um });
    }
    const g = rek.filter((x) => x.sez === s.sezon - 1 && x.gracz && x.br);
    log(`  s${s.sezon - 1}: ${d} dni, ${s.kluby[s.mojKlub].nazwa} (szczebel ${pozL}), BR gracza n=${g.length}, gole tracone/mecz ${f2(gpMoje)} (liga ${f2(gpLiga)})`);
  }
  const sr = (r: Rek[], f: (x: Rek) => number) => (r.length ? r.reduce((a, x) => a + f(x), 0) / r.length : NaN);
  for (const [nazwa, lo, hi] of KOSZE) {
    const r = rek.filter((x) => x.wiek >= lo && x.wiek <= hi);
    const q = (br: boolean, gr: boolean) => r.filter((x) => x.br === br && x.gracz === gr);
    log(`  BR=${BR} ${nazwa}: BR gracz ΔOVR ${zn(sr(q(true, true), (x) => x.dOvr))} Δum ${zn(sr(q(true, true), (x) => x.dUm))} (n=${q(true, true).length}) | BR AI ΔOVR ${zn(sr(q(true, false), (x) => x.dOvr))} Δum ${zn(sr(q(true, false), (x) => x.dUm))} (n=${q(true, false).length}) | pole gracz ${zn(sr(q(false, true), (x) => x.dOvr))} AI ${zn(sr(q(false, false), (x) => x.dOvr))}`);
  }
  const j = arg("--json", ""); if (j) fs.writeFileSync(j, JSON.stringify({ br: BR, sezony: SEZONY, ziarno: ZIARNO, rek, gole } satisfies Plik));
}

log(`\n${wyn.filter(Boolean).length}/${wyn.length} ✓`);
process.exit(wyn.every(Boolean) ? 0 : 1);
