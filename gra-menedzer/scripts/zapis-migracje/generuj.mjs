// G2-B (sesja 2): zapisy wygenerowane STARYM kodem gry — dla testu migracji (parytet-trybow, sekcja 252).
// Dla każdego commitu wydania: git worktree (tylko odczyt), kariera menedżera i zawodnika z tego samego ziarna,
// 20 dni gry kodem tamtej wersji, zapis tak jak w aplikacji (JSON.stringify stanu) → <wyj>/<wersja>-<tryb>.json.gz.
//   node scripts/zapis-migracje/generuj.mjs <katalog-wyjściowy> [wersja=commit ...]
import { execFileSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
const GRA = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), REPO = path.resolve(GRA, "..");
export const WYDANIA = { "2.1.10": "d85013a00", "2.1.11": "04737988b", "2.1.12": "337d79ebb", "2.1.13": "48cce5058", "2.1.14": "bec08f4d0", "2.1.15": "575263d74", "2.1.16": "81eab9b9c", "2.1.17": "857f8b934", "2.1.18": "188738b48", "2.1.19": "821c7236e" }; // commity „Wersja 2.1.x”
const wyj = path.resolve(process.argv[2] || path.join(os.tmpdir(), "dz-stare-zapisy")); fs.mkdirSync(wyj, { recursive: true });
const lista = process.argv.slice(3).length ? Object.fromEntries(process.argv.slice(3).map((x) => x.split("="))) : WYDANIA;
for (const [wersja, commit] of Object.entries(lista)) {
  const wt = fs.mkdtempSync(path.join(os.tmpdir(), `dz-wt-${wersja}-`));
  try {
    execFileSync("git", ["-C", REPO, "worktree", "add", "--detach", "-q", wt, commit], { stdio: "inherit" });
    fs.symlinkSync(path.join(GRA, "node_modules"), path.join(wt, "gra-menedzer/node_modules"));
    const gen = path.join(wt, "gra-menedzer/scripts/_gen_zapisu.ts");
    fs.writeFileSync(gen, `import { swiatKariery } from "./latka19/scenariusz";
import { dalejDzien } from "../src/engine/dzien";
import { dalejDzienZawodnika } from "../src/engine/karieraZawodnika";
import fs from "node:fs"; import zlib from "node:zlib";
const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
for (const tryb of ["menedzer", "zawodnik"] as const) {
  const s = cisza(() => swiatKariery(4242, tryb));
  for (let d = 0; d < 20; d++) cisza(() => (tryb === "zawodnik" ? dalejDzienZawodnika(s) : dalejDzien(s)));
  const t = JSON.stringify(s);
  fs.writeFileSync(${JSON.stringify(wyj)} + "/${wersja}-" + tryb + ".json.gz", zlib.gzipSync(t, { level: 9 }));
  console.log("${wersja}", tryb, Math.round(t.length / 1024) + " KB");
}
`);
    execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [gen], { cwd: path.join(wt, "gra-menedzer"), stdio: "inherit", timeout: 900000 });
  } catch (e) { console.error(`${wersja}: BŁĄD ${e.message.slice(0, 200)}`); }
  finally { try { execFileSync("git", ["-C", REPO, "worktree", "remove", "--force", wt], { stdio: "ignore" }); } catch { /* */ } }
}
