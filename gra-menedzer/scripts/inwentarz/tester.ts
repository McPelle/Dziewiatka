// INWENTARZ GRY (2.1.17) — strażnik „po cichu znikniętych” rzeczy. Liczy policzalne zasoby gry (kluby z flagami kibiców,
// napisy flag na płocie, kluby z herbem, z barwami, przydomki, derby, przyśpiewki, ścieżki, ekrany UI, kluby UEFA,
// reprezentacje…) i porównuje z plikiem wzorcowym scripts/inwentarz/wzorzec.json.
//   • SPADEK którejkolwiek liczby = CZERWONO (łatka coś usunęła) — chyba że świadomie zaktualizowano wzorzec (--zapisz),
//   • wzrost = zielono (wypisany; wzorzec można podnieść --zapisz, żeby chronić też nowe rzeczy).
// Powód: filtr napisów P2 (70fbdc2, 17.12) po cichu zdjął z płotów 158 prawdziwych flag w 77 klubach (Arka „HFA”…) — test
// liczący „flagi na płocie” złapałby to od razu.
//   npx tsx scripts/inwentarz/tester.ts [--zapisz]       EXIT 0 = zielono
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import "../herby-brakujace/png";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { FLAGI_KIBICOW } from "../../src/data/flagiKibicow";
import { GRUPY_KIBICOW } from "../../src/data/grupyKibicow";
import { HERBY } from "../../src/data/herby";
import { HERB_PO_NAZWIE } from "../../src/data/herbyNazwy";
import { BARWY_KLUBOW } from "../../src/data/barwy";
import { PRZYDOMKI } from "../../src/data/przydomki";
import { DERBY, PRZYJAZNIE } from "../../src/data/derby";
import { PRZYSPIEWKI } from "../../src/data/przyspiewki";
import { RELACJE_KIBICOW } from "../../src/data/relacjeKibicow";
import { POJEMNOSC_KLUBOW } from "../../src/data/pojemnosci";
import { ZALOZENIE_KLUBOW } from "../../src/data/zalozenie";
import { TRENERZY } from "../../src/data/trenerzy";
import { SCIEZKI } from "../../src/data/sciezki";
import { klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { REPREZENTACJE } from "../../src/data/reprezentacje-zagraniczne/kraje";
import { HERBY_OBCE } from "../../src/data/herbyObce";
import { napisRealnyDozwolony } from "../../src/engine/kibiceRelacje/siec";
import { kulturaTrybun } from "../../src/engine/flagi";
import { wczytajFlagiKibicow } from "../../src/engine/flagiRealne";
import { nowaGra } from "../../src/engine/swiat";
import { kluczHerbu } from "../../src/ui/herbKlucz";

console.log = ((o) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) o(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {}; console.info = () => {};
const out = (t = "") => console.log("§" + t);
const GRA = path.resolve(__dirname, "../.."), WZORZEC = path.join(__dirname, "wzorzec.json");

// pliki z indeksu gita (worktree bywa częściowy — sparse checkout), bez gita — z dysku
const pliki = (d: string, re: RegExp): string[] => {
  try { return execSync(`git ls-files ${JSON.stringify(path.relative(GRA, d))}`, { cwd: GRA, maxBuffer: 64 << 20 }).toString().split("\n").filter((f) => re.test(f)); } catch { /* bez gita */ }
  return fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? pliki(path.join(d, e.name), re) : re.test(e.name) ? [path.join(d, e.name)] : []) : [];
};

async function main() {
  await wczytajFlagiKibicow();
  const inw: Record<string, number> = {};
  // ——— kibice ———
  const napisyZrodel = Object.entries(FLAGI_KIBICOW).flatMap(([, f]) => f.map((x) => [x.t, x.typ] as const));
  inw["kibice: kluby z prawdziwymi flagami (flagiKibicow)"] = Object.keys(FLAGI_KIBICOW).length;
  inw["kibice: napisy flag ze źródeł"] = napisyZrodel.length;
  inw["kibice: napisy flag ze źródeł dopuszczone na płot"] = napisyZrodel.filter(([t, typ]) => napisRealnyDozwolony(t, typ)).length;
  inw["kibice: kluby z grupami kibiców (grupyKibicow)"] = Object.keys(GRUPY_KIBICOW).length;
  inw["kibice: nazwy grup (ultras + ekipy + fankluby)"] = Object.values(GRUPY_KIBICOW).reduce((a, g) => a + (g.ultras?.length ?? 0) + (g.chuligani?.length ?? 0) + (g.fanklub?.length ?? 0) + (g.flagi?.length ?? 0), 0);
  inw["kibice: relacje (zgody/układy/kosy)"] = RELACJE_KIBICOW.length;
  inw["kibice: kluby z przyśpiewkami"] = Object.keys(PRZYSPIEWKI).length;
  inw["derby i przyjaźnie"] = DERBY.length + PRZYJAZNIE.length;
  // ——— herby, barwy, dane klubów ———
  inw["herby: pliki w mapie HERBY"] = Object.keys(HERBY).length;
  inw["herby: nazwy klubów z herbem (herbyNazwy)"] = Object.keys(HERB_PO_NAZWIE).length;
  inw["herby: kluby obce (herbyObce)"] = Object.keys(HERBY_OBCE).length;
  inw["barwy klubów"] = Object.keys(BARWY_KLUBOW).length;
  inw["przydomki klubów"] = Object.keys(PRZYDOMKI).length;
  inw["pojemności stadionów"] = Object.keys(POJEMNOSC_KLUBOW).length;
  inw["lata założenia klubów"] = Object.keys(ZALOZENIE_KLUBOW).length;
  inw["prawdziwi trenerzy"] = Object.keys(TRENERZY).length;
  inw["kluby UEFA"] = klubyEuropejskie().length;
  inw["kluby UEFA z oryginalnym herbem"] = klubyEuropejskie().filter((k) => k.herb).length;
  inw["reprezentacje"] = Object.keys(REPREZENTACJE).length;
  inw["ścieżki kariery (ligi startowe)"] = SCIEZKI.length;
  // ——— UI i funkcje ———
  inw["ekrany i komponenty UI (.tsx)"] = pliki(path.join(GRA, "src/ui"), /\.tsx$/).length;
  inw["moduły silnika (.ts)"] = pliki(path.join(GRA, "src/engine"), /\.ts$/).length;
  // ——— świat gry: to, co gracz widzi (próbka: Ekstraklasa → IV liga pomorska) ———
  let zFlaga = 0, zHerbem = 0, klubow = 0, flagPlot = 0;
  for (const id of ["pomorskie-gdansk", "krakow-i"]) {
    const sc = SCIEZKI.find((s) => s.id === id); if (!sc) continue;
    ustawZiarno(20261222); const s = nowaGra("Inwentarz", sc);
    for (const k of Object.values(s.kluby)) {
      klubow++; if (kluczHerbu(k)) zHerbem++;
      const kt = kulturaTrybun(s, k); const r = kt.flagi.filter((f) => f.realna).length; flagPlot += r; if (r) zFlaga++;
    }
  }
  inw["świat (2 ścieżki): kluby"] = klubow;
  inw["świat (2 ścieżki): kluby z prawdziwą flagą na płocie"] = zFlaga;
  inw["świat (2 ścieżki): prawdziwe flagi na płotach"] = flagPlot;
  inw["świat (2 ścieżki): kluby z oryginalnym herbem"] = zHerbem;

  if (process.argv.includes("--zapisz")) { fs.writeFileSync(WZORZEC, JSON.stringify(inw, null, 1) + "\n"); out(`Zapisano wzorzec (${Object.keys(inw).length} pozycji): ${path.relative(GRA, WZORZEC)}`); process.exit(0); }
  const wz: Record<string, number> = fs.existsSync(WZORZEC) ? JSON.parse(fs.readFileSync(WZORZEC, "utf8")) : {};
  const spadki: string[] = [], wzrosty: string[] = [], braki: string[] = [];
  out("=== Inwentarz gry (spadek = czerwono) ===");
  for (const [k, v] of Object.entries(inw)) {
    const w = wz[k]; const z = w === undefined ? "nowe" : v < w ? `SPADEK z ${w}` : v > w ? `+${v - w}` : "=";
    out(`  ${k.padEnd(60)} ${String(v).padStart(7)}  ${z}`);
    if (w !== undefined && v < w) spadki.push(`${k}: ${w} → ${v}`); else if (w !== undefined && v > w) wzrosty.push(k);
  }
  for (const k of Object.keys(wz)) if (!(k in inw)) braki.push(k);
  if (braki.length) out(`\nPozycje wzorca, których już nie liczymy (usunięte z testu?): ${braki.join(", ")}`);
  if (spadki.length) out(`\nSPADKI (coś zniknęło — przywróć albo świadomie: --zapisz):\n  ${spadki.join("\n  ")}`);
  const zle = spadki.length + braki.length;
  out(`\n${zle ? "CZERWONO" : "ZIELONO"}: spadków ${spadki.length}, wzrostów ${wzrosty.length}, pozycji ${Object.keys(inw).length}`);
  process.exit(zle ? 1 : 0);
}
void main();
