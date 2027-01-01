// 2.3.0 (pamięć iPhone'a): kształty zawodników, ludzi wokół boiska i trybun leżały dwa razy — na karcie graficznej i w pamięci strony (ok. 200 MB), a telefon zamyka grę za sumę obu.
// Po wysłaniu kopia ze strony znika. Kto jej potrzebuje w trakcie meczu (pomiar, promień, zmiana siatki), dostaje ją z powrotem z karty i od tej chwili zostaje. Przed zamknięciem sceny i przed zejściem
// gry w tło (system może wtedy zabrać kartę) wszystko wraca na miejsce, więc siatki wspólne dla kolejnych meczów są zawsze całe. Ten sam pomysł działa w nowym meczu 3D (silnik/obraz/naKarcie.ts).
import * as THREE from "three"; import { jestKsztaltem } from "./morfyBezBuforow"; import { CiasneKsztalty } from "./ciasneKsztalty";

type Tab = Float32Array | Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
type Zrodlo = { array: Tab; usage: number };
/** Mniejsze tablice nie są warte odczytu z karty. */ export const NAJMNIEJ = 32768;
export const stanNaKarcie = { oddane: 0, mb: 0, wrocilo: 0, mbWrocilo: 0, brak: 0, rozne: 0 };
const KL_BEZ = "dz_bezOddawania", okno = (): { __naKarcieSuma?: boolean; __naKarcieMs?: number; __naKarcie?: unknown } => (typeof window !== "undefined" ? window : globalThis) as never;
/** Po jednej utracie karty w tej sesji nic już nie jest oddawane (bez pętli ponownych startów). */
export const wolnoOddawac = (): boolean => { try { return sessionStorage.getItem(KL_BEZ) !== "1"; } catch { return false; } };
export const nieOddawaj = (): void => { try { sessionStorage.setItem(KL_BEZ, "1"); } catch { /* brak pamięci sesji: wolnoOddawac i tak zwraca false */ } };
const suma = (T: Tab): number => { const U = new Uint8Array(T.buffer, T.byteOffset, T.byteLength); let a = 2166136261; for (let i = 0; i < U.length; i++) a = Math.imul(a ^ U[i], 16777619); return a >>> 0; };

