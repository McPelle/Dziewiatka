// Co jeden renderer wysłał na kartę graficzną — i jak oddać to w całości (2.3.0, pamięć telefonu).
// three.js tuż przed pierwszym wysłaniem dopisuje do tekstury, siatki, materiału i celu renderu nasłuch „dispose”. Sprzątanie sceny (zwolnijScene) woła dispose() tylko na tym, co widzi w polach
// materiałów: tekstury schowane głębiej (mapy twarzy, nadruki, tatuaże w uniformach), mapy cieni świateł i kości zostawały na karcie do końca kontekstu, a nasłuchy na wspólnych siatkach modelu
// trzymały w pamięci cały stary renderer. Tu renderer zapisuje własne nasłuchy i sam je woła: oddaje wszystko, co wysłał, a z karty innych scen (mecz, okno 360°) nic nie znika —
// dispose() na wspólnej siatce kasowałby ją także tam i w trakcie meczu szłaby na kartę od nowa.
import * as THREE from "three";

type Nasluch = (e: { type: "dispose"; target: object }) => void;
type Zdarzenia = { addEventListener(this: object, t: string, f: Nasluch): void; removeEventListener(this: object, t: string, f: Nasluch): void };
let zapis: Map<object, Set<Nasluch>> | null = null, podpiete = false; const rejestry = new Set<Map<object, Set<Nasluch>>>();
function podepnij(): void {
  if (podpiete) return; podpiete = true;
  for (const K of [THREE.BufferGeometry, THREE.Texture, THREE.Material, THREE.RenderTarget, THREE.InstancedMesh]) { const P = K.prototype as unknown as Zdarzenia, dodaj = P.addEventListener, usun = P.removeEventListener;
    P.addEventListener = function (t, f) { if (zapis && t === "dispose") { let s = zapis.get(this); if (!s) zapis.set(this, (s = new Set())); s.add(f); } dodaj.call(this, t, f); };
    P.removeEventListener = function (t, f) { if (t === "dispose") for (const m of rejestry) { const s = m.get(this); if (s?.delete(f) && !s.size) m.delete(this); } usun.call(this, t, f); }; }
}

/** Zawsze zostaje na karcie do końca kontekstu (mapa otoczenia obrazów). */
const stale = new WeakSet<object>();
export function zostajeNaKarcie(...o: (object | null | undefined)[]): void { for (const x of o) if (x) stale.add(x); }

/** Tyle programów shaderów najwyżej zostaje na karcie między obrazkami. */
const PROGRAMY_MAX = 120;

export class ZasobyKarty {
  private m = new Map<object, Set<Nasluch>>(); private r: THREE.WebGLRenderer | null = null; private programy = new WeakSet<object>(); private ileProgramow = 0;
  constructor() { podepnij(); rejestry.add(this.m); }
  get ile(): number { return this.m.size; }
  /** Wszystko, co `f` (bez czekania) wyśle na kartę, zapisuje się tutaj. */
  licz<T>(f: () => T): T { const p = zapis; zapis = this.m; try { return f(); } finally { zapis = p; } }
  /** Metody renderera, które wysyłają dane na kartę, zapisują je odtąd tutaj. */
  podlacz(r: THREE.WebGLRenderer): this { this.r = r; const o = r as unknown as Record<string, (...a: unknown[]) => unknown>; for (const n of ["render", "compile", "initTexture", "initRenderTarget", "setRenderTarget"]) { const f = o[n]; if (typeof f === "function") o[n] = (...a: unknown[]) => this.licz(() => f.apply(r, a)); } return this; }
  /** Programy shaderów zostają (ważą tyle co nic, a kompilacja to na telefonie dziesiątki ms): three.js kasuje program razem z ostatnim materiałem, który go używał — następna osoba kompilowała go od nowa.
   *  Tu program dostaje jedno użycie „od nas”, więc materiały i ich tekstury odchodzą, a on czeka na kolejne. */
  private trzymajProgramy(): void { for (const p of (this.r?.info?.programs ?? []) as unknown as { usedTimes: number }[]) if (this.ileProgramow < PROGRAMY_MAX && !this.programy.has(p)) { this.programy.add(p); this.ileProgramow++; p.usedTimes++; } }
  /** Oddaje karcie wszystko poza tym, co `zostaw` wskaże (i mapą otoczenia). Obiekty zostają — przy następnym użyciu three.js wyśle je od nowa. Zwraca liczbę oddanych.
   *  Tekstura kształtów (morfów) nie ma drugiej kopii w JS i należy do swojej siatki: znika tylko razem z nią. */
  oddaj(zostaw?: (o: object) => boolean): number {
    this.trzymajProgramy(); let n = 0; for (const [o, s] of [...this.m]) { if (stale.has(o) || (o as THREE.DataArrayTexture).isDataArrayTexture || zostaw?.(o)) continue; this.m.delete(o); n++; for (const f of [...s]) { try { f.call(o, { type: "dispose", target: o }); } catch { /* już oddane */ } (o as Zdarzenia).removeEventListener("dispose", f); } }
    return n;
  }
  /** Kontekst przepada: nasłuchy schodzą ze wspólnych obiektów (inaczej trzymają w pamięci cały stary renderer z kopiami tekstur). */
  koniec(): void { for (const [o, s] of [...this.m]) for (const f of [...s]) (o as Zdarzenia).removeEventListener("dispose", f); this.m.clear(); rejestry.delete(this.m); this.r = null; }
}

/** Wszystko, czego używają podane sceny: siatki, materiały, tekstury (także schowane w userData i w uniformach skompilowanych shaderów), kości i mapy cieni — do `oddaj((o) => zbior.has(o))`. */
export function zasobySceny(r: THREE.WebGLRenderer, ...korzenie: THREE.Object3D[]): Set<object> {
  const s = new Set<object>(), tekst = (v: unknown, gl: number): void => { if (!v || typeof v !== "object") return; if ((v as THREE.Texture).isTexture) { s.add(v); return; } if (gl > 3) return; const P = Object.getPrototypeOf(v) as unknown; if (Array.isArray(v) || P === Object.prototype || P === null) for (const x of Object.values(v)) tekst(x, gl + 1); };
  const cel = (c: THREE.RenderTarget | null | undefined): void => { if (c) { s.add(c); s.add(c.texture); if (c.depthTexture) s.add(c.depthTexture); } };
  for (const k of korzenie) k.traverse((o) => { const m = o as THREE.Mesh, mm = m.material as THREE.Material | THREE.Material[] | undefined; if (m.geometry) s.add(m.geometry); if ((o as THREE.InstancedMesh).isInstancedMesh) s.add(o);
    for (const q of !mm ? [] : Array.isArray(mm) ? mm : [mm]) { s.add(q); for (const v of Object.values(q)) if ((v as THREE.Texture | null)?.isTexture) s.add(v as THREE.Texture); tekst(q.userData, 0); for (const v of Object.values((r.properties.get(q) as { uniforms?: object } | undefined)?.uniforms ?? {})) tekst(v, 1); /* tylko własne wartości materiału: wbudowane są wspólne (wspolneWartosci.ts), a obrazy z nich są też w polach materiału */ }
    const kosci = (o as THREE.SkinnedMesh).skeleton?.boneTexture; if (kosci) s.add(kosci); const c = (o as THREE.DirectionalLight).shadow as THREE.LightShadow | undefined; cel(c?.map); cel(c?.mapPass);
    const sc = o as THREE.Scene; if (sc.isScene) { tekst(sc.background, 3); tekst(sc.environment, 3); } });
  return s;
}
