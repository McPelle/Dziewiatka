// Osadza GLB postaci 4K w paczce gry: src/ui/three/modelPilkarza.ts (base64 — działa offline i w PWA, jak dotąd).
// node scripts/postac4k/osadz.mjs <postac.glb>
import fs from "node:fs";
import path from "node:path";
const [plik] = process.argv.slice(2);
const tu = path.dirname(new URL(import.meta.url).pathname);
const b = fs.readFileSync(plik);
const cel = path.join(tu, "../../src/ui/three/modelPilkarza.ts");
fs.writeFileSync(cel, `// Postać 4K (scripts/postac4k: generuj.py — MakeHuman/MPFB CC0, szkielet game_engine 53 kości, morfy twarzy/ciała/mimiki,\n// stroje jako powłoki na ciele, gałki oczne) — wygenerowane skryptem, nie edytować ręcznie. ${(b.length / 1e6).toFixed(2)} MB.\nexport const PILKARZ_GLB = "${b.toString("base64")}";\n`);
console.log("modelPilkarza.ts", (fs.statSync(cel).size / 1e6).toFixed(2), "MB");
