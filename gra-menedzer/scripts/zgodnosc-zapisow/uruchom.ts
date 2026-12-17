// Kontrola zgodności zapisów przed łatką: zapis z WYDANEJ wersji gry → wczytanie i 30 dni gry w BIEŻĄCYM kodzie roboczym.
//   npx tsx scripts/zgodnosc-zapisow/uruchom.ts [--ref gh-pages|<commit>] [--szczeble E:60,III:120,B:koniec] [--dni 30]
//        [--ziarno 2026] [--katalog <dir>] [--zostaw] [--fetch]
// Ciężkie — uruchamiaj przez kolejkę: flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/zgodnosc-zapisow/uruchom.ts'
// Kod wyjścia: 0 = wszystkie zapisy wczytują się i grają, 1 = błędy, 2 = błąd przygotowania (worktree, brak wersji).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const flaga = (n: string) => argv.includes(`--${n}`);
const GRA = path.resolve(__dirname, "../..");               // gra-menedzer (kod roboczy)
const REPO = path.resolve(GRA, "..");
const REF = opt("ref", "gh-pages");
const DNI = opt("dni", "30");
const ZIARNO = opt("ziarno", "2026");
const KATALOG = path.resolve(opt("katalog", path.join(os.tmpdir(), "dz-zgodnosc-zapisow")));
// domyślne szczeble: Ekstraklasa w okresie przygotowawczym/na starcie, 1. Liga w rundzie, III liga w połowie jesieni,
// okręgówka przed przerwą zimową, klasa B na samym końcu sezonu (nowy kod zaczyna od przejścia sezonu)
const SZCZEBLE = opt("szczeble", "E:45,1L:75,III:120,okr:160,B:koniec").split(",").map((x) => { const [sz, dni] = x.split(":"); return { sz, dni: dni ?? "60" }; });

/** Części starej wersji potrzebne do zbudowania zapisu silnikiem (bez buildów, modeli 3D i skryptów danych). */
const CZESCI = ["gra-menedzer/src", "gra-menedzer/assets", "gra-menedzer/scripts/testy-gry", "gra-menedzer/package.json", "gra-menedzer/tsconfig.json"];
const git = (...a: string[]) => execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const log = (t: string) => process.stderr.write(t + "\n");

/** Wydana wersja → commit źródeł. gh-pages: commit wydania „Wydanie: <opis>” ↔ commit źródeł o tym samym opisie;
 *  numer wersji z index.html (window.__WERSJA, pokazywany w grze). */
function rozwiazRef(): { commit: string; opis: string } {
  if (REF !== "gh-pages") { const c = git("rev-parse", "--verify", `${REF}^{commit}`); return { commit: c, opis: `${REF} (${c.slice(0, 7)})` }; }
  if (flaga("fetch")) { try { git("fetch", "origin", "gh-pages"); } catch (e) { log(`⚠ git fetch gh-pages nieudany: ${(e as Error).message.split("\n")[0]}`); } }
  const strona = git("rev-parse", "origin/gh-pages");
  const temat = git("log", "-1", "--format=%s", strona).replace(/^Wydanie:\s*/, "");
  const html = git("show", `${strona}:index.html`);
  const wersja = /__WERSJA\s*=\s*"([^"]+)"/.exec(html)?.[1] ?? "?";
  const kandydaci = git("log", "--all", "--format=%H\t%s", "--fixed-strings", `--grep=${temat.slice(0, 60)}`).split("\n").filter(Boolean)
    .map((l) => l.split("\t")).filter(([, s]) => s === temat && !s.startsWith("Wydanie"));
  if (!temat || !kandydaci.length) throw new Error(`Nie znaleziono commitu źródeł dla wydania gh-pages ${strona.slice(0, 7)} („${temat}”). Podaj --ref <commit>.`);
  return { commit: kandydaci[0][0], opis: `gh-pages ${strona.slice(0, 7)} (wersja w grze ${wersja}) → źródła ${kandydaci[0][0].slice(0, 7)} „${temat.slice(0, 70)}”` };
}

function przygotujWorktree(commit: string): string {
  const wt = path.join(KATALOG, `wt-${commit.slice(0, 7)}`);
  if (!fs.existsSync(path.join(wt, "gra-menedzer", "package.json"))) {
    fs.mkdirSync(KATALOG, { recursive: true });
    try { git("worktree", "prune"); } catch { /* */ }
    // worktree bez pełnego checkoutu (dysk!): tylko silnik, dane i testy gry (~170 MB zamiast ~600 MB); bez sparse-checkout,
    // żeby nie zmieniać konfiguracji wspólnego repozytorium
    git("worktree", "add", "--no-checkout", "--detach", wt, commit);
    execFileSync("git", ["-C", wt, "checkout", "HEAD", "--", ...CZESCI], { stdio: ["ignore", "pipe", "pipe"] });
  }
  const nm = path.join(wt, "gra-menedzer", "node_modules");
  if (!fs.existsSync(nm)) fs.symlinkSync(path.join(GRA, "node_modules"), nm, "dir"); // te same zależności (package.json bez zmian — sprawdzane niżej)
  const pkgS = fs.readFileSync(path.join(wt, "gra-menedzer", "package.json"), "utf8"), pkgN = fs.readFileSync(path.join(GRA, "package.json"), "utf8");
  if (pkgS !== pkgN) log("⚠ package.json starej wersji różni się od bieżącego — stara gra działa na bieżących node_modules (sprawdź zależności).");
  return wt;
}

