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

const PUSTY_OBC = THREE.Material.prototype.onBeforeCompile;
const maWlasnyShader = (m: THREE.Material) => typeof m.onBeforeCompile === "function" && m.onBeforeCompile !== PUSTY_OBC;

/** Rodzaje z portem TSL w portyTSL.ts (do oceny zgodności bez ładowania three/webgpu — trzymać w zgodzie z rejestrem PORTY). */
export const PORTY_ZNANE = new Set<string>(["niebo", "twarz", "skora", "mankiet", "stroj", "getry", "skarpety", "rekawice", "buty", "tkanina", "opaskaGlowy", "oczy4k", "strojLod", "rogowka4k", "opaska"]); // 2.1.20: „oczy4k” — oczy postaci 4K (sesja 5); G50: „rogowka4k” — rogówka 4K obracana z gałką

// ——— P16: porty postaci (portyPostaci.ts). Materiał postaci niesie rodzaj portu w `userData.tsl` (napis — przeżywa clone()),
// a dane (te same obiekty uniformów co w GLSL) w słabej mapie obok materiału. Klon bez danych dostaje sam materiał węzłowy.
const DANE_TSL = new WeakMap<THREE.Material, unknown>();
/** Oznacza materiał postaci portem TSL (jedna linia w module postaci). */
export function oznaczTSL<M extends THREE.Material>(m: M, rodzaj: string, dane?: unknown): M {
  m.userData.tsl = rodzaj; if (dane !== undefined) DANE_TSL.set(m, dane); return m;
}
export const daneTSL = (m: THREE.Material): unknown => DANE_TSL.get(m);
/** Dodatki GLSL bez portu doklejane łańcuchem do materiałów z portem (zdjęcie twarzy, naszywki na rękawach) —
 *  materiał zostaje przy WebGL (scena przechodzi na WebGL), żeby nie zgubić ich w obrazie.
 *  P20: getry kompletu meczowego (userData.getryU: opaski z marką i rzepem, taśma, wałek, ochraniacz) mają port w portyPostaci.getry. */
const BEZ_PORTU = ["foto", "rekawy"];
/** Port postaci jest ważny: ma dane (klon z cudzym shaderem — np. tatuaże — ich nie ma) i nie ma dodatku bez portu. */
export const portTSLWazny = (m: THREE.Material): boolean =>
  (m.userData.tsl === "tkanina" || m.userData.tsl === "skarpety" || DANE_TSL.has(m)) && !BEZ_PORTU.some((k) => m.userData[k]);
/** Dodatek dokładany łańcuchem onBeforeCompile (fałdy tkaniny, bielizna, akcesoria): materiał bez własnego shadera dostaje port
 *  „tkanina” (WebGPU bez dodatku). Wołać PRZED doklejeniem. Materiał z shaderem bez portu zostaje bez zmian (scena → WebGL). */
export function dodatekTSL(m: THREE.Material): void { if (!m.userData.tsl && !maWlasnyShader(m)) m.userData.tsl = "tkanina"; }
/** Istotny shader dokładany łańcuchem do materiału bez jego portu (np. rękawy wzoru, warstwy ubioru): zdejmuje port „tkanina”. */
export function zdejmijDodatekTSL(m: THREE.Material): void { if (m.userData.tsl === "tkanina") delete m.userData.tsl; }

export interface PozycjaZgodnosci { obiekt: string; material: string; powod: "glsl" | "onBeforeCompile"; polityka?: PolitykaWebGPU; /** diagnostyka: nazwa materiału, klucze userData i część modelu */ opis?: string }
export interface RaportZgodnosci {
  /** materiały zgodne bez zmian (zwykłe + węzłowe) */
  zgodne: number;
  /** z portem TSL / ukrywane / uproszczone (WebGPU działa) */
  porty: number; ukryte: number; uproszczone: number;
  /** blokujące WebGPU — GLSL bez portu */
  blokujace: PozycjaZgodnosci[];
  zgodna: boolean;
}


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
      const tsl = m.userData?.tsl; // P16: port postaci
      if (typeof tsl === "string" && !glsl && maPort(tsl) && portTSLWazny(m)) { r.porty++; continue; }
      const pol = politykaMaterialu(m);
      if (pol === "port" && maPort(String(m.userData?.portTSL?.rodzaj ?? ""))) { r.porty++; continue; }
      if (pol === "ukryj") { r.ukryte++; continue; }
      if (pol === "uprosc" && !glsl) { r.uproszczone++; continue; }
      r.blokujace.push({ obiekt: o.name || o.type, material: m.type, powod: glsl ? "glsl" : "onBeforeCompile", polityka: pol, opis: `${m.name}|${o.userData?.czesc ?? ""}|${Object.keys(m.userData ?? {}).join(",")}` });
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
