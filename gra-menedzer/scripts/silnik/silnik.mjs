#!/usr/bin/env node
// GENERATOR SILNIKA GRY — jedno polecenie:
//   node scripts/silnik/silnik.mjs ruch     [--podglad] [--style a,b] [--klipy a,b] [--dna N] [--podmien trucht,sprint,...]
//   node scripts/silnik/silnik.mjs audyt    [opcje audyt.mjs: --buduj | --prototyp | --html plik | --sekundy N]
//   node scripts/silnik/silnik.mjs wszystko [--podglad] [--prototyp]
// Zmienne: BLENDER (ścieżka do blendera), SILNIK_BAZA (plik .blend z rigiem piłkarza), SILNIK_TMP (katalog roboczy/wyników).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const TU = path.dirname(fileURLToPath(import.meta.url));
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.SILNIK_TMP || (fs.existsSync(SCR) ? SCR : path.join(os.tmpdir(), "dziewiatka-silnik"));
const BLENDER = process.env.BLENDER || ["/opt/blender45/blender-4.5.17-linux-x64/blender"].find((p) => fs.existsSync(p)) || "blender";
const BAZA = process.env.SILNIK_BAZA || path.join(TMP, "mecz3d/k2/pilkarz3_anim3.blend");
const [, , tryb = "wszystko", ...reszta] = process.argv;
const ma = (f) => reszta.includes(f);
const wart = (f) => { const i = reszta.indexOf(f); return i >= 0 ? reszta[i + 1] : undefined; };

function ruch() {
  if (!fs.existsSync(BAZA)) { console.error("Brak pliku bazowego rigu:", BAZA, "\nUstaw SILNIK_BAZA=…/pilkarz3_anim3.blend (plik *_anim3.blend z rigiem MPFB game_engine i klipami gry)."); process.exit(1); }
  const WY = path.join(TMP, "silnik_wyjscie"); fs.mkdirSync(WY, { recursive: true });
  const args = ["-b", BAZA, "--python", path.join(TU, "ruch/generator.py"), "--", "--wyjscie", WY,
    "--podmien", wart("--podmien") || "trucht,sprint,biegTylem,strzal,podanie,glowka,wslizg,aut"];
  for (const f of ["--style", "--klipy", "--dna", "--podglad-klipy"]) if (wart(f)) args.push(f, wart(f));
  if (ma("--podglad")) args.push("--podglad", "--podglad-katalog", path.join(TMP, "silnik_podglad"));
  console.log("• Blender:", BLENDER, "baza:", BAZA);
  const r = spawnSync(BLENDER, args, { encoding: "utf8", maxBuffer: 64 << 20 });
  const log = (r.stdout || "") + (r.stderr || "");
  for (const l of log.split("\n")) if (/^(KLIP|GLB|POZY|PODGLAD|KONIEC|BRAK)|Error|Traceback/.test(l)) console.log(l.slice(0, 220));
  if (r.status !== 0) { console.error("Blender zakończył się błędem", r.status); process.exit(1); }
  // przerzedzenie (co 2. klucz, bez stałych kanałów) — tak jak klipy, które trafiają do gry
  for (const [we, wy] of [["ruch_gen.glb", "ruch_gen_m.glb"], ["pilkarz_gen.glb", "pilkarz_gen_m.glb"]]) {
    if (!fs.existsSync(path.join(WY, we))) continue;
    const p = spawnSync("python3", [path.join(TU, "przerzedz.py"), path.join(WY, we), path.join(WY, wy), "2", "*"], { encoding: "utf8" });
    console.log("•", wy, (p.stdout || p.stderr).trim().split("\n").pop());
  }
  console.log("• wyniki:", WY, "(ruch_manifest.json, ruch_cechy.json, *.glb)");
}
function audyt() {
  const r = spawnSync(process.execPath, [path.join(TU, "audyt.mjs"), ...reszta.filter((x) => x !== "--podglad")], { stdio: "inherit", env: { ...process.env, SILNIK_TMP: TMP } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
if (tryb === "ruch") ruch();
else if (tryb === "audyt") audyt();
else if (tryb === "wszystko") { ruch(); audyt(); }
else { console.log("Użycie: node scripts/silnik/silnik.mjs ruch|audyt|wszystko [opcje] — patrz scripts/silnik/README.md"); process.exit(1); }
