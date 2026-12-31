#!/usr/bin/env node
// Białko oka jest jasne po wczytaniu modelu — na komputerze i na telefonie. Ok. minuty.   node scripts/grafika4k/bialka.mjs
import { spawnSync } from "node:child_process"; import path from "node:path"; import os from "node:os"; import fs from "node:fs"; import { fileURLToPath } from "node:url";
const TU = path.dirname(fileURLToPath(import.meta.url)), KAT = fs.mkdtempSync(path.join(os.tmpdir(), "bialka-")); let zle = 0;
for (const [nazwa, ...arg] of [["komputer"], ["telefon", "--telefon", "1", "--profil", "wysoki"]]) {
  const w = spawnSync(process.execPath, [path.join(TU, "arkusz3d.mjs"), "bialkaStrona", path.join(KAT, nazwa + ".jpg"), ...arg], { encoding: "utf8", timeout: 400000 }), t = (w.stdout ?? "") + (w.status ? w.stderr ?? "" : ""), ok = /WYNIK: OK/.test(t) && t.includes("urządzenie: " + nazwa); if (!ok) zle++;
  console.log(`== ${nazwa}: ${ok ? "OK" : "BŁĄD"}\n` + t.split("\n").filter((x) => /osoba|urządzenie|brak|BŁĄD/.test(x)).join("\n")); }
fs.rmSync(KAT, { recursive: true, force: true }); console.log("WYNIK: " + (zle ? "BŁĄD" : "OK")); process.exit(zle ? 1 : 0);
