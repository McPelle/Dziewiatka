// Młyn i sektor gości: tylko barwy swojego klubu, biel, czerń i szarość (nikt nie wygląda na kibica rywala); bez nadruku „0”. Uruchom: npx tsx scripts/kibice/barwySektorow.ts
import * as THREE from "three";
import { readFileSync } from "node:fs";
import { barwyKlubu } from "../../src/data/barwy";
import { GLSL_UBIOR, GLSL_WARSTWY, ubiorKibica } from "../../src/ui/three/zasoby/ubiorKibicow";
const bledy: string[] = [], rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), szary = (h: string) => { const c = rgb(h); return Math.max(...c) - Math.min(...c) <= 12; };
let n = 0, wBarwach = 0;
for (const klub of ["Legia Warszawa", "Lech Poznań", "Cracovia", "Arka Gdynia", "Śląsk Wrocław", "Motor Lublin"]) {
  const [a, b] = barwyKlubu(klub), wolno = new Set([a, b, ...[a, b].map((h) => "#" + new THREE.Color(h).multiplyScalar(0.72).getHexString())].map((x) => x.toLowerCase()));
  for (const o of [{ mlyn: true, typ: "mlyn" as const }, { gosc: true }]) for (let i = 0; i < 4000; i++) { const u = ubiorKibica(Math.imul(i + 1, 2654435761) >>> 0, a, b, o); n++; if (u.koszulka === a || u.koszulka === b) wBarwach++; for (const x of [u.koszulka, u.kurtka]) if (!wolno.has(x.toLowerCase()) && !szary(x)) bledy.push(`${klub} ${o.gosc ? "goście" : "młyn"}: ${x}`); }
}
if (wBarwach / n < 0.6) bledy.push(`tylko ${Math.round((wBarwach / n) * 100)}% w barwach klubu`);
// poza młynem zostaje zwykły, kolorowy tłum
if (!Array.from({ length: 2000 }, (_, i) => ubiorKibica(Math.imul(i + 1, 2654435761) >>> 0, "#ffffff", "#000000").koszulka).some((h) => !szary(h))) bledy.push("zwykły tłum stracił kolory");
if (!GLSL_WARSTWY.includes("gSwoi") || !GLSL_UBIOR.includes("gSwoiC")) bledy.push("wzory i czapki w shaderze nie znają sektora");
for (const [f, w] of [["zasoby/kibic3d.ts", "gSwoi = gSwoiC = max("], ["kibiceZBliska.ts", "gSwoi = step(1.5, vOs.z)"], ["stadion3d.ts", "gSwoiC = max("]]) if (!readFileSync(`src/ui/three/${f}`, "utf8").includes(w)) bledy.push(`${f}: sektor niepodany do shadera`);
if (/length\(l - vec2\(0\.0, 0\.12\)\), 0\.13/.test(GLSL_WARSTWY)) bledy.push("nadruk „0” na piersi wrócił");
console.log(`ubrania młyna i gości: ${n}, w barwach klubu ${Math.round((wBarwach / n) * 100)}%`); for (const b of [...new Set(bledy)].slice(0, 12)) console.log("✗", b); console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "✓ OK"); process.exit(bledy.length ? 1 : 0);
