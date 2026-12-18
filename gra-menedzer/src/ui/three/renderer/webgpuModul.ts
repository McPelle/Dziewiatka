// Część fabryki renderera ładowana leniwie (osobna paczka razem z three/webgpu, ~820 kB min.) — tylko gdy wybrano WebGPU.
//
// UWAGA (three r170): `three/webgpu` to OSOBNY egzemplarz rdzenia three.js. Nasze sceny budują obiekty z `three`, a WebGPURenderer
// rozpoznaje je po flagach (isMesh, isTexture…) i typach materiałów — działa, z jednym wyjątkiem: światła są szukane po
// KONSTRUKTORZE (NodeLibrary.getLightNodeClass(light.constructor)). Bez rejestracji klas świateł z `three` scena byłaby czarna.
// Dlatego rejestrujemy tu węzły świateł dla klas z głównego three.js.
import * as THREE from "three";
import {
  WebGPURenderer, MeshBasicNodeMaterial, PointLightNode, DirectionalLightNode, SpotLightNode, AmbientLightNode, HemisphereLightNode, RectAreaLightNode, LightProbeNode,
} from "three/webgpu";
import { maPort, materialPortu } from "./portyTSL";
import { portTSLWazny } from "./zgodnosc";

export { maPort };

export interface OpcjeWebGPU { canvas?: HTMLCanvasElement; antialias?: boolean; alpha?: boolean; powerPreference?: "high-performance" | "low-power"; naAwarie: (powod: string) => void }
export interface WynikWebGPU { renderer: WebGPURenderer; adapter: string }

function zarejestrujSwiatla(r: WebGPURenderer) {
  const lib = r.library;
  const pary: [unknown, unknown][] = [
    [PointLightNode, THREE.PointLight], [DirectionalLightNode, THREE.DirectionalLight], [SpotLightNode, THREE.SpotLight],
    [AmbientLightNode, THREE.AmbientLight], [HemisphereLightNode, THREE.HemisphereLight], [RectAreaLightNode, THREE.RectAreaLight], [LightProbeNode, THREE.LightProbe],
  ];
  for (const [wezel, klasa] of pary) {
    try { if (!lib.getLightNodeClass(klasa as never)) (lib.addLight as (a: unknown, b: unknown) => void)(wezel, klasa); } catch { /* ta sama klasa (jeden egzemplarz three) */ }
  }
}

/** Zgodność API z WebGLRenderer dla kodu scen (capabilities, extensions, xr, forceContextLoss, renderLists, getContext). */
function podkladki(r: WebGPURenderer) {
  const x = r as unknown as Record<string, unknown>;
  if (!x.capabilities) x.capabilities = { isWebGL2: true, getMaxAnisotropy: () => { try { return r.getMaxAnisotropy(); } catch { return 1; } }, maxTextureSize: 8192, precision: "highp", logarithmicDepthBuffer: false, maxAttributes: 16 };
  if (!x.extensions) x.extensions = { has: () => false, get: () => null };
  if (!x.xr) x.xr = { enabled: false, isPresenting: false };
  if (!x.forceContextLoss) x.forceContextLoss = () => undefined;
  if (!x.renderLists) x.renderLists = { dispose: () => undefined };
  if (!x.getContext) x.getContext = () => null;
  // P16: licznik klatek jak w WebGLRenderer (info.render.frame) — postacie animują rig i twarz w onBeforeRender raz na klatkę
  // (pilkarzModel, twarzModelu: `if (rend.info.render.frame !== klatka)`); w WebGPURenderer r170 tego pola nie ma → postać stała
  // w pozie spoczynkowej, bez mrugania i mimiki
  const info = (r as unknown as { info: { render: Record<string, unknown> } }).info;
  if (info?.render && !("frame" in info.render)) {
    let ramka = 0; const render = r.render.bind(r);
    (r as unknown as { render: (...a: unknown[]) => unknown }).render = (...a: unknown[]) => { ramka++; return (render as (...b: unknown[]) => unknown)(...a); };
    Object.defineProperty(info.render, "frame", { get: () => ramka, configurable: true });
  }
}

