// Porty TSL (materiały węzłowe WebGPU) naszych shaderów GLSL. Moduł ładowany TYLKO razem z three/webgpu (leniwie, gdy
// wybrano WebGPU) — w paczce startowej go nie ma. Odpowiednik GLSL zostaje w module sceny i działa w WebGL bez zmian.
//
// Rejestr: rodzaj (material.userData.portTSL.rodzaj) → fabryka materiału węzłowego z danych (material.userData.portTSL.dane).
// Inwentaryzacja shaderów i stan portów: $S/webgpu/api.md (sekcja „Inwentaryzacja”).
import * as THREE from "three";
import { zarejestrujPortyPostaci } from "./portyPostaci";
import {
  MeshBasicNodeMaterial, Fn, uniform, vec2, vec3, vec4, float, mix, pow, max, dot, normalize, positionLocal, smoothstep, floor, fract, sin,
  step, clamp, length, cameraPosition, cameraProjectionMatrix, cameraViewMatrix,
} from "three/webgpu";

// Węzły TSL mają w typach r170 bardzo szerokie przeciążenia — lokalnie używamy luźnego typu (sprawdzone w przeglądarce, nie w tsc).
type W = any; // eslint-disable-line @typescript-eslint/no-explicit-any

type Fabryka = (dane: unknown, oryginal: THREE.Material) => THREE.Material;
const PORTY = new Map<string, Fabryka>();
export const maPort = (rodzaj: string) => PORTY.has(rodzaj);
export function materialPortu(m: THREE.Material): THREE.Material | null {
  const tsl = m.userData?.tsl; // P16: porty postaci (rodzaj w userData.tsl, dane w zgodnosc.daneTSL)
  const p = (typeof tsl === "string" ? { rodzaj: tsl } : m.userData?.portTSL) as { rodzaj?: string; dane?: unknown } | undefined; const f = p?.rodzaj ? PORTY.get(p.rodzaj) : undefined;
  if (!f) return null;
  try { return f(p!.dane, m); } catch (e) { console.warn("[webgpu] port", p?.rodzaj, e); return null; }
}

zarejestrujPortyPostaci(PORTY);

// ——— szum (ten sam co SZUM w pogodaSwiatlo/niebo.ts) ———
const h2 = (p: W): W => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
const sz = (p: W): W => {
  const i = floor(p), f0 = fract(p); const f = f0.mul(f0).mul(f0.mul(-2).add(3));
  return mix(mix(h2(i), h2(i.add(vec2(1, 0))), f.x), mix(h2(i.add(vec2(0, 1))), h2(i.add(vec2(1, 1))), f.x), f.y);
};
const fbm = (p0: W, oktawy: number): W => { // pętla rozwinięta w JS (stała liczba oktaw z profilu jakości)
  let a: W = float(0), p: W = p0, w = 0.5;
  for (let i = 0; i < oktawy; i++) { a = a.add(sz(p).mul(w)); p = vec2(p.x.mul(1.6).sub(p.y.mul(1.2)), p.x.mul(1.2).add(p.y.mul(1.6))); w *= 0.5; }
  return a;
};

/** Uniform TSL czytający co klatkę wartość z obiektu uniformów GLSL (te same obiekty — sceny zmieniają je jak dotąd). */
const zU = (U: Record<string, { value: unknown }>, k: string): W => uniform(U[k].value as never).onRenderUpdate(() => U[k].value as never);

// ——— NIEBO studia pogody (pogodaSwiatlo/niebo.ts): w WebGL pieczone do tekstury, tu liczone wprost (GPU z WebGPU to udźwigną) ———
PORTY.set("niebo", (dane) => {
  const { U, oktawy } = dane as { U: Record<string, { value: unknown }>; oktawy: number };
  const uZenit = zU(U, "uZenit"), uHor = zU(U, "uHoryzont"), uSlKol = zU(U, "uSlonceKol"), uChm = zU(U, "uChmury"), uPodst = zU(U, "uPodstawa"), uLuna = zU(U, "uLuna");
  const uSlonce = zU(U, "uSlonce"), uZachm = zU(U, "uZachm"), uCzas = zU(U, "uCzas"), uGwiazdy = zU(U, "uGwiazdy"), uSila = zU(U, "uSilaSlonca"), uZiarno = zU(U, "uZiarno"), uMgla = zU(U, "uMgla"), uWiatr = zU(U, "uWiatr");
  const m = new MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  m.colorNode = Fn(() => {
    const d: W = normalize(positionLocal);
    const y: W = max(d.y, 0);
    let kol: W = mix(uHor, uZenit, pow(y, 0.45));
    const cs: W = max(dot(d, uSlonce), 0);
    kol = kol.add(uSlKol.mul(pow(cs, 8).mul(0.35).add(pow(cs, 64).mul(0.6))).mul(uSila).mul(uZachm.mul(-0.85).add(1)));
    const pc: W = d.xz.div(max(d.y.add(0.06), 0.06)).mul(0.55).add(uZiarno.mul(37)).add(uWiatr.mul(uCzas).mul(0.0022));
    const n: W = fbm(pc, Math.max(2, Math.min(6, oktawy | 0)));
    const prog: W = float(1).sub(uZachm);
    let pokr: W = smoothstep(prog.sub(0.12), prog.add(0.32), n);
    pokr = max(pokr, smoothstep(0.82, 1, uZachm).mul(n.mul(0.25).add(0.75)));
    const gr: W = clamp(n.sub(prog).mul(2.2), 0, 1);
    let kc: W = mix(uChm, uPodst, gr.mul(0.8).add(uZachm.mul(0.25)));
    kc = kc.add(uSlKol.mul(pow(cs, 6)).mul(float(1).sub(gr)).mul(0.6).mul(uSila));
    kc = kc.add(uLuna.mul(y.mul(0.5).add(0.5)));
    pokr = pokr.mul(smoothstep(0, 0.18, d.y));
    kol = mix(kol, kc, pokr);
    kol = mix(kol, uHor, float(1).sub(smoothstep(-0.08, 0.02, d.y)));
    kol = mix(kol, uHor, uMgla);
    // tarcza słońca przez luki w chmurach
    kol = kol.add(uSlKol.mul(smoothstep(0.99985, 0.99995, cs)).mul(step(0, uSlonce.y.add(0.01))).mul(18).mul(float(1).sub(pokr)).mul(uSila).mul(float(1).sub(uMgla)));
    // gwiazdy (pogodna noc)
    const g: W = d.xz.div(max(d.y.add(0.3), 0.05)).mul(160), c: W = floor(g), r: W = h2(c.add(7));
    const st: W = step(0.985, r).mul(float(1).sub(smoothstep(0, 0.42, length(fract(g).sub(0.5).sub(h2(c).sub(0.5).mul(0.4))))))
      .mul(sin(uCzas.mul(r.mul(3).add(2)).add(r.mul(40))).mul(0.4).add(0.6));
    kol = kol.add(vec3(0.9, 0.92, 1.0).mul(st).mul(uGwiazdy).mul(float(1).sub(pokr)).mul(smoothstep(0.05, 0.25, d.y)));
    return vec4(kol, 1);
  })();
  // kopuła na dalekiej płaszczyźnie wokół kamery (jak VERT w niebo.ts: gl_Position = p.xyww)
  const p: W = cameraProjectionMatrix.mul(cameraViewMatrix).mul(vec4(cameraPosition.add(positionLocal.mul(500)), 1));
  m.vertexNode = vec4(p.x, p.y, p.w.mul(0.999999), p.w);
  return m as unknown as THREE.Material;
});
