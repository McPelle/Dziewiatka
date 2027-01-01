// Pierwsze zbliżenie na zawodnika zatrzymywało obraz (pomiar: 1,2 s na maszynie testowej): dopiero wtedy na kartę szły jego gęsta siatka i tekstury, a przeglądarka czekała na shadery planu bliskiego.
// Tu każda osoba rysuje się raz z bliska do obrazka 8 × 8 pikseli — w kolejce dobudowy (dobudowa.ts), po ludziach przy boisku, czyli zwykle jeszcze pod ekranem składów. Zmiennik — w trakcie gry, po kilka siatek.
import * as THREE from "three";
import { ustawLodSceny } from "../../../../src/ui/three/lodKsztalt";
import { daneWrocily } from "./naKarcie";
import { oddechKroku, poCzekaniu, zKrokami } from "./szybkieWczytanie";

const WARSTWA = 29, P = new THREE.Vector3();
const swiatlaSceny = (scena: THREE.Scene): THREE.Object3D[] => { const l: THREE.Object3D[] = []; scena.traverse((x) => { if ((x as THREE.Light).isLight) l.push(x); }); return l; };
const malyCel = (cel: THREE.WebGLRenderTarget | null) => new THREE.WebGLRenderTarget(8, 8, cel ? { type: cel.texture.type, colorSpace: cel.texture.colorSpace, samples: 0 } : {});
/** Rysuje podane siatki osoby raz do małego obrazka (te same shadery co w grze), bez liczenia cieni. */
function rysujRaz(r: THREE.WebGLRenderer, scena: THREE.Scene, kam: THREE.PerspectiveCamera, maly: THREE.WebGLRenderTarget, swiatla: readonly THREE.Object3D[], g: THREE.Object3D, siatki: readonly THREE.Mesh[]): void {
  const bylo = siatki.map((m) => m.frustumCulled), poprz = r.getRenderTarget(), sm = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate;
  try {
    P.setFromMatrixPosition(g.matrixWorld); kam.position.set(P.x + 0.6, P.y + 1.5, P.z + 3.2); kam.lookAt(P.x, P.y + 1, P.z); kam.updateMatrixWorld(); kam.layers.set(WARSTWA); for (const l of swiatla) l.layers.enable(WARSTWA);
    for (const m of siatki) { m.layers.enable(WARSTWA); m.frustumCulled = false; } r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; r.setRenderTarget(maly); r.render(scena, kam);
  } finally { r.setRenderTarget(poprz); r.shadowMap.autoUpdate = sm; r.shadowMap.needsUpdate = sn; siatki.forEach((m, i) => { m.layers.disable(WARSTWA); m.frustumCulled = bylo[i]; }); }
}
const siatkiWidoczne = (g: THREE.Object3D): THREE.Mesh[] => { const l: THREE.Mesh[] = []; g.traverseVisible((x) => { if ((x as THREE.Mesh).isMesh) l.push(x as THREE.Mesh); }); return l; };

/** Karta kończy, co ma w kolejce (shadery i tekstury całej sceny). Pierwsze rysowanie, które na to trafiało, zatrzymywało stronę razem z paskiem postępu (7–9 s na maszynie testowej); teraz strona czeka obok i dalej reaguje. */
async function kartaWolna(r: THREE.WebGLRenderer, anul: () => boolean): Promise<void> {
  const gl = r.getContext() as WebGL2RenderingContext; if (typeof gl.fenceSync !== "function") return; const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!f) return; gl.flush();
  for (let i = 0; i < 1500 && !anul() && !gl.isContextLost(); i++) { await new Promise((ok) => setTimeout(ok, 16)); const s = gl.clientWaitSync(f, 0, 0); if (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED) break; } gl.deleteSync(f); poCzekaniu();
}
/** Kroki do kolejki: po jednym na osobę i plan. `cel` — cel rysowania sceny (te same shadery co w grze). */
export function rozgrzewka(r: THREE.WebGLRenderer, scena: THREE.Scene, kamera: THREE.PerspectiveCamera, cel: THREE.WebGLRenderTarget | null, osoby: () => { g: THREE.Object3D }[], anul: () => boolean): (() => void)[] {
  let maly: THREE.WebGLRenderTarget | null = null, swiatla: THREE.Object3D[] | null = null; const kam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), zrobione = new Set<THREE.Object3D>();
  const jedna = (plan: 0 | 1): void => {
    if (anul()) return; const p = osoby().find((q) => q.g.parent && q.g.visible && !zrobione.has(q.g)); if (!p) return; const g = p.g; if (plan === 1) zrobione.add(g);
    swiatla ??= swiatlaSceny(scena); maly ??= malyCel(cel); const lod = (g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0;
    try { ustawLodSceny(g, plan); g.updateMatrixWorld(true); rysujRaz(r, scena, kam, maly, swiatla, g, siatkiWidoczne(g)); } finally { ustawLodSceny(g, lod); }
  };
  void kamera; const kroki: (() => void)[] = [zKrokami((): void => undefined, () => kartaWolna(r, anul) as Promise<undefined>)]; for (let i = 0; i < osoby().length; i++) kroki.push(() => jedna(0), () => jedna(1)); kroki.push(() => { maly?.dispose(); maly = null; for (const l of swiatla ?? []) l.layers.disable(WARSTWA); }); return kroki;
}
/** Zmiennik w trakcie gry: po jednej siatce na klatkę, zanim wejdzie na boisko. Bez tego pierwsza klatka z nim wysyłała na kartę wszystko naraz (pomiar: 0,36 s przy procesorze spowolnionym dwa razy). Osoba musi stać w scenie. */
export async function rozgrzejOsobe(r: THREE.WebGLRenderer, scena: THREE.Scene, cel: THREE.WebGLRenderTarget | null, g: THREE.Object3D, anul: () => boolean, naRaz = 1): Promise<void> {
  const maly = malyCel(cel), kam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), swiatla = swiatlaSceny(scena), lod = (g.userData.lodAkt as 0 | 1 | 2 | undefined) ?? 0;
  const zPlanem = <T>(plan: 0 | 1, f: () => T): T => { const w = g.visible; g.visible = true; ustawLodSceny(g, plan); try { return f(); } finally { ustawLodSceny(g, lod); g.visible = w; } };
  try {
    for (const plan of [1, 0] as const) { const L = zPlanem(plan, () => siatkiWidoczne(g)); for (let i = 0; i < L.length; i += naRaz) { await oddechKroku("rozgrzewka zmiennika"); await daneWrocily(); await kartaWolna(r, anul); if (anul() || !g.parent) return; zPlanem(plan, () => { g.updateMatrixWorld(true); rysujRaz(r, scena, kam, maly, swiatla, g, L.slice(i, i + naRaz)); }); } }
  } finally { maly.dispose(); for (const l of swiatla) l.layers.disable(WARSTWA); }
}
