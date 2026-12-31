#!/usr/bin/env node
// Czy łatki nowego silnika (public3d/mecz3d-nowy/podlaczenie/laty.mjs, gałąź claude/mecz3d-silnik2) nakładają się na bieżące src/ — uruchamiać przed
// commitem zmian w MeczGrany3D.tsx i meczNaZywo.ts.  node scripts/grafika4k/sprawdz_laty.mjs [gałąź]
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { pathToFileURL } from "node:url";
const GRA = path.join(path.dirname(new URL(import.meta.url).pathname), "../.."), ga = process.argv[2] ?? "origin/claude/mecz3d-silnik2", kat = fs.mkdtempSync(path.join(os.tmpdir(), "laty-")), plik = path.join(kat, "laty.mjs");
const pobierz = (n) => { const t = execFileSync("git", ["show", `${ga}:gra-menedzer/public3d/mecz3d-nowy/podlaczenie/${n}`], { cwd: GRA, encoding: "utf8" }); fs.writeFileSync(path.join(kat, n), t); for (const [, m] of t.matchAll(/from\s+"\.\/([\w.-]+\.mjs)"/g)) if (!fs.existsSync(path.join(kat, m))) pobierz(m); }; pobierz("laty.mjs"); // razem z plikami, które łatki wczytują
 const { LATY, naloz } = await import(pathToFileURL(plik).href); let zle = 0;
for (const p of Object.keys(LATY)) try { naloz(p, fs.readFileSync(path.join(GRA, p), "utf8")); console.log("OK", p, LATY[p].length, "łatek"); } catch (e) { zle++; console.log("BŁĄD", p, e.message); }
fs.rmSync(kat, { recursive: true }); process.exit(zle ? 1 : 0);
