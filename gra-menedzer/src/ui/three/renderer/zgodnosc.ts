// Zgodność sceny z WebGPU (three.js r170, WebGPURenderer z backendem WebGPU).
//
// WebGPURenderer rysuje WYŁĄCZNIE materiałami węzłowymi (TSL). Zwykłe materiały (MeshStandard/Lambert/Basic/Sprite…) zamienia sam,
// ale nasz GLSL nie przechodzi:
//   • ShaderMaterial / RawShaderMaterial → „NodeMaterial: Material … is not compatible” i domyślny materiał (biały/czarny obraz),
//   • onBeforeCompile → po cichu pomijany: kibice bez wycinania z atlasu (cały atlas na każdej postaci), murawa bez wzoru koszenia,
//     flagi bez falowania, twarze bez skóry — scena „działa”, ale wygląda źle.
// Dlatego decyzja jest per scena: renderer zagląda w scenę przy pierwszej klatce (i co ~1 s, bo sceny dokładają obiekty później:
// liście, opady) i jeśli znajdzie GLSL bez portu — przechodzi na WebGL (patrz utworzRenderer.ts → przelaczNaWebGL).
//
// Materiał może zadeklarować politykę w `material.userData.webgpu`:
//   "port"   — ma odpowiednik TSL zarejestrowany w portyTSL.ts pod `material.userData.portTSL.rodzaj` (np. niebo),
//   "ukryj"  — efekt dekoracyjny (opady, liście): w WebGPU obiekt jest chowany zamiast psuć obraz,
//   "uprosc" — onBeforeCompile tylko „upiększa” (np. diody bandy LED): bez niego materiał wygląda poprawnie.
// Bez deklaracji: ShaderMaterial i onBeforeCompile = scena zostaje na WebGL (bezpiecznie — nigdy czarno ani różowo).
import * as THREE from "three";

export type PolitykaWebGPU = "port" | "ukryj" | "uprosc";

/** Rodzaje z portem TSL w portyTSL.ts (do oceny zgodności bez ładowania three/webgpu — trzymać w zgodzie z rejestrem PORTY). */
export const PORTY_ZNANE = new Set<string>(["niebo"]);

export interface PozycjaZgodnosci { obiekt: string; material: string; powod: "glsl" | "onBeforeCompile"; polityka?: PolitykaWebGPU }
export interface RaportZgodnosci {
  /** materiały zgodne bez zmian (zwykłe + węzłowe) */
  zgodne: number;
  /** z portem TSL / ukrywane / uproszczone (WebGPU działa) */
  porty: number; ukryte: number; uproszczone: number;
  /** blokujące WebGPU — GLSL bez portu */
  blokujace: PozycjaZgodnosci[];
  zgodna: boolean;
}

const PUSTY_OBC = THREE.Material.prototype.onBeforeCompile;
const maWlasnyShader = (m: THREE.Material) => typeof m.onBeforeCompile === "function" && m.onBeforeCompile !== PUSTY_OBC;

/** Polityka materiału (deklaracja autora modułu). */
export const politykaMaterialu = (m: THREE.Material): PolitykaWebGPU | undefined => {
  const p = m.userData?.webgpu; return p === "port" || p === "ukryj" || p === "uprosc" ? p : undefined;
};

/** Oznacza materiał polityką WebGPU (jedna linia w module sceny — „mały hak”). */
export function oznaczWebGPU<M extends THREE.Material>(m: M, polityka: PolitykaWebGPU, port?: { rodzaj: string; dane?: unknown }): M {
  m.userData.webgpu = polityka; if (port) m.userData.portTSL = port; return m;
}

/** Przegląd materiałów sceny pod kątem WebGPU. `maPort(rodzaj)` — czy moduł portów zna dany rodzaj. */
export function ocenZgodnosc(scena: THREE.Object3D, maPort: (rodzaj: string) => boolean = () => false): RaportZgodnosci {
  const r: RaportZgodnosci = { zgodne: 0, porty: 0, ukryte: 0, uproszczone: 0, blokujace: [], zgodna: true };
  const widziane = new Set<THREE.Material>();
  scena.traverse((o) => {
    const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!mm) return;
    for (const m of Array.isArray(mm) ? mm : [mm]) {
      if (!m || widziane.has(m)) continue; widziane.add(m);
      if ((m as unknown as { isNodeMaterial?: boolean }).isNodeMaterial) { r.zgodne++; continue; }
      const glsl = !!(m as THREE.ShaderMaterial).isShaderMaterial, obc = maWlasnyShader(m);
      if (!glsl && !obc) { r.zgodne++; continue; }
      const pol = politykaMaterialu(m);
      if (pol === "port" && maPort(String(m.userData?.portTSL?.rodzaj ?? ""))) { r.porty++; continue; }
      if (pol === "ukryj") { r.ukryte++; continue; }
      if (pol === "uprosc" && !glsl) { r.uproszczone++; continue; }
      r.blokujace.push({ obiekt: o.name || o.type, material: m.type, powod: glsl ? "glsl" : "onBeforeCompile", polityka: pol });
    }
  });
  r.zgodna = r.blokujace.length === 0;
  return r;
}

/** Krótki opis raportu (licznik FPS, ustawienia, logi). */
export function opisZgodnosci(r: RaportZgodnosci): string {
  if (r.zgodna) return `zgodna (porty ${r.porty}, ukryte ${r.ukryte}, uproszczone ${r.uproszczone})`;
  const glsl = r.blokujace.filter((b) => b.powod === "glsl").length, obc = r.blokujace.length - glsl;
  return `shadery GLSL bez portu: ${glsl} ShaderMaterial, ${obc} onBeforeCompile (np. ${r.blokujace.slice(0, 3).map((b) => b.obiekt).join(", ")})`;
}
