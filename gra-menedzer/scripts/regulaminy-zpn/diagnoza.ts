// Diagnoza prognozy spadków zależnych: dla wybranej ścieżki porównuje bilans każdej granicy z silnika (SLAD_GRANIC) z prognozą.
//   npx tsx scripts/regulaminy-zpn/diagnoza.ts "<fragment nazwy ścieżki>" [sezony] [ziarno]
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { prognozaGranic, SLAD_GRANIC } from "../../src/engine/generatorAwansowSpadkow/prognoza";
import { dziennikBarazy } from "../../src/engine/generatorAwansowSpadkow/wydarzenia";
const [wzor = "Wrocław I", sez = "2", zi = "4141"] = process.argv.slice(2);
const sc = SCIEZKI.find((x) => x.nazwa.includes(wzor))!;
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(Number(zi)); Math.random = rnd;
const log = console.log; console.log = () => {};
const s = nowaGra("Diagnoza", sc); rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
for (let se = 0; se < Number(sez); se++) {
  s.ligi.forEach((l) => { const r = [...l.kluby].sort(() => rnd() - 0.5); const rank = new Map(r.map((id, k) => [id, k])); l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
  s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true;
  const t = s.ligi.map((l) => tabelaLigi(s, l).map((x) => x.klubId));
  const p = prognozaGranic(s, t);
  const ileBar = dziennikBarazy(s).length;
  SLAD_GRANIC.wlaczony = true; SLAD_GRANIC.wpisy = [];
  nowySezon(s);
  SLAD_GRANIC.wlaczony = false;
  log(`— ${sc.nazwa}, sezon ${se + 1}`);
  for (const w of SLAD_GRANIC.wpisy) {
    const q = p[w.i];
    const r = (a: number, b: number | undefined) => (a === b ? `${a}` : `${a}≠${b}`);
    log(`  ${String(w.i).padStart(2)} ${s.ligi[w.i].nazwa.slice(0, 44).padEnd(44)} spadek ${r(w.spadek, q?.spadek)}  awans ${r(w.awans, q?.awans)} (baraż ${w.barazAwans})  wirt ${r(w.wirtualni, q?.wirtualni)}  zGóry ${r(w.zGory, q?.zGory)}  wGórę ${r(w.wGore, q?.wGore)}  urat ${w.uratowani} wycof ${w.wycofani}`);
  }
  for (const b of dziennikBarazy(s).slice(ileBar)) log(`     baraż: ${b.liga} — ${b.etap}: ${b.dom} — ${b.gosc} ${b.wynik} → ${b.zwyciezca}`);
}