export class NaKarcie {
  private bufory = new WeakMap<Tab, WebGLBuffer>(); private oddane = new Map<Zrodlo, { b: WebGLBuffer; T: new (n: number) => Tab; n: number; s?: number }>();
  /** Dwie siatki na tej samej tablicy dostają z powrotem jedną, nie dwie kopie. */ private czyje = new WeakMap<WebGLBuffer, Set<Zrodlo>>(); private skasowane = new WeakSet<WebGLBuffer>(); private zKarty = new WeakMap<WebGLBuffer, WeakRef<Tab>>(); private czytane = new WeakSet<object>(); private stop = false;
  constructor(private gl: WebGL2RenderingContext) { okno().__naKarcie = stanNaKarcie;
    const s = gl.bufferData.bind(gl) as (...a: unknown[]) => void, usun = gl.deleteBuffer.bind(gl);
    (gl as unknown as { bufferData: (...a: unknown[]) => void }).bufferData = (...a) => { s(...a); const D = a[1]; if (!ArrayBuffer.isView(D) || D.byteLength < NAJMNIEJ || jestKsztaltem(D)) return; const b = gl.getParameter(a[0] === gl.ELEMENT_ARRAY_BUFFER ? gl.ELEMENT_ARRAY_BUFFER_BINDING : gl.ARRAY_BUFFER_BINDING) as WebGLBuffer | null; if (b) this.bufory.set(D as Tab, b); };
    gl.deleteBuffer = (b) => { if (b) { const L = this.czyje.get(b); if (L) { this.czyje.delete(b); for (const a of L) if (this.oddane.get(a)?.b === b) this.wroc(a); } this.skasowane.add(b); } usun(b); }; // siatka schodzi z karty w trakcie meczu: najpierw dane wracają
  }
  /** Czy tablice da się odczytać z powrotem. */
  private get zyje(): boolean { return !this.gl.isContextLost(); }
  private wroc(a: Zrodlo): Tab {
    const z = this.oddane.get(a)!, g = this.gl, byla = this.zKarty.get(z.b)?.deref(), ta = !!byla && byla.constructor === z.T && byla.length === z.n, w = ta ? byla : new z.T(z.n); this.oddane.delete(a);
    if (ta) stanNaKarcie.wrocilo++; else if (this.zyje) { const byl = g.getParameter(g.COPY_READ_BUFFER_BINDING) as WebGLBuffer | null; g.bindBuffer(g.COPY_READ_BUFFER, z.b); g.getBufferSubData(g.COPY_READ_BUFFER, 0, w); g.bindBuffer(g.COPY_READ_BUFFER, byl); this.bufory.set(w, z.b); this.zKarty.set(z.b, new WeakRef(w)); if (z.s !== undefined && suma(w) !== z.s) stanNaKarcie.rozne++; stanNaKarcie.wrocilo++; stanNaKarcie.mbWrocilo += w.byteLength / 1048576; } else stanNaKarcie.brak++;
    Object.defineProperty(a, "array", { configurable: true, enumerable: true, writable: true, value: w }); return w;
  }
  /** Stała, duża tablica, która leży już na karcie i nikt jej nie czyta. Bez pytań do karty. */
  private gotowa(a: Zrodlo): WebGLBuffer | undefined { if (this.oddane.has(a) || this.czytane.has(a) || a.usage !== THREE.StaticDrawUsage) return; const D = a.array, b = D?.byteLength >= NAJMNIEJ ? this.bufory.get(D) : undefined; return b && !this.skasowane.has(b) ? b : undefined; }
  private oddaj(a: Zrodlo): void {
    const b = this.gotowa(a); if (!b) return; const D = a.array;
    let L = this.czyje.get(b); if (!L) this.czyje.set(b, (L = new Set())); L.add(a);
    this.oddane.set(a, { b, T: D.constructor as new (n: number) => Tab, n: D.length, ...(okno().__naKarcieSuma ? { s: suma(D) } : {}) }); stanNaKarcie.oddane++; stanNaKarcie.mb += D.byteLength / 1048576;
    Object.defineProperty(a, "array", { configurable: true, enumerable: true, get: () => { this.czytane.add(a); return this.wroc(a); }, set: (w: Tab) => { this.oddane.delete(a); Object.defineProperty(a, "array", { configurable: true, enumerable: true, writable: true, value: w }); } });
  }
  /** Oddaje stałe tablice wszystkich siatek sceny, które już leżą na karcie. Kończy po `ms` milisekundach i zwraca false, gdy coś zostało. */
  oddajScene(s: THREE.Object3D, ms = Infinity): boolean {
    if (this.stop || !this.zyje) return true; const g = new Set<THREE.BufferGeometry>();
    s.traverse((o) => { const m = o as THREE.Mesh, im = o as THREE.InstancedMesh; if (!m.isMesh) return; if (m.geometry?.attributes) g.add(m.geometry); for (const x of Object.values(m.userData) as THREE.BufferGeometry[]) if (x?.isBufferGeometry) g.add(x); if (im.isInstancedMesh && im.boundingSphere) { this.oddaj(im.instanceMatrix as unknown as Zrodlo); } });
    // najpierw największe: na wolnym telefonie pierwsze porcje zwalniają najwięcej pamięci
    const R = new Map<Zrodlo, { ile: number; G: THREE.BufferGeometry[] }>();
    for (const x of g) for (const a0 of [...Object.values(x.attributes), ...(x.index ? [x.index] : [])]) {
      const q = a0 as unknown as THREE.InterleavedBufferAttribute, a = (q.isInterleavedBufferAttribute ? q.data : a0) as unknown as Zrodlo, w = R.get(a); if (w) { w.G.push(x); continue; }
      if (this.gotowa(a)) R.set(a, { ile: a.array.byteLength, G: [x] });
    }
    const t0 = performance.now(); let n = 0; // czas liczony po przejściu sceny; każda porcja oddaje co najmniej jedną tablicę, więc następna zawsze rusza dalej
    for (const [a, w] of [...R].sort((p, q) => q[1].ile - p[1].ile)) { if (n && performance.now() - t0 > ms) return false; for (const x of w.G) if (!x.boundingSphere) x.computeBoundingSphere(); this.oddaj(a); n++; }
    return true;
  }
  /** Wszystko wraca do pamięci strony (gra schodzi w tło albo scena się zamyka). */
  wrocWszystko(): void { for (const a of [...this.oddane.keys()]) this.wroc(a); }
  /** Ile tablic jest teraz tylko na karcie. */ get ile(): number { return this.oddane.size; }
  private zegar: ReturnType<typeof setTimeout> | null = null; private ciasne = new CiasneKsztalty(); /** Inne dane oddawane w tym samym rytmie (obrazy). */ dodatek: ((ms: number) => boolean) | null = null;
  /** Pilnuje sceny od wczytywania do końca: po kawałku (4 ms), a gdy wszystko oddane — co 5 s (nowe siatki ze zbliżeń). Zegar ścienny, nie minuty meczu: działa też w przedmeczu i na wolnym telefonie. */
  pilnuj(s: THREE.Object3D): void { const krok = () => { if (this.stop) return; const ukryta = typeof document !== "undefined" && document.visibilityState === "hidden"; const ms = okno().__naKarcieMs ?? 4; this.zegar = setTimeout(krok, ukryta || (this.oddajScene(s, ms) && this.ciasne.scena(s, ms) && (this.dodatek?.(ms) ?? true)) ? 5000 : 250); }; this.zegar = setTimeout(krok, 2000); }
  /** Przed zamknięciem sceny: dane wracają i nic już nie jest oddawane. */
  koniec(): void { this.stop = true; if (this.zegar) clearTimeout(this.zegar); this.wrocWszystko(); this.dodatek = null; /* karta bywa trzymana po meczu: przez ten obiekt nie może trzymać sceny */ }
}
