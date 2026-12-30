// WY2: kopia materiału nie koduje tekstur do JSON, a znaczniki zostają (npx tsx scripts/kibice3d/klonMaterialu.test.ts)
import * as fs from "node:fs"; import * as THREE from "three"; import { klonMaterialu } from "../../src/ui/three/klonMaterialu";
let bl = 0; const ok = (w: boolean, o: string) => { console.log((w ? "✓ " : "✗ ") + o); if (!w) bl++; };
const t = new THREE.Texture(); let ile = 0; (t as unknown as { toJSON: () => object }).toJSON = () => { ile++; return {}; };
const m = new THREE.MeshStandardMaterial({ color: "#ff0000", map: t }); m.name = "Skora"; m.userData = { wzorRzut: { tex: t }, tatuaze: true };
const k = klonMaterialu(m); ok(ile === 0, "tekstura nie jest zamieniana na tekst"); ok(k !== m && k.name === "Skora" && k.map === t && k.color.equals(m.color), "wygląd kopii jak oryginału");
ok(k.userData.tatuaze === true && k.userData.wzorRzut.tex === t, "znaczniki i tekstura w kopii"); k.userData.twarz = 1; ok(m.userData.twarz === undefined && m.userData.tatuaze === true, "kopia nie zmienia oryginału");
const z = fs.readFileSync("src/ui/three/twarzModelu.ts", "utf8"); ok(!/\b(m|src)\.clone\(\) as THREE\.MeshStandardMaterial/.test(z), "twarz korzysta z taniej kopii");
console.log(bl ? `BŁĘDY: ${bl}` : "OK"); process.exit(bl ? 1 : 0);