/** Tworzy i inicjuje WebGPURenderer z backendem WebGPU. Rzuca, gdy WebGPU niedostępne (wtedy fabryka bierze klasyczny WebGL). */
export async function utworzWebGPU(o: OpcjeWebGPU): Promise<WynikWebGPU> {
  // studio (P16): dz_webgpu_backend=webgl2 — te same materiały węzłowe (porty TSL) przez backend WebGL2 three/webgpu; tylko do zrzutów
  // headless, gdzie płótna WebGPU nie da się odczytać. Gracz nigdy tego nie ustawia (brak przełącznika w grze).
  let testGL = false; try { testGL = localStorage.getItem("dz_webgpu_backend") === "webgl2"; } catch { /* */ }
  const r = new WebGPURenderer({ canvas: o.canvas, antialias: o.antialias, alpha: o.alpha, powerPreference: o.powerPreference ?? "high-performance", forceWebGL: testGL } as never);
  await r.init();
  const backend = r.backend as unknown as { isWebGPUBackend?: boolean; device?: EventTarget; adapter?: unknown };
  if (!backend.isWebGPUBackend && !testGL) { try { r.dispose(); } catch { /* */ } throw new Error("WebGPURenderer przeszedł na własny WebGL2 — bierzemy klasyczny WebGLRenderer (pełna zgodność GLSL)"); }
  zarejestrujSwiatla(r);
  podkladki(r);
  // awarie w trakcie: utrata urządzenia (sterownik, pamięć, tło na iOS), błędy walidacji/shaderów WGSL
  const stary = r.onDeviceLost.bind(r);
  r.onDeviceLost = (info) => {
    // „destroyed” = nasze własne device.destroy() przy zwalnianiu sceny (utworzRenderer.zwolnij) — to nie awaria
    if ((info as { reason?: string })?.reason === "destroyed") return;
    try { stary(info); } catch { /* */ } o.naAwarie(`utrata urządzenia WebGPU: ${(info as { message?: string })?.message ?? "?"}`); };
  try {
    backend.device?.addEventListener("uncapturederror", (e: Event) => {
      const msg = String((e as unknown as { error?: { message?: string } }).error?.message ?? "błąd GPU");
      o.naAwarie(`błąd WebGPU: ${msg.slice(0, 160)}`);
    });
  } catch { /* */ }
  let adapter = "WebGPU";
  try { const i = (backend.adapter as { info?: { vendor?: string; architecture?: string; description?: string } } | undefined)?.info; if (i) adapter = [i.vendor, i.architecture, i.description].filter(Boolean).join(" ") || adapter; } catch { /* */ }
  return { renderer: r, adapter };
}

let _niew: THREE.Material | null = null;
const niewidoczny = () => (_niew ??= Object.assign(new MeshBasicNodeMaterial({ visible: false }) as unknown as THREE.Material, { userData: { wspolny: true } }));

/** Podmienia materiały z portem TSL i chowa efekty „ukryj” (zapamiętuje oryginały — przywrocWebGL w utworzRenderer.ts). */
export function zastosujWebGPU(scena: THREE.Object3D) {
  scena.traverse((o) => {
    const mesh = o as THREE.Mesh; const m = mesh.material as THREE.Material | THREE.Material[] | undefined;
    if (!m || Array.isArray(m)) return;
    if (mesh.userData.__webgpuGotowe) {
      // P16: scena podmieniła materiał po konwersji (zmiana stroju, twarz nałożona później) — przelicz port od nowa
      if (m === mesh.userData.__matTSL || !mesh.userData.__matTSL) return;
      delete mesh.userData.__webgpuGotowe; delete mesh.userData.__matTSL; delete mesh.userData.__matWebGL;
    }
    const pol = m.userData?.webgpu;
    if (typeof m.userData?.tsl === "string" && !(m as unknown as { isNodeMaterial?: boolean }).isNodeMaterial && portTSLWazny(m)) { // P16: porty postaci
      const n = materialPortu(m); if (!n) return;
      mesh.userData.__matWebGL = m; mesh.material = n; mesh.userData.__webgpuGotowe = true; mesh.userData.__matTSL = n;
    } else if (pol === "port") {
      const n = materialPortu(m); if (!n) return;
      mesh.userData.__matWebGL = m; mesh.material = n; mesh.userData.__webgpuGotowe = true;
    } else if (pol === "ukryj") {
      // niewidoczny materiał zamiast mesh.visible — sceny same przełączają widoczność (np. opady), materiał zostaje podmieniony
      mesh.userData.__matWebGL = m; mesh.material = niewidoczny(); mesh.userData.__webgpuGotowe = true;
    }
  });
}
