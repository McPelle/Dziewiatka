// Strona testu bialka.mjs: jasność białka oka — w obrazie z modelu (kolor spod kanału A, tak jak czyta go shader) i na gotowej gałce osoby w równym świetle.
// Dlaczego: kanał A obrazu oka to maska tęczówki, białko ma A = 0. Każde przerysowanie na płótno 2D kasuje mu kolor i wszyscy mają czarne białka (31.12.2026).
import * as THREE from "three";
import { ladujModelPilkarza } from "../../src/ui/three/pilkarzModel";
import { animuj, stworzPostac } from "../../src/ui/three/zawodnik3d";
import { urzadzenieMobilne } from "../../src/ui/three/wzorStroju";

const PROG = 120; // jasność 0–255; zdrowe białko: obraz ok. 210, gałka ok. 150–190
const okno = window as unknown as { opis3d: string[]; gotowe: boolean };
void (async () => {
  const tab = document.createElement("div"); tab.style.cssText = "display:flex;gap:6px;padding:6px;width:640px;height:320px"; document.body.appendChild(tab); await ladujModelPilkarza();
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(300, 300); r.outputColorSpace = THREE.SRGBColorSpace; tab.appendChild(r.domElement); const opis: string[] = [`urządzenie: ${urzadzenieMobilne() ? "telefon" : "komputer"}`]; let zle = 0;
  const srednia = (wybor: (x: number, y: number, W: number, H: number) => boolean): [number, number] => { const gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let s = 0, n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wybor(x, y, W, H)) { const k = (y * W + x) * 4; s += 0.3 * px[k] + 0.55 * px[k + 1] + 0.15 * px[k + 2]; n++; } return [n ? s / n : 0, n]; };
  for (const i of [0, 3]) {
    const dna = Math.imul(i + 1, 2654435761) >>> 0, p = stworzPostac({ model: true, rola: "zawodnik", seed: i + 1, dna, koszulka: "#1f5bc4", spodenki: "#ffffff", getry: "#ffffff", skora: 1, twarzOs: { dna, seed: `białko ${i}`, wiek: 24, kraj: "Polska", rola: "zawodnik" } } as never)!, sc = new THREE.Scene(); sc.add(p.g, new THREE.AmbientLight(0xffffff, 3)); if (p.twarzM?.zywa) p.twarzM.zywa.nieruchoma = true;
    const kam = new THREE.PerspectiveCamera(3, 1, 0.05, 20); for (let k = 0; k < 6; k++) { animuj(p, 0, 0.05); kam.position.set(0, 1.7, 3); r.render(sc, kam); await new Promise((ok) => setTimeout(ok, k ? 120 : 1500)); }
    let oko: THREE.SkinnedMesh | undefined; p.g.traverse((x) => { const m = x as THREE.SkinnedMesh; if (!oko && m.isMesh && (m.userData.czesc ?? (m.material as THREE.Material).name) === "Oczy") oko = m; }); const tex = (oko?.material as THREE.MeshStandardMaterial | undefined)?.map; if (!oko || !tex) { opis.push("brak siatki oczu albo jej obrazu"); zle++; continue; }
    // 1) obraz: sam kolor, bez kanału A; pierścień białka wokół tęczówki (środek i promień jak w twarzModelu)
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D t; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, 1.0);\n#include <colorspace_fragment>\n }", depthTest: false })), s2 = new THREE.Scene(); pl.frustumCulled = false; s2.add(pl); r.render(s2, kam);
    const [obraz] = srednia((x, y, W, H) => [[0.2881, 0.708], [0.7051, 0.2949]].some(([u, v]) => { const d = Math.hypot(x / W - u, y / H - v); return d > 0.135 && d < 0.18; }));
    // 2) gotowa gałka: same oczy w równym świetle, białko po bokach tęczówki
    const wid: [THREE.Object3D, boolean][] = []; p.g.traverse((x) => { if ((x as THREE.Mesh).isMesh) { wid.push([x, x.visible]); x.visible = x === oko; } }); const gl0 = oko.geometry.getAttribute("position"), sr = new THREE.Vector3(), v = new THREE.Vector3(); let n = 0; for (let k = 0; k < gl0.count; k++) if (gl0.getX(k) > 0) { oko.getVertexPosition(k, v); sr.add(v.applyMatrix4(oko.matrixWorld)); n++; } sr.divideScalar(Math.max(1, n));
    const R = 0.0125, kO = new THREE.OrthographicCamera(-R, R, R, -R, 0.01, 3); kO.position.set(sr.x, sr.y, sr.z + 1); kO.lookAt(sr); r.setClearColor(0x000000, 1); r.render(sc, kO); const [galka, ile] = srednia((x, y, W, H) => { const dx = Math.abs(x / W - 0.5) * 2 * R, dy = (y / H - 0.5) * 2 * R; return dx > 0.0074 && dx < 0.0092 && Math.abs(dy) < 0.002; });
    const dobrze = obraz > PROG && galka > PROG * 0.55; if (!dobrze) zle++; opis.push(`${dobrze ? "✓" : "✗"} osoba ${i + 1}: obraz oka ${(tex.image as { width?: number })?.width ?? "?"} px, białko w obrazie ${obraz.toFixed(0)}, na gałce ${galka.toFixed(0)} (punktów ${ile})`); for (const [x, w] of wid) x.visible = w; const im = document.createElement("img"); im.src = r.domElement.toDataURL("image/jpeg"); im.width = 140; tab.appendChild(im);
  }
  opis.push(`WYNIK: ${zle ? `${zle} BŁĄD` : "OK"}`); okno.opis3d = opis; okno.gotowe = true;
})().catch((e) => { document.title = "BŁĄD " + String(e); });
