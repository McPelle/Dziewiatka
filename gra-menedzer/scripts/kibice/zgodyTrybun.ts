// KZG: szaliki pół na pół — barwa przyjaciół trafia do właściwego sektora, a bez zgody nic się nie zmienia. npx tsx scripts/kibice/zgodyTrybun.ts
import * as THREE from "three"; import { GLSL_UBIOR, GLSL_UBIOR_DEKL, uniformyBarw } from "../../src/ui/three/zasoby/ubiorKibicow";
let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const v = (u: Record<string, THREE.IUniform>, k: string) => u[k].value as THREE.Vector4, hex = (q: THREE.Vector4) => new THREE.Color(q.x, q.y, q.z).getHexString(), a: [string, string] = ["#1d3f94", "#ffffff"], b: [string, string] = ["#0a7d3b", "#ffffff"];
{ const u = uniformyBarw(a[0], a[1], b, undefined, [b, a]); ok(v(u, "uZgD").w === 1 && hex(v(u, "uZgD")) === "0a7d3b" && hex(v(u, "uZgG")) === "1d3f94", "mecz zgody: gospodarze mają na szaliku barwę gości, goście barwę gospodarzy"); }
{ const u = uniformyBarw(a[0], a[1], b, undefined, [undefined, ["#0a7d3b", "#d2232a"]]); ok(v(u, "uZgD").w === 0 && hex(v(u, "uZgG")) === "d2232a", "wsparcie na wyjeździe: tylko sektor gości, przy tej samej głównej barwie bierze drugą"); }
{ const u = uniformyBarw(a[0], a[1], b); ok(v(u, "uZgD").w === 0 && v(u, "uZgG").w === 0, "zwykły mecz bez szalików zgodowych"); }
ok(/uniform vec4 uZgD/.test(GLSL_UBIOR_DEKL) && /zg\.w > 0\.5/.test(GLSL_UBIOR), "shader szalika czyta barwę przyjaciół"); console.log(`${bl} błędów`); process.exit(bl ? 1 : 0);
