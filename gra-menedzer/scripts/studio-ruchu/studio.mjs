#!/usr/bin/env node
// STUDIO RUCHU — jedno polecenie (szczegóły: scripts/studio-ruchu/README.md):
//   node scripts/studio-ruchu/studio.mjs mocap                 # pobranie wolnych nagrań (CMU, licencja sprawdzana) + wzorce/*.json
//   node scripts/studio-ruchu/studio.mjs generuj [--klipy a,b] [--style neutralny,dynamiczny,oszczedny] [--dna 123,456] [--podglad [--podglad-klipy a,b]]
//   node scripts/studio-ruchu/studio.mjs pakuj                 # klipy → src/ui/three/zasoby/ruchStudioKlipy.ts (ładowane leniwie)
//   node scripts/studio-ruchu/studio.mjs raport                # tabela metryk z ostatniego generowania
// Zmienne: BLENDER, SILNIK_BAZA (plik .blend z rigiem gry, jak w scripts/silnik), STUDIO_TMP (katalog roboczy).
// Blender działa pod blokadą (flock) wspólną z kolejką buildów — maszyna ma mało RAM.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";

const TU = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(TU, "../..");
const SCR = (process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad");
const TMP = process.env.STUDIO_TMP || (fs.existsSync(SCR) ? path.join(SCR, "studio_ruchu") : path.join(os.tmpdir(), "studio_ruchu"));
const BLENDER = process.env.BLENDER || ["/opt/blender45/blender-4.5.17-linux-x64/blender"].find((p) => fs.existsSync(p)) || "blender";
const BAZA = process.env.SILNIK_BAZA || path.join(SCR, "mecz3d/k2/pilkarz3_anim3.blend");
const LOCK = fs.existsSync(SCR) ? path.join(SCR, "build.lock") : path.join(TMP, "studio.lock");
const WY = path.join(TMP, "wyjscie");
const [, , tryb = "", ...reszta] = process.argv;
const wart = (f) => { const i = reszta.indexOf(f); return i >= 0 ? reszta[i + 1] : undefined; };
fs.mkdirSync(WY, { recursive: true });

function py(args, opts = {}) {
  const r = spawnSync("python3", args, { encoding: "utf8", stdio: "inherit", env: { ...process.env, STUDIO_TMP: TMP }, ...opts });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

/** Brak .blend z rigiem (np. wyczyszczony katalog roboczy): odtworzenie z modelu piłkarza w grze (rig_z_gry.py, w kolejce buildów). */
function odtworzRig() {
  if (process.env.SILNIK_BAZA) { console.error("Brak pliku bazowego rigu:", BAZA); process.exit(1); }
  const ts = fs.readFileSync(path.join(REPO, "src/ui/three/modelPilkarza.ts"), "utf8"), m = ts.match(/PILKARZ_GLB = "([^"]+)"/);
  if (!m) { console.error("Brak PILKARZ_GLB w modelPilkarza.ts"); process.exit(1); }
  fs.mkdirSync(path.dirname(BAZA), { recursive: true }); const glb = BAZA.replace(/\.blend$/, ".glb"); fs.writeFileSync(glb, Buffer.from(m[1], "base64"));
  console.log("• brak rigu — odtwarzam z modelu gry:", BAZA);
  const r = spawnSync("flock", [LOCK, "nice", "-n", "10", BLENDER, "-b", "--python", path.join(TU, "rig_z_gry.py"), "--", glb, BAZA], { encoding: "utf8", maxBuffer: 64 << 20 });
  if (r.status !== 0 || !fs.existsSync(BAZA)) { console.error("Nie udało się odtworzyć rigu:", (r.stderr || r.stdout || "").slice(-800)); process.exit(1); }
}

function generuj() {
  if (!fs.existsSync(BAZA)) odtworzRig();
  const args = ["-b", BAZA, "--python", path.join(TU, "ruch/studio.py"), "--", "--wyjscie", WY];
  for (const f of ["--style", "--klipy", "--dna", "--podglad-klipy"]) if (wart(f)) args.push(f, wart(f));
  if (reszta.includes("--podglad")) args.push("--podglad");
  console.log("• Blender:", BLENDER, "\n• baza:", BAZA, "\n• czekam na blokadę", LOCK);
  // Wydanie ma pierwszeństwo: dopóki istnieje scratchpad/wydanie.prio, nie bierzemy blokady (sprawdzane też już pod blokadą).
  // Jeden przebieg Blendera = jedno wzięcie blokady, z obniżonym priorytetem (nice -n 10).
  const PRIO = path.join(SCR, "wydanie.prio");
  const czekaj = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  let r;
  for (;;) {
    while (fs.existsSync(PRIO)) { console.log("• wydanie.prio istnieje — czekam 30 s"); czekaj(30000); }
    r = spawnSync("flock", [LOCK, "sh", "-c", '[ -e "$0" ] && exit 75; shift; exec nice -n 10 "$@"', PRIO, "_", BLENDER, ...args], { encoding: "utf8", maxBuffer: 256 << 20 });
    if (r.status !== 75) break;
  }
  const log = (r.stdout || "") + (r.stderr || "");
  fs.writeFileSync(path.join(WY, "blender.log"), log);
  for (const l of log.split("\n")) if (/^(KLIP|GLB|POZY|PODGLAD|KONIEC|BRAK)|Error|Traceback|line \d+/.test(l)) console.log(l.slice(0, 260));
  if (r.status !== 0) { console.error("Blender zakończył się błędem", r.status, "— log:", path.join(WY, "blender.log")); process.exit(1); }
}

function raport() {
  const m = JSON.parse(fs.readFileSync(path.join(WY, "studio_manifest.json"), "utf8"));
  const wiersze = Object.entries(m.klipy).map(([n, k]) => {
    const x = k.metryki;
    return `${n.padEnd(30)} ${String(k.klatki).padStart(3)} kl  ślizg ${x.slizg_cm.toFixed(1).padStart(5)} cm  pen.stopy ${x.penetracja_cm.toFixed(1).padStart(5)}  pen.ciała ${x.penetracja_ciala_cm.toFixed(1).padStart(5)}  kolano≥${x.kolano_min_st.toFixed(0).padStart(4)}°  łokieć≥${x.przeprost_lokcia_st.toFixed(0).padStart(4)}°  skok ${x.skok_max_st.toFixed(0).padStart(3)}°  v.stopy ${x.v_stopy_max_ms}  v.dłoni ${x.v_dloni_max_ms}  ${x.problemy.join(" ")}`;
  });
  console.log(wiersze.join("\n"));
  const zle = Object.values(m.klipy).filter((k) => k.metryki.problemy.length).length;
  console.log(`\n${Object.keys(m.klipy).length} klipów, z problemami: ${zle}`);
}

if (tryb === "mocap") { py([path.join(TU, "mocap/cmu.py"), "pobierz"]); py([path.join(TU, "mocap/wzorce.py")]); }
else if (tryb === "generuj") { generuj(); raport(); }
else if (tryb === "pakuj") py([path.join(TU, "pakuj.py"), path.join(WY, "studio_ruch.glb"), path.join(REPO, "src/ui/three/modelPilkarza.ts"), path.join(REPO, "src/ui/three/zasoby/ruchStudioKlipy.ts"), path.join(WY, "studio_manifest.json")]);
else if (tryb === "raport") raport();
else { console.log("Użycie: node scripts/studio-ruchu/studio.mjs mocap|generuj|pakuj|raport — patrz README.md"); process.exit(1); }