function sprzataj(wt: string) {
  try { git("worktree", "remove", "--force", wt); } catch (e) { log(`⚠ worktree remove: ${(e as Error).message.split("\n")[0]}`); }
  try { git("worktree", "prune"); } catch { /* */ }
  fs.rmSync(path.join(KATALOG, "zapisy"), { recursive: true, force: true });
  try { fs.rmdirSync(KATALOG); } catch { /* zostają raporty */ }
}

const wyjsciaJSON = (out: string) => out.split("\n").filter((l) => l.startsWith("@@")).map((l) => JSON.parse(l.slice(2)));
const TSX = path.join(GRA, "node_modules", ".bin", "tsx");

function main(): number {
  let ref: { commit: string; opis: string };
  try { ref = rozwiazRef(); } catch (e) { log(`✗ ${(e as Error).message}`); return 2; }
  log(`Stara wersja: ${ref.opis}`);
  let wt: string;
  try { wt = przygotujWorktree(ref.commit); } catch (e) { log(`✗ worktree: ${(e as Error).message}`); return 2; }
  const zapisy = path.join(KATALOG, "zapisy"); fs.mkdirSync(zapisy, { recursive: true });
  const env = { ...process.env, NODE_OPTIONS: process.env.NODE_OPTIONS ?? "--max-old-space-size=3500" };
  const wyniki: { sz: string; dni: string; stary?: any; nowy?: any }[] = [];
  for (const { sz, dni } of SZCZEBLE) {
    const id = `${sz}-${dni}-${ZIARNO}`;
    log(`\n▶ ${sz} (stara wersja: ${dni === "koniec" ? "do końca sezonu" : `${dni} dni`}) …`);
    const r1 = spawnSync(TSX, [path.join(__dirname, "stary.ts"), "--kod", path.join(wt, "gra-menedzer"), "--szczebel", sz, "--dni", dni, "--ziarno", ZIARNO, "--wyj", zapisy, "--id", id],
      { cwd: path.join(wt, "gra-menedzer"), env, encoding: "utf8", maxBuffer: 64 << 20, timeout: 45 * 60_000 });
    const st = wyjsciaJSON(r1.stdout ?? "")[0];
    if (!st || st.blad) { log(`  ✗ stara wersja nie utworzyła zapisu: ${st?.blad ?? (r1.stderr ?? "").slice(-800)}`); wyniki.push({ sz, dni, stary: st ?? { blad: "brak wyniku" } }); continue; }
    log(`  stary zapis: ${st.klub} (${st.liga}), sezon ${st.sezon}, kolejka ${st.kolejka}${st.koniecSezonu ? " — koniec sezonu" : ""}, ${st.rozmiarKB} KB, ${Math.round(st.czasMs / 1000)} s`);
    const r2 = spawnSync(TSX, [path.join(__dirname, "nowy.ts"), path.join(zapisy, `${id}.json`), "--dni", DNI, "--ziarno", ZIARNO],
      { cwd: GRA, env, encoding: "utf8", maxBuffer: 64 << 20, timeout: 45 * 60_000 });
    const nw = wyjsciaJSON(r2.stdout ?? "")[0] ?? { blad: `brak wyniku (kod ${r2.status}): ${(r2.stderr ?? "").slice(-800)}`, bledow: 1 };
    wyniki.push({ sz, dni, stary: st, nowy: nw });
    if (nw.blad) { log(`  ✗ ${nw.blad}`); continue; }
    const g = nw.gra ?? {};
    log(`  nowy kod: wczytanie ${nw.wczytanieMs ?? "?"} ms${nw.przejscieSezonu ? `, przejście ${nw.przejscieSezonu}` : ""}; ${g.dni ?? 0} dni ${g.odDaty} → ${g.doDaty}, meczów ligowych +${g.nowychMeczowLigowych ?? "?"}, śr. dzień ${g.srDniaMs} ms`);
    log(`  ${nw.bledow ? "✗" : "✓"} błędy ${nw.bledow}, ostrzeżenia ${nw.ostrzezen}`);
    for (const u of nw.uwagi ?? []) log(`     ${u.waga === "blad" ? "✗" : "·"} [${u.rodzaj}] ${u.opis}${u.ile > 1 ? ` (×${u.ile})` : ""}`);
  }
  const bledow = wyniki.reduce((a, w) => a + (w.stary?.blad ? 1 : 0) + (w.nowy?.bledow ?? (w.nowy ? 0 : 1)), 0);
  const raport = { kiedy: new Date().toISOString(), stara: ref.opis, kodRoboczy: git("rev-parse", "--short", "HEAD") + (git("status", "--porcelain", "--", "gra-menedzer/src").length ? " + zmiany niezacommitowane" : ""), dni: Number(DNI), ziarno: Number(ZIARNO), bledow, wyniki };
  fs.writeFileSync(path.join(KATALOG, "wynik.json"), JSON.stringify(raport, null, 1));
  log(`\n${bledow ? "✗ NIEZGODNOŚĆ" : "✓ ZGODNE"}: ${wyniki.length} szczebli, błędów ${bledow}. Raport: ${path.join(KATALOG, "wynik.json")}`);
  if (!flaga("zostaw")) sprzataj(wt); else log(`(worktree zostawiony: ${wt})`);
  return bledow ? 1 : 0;
}

process.exitCode = main();
