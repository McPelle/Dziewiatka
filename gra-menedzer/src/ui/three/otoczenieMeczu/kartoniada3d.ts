// 2.2.0: kartoniada z ludzi — każdy widz w młynie trzyma nad głową jeden karton, kolor wynika z jego miejsca (dawniej: jedna sztywna plansza nad sektorem).
// Puste miejsca i kilka osób, które nie podniosły kartonu, zostają dziurami. MODEL (bez źródła): karton 50 × 70 cm, 1,5% osób nie podnosi, podnoszenie 1,2 s z przesunięciem.
import * as THREE from "three";
import type { WarstwaOprawy } from "../../../engine/generatorKibicow/typy";
import { pozaTrzymania } from "../srodkiPirotechniczne3d";
import { maskaKartonow } from "../zasoby/oprawaRender";
import { rzadSektora, type Miejsce } from "./plotnaMlyna";

export const KARTON_M = [0.5, 0.7] as const;
/** Miejsca jednego poziomu trybuny (od dołu do pierwszej przerwy w wysokości), najwyżej `szer` metrów wokół środka, z położeniem w obrazie 0…1 (lewo → prawo i góra → dół, patrząc z boiska). */
export function polaKartonow(miejsca: Miejsce[], r: { osX: boolean; zn: number }, szer: number): { m: Miejsce; u: number; v: number }[] {
  const y = [...new Set(miejsca.map((m) => Math.round(m.y * 5) / 5))].sort((a, b) => a - b); let gora = y[0] ?? 0; for (const q of y) { if (q - gora > 1.6) break; gora = q; }
  const l = miejsca.filter((m) => m.y <= gora + 0.15), t = (m: Miejsce) => (r.osX ? m.z : m.x); if (!l.length) return [];
  const a = l.reduce((q, m) => Math.min(q, t(m)), 1e9), b = l.reduce((q, m) => Math.max(q, t(m)), -1e9), sr = (a + b) / 2, W = Math.min(szer, b - a) + 0.5, d = l.reduce((q, m) => Math.min(q, m.y), 1e9), H = Math.max(0.5, gora - d), kier = r.osX ? (r.zn < 0 ? -1 : 1) : r.zn < 0 ? 1 : -1;
  return l.map((m) => ({ m, u: 0.5 + (kier * (t(m) - sr)) / W, v: 1 - (m.y - d) / H })).filter((q) => q.u >= 0 && q.u <= 1);
}
export interface Kartoniada3D { obiekt: THREE.InstancedMesh; ile: number; /** podnoszenie i opuszczanie */ krok: (dt: number, pokaz: boolean) => void }
export function kartoniada(cel: THREE.Object3D, stadion: THREE.Object3D, DL: number, SZ: number, w: Extract<WarstwaOprawy, { typ: "kartony" }>, szer: number, ziarno: number): Kartoniada3D | null {
  const r = rzadSektora(stadion, false, DL, SZ); if (!r) return null; const P = polaKartonow(r.miejsca, r, szer), kto = P.filter((_, i) => (Math.imul(i + 1, 2654435761) ^ ziarno) >>> 0 > 0.015 * 4294967296); if (kto.length < 40) return null;
  const rzedy = new Set(P.map((q) => Math.round(q.m.y * 4))).size, kol = Math.max(24, Math.round(Math.min(szer, 80) / 0.5)), wie = Math.max(8, Math.min(30, rzedy)), maska = maskaKartonow(w.wzor, kol, wie, w.tekst, true);
  const g = new THREE.PlaneGeometry(KARTON_M[0], KARTON_M[1]), faza = new Float32Array(kto.length), mt = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: 0xf4f4f4 }), im = new THREE.InstancedMesh(g, mt, kto.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, "YXZ"), V = new THREE.Vector3(), J = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  kto.forEach(({ m, u, v }, i) => { const h = (n: number) => ((Math.imul(i * 7 + n, 2246822507) ^ ziarno) >>> 0) / 4294967296; E.set(-0.42 + (h(1) - 0.5) * 0.16, m.yaw, (h(2) - 0.5) * 0.12); Q.setFromEuler(E); V.set(m.x + Math.sin(m.yaw) * 0.3, m.y + 1.52 + (h(3) - 0.5) * 0.08, m.z + Math.cos(m.yaw) * 0.3); im.setMatrixAt(i, M.compose(V, Q, J));
    const cx = Math.min(kol - 1, Math.floor(u * kol)), cy = Math.min(wie - 1, Math.floor(v * wie)); im.setColorAt(i, c.set(maska(cx, cy) ? w.kolory[1] ?? "#ffffff" : w.kolory[0]).multiplyScalar(0.94 + h(4) * 0.1)); faza[i] = Math.abs(u - 0.5) * 0.9 + h(5) * 0.5; });
  g.setAttribute("aFaza", new THREE.InstancedBufferAttribute(faza, 1)); const uPod = { value: 0 };
  mt.onBeforeCompile = (sh) => { sh.uniforms.uPod = uPod; sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aFaza; uniform float uPod;").replace("#include <begin_vertex>", "#include <begin_vertex>\nfloat pod = smoothstep(aFaza, aFaza + 1.2, uPod); transformed *= step(0.02, pod); transformed.y -= (1.0 - pod) * 0.75;"); }; mt.customProgramCacheKey = () => "kartoniadaTlumu";
  im.name = "kartoniadaTlumu"; im.visible = false; im.frustumCulled = false; cel.add(im); let trzyma = false; const ludzie = kto.map((q) => q.m);
  return { obiekt: im, ile: kto.length, krok: (dt, pokaz) => { uPod.value = Math.max(0, Math.min(3, uPod.value + (pokaz ? dt : -dt))); im.visible = uPod.value > 0; if (trzyma !== im.visible) { trzyma = im.visible; pozaTrzymania(stadion, ludzie, trzyma); } } };
}
