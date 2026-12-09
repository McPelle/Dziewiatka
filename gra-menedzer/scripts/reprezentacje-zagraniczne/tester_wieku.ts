// Tester wieku kadr młodzieżowych: 0 zawodników za starych w KAŻDEJ kategorii KAŻDEJ reprezentacji (także Polski), na starcie gry
// i po 2 kolejnych sezonach; liczebność kadr ≥ 18; zawodnicy bez daty tylko jako „rocznik zgodny z kategorią”; generowani — właściwy
// rocznik, nigdy pełne imię i nazwisko prawdziwego zawodnika; determinizm. Część 2: powołania PZPN (generator reprezentacji Polski)
// przez 2 sezony — nikt za stary.
//   npx tsx scripts/reprezentacje-zagraniczne/tester_wieku.ts [--bez-pzpn] [--kraj "Bośnia i Hercegowina"]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki)
import { KADRY_Z } from "../../src/data/reprezentacje-zagraniczne/kadry";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import type { KatZ } from "../../src/data/reprezentacje-zagraniczne/typy";
import { kadrySezonu, najstarszyRocznik, rocznikWiersza, sezonZDaty } from "../../src/engine/reprezentacjeZagraniczne/roczniki";
import { zawodnicyZ } from "../../src/engine/reprezentacjeZagraniczne";

const arg = process.argv.slice(2);
const KRAJ = arg.includes("--kraj") ? arg[arg.indexOf("--kraj") + 1] : null;
const MLODZ: KatZ[] = ["U21", "U20", "U19", "U18", "U17", "U16", "U15"];
let bledy = 0;
const blad = (t: string) => { bledy++; if (bledy <= 40) console.log("  ✗ " + t); };

// ——— 1. dane (kadry.ts) dla sezonu startowego 2026/27 ———
console.log("1. Dane kadry.ts — sezon 2026/27");
const tab: Record<string, { n: number; zle: number; bezDaty: number; rocznik: number }> = {};
for (const [kraj, kk] of Object.entries(KADRY_Z)) for (const kat of MLODZ) for (const w of kk[kat] ?? []) {
  const t = (tab[kat] ??= { n: 0, zle: 0, bezDaty: 0, rocznik: 0 }); t.n++;
  const r = rocznikWiersza(w[4]);
  if (r == null) { t.bezDaty++; blad(`${kraj} ${kat}: ${w[2]} ${w[3]} bez daty i rocznika`); continue; }
  if (/^\d{4}$/.test(w[4])) t.rocznik++;
  if (r < najstarszyRocznik(kat, 2026)!) { t.zle++; blad(`${kraj} ${kat}: ${w[2]} ${w[3]} (${w[4]}) za stary`); }
}
console.log("   kat   zawodników  za starych  bez daty  rocznik zgodny (data nieznana)");
for (const k of MLODZ) { const t = tab[k] ?? { n: 0, zle: 0, bezDaty: 0, rocznik: 0 }; console.log(`   ${k.padEnd(5)} ${String(t.n).padStart(10)} ${String(t.zle).padStart(11)} ${String(t.bezDaty).padStart(9)} ${String(t.rocznik).padStart(8)}`); }

// ——— 2. silnik: kadry w sezonach 2026/27, 2027/28, 2028/29 ———
const DATY = ["2026-12-04", "2027-12-04", "2028-12-04", "2029-12-04", "2030-09-25"]; // 5 sezonów: dwa cykle ME U-21 (2027, 2029, 2031), wrzesień = start nowego sezonu kadr
for (const dzis of DATY) {
  const rJ = sezonZDaty(dzis);
  console.log(`\n2. Silnik (roczniki.ts) — sezon ${rJ}/${String(rJ + 1).slice(2)} (${dzis})`);
  const st: Record<string, { kadr: number; zaw: number; zle: number; male: number; gen: number; awans: number; rocz: number; min: number }> = {};
  for (const [kraj, r] of Object.entries(REPREZENTACJE)) {
    if (KRAJ && kraj !== KRAJ) continue;
    const istn = Object.keys(r.kategorie) as KatZ[];
    const ks = kadrySezonu(kraj, r.kod, KADRY_Z[kraj] ?? {}, istn, rJ);
    const prawdziwe = new Set(Object.values(KADRY_Z[kraj] ?? {}).flat().map((w) => `${w[2]} ${w[3]}`.toLowerCase()));
    for (const kat of istn) {
      const lista = ks[kat] ?? []; const L = najstarszyRocznik(kat, rJ);
      const t = (st[kat] ??= { kadr: 0, zaw: 0, zle: 0, male: 0, gen: 0, awans: 0, rocz: 0, min: 99 });
      t.kadr++; t.zaw += lista.length; t.min = Math.min(t.min, lista.length);
      if (lista.length < 18) { t.male++; blad(`${kraj} ${kat} ${rJ}: tylko ${lista.length} zawodników`); }
      const ids = new Set<string>();
      for (const x of lista) {
        const rok = rocznikWiersza(x.w[4]);
        if (L != null && (rok == null || rok < L)) { t.zle++; blad(`${kraj} ${kat} ${rJ}: ${x.w[2]} ${x.w[3]} (${x.w[4] || "bez daty"}) za stary`); }
        if (x.generowany) { t.gen++; if (prawdziwe.has(`${x.w[2]} ${x.w[3]}`.toLowerCase())) blad(`${kraj} ${kat}: generowany ${x.w[2]} ${x.w[3]} = prawdziwy zawodnik`); }
        if (x.zKat) t.awans++;
        if (/^\d{4}$/.test(x.w[4])) t.rocz++;
        const k = `${x.w[2]}|${x.w[3]}|${x.w[4]}`; if (ids.has(k)) blad(`${kraj} ${kat}: duplikat ${k}`); ids.add(k);
      }
    }
  }
  console.log("   kat   kadr  zawodników  min  za starych  <18  generowani  awansowali  rocznik bez daty");
  for (const k of [...MLODZ, "A"]) { const t = st[k]; if (!t) continue; console.log(`   ${k.padEnd(5)} ${String(t.kadr).padStart(4)} ${String(t.zaw).padStart(11)} ${String(t.min).padStart(4)} ${String(t.zle).padStart(11)} ${String(t.male).padStart(4)} ${String(t.gen).padStart(11)} ${String(t.awans).padStart(11)} ${String(t.rocz).padStart(9)}`); }
}

