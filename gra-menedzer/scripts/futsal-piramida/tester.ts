// FP1/FP2: kluby hali i plaży przez wiele sezonów — liczby, brak powtórek, prawdziwe kluby zostają, zapis bez wpływu na wynik.
import type { StanGry } from "../../src/engine/types";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { piramidaKlubow, klubyLigi } from "../../src/engine/futsalPlaza/piramidaKlubow";
import { ligaFP } from "../../src/engine/futsalPlaza/liga";
import { GRUPY_II_LIGI, GRUPY_I_LIGI } from "../../src/engine/futsalPlaza/piramida";
import { MIASTA } from "../../src/engine/futsalPlaza/puchar";
import { KLUBY_FE_2026, KLUBY_FI_2026, KLUBY_FII_2026, KLUBY_FZPN_2026, KLUBY_PE_2026 } from "../../src/engine/futsalPlaza/kluby2026";
let ok = 0, zle = 0; const spr = (w: boolean, o: string) => { if (w) ok++; else { zle++; if (zle < 40) console.log("✗", o); } };
const LAT = Number(process.argv.find((a) => a.startsWith("--lat="))?.slice(6) ?? 300);
const s: StanGry = nowaGra("Tester Hali", SCIEZKI[0]); const kopia = JSON.stringify(s);
const F26 = piramidaKlubow(s, "futsal", 2026)!, P26 = piramidaKlubow(s, "plaza", 2026)!;
const real = new Set([...KLUBY_FE_2026, ...Object.values(KLUBY_FI_2026).flat(), ...Object.values(KLUBY_FII_2026).flat(), ...Object.values(KLUBY_FZPN_2026).flat()].map((k) => k.nazwa));
spr(F26.filter((x) => real.has(x.n)).length === real.size, "2026: wszystkie prawdziwe kluby futsalu"); spr(KLUBY_PE_2026.length === 10 && KLUBY_PE_2026.every((k) => P26.some((x) => x.n === k.nazwa && x.k === "pEkstra")), "2026: komplet Ekstraklasy plażowej");
for (const g of GRUPY_I_LIGI) spr(ligaFP(s, "fI", 2026, g.woj[0]).druzyny.map((d) => d.nazwa).join() === KLUBY_FI_2026[g.id].map((k) => k.nazwa).join(), `I liga ${g.id}: skład 2026`);
for (const g of GRUPY_II_LIGI) spr(ligaFP(s, "fII", 2026, g.woj[0]).druzyny.length === KLUBY_FII_2026[g.id].length, `II liga ${g.id}: skład 2026`);
let ruch = 0; const mistrz = new Set<string>(); let staryE = new Set(KLUBY_FE_2026.map((k) => k.nazwa));
for (let r = 2027; r < 2027 + LAT; r++) {
  const K = piramidaKlubow(s, "futsal", r)!; const n = (k: string, g?: string) => K.filter((x) => x.k === k && (!g || x.g === g)).length;
  spr(new Set(K.map((x) => x.n)).size === K.length, `${r}: powtórzona nazwa`); spr(n("fEkstra") === 16, `${r}: Ekstraklasa ${n("fEkstra")}`);
  for (const g of GRUPY_I_LIGI) spr(n("fI", g.id) === 12, `${r}: I liga ${g.id} ${n("fI", g.id)}`); for (const g of GRUPY_II_LIGI) spr(n("fII", g.id) === 8, `${r}: II liga ${g.id} ${n("fII", g.id)}`);
  for (const w of Object.keys(MIASTA)) spr(((n: number) => n >= 6 && n <= 12)(klubyLigi(s, "fZPN", r, w)?.length ?? 0), `${r}: III liga ${w} ${klubyLigi(s, "fZPN", r, w)?.length}`);
  const E = new Set(K.filter((x) => x.k === "fEkstra").map((x) => x.n)); const nowe = [...E].filter((x) => !staryE.has(x)).length; spr(nowe === 3, `${r}: beniaminków Ekstraklasy ${nowe}`); ruch += nowe; staryE = E; [...E].forEach((x) => mistrz.add(x));
  const B = piramidaKlubow(s, "plaza", r)!; spr(B.filter((x) => x.k === "pEkstra").length === 10 && B.filter((x) => x.k === "pI").length >= 8 && new Set(B.map((x) => x.n)).size === B.length, `${r}: plaża`);
  if (r === 2027 || r === 2036) { const L = ligaFP(s, "fEkstra", r, undefined); spr(L.druzyny.length === 16 && L.terminarz.length === 30 && L.druzyny.filter((d) => real.has(d.nazwa)).length >= (r === 2027 ? 16 : 8), `${r}: Ekstraklasa z prawdziwych klubów (${L.druzyny.filter((d) => real.has(d.nazwa)).length})`); }
}
// ten sam wynik po zapisie w połowie i przy jednym skoku
const a = JSON.parse(kopia) as StanGry, b = JSON.parse(kopia) as StanGry; piramidaKlubow(a, "futsal", 2040); const a2 = JSON.parse(JSON.stringify(a)) as StanGry;
spr(JSON.stringify(piramidaKlubow(a2, "futsal", 2060)) === JSON.stringify(piramidaKlubow(b, "futsal", 2060)), "zapis w połowie i jeden skok — ten sam świat");
spr(piramidaKlubow(s, "futsal", 2026 + LAT)!.filter((x) => real.has(x.n)).length === real.size, "żaden prawdziwy klub nie znika");
const kb = JSON.stringify((s as never as { futsalPlaza: { piramida: unknown } }).futsalPlaza.piramida).length / 1024; spr(kb < 30, `zapis ${kb.toFixed(1)} KB`);
const kon = piramidaKlubow(s, "futsal", 2026 + LAT)!; console.log(`  ${LAT} sezonów: awanse do Ekstraklasy ${ruch}, klubów w Ekstraklasie kiedykolwiek ${mistrz.size}, prawdziwych na końcu ${kon.filter((x) => real.has(x.n)).length}/${real.size}, zapis ${kb.toFixed(1)} KB`);
console.log(zle ? `✗ błędów ${zle}, dobrych ${ok}` : `✓ piramida hali i plaży: ${ok} sprawdzeń, 0 błędów`); process.exit(zle ? 1 : 0);
