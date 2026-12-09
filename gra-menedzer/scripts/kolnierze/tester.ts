// Tester kołnierzy (#1155): KAŻDA drużyna świata gry × KAŻDY komplet (pole + bramkarskie) — unikalność, zgodność z danymi
// realnymi i podpowiedziami kroju, krój bazowy układu przodu (ukladPiersi), lustro GLSL, kontrast pasów, rozkład krojów.
// Uruchom: npx tsx scripts/kolnierze/tester.ts [--bez-juniorow] [--bez-kadr] [--pokaz=N] [--druzyna="Legia Warszawa"]
import { wszystkieDruzyny } from "./swiat";
import { dekoduj, kolnierzeDruzyny, krojBazowy, opisSlowny, KOLNIERZE_REALNE, KOPERTY, roznica, rodzinaKroju } from "./wspolne";
import { KOLNIERZ_PRZOD } from "../../src/ui/three/ukladPiersi";
import { KOLNIERZ3D_GLSL } from "../../src/ui/three/kolnierz3d";
import { readFileSync } from "node:fs";

const arg = (n: string) => process.argv.find((a) => a.startsWith(`--${n}`))?.split("=")[1] ?? (process.argv.includes(`--${n}`) ? "1" : undefined);
let bledy = 0; const bl = (m: string) => { bledy++; if (bledy <= 40) console.log("  ✗ " + m); };

async function main() {
  const t0 = Date.now();
  const swiat = await wszystkieDruzyny({ juniorzy: !arg("bez-juniorow"), kadry: !arg("bez-kadr") });
  console.log(`════ KOŁNIERZE — ${swiat.length} drużyn, ${swiat.reduce((s, x) => s + x.we.length, 0)} kompletów (${((Date.now() - t0) / 1000).toFixed(1)} s) ════`);
  // 1) zgodność ścieżki gry z generatorem, dekodowanie, krój bazowy, realne, podpowiedzi, kontrast
  const wlasc = new Map<string, Set<string>>();
  const rozklad = new Map<string, Map<string, number>>();
  let real = 0, realOk = 0, wsk = 0, wskOk = 0;
  for (const ds of swiat) {
    const gen = kolnierzeDruzyny(ds.d, ds.we);
    ds.kody.forEach((kod, i) => {
      const k = ds.we[i];
      if (kod !== gen[i]) bl(`${ds.opis} ${ds.nazwy[i]}: kod w grze ≠ generator (${kod} / ${gen[i]})`);
      const o = dekoduj(kod); if (!o) { bl(`${ds.opis} ${ds.nazwy[i]}: brak kodu kołnierza (${kod})`); return; }
      if (!krojBazowy(o)) bl(`${ds.opis} ${ds.nazwy[i]}: kołnierz poza kopertami układu przodu (${kod})`);
      const s = wlasc.get(kod) ?? new Set(); s.add(ds.d.id); wlasc.set(kod, s);
      const rr = KOLNIERZE_REALNE[ds.d.id]?.[k.rola];
      if (rr) { real++; if (rr.typ === o.typ) realOk++; else bl(`${ds.opis} ${ds.nazwy[i]}: krój realny ${rr.typ}, w grze ${o.typ}`); }
      else if (k.wskazowka && rodzinaKroju(k.wskazowka)) { wsk++; if (rodzinaKroju(k.wskazowka)!.includes(o.typ)) wskOk++; else if (!ds.d.id.includes("|") && !/:U\d+$/.test(ds.d.id)) bl(`${ds.opis} ${ds.nazwy[i]}: dane „${k.wskazowka}”, krój ${o.typ}`); }
      if (o.pasy && typeof o.c2 === "string" && roznica(o.c1, o.c2) < 100 && !rr) bl(`${ds.opis} ${ds.nazwy[i]}: pasek ${o.c2} nie kontrastuje ze ściągaczem ${o.c1}`);
      const m = rozklad.get(ds.szczebel) ?? new Map(); m.set(o.typ, (m.get(o.typ) ?? 0) + 1); rozklad.set(ds.szczebel, m);
    });
  }
  // 2) unikalność: żaden kołnierz (krój + wymiary + kolory + detale) nie należy do dwóch drużyn
  const dup = [...wlasc].filter(([, s]) => s.size > 1);
  for (const [kod, s] of dup.slice(0, 20)) bl(`DUPLIKAT ${kod}: ${[...s].slice(0, 4).join(" / ")}`);
  console.log(`  unikalność: ${wlasc.size} różnych kołnierzy, duplikatów między drużynami: ${dup.length}`);
  console.log(`  dane realne: ${realOk}/${real} kompletów zgodnych; podpowiedzi kroju z danych: ${wskOk}/${wsk} (młodzieżówki/juniorzy mogą odejść od kroju kadry A)`);
  // 3) koperty układu przodu = ukladPiersi.KOLNIERZ_PRZOD
  for (const [k, v] of Object.entries(KOPERTY)) { const u = (KOLNIERZ_PRZOD as Record<string, typeof v>)[k]; if (!u || JSON.stringify(u) !== JSON.stringify(v)) bl(`koperta ${k}: generator ${JSON.stringify(v)} ≠ ukladPiersi ${JSON.stringify(u)}`); }
  // 4) lustro GLSL ↔ JS: stałe geometrii obecne w obu
  const js = readFileSync(new URL("../../src/engine/generatorKolnierzy/kod.ts", import.meta.url), "utf8");
  for (const c of ["1.586", "0.036", "0.074", "0.072", "0.075", "0.0035", "0.012", "0.013", "1.562", "1.556", "0.026", "0.008", "0.0034", "0.0046", "0.36", "0.55", "0.0008", "1.3", "0.7", "0.004", "1.58", "0.0003"]) {
    if (!KOLNIERZ3D_GLSL.includes(c)) bl(`GLSL bez stałej ${c}`); if (!js.includes(c)) bl(`kod.ts bez stałej ${c}`);
  }
  for (const f of ["kolnierz3dP", "kolorKolnierza3dP", "kolnierz3d(", "kolorKolnierza3d("]) if (!KOLNIERZ3D_GLSL.includes(f)) bl(`GLSL bez ${f}`);
  // 5) rozkład krojów wg szczebla
  for (const [sz, m] of rozklad) { const n = [...m.values()].reduce((a, b) => a + b, 0); console.log(`  ${sz.padEnd(20)} ${[...m].sort((a, b) => b[1] - a[1]).map(([t, v]) => `${t} ${Math.round((v / n) * 100)}%`).join(", ")}`); }
  // 6) przykłady
  const pokaz = Number(arg("pokaz") ?? 0), dr = arg("druzyna");
  const lista = dr ? swiat.filter((x) => x.opis.startsWith(dr)) : pokaz ? swiat.filter((_, i) => i % Math.max(1, Math.floor(swiat.length / pokaz)) === 0) : [];
  for (const ds of lista) { console.log(`  · ${ds.opis} (${ds.szczebel})`); ds.kody.forEach((k, i) => console.log(`      ${ds.nazwy[i].padEnd(22)} ${opisSlowny(dekoduj(k)!)}`)); }
  console.log(`${bledy ? "✗" : "✓"} błędów: ${bledy} (czas ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  process.exit(bledy ? 1 : 0);
}
void main();