// ——— 3. API (zawodnicyZ) — determinizm i przykład ———
(async () => {
  const kraj = KRAJ ?? "Bośnia i Hercegowina";
  for (const [kat, dzis] of [["U15", "2026-12-04"], ["U15", "2027-12-04"], ["U16", "2027-12-04"]] as [KatZ, string][]) {
    const a = await zawodnicyZ(kraj, kat, dzis), b = await zawodnicyZ(kraj, kat, dzis);
    if (JSON.stringify(a.map((z) => [z.id, z.dna])) !== JSON.stringify(b.map((z) => [z.id, z.dna]))) blad(`${kraj} ${kat}: brak determinizmu`);
    console.log(`\n3. ${kraj} ${kat} (${dzis}) — ${a.length} zawodników:`);
    for (const z of a) console.log(`   ${(z.poz ?? "").padEnd(3)} ${`${z.imie} ${z.nazwisko}`.padEnd(28)} ${(z.dataUr ?? `rocznik ${z.rocznik}`).padEnd(14)} ${String(z.wiek ?? "?").padStart(2)} l. ${z.klub ?? ""}${z.generowany ? "  [gen.]" : ""}${z.zKategorii ? `  [z ${z.zKategorii}]` : ""}`);
  }
  // ——— 4. PZPN: powołania przez 2 sezony ———
  if (!arg.includes("--bez-pzpn")) {
    ustawZiarno(7);
    const { nowaGra } = await import("../../src/engine/swiat");
    const { rozpocznijKariere } = await import("../../src/engine/sezon");
    console.warn = () => {};
    const { reprezentacjeDo, stanReprezentacji, ustawReprezentacje, rokSezonu } = await import("../../src/engine/generatorReprezentacji/studio");
    const { KADRY } = await import("../../src/engine/generatorReprezentacji/dane");
    ustawReprezentacje(true);
    const s = nowaGra("Tester"); rozpocznijKariere(s, s.ligi[0].kluby[3]);
    // kalendarz kadr dzień po dniu przez 3 sezony (2026/27 + 2 kolejne) — jak scripts/reprezentacje/tester.ts (tryb szybki)
    for (let r = 2026; r < 2029; r++) for (let m = 7; m <= 18; m++) reprezentacjeDo(s, new Date(r, m, 1));
    const st = stanReprezentacji(s);
    let n = 0, zle = 0; const naKat: Record<string, number> = {};
    for (const zg of st.zgrupowania) for (const p of zg.powolani ?? []) {
      const rJ = rokSezonu(zg.od); const L = KADRY[zg.kat].rocznik(rJ); n++; naKat[zg.kat] = (naKat[zg.kat] ?? 0) + 1;
      const z = s.zawodnicy[p.id]; const pz = st.poza[p.id];
      const dataUr = z?.dataUr ?? pz?.dataUr; const rok = dataUr && /\d{4}$/.test(dataUr) ? Number(dataUr.slice(-4)) : z ? rJ - z.wiek : undefined;
      if (L != null && (rok == null || rok < L)) { zle++; blad(`PZPN ${zg.kat} ${zg.od}: ${z?.imie ?? pz?.imie} ${z?.nazwisko ?? pz?.nazwisko} (${dataUr ?? z?.wiek}) za stary (rocznik od ${L})`); }
    }
    console.log(`\n4. PZPN 2026/27–2028/29: ${st.zgrupowania.length} zgrupowań, ${n} powołań, za starych: ${zle}`);
    console.log("   " + Object.entries(naKat).map(([k, v]) => `${k}: ${v}`).join(", "));
  }
  console.log(bledy ? `\nBŁĘDY: ${bledy}` : "\nOK — 0 błędów");
  process.exit(bledy ? 1 : 0);
})();
